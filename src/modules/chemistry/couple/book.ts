/**
 * 두 사람의 궁합, 열다섯 장 (docs/saju-standard.md 4장 "두 사람의 궁합, 열다섯 장")
 * - 네 기둥, 필요한 기운, 벽, 운의 점수, 좋은 날은 모두 공용 엔진에서 가져온다. 여기서는 두 사람의 것을 짝짓기만 한다
 * - 해와 달은 YEAR로 못 박는다. 보는 날에 따라 글이 달라지지 않는다
 */

import { BRANCH_INFO, STEM_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FiveElement, FourPillars, HeavenlyStem, Pillar } from '../../../core/types.js';
import { getSolarPeriodLabel } from '../../daily-fortune/auspicious-day-engine.js';
import { AnnualMonthlyDailyEngine } from '../../luck/annual-monthly-daily.js';
import { classifyLuckMonths, type MonthKind } from '../../luck/month-kind-engine.js';
import { convertLunarToSolar } from '../../phase17_25/lunar-calendar.js';
import { MabosalSessionEngine } from '../../phase13/mabosal-session.js';
import { DaewoonEngine } from '../../saju-core/daewoon-engine.js';
import { readLuck } from '../../saju-core/luck-rule.js';
import type { SajuStandard } from '../../saju-core/saju-standard.js';
import { StrengthEngine } from '../../saju-core/strength-engine.js';
import { ELEMENT_PRODUCES } from '../../saju-core/ten-gods.js';
import { resolveYongshinFromPillars, type YongshinResult } from '../../saju-core/yongshin-resolver.js';
import { BRANCH_HANJA, STEM_HANJA, branchGod, stemGod, type TenGod } from '../../saju-ledger/ledger.js';
import { NOBLE_BRANCHES, PAIR_ORDER, branchRelations, stemRelations, type RelationKind } from '../../saju-ledger/relations.js';
import { GROUP_OF } from '../../saju-report/texts.js';
import { pickCoupleDays, type TaekilPerson } from '../../taekil/index.js';
import { readNatalSals } from '../../year-signs/natal-treasures.js';
import { TWO_FACED, WALL_SAL_NAME, readCore, readWall, readYearSigns, type PowerType, type YearSignsFact } from '../../year-signs/index.js';
import { gunghapEngine, type GunghapAnalysisResult, type PersonBirthInput } from '../gunghap-engine.js';
import { PERSON_TEXT, TOGETHER_TEXT } from '../gunghap-texts.js';
import * as L from './texts-life.js';
import * as M from './texts-meet.js';
import * as O from './texts-open.js';
import * as T from './texts-turn.js';

export const COUPLE_YEAR = 2027;
const YEARS = Array.from({ length: 10 }, (_, i) => COUPLE_YEAR + i);

export type CoupleBlock =
  | { kind: 'text'; text: string }
  | { kind: 'head'; text: string }
  | { kind: 'rows'; rows: Array<{ label: string; text: string }> }
  | { kind: 'table'; head: string[]; rows: string[][] };

export interface CoupleChapter {
  title: string;
  blocks: CoupleBlock[];
  /** 어느 글자를 보고 썼는가 */
  basis: string;
}

export interface CoupleBook {
  title: string;
  subtitle: string;
  /** 급한 사람이 먼저 보는 다섯 줄 */
  glance: Array<{ label: string; text: string }>;
  chapters: CoupleChapter[];
  appendix: CoupleChapter;
}

const ELEMENTS: FiveElement[] = ['목', '화', '토', '금', '수'];
const ELEMENT_NAME: Record<FiveElement, string> = { 목: '나무(木)', 화: '불(火)', 토: '흙(土)', 금: '쇠(金)', 수: '물(水)' };
/** 부르는 이름. 첫 화면과 신년운이 쓰는 이름과 같다 (시험으로 맞춘다) */
export const SELF_NAME: Record<HeavenlyStem, string> = {
  갑: '큰 나무', 을: '덩굴', 병: '한낮의 해', 정: '등불', 무: '큰 산', 기: '너른 밭', 경: '무쇠', 신: '보석', 임: '바다', 계: '봄비',
};
const STEMS = Object.keys(SELF_NAME) as HeavenlyStem[];
const SEASONS = ['봄', '여름', '가을', '겨울'] as const;
const SEASON_OF: Record<EarthlyBranch, (typeof SEASONS)[number]> = {
  인: '봄', 묘: '봄', 진: '봄', 사: '여름', 오: '여름', 미: '여름', 신: '가을', 유: '가을', 술: '가을', 해: '겨울', 자: '겨울', 축: '겨울',
};
const GROUPS: L.Group[] = ['비겁', '식상', '재성', '관성', '인성'];
const POWERS: PowerType[] = ['learn', 'endure', 'nurture', 'build', 'guard'];
const TALKS: L.Talk[] = ['quiet', 'even', 'rich'];
const MONEYS: L.Money[] = ['none', 'steady', 'big', 'both', 'share'];
const STRENGTHS: L.Strength[] = ['strong', 'even', 'weak'];
const OUTLOOKS: T.Outlook[] = ['good', 'steady', 'caution'];
const MONTH_KINDS: MonthKind[] = ['lucky', 'plain', 'magi'];
const SLOT_NAME = { year: '태어난 해', month: '태어난 달', day: '태어난 날', hour: '태어난 시간' } as const;
type Slot = keyof typeof SLOT_NAME;
const SLOTS = Object.keys(SLOT_NAME) as Slot[];

export function bondOf(relation?: string): M.Bond {
  if (relation === '부부') return 'married';
  if (relation?.startsWith('썸')) return 'start';
  if (relation?.startsWith('헤어진')) return 'past';
  if (relation?.startsWith('동업')) return 'work';
  return 'love';
}

interface Reader {
  /** 글에서 부르는 이름. 언제나 받침으로 끝난다 (○○님, 본인, 상대방) */
  name: string;
  gender: 'male' | 'female';
  /** 양력 태어난 해. 세는나이에만 쓴다 */
  birthYear: number;
  pillars: FourPillars;
  hourKnown: boolean;
  me: HeavenlyStem;
  element: FiveElement;
  counts: Record<FiveElement, number>;
  groups: Record<L.Group, number>;
  gods: TenGod[];
  need: YongshinResult;
  strength: L.Strength;
  talk: L.Talk;
  money: L.Money;
  wall: PowerType;
  wallSal: string | null;
  keyElement: FiveElement;
  decades: Array<{ startYear: number; endYear: number; startAge: number; stem: HeavenlyStem; branch: EarthlyBranch }>;
  sals: Map<string, string[]>;
  months: MonthKind[];
  outlooks: T.Outlook[];
  taekil: TaekilPerson;
}

type Words = Record<string, string | number>;
const fill = (text: string, words: Words): string => text.replace(/\{([A-Z_]+)\}/g, (all, key: string) => String(words[key] ?? all));
const calls = (name: string): string => (/^(상대방|나 \(본인\)|나|본인)$/.test(name.trim()) ? (name.trim() === '상대방' ? '상대방' : '본인') : `${name.trim()}님`);
const hasFinal = (word: string): boolean => (word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0;
const and = (word: string): string => `${word}${hasFinal(word) ? '과' : '와'}`;
const stemLabel = (s: HeavenlyStem): string => `${s}(${STEM_HANJA[s]})`;
const branchLabel = (b: EarthlyBranch): string => `${b}(${BRANCH_HANJA[b]})`;
const listed = (items: Array<string | number>): string => items.join(', ');
const p = (text: string): CoupleBlock => ({ kind: 'text', text });
const h = (text: string): CoupleBlock => ({ kind: 'head', text });
const pillarAt = (r: Reader, slot: Slot): Pillar | null => (slot === 'hour' && !r.hourKnown ? null : r.pillars[slot] ?? null);
const branchesOf = (r: Reader): EarthlyBranch[] => SLOTS.flatMap(s => pillarAt(r, s)?.branch ?? []);

const facts = new MabosalSessionEngine();
const luckYears = new AnnualMonthlyDailyEngine();

export type CouplePerson = PersonBirthInput & { isLeapMonth?: boolean };

/** 음력은 윤달까지 살펴 먼저 양력으로 바꾼다. 그 뒤로는 모두 양력만 쓴다 */
function toSolar(input: CouplePerson): PersonBirthInput {
  if (input.calendarType !== 'lunar') return input;
  const [y, m, d] = input.birthDate.split('-').map(Number);
  return { ...input, birthDate: convertLunarToSolar(y, m, d, input.isLeapMonth ?? false).dateString, calendarType: 'solar' };
}

function readPerson(input: PersonBirthInput, standard?: SajuStandard): Reader {
  const solar = input.birthDate;
  const time = input.birthTime || null;
  const session = facts.createSession({ birthDate: solar, ...(time ? { birthTime: time } : {}), gender: input.gender, region: '서울', depthMode: 'STANDARD', sajuStandard: standard } as never);
  const fact = session.data!.fact as unknown as YearSignsFact;
  const pillars = { ...fact.four_pillars, hour: time ? fact.four_pillars.hour : null } as unknown as FourPillars;
  const me = pillars.day.stem;
  const all = SLOTS.flatMap(s => (pillars[s] ? [{ slot: s, pillar: pillars[s] as Pillar }] : []));
  const counts: Record<FiveElement, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  const groups: Record<L.Group, number> = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
  const gods: TenGod[] = [];
  for (const { slot, pillar } of all) {
    counts[STEM_INFO[pillar.stem].element]++;
    counts[BRANCH_INFO[pillar.branch].element]++;
    gods.push(...(slot === 'day' ? [] : [stemGod(me, pillar.stem)]), branchGod(me, pillar.branch));
  }
  for (const god of gods) groups[GROUP_OF[god] as L.Group]++;

  const need = resolveYongshinFromPillars(pillars, standard);
  const weight = new StrengthEngine().calculate(pillars).totalStrengthScore;
  const over = readYearSigns(fact, COUPLE_YEAR).powers[0];
  const core = readCore(fact, over);
  const wall = readWall(fact, over);
  const [by, bm, bd] = solar.split('-').map(Number);
  const [bh, bi] = time ? time.split(':').map(Number) : [12, 0];
  const decades = new DaewoonEngine().calculateDaewoon({
    birthYear: by, birthMonth: bm, birthDay: bd, birthHour: bh, birthMinute: bi, gender: input.gender,
    yearStem: pillars.year.stem, monthStem: pillars.month.stem, monthBranch: pillars.month.branch, currentYear: COUPLE_YEAR,
  }).pillars;
  const natal: Array<[string, EarthlyBranch]> = all.map(({ slot, pillar }) => [slot, pillar.branch]);
  const [fixed, moving] = [gods.filter(g => g === '정재').length, gods.filter(g => g === '편재').length];

  return {
    name: calls(input.name), gender: input.gender, birthYear: by, pillars, hourKnown: Boolean(time), me, element: STEM_INFO[me].element, counts, groups, gods, need,
    strength: weight >= 53 ? 'strong' : weight >= 47 ? 'even' : 'weak',
    talk: groups.식상 === 0 ? 'quiet' : groups.식상 >= 3 ? 'rich' : 'even',
    money: groups.비겁 >= 3 && groups.재성 <= 1 ? 'share' : fixed && moving ? 'both' : fixed ? 'steady' : moving ? 'big' : 'none',
    wall: over,
    wallSal: wall?.sal && wall.at ? `${SLOT_NAME[wall.at as Slot]}|${WALL_SAL_NAME[wall.sal]}|${TWO_FACED.includes(wall.sal) ? 'two' : 'ma'}` : null,
    keyElement: core?.keyElement ?? need.yongshin,
    decades,
    sals: readNatalSals(pillars),
    months: classifyLuckMonths({ pillars, ...need, year: COUPLE_YEAR }).months.map(x => x.kind),
    outlooks: YEARS.map(year => { const { stem, branch } = luckYears.getAnnualLuck(year); return readLuck(need, stem, branch, natal).outlook; }),
    taekil: {
      gender: input.gender, dayStem: me, dayBranch: pillars.day.branch, otherBranches: all.filter(x => x.slot !== 'day').map(x => x.pillar.branch),
      yongshin: need.yongshin, heeshin: need.heeshin,
    },
  };
}

/** 두 사람의 열쇠를 표의 차례로 놓는다. 앞에 오는 쪽이 X다 */
function pairUp<K extends string>(order: readonly K[], a: Reader, b: Reader, ka: K, kb: K, join = '+'): { key: string; words: Words } {
  const swap = order.indexOf(ka) > order.indexOf(kb);
  const [x, y, kx, ky] = swap ? [b, a, kb, ka] : [a, b, ka, kb];
  return { key: `${kx}${join}${ky}`, words: { X: x.name, Y: y.name } };
}

/** 같은 성질이면 "두 사람은"으로 한 번만 말한다 */
function each<K>(a: Reader, b: Reader, of: (r: Reader) => K, say: (key: K) => string): string[] {
  const [ka, kb] = [of(a), of(b)];
  if (ka === kb) return [fill(say(ka), { P: '두 사람', Q: '서로' })];
  return [fill(say(ka), { P: a.name, Q: b.name }), fill(say(kb), { P: b.name, Q: a.name })];
}

/** 여덟 글자에 가장 많은 십성 */
const topGroup = (r: Reader): L.Group => GROUPS.reduce((x, y) => (r.groups[y] > r.groups[x] ? y : x));

const meetOf = (x: EarthlyBranch, y: EarthlyBranch): L.Meet => {
  const kinds = branchRelations(x, y);
  const has = (...k: RelationKind[]): boolean => k.some(one => kinds.includes(one));
  if (x === y) return 'same';
  if (has('육합')) return 'union';
  if (has('충')) return 'clash';
  if (has('삼합(반합)')) return 'triple';
  if (has('원진', '귀문')) return 'murmur';
  if (has('형', '파', '해')) return 'scrape';
  return has('방합(반합)') ? 'sameSeason' : 'calm';
};
const EASY: L.Meet[] = ['union', 'triple', 'sameSeason', 'same', 'calm'];
const relationNames = (kinds: RelationKind[]): string => kinds.map(k => k.replace('(반합)', '')).join(', ');

interface Pair { a: Reader; b: Reader; bond: M.Bond; old: GunghapAnalysisResult }
const open = (no: number, bond: M.Bond): CoupleBlock => p(O.CHAPTER_OPEN[no][bond]);

const SIDE: Record<string, string> = { help: '돕는 자리', hard: '부딪히는 자리', mixed: '돕기도 부딪히기도 하는 자리', plain: '담담한 자리' };

function me1({ a, b, bond, old }: Pair): CoupleChapter {
  const cell = (r: Reader, slot: Slot): string => { const x = pillarAt(r, slot); return x ? `${x.stem}${x.branch}(${STEM_HANJA[x.stem]}${BRANCH_HANJA[x.branch]})` : '모름'; };
  const needLine = (r: Reader, other: Reader, hard: boolean): string => {
    const n = other.counts[r.need.yongshin];
    return `${r.name}에게 가장 필요한 ${ELEMENT_NAME[r.need.yongshin]}의 기운을 ${other.name}이 ${n ? `${n}개 지녔습니다.` : `지니지 않았습니다.${hard ? ` 거기에 ${r.name}에게 이미 넘치는 기운이 더해집니다.` : ''}`}`;
  };
  const zodiac = branchRelations(a.pillars.year.branch, b.pillars.year.branch).find(k => M.ZODIAC_LINE[k]);
  const seatLine = (s: GunghapAnalysisResult['seats'][number]): string => {
    if (s.id === 'toMe') return needLine(a, b, s.side === 'hard');
    if (s.id === 'toPartner') return needLine(b, a, s.side === 'hard');
    return `${s.found.length ? `${s.found.join(', ')}. ` : ''}${s.id === 'zodiac' ? M.ZODIAC_LINE[zodiac ?? 'none'] : s.text}`;
  };
  return {
    title: '나와 너',
    blocks: [
      p(M.OPEN[bond]),
      { kind: 'table', head: ['자리', a.name, b.name], rows: SLOTS.map(s => [SLOT_NAME[s], cell(a, s), cell(b, s)]) },
      p('두 사람의 글자를 나란히 놓았습니다. 이 가운데 두 사람이 만나는 자리 다섯을 먼저 봅니다. 마음과 집과 둘레, 그리고 서로에게 주는 기운입니다. 여기서는 한 줄씩만 적고, 뒤에서 하나씩 깊이 풀겠습니다.'),
      { kind: 'rows', rows: old.seats.map(s => ({ label: `${s.id === 'seat' && bond === 'work' ? '가까이 앉는 자리' : s.title.replace(/\s*\(.*\)$/, '')} · ${SIDE[s.side]}`, text: seatLine(s) })) },
      p(M.VERDICT_CLOSE[old.verdict]),
    ],
    basis: `다섯 자리 가운데 돕는 자리 ${old.seats.filter(s => s.side === 'help').length}곳, 부딪히는 자리 ${old.seats.filter(s => s.side === 'hard').length}곳`,
  };
}

const sceneName = (a: Reader, b: Reader): string => `${and(SELF_NAME[a.me])} ${SELF_NAME[b.me]}`;

function scene2({ a, b, bond }: Pair): CoupleChapter {
  const { key, words } = pairUp(STEMS, a, b, a.me, b.me, '');
  const season = (r: Reader): (typeof SEASONS)[number] => SEASON_OF[r.pillars.month.branch];
  const s = pairUp(SEASONS, a, b, season(a), season(b));
  const kinds = stemRelations(a.me, b.me);
  const tie = kinds.includes('천간합') ? 'union' : kinds.includes('천간충') ? 'clash' : a.me === b.me ? 'same' : a.element === b.element ? 'kin'
    : ELEMENT_PRODUCES[a.element] === b.element || ELEMENT_PRODUCES[b.element] === a.element ? 'give' : 'rule';
  return {
    title: sceneName(a, b),
    blocks: [
      open(2, bond),
      ...each(a, b, r => r.me, stem => `{P}은 ${stemLabel(stem)}의 날에 태어났습니다. ${PERSON_TEXT[stem].nature}`).map(p),
      h('두 사람이 만든 풍경'), p(fill(M.SCENE[key], words)),
      h('가까워진 다음에 보이는 얼굴'), ...each(a, b, r => r.me, stem => M.UP_CLOSE[stem]).map(p),
      h('태어난 철'), p(fill(M.SEASON_PAIR[s.key], s.words)),
      p(fill(M.SCENE_CLOSE[tie], { ME_A: SELF_NAME[a.me], GWA_A: hasFinal(SELF_NAME[a.me]) ? '과' : '와', ME_B: SELF_NAME[b.me] })),
    ],
    basis: `태어난 날 윗글자 ${stemLabel(a.me)}, ${stemLabel(b.me)} / 태어난 달 아랫글자 ${branchLabel(a.pillars.month.branch)}, ${branchLabel(b.pillars.month.branch)}`,
  };
}

interface Signal { id: M.SignalId; words: Words }
function signalsOf({ a, b, bond }: Pair): Signal[] {
  const found: Signal[] = [];
  const both = { P: a.name, Q: b.name };
  const sides: Array<[Reader, Reader]> = [[a, b], [b, a]];
  const add = (id: M.SignalId, words: Words = both): void => { found.push({ id, words }); };
  const sided = (one: M.SignalId, two: M.SignalId | null, test: (from: Reader, to: Reader) => boolean): void => {
    const hit = sides.filter(([from, to]) => test(from, to));
    if (hit.length === 2 && two) add(two);
    else if (hit.length) add(one, { P: hit[0][0].name, Q: hit[0][1].name });
  };
  const seat = meetOf(a.pillars.day.branch, b.pillars.day.branch);
  if (stemRelations(a.me, b.me).includes('천간합')) add('stemUnion');
  if (seat === 'union') add('seatUnion');
  sided('noble', 'nobleBoth', (from, to) => branchesOf(to).some(x => NOBLE_BRANCHES[from.me].includes(x)));
  if (bond !== 'work') sided('spouse', 'spouseBoth', (from, to) => GROUP_OF[stemGod(from.me, to.me)] === (from.gender === 'male' ? '재성' : '관성'));
  if (seat === 'triple') add('seatTriple');
  if (seat === 'same') add('sameSeat');
  if (seat === 'clash') add('seatClash');
  if (!stemRelations(a.me, b.me).includes('천간합')) sided('sideUnion', null, (from, to) => SLOTS.some(s => s !== 'day' && pillarAt(to, s) && stemRelations(from.me, pillarAt(to, s)!.stem).includes('천간합')));
  if (['union', 'triple'].includes(meetOf(a.pillars.year.branch, b.pillars.year.branch))) add('zodiacJoin');
  if (a.element === b.element) add('sameElement');
  if (bond !== 'work') sided('charm', null, (_, to) => to.sals.has('do_hwa') || to.sals.has('hong_yeom'));
  return found.length ? found.slice(0, 4) : [{ id: 'slow', words: both }];
}

function pull3(pair: Pair): CoupleChapter {
  const { a, b, bond } = pair;
  const signals = signalsOf(pair);
  const level = signals[0].id === 'slow' ? 'slow' : signals.length >= 3 ? 'strong' : 'mild';
  return {
    title: '끌림과 낯섦',
    blocks: [
      open(3, bond),
      ...signals.flatMap(s => [h(M.SIGNAL[s.id].label), p(fill(M.SIGNAL[s.id].text, s.words))]),
      h('낯설게 느껴지는 까닭'),
      p('낯섦은 대개 처음 보인 얼굴과 나중에 본 얼굴이 달라서 생깁니다. 처음 보이는 얼굴은 태어난 달의 윗글자에 있습니다.'),
      ...each(a, b, r => GROUP_OF[stemGod(r.me, r.pillars.month.stem)], g => M.FIRST_FACE[g]).map(p),
      p(M.PULL_CLOSE[level]),
    ],
    basis: signals.map(s => M.SIGNAL[s.id].label).join(' / '),
  };
}

function give4({ a, b, bond }: Pair): CoupleChapter {
  const [ab, ba] = [stemGod(a.me, b.me), stemGod(b.me, a.me)];
  const say = (from: Reader, to: Reader, god: TenGod): CoupleBlock[] => {
    const group = GROUP_OF[god] as L.Group;
    const n = from.groups[group];
    return [p(fill(L.GIVE[god], { P: from.name, Q: to.name })), p(fill(L.GIVE_AMOUNT[group][n === 0 ? 'none' : n >= 3 ? 'many' : 'some'], { P: from.name, Q: to.name }))];
  };
  const amounts = (r: Reader): string => fill(L.GIVE_AMOUNT.비겁[r.groups.비겁 === 0 ? 'none' : r.groups.비겁 >= 3 ? 'many' : 'some'], { P: r.name });
  const level = (r: Reader): string => (r.groups.비겁 === 0 ? 'none' : r.groups.비겁 >= 3 ? 'many' : 'some');
  const equal = a.element === b.element;
  const giver = ELEMENT_PRODUCES[a.element] === b.element ? [a, b] : ELEMENT_PRODUCES[b.element] === a.element ? [b, a] : null;
  const ruler = GROUP_OF[ab] === '재성' ? [a, b] : [b, a];
  const [from, to] = giver ?? ruler;
  return {
    title: '주는 것과 받는 것',
    blocks: [
      open(4, bond),
      ...(equal
        ? [p(L.GIVE[ab]), ...(level(a) === level(b) ? [p(fill(amounts(a), {}).replace(a.name, '두 사람'))] : [p(amounts(a)), p(amounts(b))])]
        : [h(`${a.name}에게 ${b.name}은`), ...say(a, b, ab), h(`${b.name}에게 ${a.name}은`), ...say(b, a, ba)]),
      h('마음을 주는 법'),
      ...each(a, b, topGroup, g => L.GIVE_WAY[g]).map(p),
      p(L.GIVE_WAY_JOIN[topGroup(a) === topGroup(b) ? 'same' : 'differ']),
      p(fill(L.GIVE_CLOSE[equal ? 'equal' : giver ? 'flow' : 'rule'], { F: from.name, T: to.name })),
    ],
    basis: `${stemLabel(a.me)}에게 ${stemLabel(b.me)}은 ${ab}, ${stemLabel(b.me)}에게 ${stemLabel(a.me)}은 ${ba}`.replace(/\)은/g, ') 글자는'),
  };
}

const bucket = (n: number): 'many' | 'one' | 'none' => (n >= 2 ? 'many' : n === 1 ? 'one' : 'none');
const amount = (n: number): string => (n ? `${n}개` : '하나도 없이');

function fill5({ a, b, bond }: Pair): CoupleChapter {
  const [na, nb] = [a.need.yongshin, b.need.yongshin];
  const needLine = (r: Reader, other: Reader, turn: 0 | 1): string => {
    const n = other.counts[r.need.yongshin];
    const element = L.ELEMENT_LIFE[r.need.yongshin];
    const mine = r.counts[r.need.yongshin];
    return `${r.name}에게 가장 필요한 기운은 ${ELEMENT_NAME[r.need.yongshin]}, 곧 ${element.does}입니다. ${mine ? (turn ? `${mine}개를 지니고 태어났어도 더 들어올수록 편안해지는 기운입니다. ` : `제 사주에도 ${mine}개 있지만, 전체의 치우침을 고르기에는 더 있어야 합니다. `) : ''}${fill(L.NEED_HAVE[bucket(n)][turn], { P: r.name, Q: other.name, N: n })}`;
  };
  const total = (e: FiveElement): number => a.counts[e] + b.counts[e];
  const only = (x: Reader, y: Reader): FiveElement[] => ELEMENTS.filter(e => x.counts[e] === 0 && y.counts[e] > 0 && x.need.yongshin !== e);
  const covers = [[a, b], [b, a]].flatMap(([x, y]) => only(x, y).slice(0, 1).map(e =>
    `${x.name}에게 없는 ${ELEMENT_NAME[e]}의 기운이 ${y.name}에게는 ${y.counts[e]}개 있습니다. ${L.ELEMENT_LIFE[e].does}입니다.`));
  const missing = ELEMENTS.filter(e => total(e) === 0);
  const thin = ELEMENTS.filter(e => total(e) === Math.min(...ELEMENTS.map(total)))[0];
  const thick = ELEMENTS.reduce((x, y) => (total(y) > total(x) ? y : x));
  const gift = (r: Reader, other: Reader): number => other.counts[r.need.yongshin];
  const mode = gift(a, b) >= 2 && gift(b, a) >= 2 ? 'both' : Math.abs(gift(a, b) - gift(b, a)) >= 1 && Math.max(gift(a, b), gift(b, a)) >= 2 ? 'oneway' : 'alike';
  const giver = gift(a, b) > gift(b, a) ? b : a;
  return {
    title: '있는 것과 없는 것',
    blocks: [
      open(5, bond),
      { kind: 'table', head: ['기운', a.name, b.name, '하는 일'], rows: ELEMENTS.map(e => [ELEMENT_NAME[e], String(a.counts[e]), String(b.counts[e]), L.ELEMENT_LIFE[e].does]) },
      h('서로에게 필요한 것'),
      ...(na === nb
        ? [p(fill(O.NEED_SAME[total(na) >= 4 ? 'enough' : 'little'], { E: ELEMENT_NAME[na], A: a.name, B: b.name, NA: amount(a.counts[na]), NB: amount(b.counts[nb]) }).replace(/하나도 없이 있/g, '하나도 없'))]
        : [p(needLine(a, b, 0)), p(needLine(b, a, 1))]),
      h('둘을 합치면'),
      ...(covers.length ? [p(covers.join(' '))] : []),
      p(missing.length
        ? `두 사람의 글자를 모두 모아도 ${missing.map(e => ELEMENT_NAME[e]).join(', ')}의 기운은 보이지 않습니다. ${missing.map(e => L.ELEMENT_LIFE[e].does).join(', ')}이 둘 사이에 저절로 생기지 않는다는 뜻입니다. ${L.ELEMENT_LIFE[missing[0]].fill}.`
        : `두 사람의 글자를 모으면 다섯 기운이 모두 있습니다. 혼자서는 비던 자리가 둘이서는 비지 않습니다. 그 가운데 가장 엷은 것은 ${ELEMENT_NAME[thin]}입니다. ${L.ELEMENT_LIFE[thin].fill}.`),
      p(`가장 두터운 것은 ${ELEMENT_NAME[thick]}이고, 둘을 합쳐 ${total(thick)}개입니다. 둘이 함께 있을 때 이 기운이 더 커집니다. ${L.ELEMENT_LIFE[thick].over}.`),
      p(fill(L.FILL_CLOSE[mode], { A: a.name, B: b.name, G: giver.name, R: giver === a ? b.name : a.name })),
    ],
    basis: `필요한 기운(용신)은 ${a.name} ${ELEMENT_NAME[na]}, ${b.name} ${ELEMENT_NAME[nb]}`,
  };
}

function talk6({ a, b, bond }: Pair): CoupleChapter {
  const { key, words } = pairUp(TALKS, a, b, a.talk, b.talk);
  const phrase = (who: string, stem: HeavenlyStem): CoupleBlock[] => [
    h(`${who}의 이 말은 이런 뜻입니다`),
    { kind: 'rows', rows: [{ label: '하는 말', text: `“${L.PHRASE[stem].says}”` }, { label: '속뜻', text: L.PHRASE[stem].means }, { label: '이렇게 답해 보세요', text: `“${L.PHRASE[stem].reply}”` }] },
  ];
  const say = (who: string, element: FiveElement): CoupleBlock[] => {
    const t = O.HOW_TO_SAY[element];
    return [h(`${who}에게 들리는 말`), { kind: 'rows', rows: [['부탁할 때', t.ask], ['서운할 때', t.hurt], ['고마울 때', t.thank]].map(([label, text]) => ({ label, text: fill(text, { P: who }) })) }];
  };
  return {
    title: '말과 침묵',
    blocks: [
      open(6, bond),
      ...each(a, b, r => r.talk, k => L.TALK[k]).map(p),
      h('둘이 마주 앉으면'), p(fill(L.TALK_PAIR[key], words)),
      ...(a.me === b.me ? phrase('두 사람', a.me) : [...phrase(a.name, a.me), ...phrase(b.name, b.me)]),
      ...(a.element === b.element ? say('두 사람', a.element) : [...say(a.name, a.element), ...say(b.name, b.element)]),
      p(L.TALK_CLOSE[a.talk === b.talk ? a.talk : 'mixed']),
    ],
    basis: `말하는 기운(식상)은 ${a.name} ${a.groups.식상}개, ${b.name} ${b.groups.식상}개`,
  };
}

const seatGroup = (r: Reader): L.Group => GROUP_OF[branchGod(r.me, r.pillars.day.branch)] as L.Group;
const monthGroup = (r: Reader): L.Group => GROUP_OF[branchGod(r.me, r.pillars.month.branch)] as L.Group;
const taskRows = (a: Reader, b: Reader, of: (r: Reader) => L.Group, table: Record<L.Group, { take: string; share: string }>, labels: [string, string]): CoupleBlock => ({
  kind: 'rows',
  rows: (of(a) === of(b) ? [{ who: '두 사람 모두', g: of(a) }] : [a, b].map(r => ({ who: r.name, g: of(r) })))
    .flatMap(({ who, g }) => [{ label: `${who}, ${labels[0]}`, text: table[g].take }, { label: `${who}, ${labels[1]}`, text: table[g].share }]),
});

function home7({ a, b, bond }: Pair): CoupleChapter {
  const work = bond === 'work';
  const seat = meetOf(a.pillars.day.branch, b.pillars.day.branch);
  const outside = meetOf(a.pillars.month.branch, b.pillars.month.branch);
  return {
    title: work ? '자리와 바깥' : '집과 바깥',
    blocks: [
      open(7, bond),
      ...each(a, b, seatGroup, g => (work ? L.DESK : L.HOME)[g]).map(p),
      h(work ? '가까이 앉으면' : bond === 'married' ? '한 지붕 아래에서' : '가까이 있을 때'), p(L.SEAT_MEET[seat]),
      ...(bond !== 'married' && bond !== 'love' ? [] : [taskRows(a, b, seatGroup, O.HOME_TASK, ['맡으면 좋은 일', '나누면 좋은 일'])]),
      h('쉬는 법'), p([...each(a, b, r => r.pillars.day.branch, x => L.REST[x]), L.REST_JOIN[work ? 'work' : seat === 'same' ? 'same' : 'differ']].join(' ')),
      h('바깥에서의 걸음'), p(L.OUTSIDE_MEET[outside]),
      p(L.HOME_CLOSE[bond][EASY.includes(seat) ? 'ease' : 'work']),
    ],
    basis: `태어난 날 아랫글자 ${branchLabel(a.pillars.day.branch)}, ${branchLabel(b.pillars.day.branch)} / 태어난 달 아랫글자 ${branchLabel(a.pillars.month.branch)}, ${branchLabel(b.pillars.month.branch)}`,
  };
}

function money8({ a, b, bond }: Pair): CoupleChapter {
  const { key, words } = pairUp(MONEYS, a, b, a.money, b.money);
  return {
    title: bond === 'work' ? '돈과 몫' : '돈과 살림',
    blocks: [
      open(8, bond),
      ...each(a, b, r => r.money, k => L.MONEY[k]).map(p),
      h('둘의 돈이 만나면'), p(fill(L.MONEY_PAIR[key], words)),
      h('미리 정해 둘 세 가지'), { kind: 'rows', rows: O.MONEY_RULE[bond].map(([label, text]) => ({ label, text })) },
      p(L.MONEY_CLOSE[bond === 'work' ? 'work' : a.money === b.money ? 'same' : 'differ']),
    ],
    basis: `재물을 뜻하는 글자(재성)는 ${a.name} ${a.groups.재성}개, ${b.name} ${b.groups.재성}개 / 나누는 글자(비겁)는 ${a.groups.비겁}개, ${b.groups.비겁}개`,
  };
}

function role9({ a, b, bond }: Pair): CoupleChapter {
  const role = pairUp(GROUPS, a, b, monthGroup(a), monthGroup(b));
  const lead = pairUp(STRENGTHS, a, b, a.strength, b.strength);
  return {
    title: '앞과 뒤',
    blocks: [
      open(9, bond),
      ...each(a, b, monthGroup, g => L.ROLE[g]).map(p),
      h('둘이 한 가지 일을 할 때'), p(fill(L.ROLE_PAIR[role.key], role.words)),
      taskRows(a, b, monthGroup, O.ROLE_TASK, ['맡으면 좋은 일', '덜어 주면 좋은 일']),
      h('누가 앞에 설까'), p(fill(L.LEAD[lead.key], lead.words)),
      p(L.ROLE_CLOSE[monthGroup(a) === monthGroup(b) ? 'same' : 'differ']),
    ],
    basis: `태어난 달 아랫글자의 십성은 ${a.name} ${branchGod(a.me, a.pillars.month.branch)}, ${b.name} ${branchGod(b.me, b.pillars.month.branch)}`,
  };
}

/** 관계를 부르는 차례대로 적는다. 예: 충은 '자오' */
const ordered = (kind: RelationKind, x: string, y: string): string => PAIR_ORDER[kind]?.find(o => o === x + y || o === y + x) ?? x + y;

/** 태어난 날과 띠에서 실제로 부딪히는 것 */
function clashesOf(a: Reader, b: Reader): Array<{ kind: RelationKind; at: string[] }> {
  const found = new Map<RelationKind, string[]>();
  const note = (kind: RelationKind, at: string): void => { found.set(kind, [...(found.get(kind) ?? []), at]); };
  for (const k of stemRelations(a.me, b.me)) if (T.CLASHING[k]) note(k, `태어난 날 ${a.me}${b.me}`);
  for (const k of branchRelations(a.pillars.day.branch, b.pillars.day.branch)) if (T.CLASHING[k]) note(k, `태어난 날 ${ordered(k, a.pillars.day.branch, b.pillars.day.branch)}`);
  for (const k of branchRelations(a.pillars.year.branch, b.pillars.year.branch)) if (k === '충' || k === '원진') note(k, `띠 ${ordered(k, a.pillars.year.branch, b.pillars.year.branch)}`);
  return [...found].map(([kind, at]) => ({ kind, at }));
}

function fight10({ a, b, bond }: Pair): CoupleChapter {
  const { key, words } = pairUp(ELEMENTS, a, b, a.element, b.element);
  const clashes = clashesOf(a, b);
  const ranks = STRENGTHS.indexOf(a.strength) - STRENGTHS.indexOf(b.strength);
  const byTalk = a.groups.식상 - b.groups.식상;
  const leads = byTalk ? byTalk > 0 : ranks < 0;
  const first = fill(T.FIRST_WORD[byTalk ? 'talk' : ranks ? 'strength' : 'even'], { X: leads ? a.name : b.name, Y: leads ? b.name : a.name });
  const lateScene = (who: Reader, other: Reader): string => [
    fill(T.LATE_SET[bond === 'work' ? 'work' : 'love'], { LATE: who.name }),
    fill(T.WAITED[other.element], { P: other.name }), fill(T.CAME_LATE[who.element], { P: who.name }),
  ].join(' ');
  const late = a.element === b.element ? [lateScene(a, b)] : [lateScene(a, b), lateScene(b, a).replace('해 보겠습니다', '바꾸어 보겠습니다')];
  return {
    title: '다툼과 화해',
    blocks: [
      open(10, bond),
      ...each(a, b, r => r.element, e => T.ANGER[e].how).map(p),
      h(bond === 'work' ? '일이 늦은 날' : '약속에 늦은 날'), ...late.map(p),
      h('이 다툼은 이렇게 흘러갑니다'), p(fill(T.FIGHT[key], words)),
      ...(clashes.length
        ? [h('실제로 부딪히는 글자'), { kind: 'rows' as const, rows: clashes.map(c => ({ label: `${T.CLASHING[c.kind]!.name} (${c.at.join(', ')})`, text: `${T.CLASHING[c.kind]!.how} ${T.CLASHING[c.kind]!.fix}` })) }]
        : [p(T.NO_CLASHING)]),
      p(T.FIGHT_TURN[clashes.length ? 'clash' : 'calm']),
      h('다툰 날 밤의 차례'), { kind: 'rows', rows: [
        { label: '먼저 가라앉히기', text: each(a, b, r => r.element, e => T.COOL[e]).join(' ') },
        { label: '말 꺼내기', text: first },
        { label: '다음 날 아침', text: T.NEXT_MORNING },
      ] },
      h('하지 않는 편이 좋은 말'), ...each(a, b, r => r.me, stem => T.SCAR[stem]).map(p),
      h('통하는 사과'), ...each(a, b, r => r.element, e => T.ANGER[e].sorry).map(p),
      p(T.FIGHT_CLOSE),
    ],
    basis: clashes.length ? clashes.map(c => `${c.at.join(', ')} ${c.kind}`).join(' / ') : '태어난 날과 띠에 부딪히는 글자 없음',
  };
}

function wall11({ a, b, bond }: Pair): CoupleChapter {
  const { key, words } = pairUp(POWERS, a, b, a.wall, b.wall);
  const joint = pairUp(GROUPS, a, b, topGroup(a), topGroup(b));
  const sal = (r: Reader): string[] => {
    if (!r.wallSal) return [];
    const [at, name, kind] = r.wallSal.split('|');
    return [`${r.name}은 ${at}에 이 벽을 닮은 글자, ${name}을 지녔습니다. ${kind === 'ma' ? '옛사람들은 까닭 모르게 일이 막힐 때 마가 끼었다고 했습니다. 이름을 알면 마는 힘이 줄어듭니다.' : '막을 때는 세고, 길을 들이면 누구보다 큰 힘이 되는 글자입니다.'}`];
  };
  const sals = [...sal(a), ...sal(b)];
  const second = sals.length === 2 && a.wallSal?.split('|')[2] === b.wallSal?.split('|')[2] ? `${b.name}은 ${b.wallSal!.split('|')[0]}에 ${b.wallSal!.split('|')[1]}이 있습니다. 같은 뜻으로 읽으면 됩니다.` : sals[1];
  const have = (r: Reader, other: Reader): number => other.counts[r.keyElement];
  const keyText = (r: Reader, other: Reader, turn: 0 | 1): CoupleBlock => p(fill(T.WALL_KEY[bucket(have(r, other))][turn], { P: r.name, Q: other.name, E: ELEMENT_NAME[r.keyElement], N: have(r, other) }));
  const [forA, forB] = [have(a, b) > 0, have(b, a) > 0];
  const turn = forA && forB ? 'both' : forA || forB ? 'one' : 'none';
  return {
    title: '벽과 벽',
    blocks: [
      open(11, bond),
      ...each(a, b, r => r.wall, w => T.WALL[w]).map(p),
      ...[sals[0], second].filter(Boolean).map(p),
      h('두 벽이 마주 서면'), p(fill(T.WALL_PAIR[key], words)),
      h('열쇠는 어디에 있는가'),
      p(fill(T.WALL_TURN[turn], { A: a.name, B: b.name, R: forA ? a.name : b.name, G: forA ? b.name : a.name })),
      keyText(a, b, 0), keyText(b, a, 1),
      h('둘이 모이면 생기는 힘'), p(fill(T.JOINT_POWER[joint.key], joint.words)),
      p(T.WALL_CLOSE),
    ],
    basis: `가장 넘치는 힘과 그것을 푸는 기운: ${a.name} ${ELEMENT_NAME[a.keyElement]}, ${b.name} ${ELEMENT_NAME[b.keyElement]}`,
  };
}

const careGroup = (r: Reader): L.Group => {
  const hour = pillarAt(r, 'hour');
  return hour ? GROUP_OF[branchGod(r.me, hour.branch)] as L.Group : topGroup(r);
};

function around12({ a, b, bond }: Pair): CoupleChapter {
  const side = bond === 'work' ? 'work' : 'love';
  const [ya, yb] = [a.pillars.year.branch, b.pillars.year.branch];
  return {
    title: '우리와 곁',
    blocks: [
      open(12, bond),
      p(T.AROUND_MEET[meetOf(ya, yb)][side]),
      h('자란 집에서 몸에 밴 것'),
      ...each(a, b, r => GROUP_OF[stemGod(r.me, r.pillars.year.stem)] as L.Group, g => L.GREW[g]).map(p),
      h(bond === 'work' ? '후배와 손님 앞에서' : '돌볼 사람 앞에서'),
      ...each(a, b, careGroup, g => T.CARE[g][side]).map(p),
      p(T.CARE_JOIN[bond][careGroup(a) === careGroup(b) ? 'same' : 'differ']),
      h('둘레의 말'), p(T.AROUND_RULE[bond]),
      p(T.AROUND_CLOSE[side]),
    ],
    basis: `띠 ${branchLabel(ya)}, ${branchLabel(yb)}${[a, b].filter(r => !r.hourKnown).map(r => ` / ${r.name}은 태어난 시간을 몰라 가장 많은 힘으로 보았습니다`).join('')}`,
  };
}

/** 같은 모양이 되풀이되면 다음 문장을 꺼낸다 */
function takeTurns(texts: Record<string, string[]>): (key: string, words: Words) => string {
  const used = new Map<string, number>();
  return (key, words) => {
    const n = used.get(key) ?? 0;
    used.set(key, n + 1);
    return fill(texts[key][n % texts[key].length], words);
  };
}

function years13({ a, b, bond }: Pair): CoupleChapter {
  const say = takeTurns(T.YEAR_PAIR);
  const pairs = YEARS.map((year, i) => ({ year, ...pairUp(OUTLOOKS, a, b, a.outlooks[i], b.outlooks[i]), i }));
  const at = (...keys: string[]): string => listed(pairs.filter(x => keys.includes(x.key)).map(x => `${x.year}년`));
  const [together, low] = [at('good+good'), at('caution+caution')];
  const covers = pairs.filter(x => x.key === 'good+caution');
  const carry = [a, b].flatMap(r => { const ys = covers.filter(x => x.words.X === r.name); return ys.length ? [fill(T.CARRY, { P: r.name, YEARS: listed(ys.map(x => `${x.year}년`)) })] : []; }).join(' ');
  const last = YEARS[YEARS.length - 1];
  const then = (r: Reader): L.Group => GROUP_OF[branchGod(r.me, (r.decades.filter(d => d.startYear <= last).at(-1) ?? r.decades[0]).branch)] as L.Group;
  const used = new Map<L.Group, string>();
  const decade = (r: Reader): CoupleBlock[] => {
    const now = r.decades.filter(d => d.startYear <= COUPLE_YEAR).at(-1);
    const next = r.decades.find(d => d.startYear > COUPLE_YEAR);
    const tell = (d: Reader['decades'][number]): string => {
      const g = GROUP_OF[branchGod(r.me, d.branch)] as L.Group;
      const owner = used.get(g);
      if (owner === r.name) return r === a ? '얼굴이 바뀌지 않으니, 지금 쌓은 것을 그대로 들고 건너가는 열 해입니다.' : '하던 이야기가 이어지는 열 해라, 크게 방향을 틀 일이 적습니다.';
      used.set(g, r.name);
      if (owner) return `${owner}에게 적은 ${g}의 열 해와 같은 얼굴입니다.`;
      return T.DECADE[g];
    };
    const name = (d: Reader['decades'][number]): string => `${d.stem}${d.branch}(${STEM_HANJA[d.stem]}${BRANCH_HANJA[d.branch]})`;
    return [
      ...(now ? [p(`${r.name}은 지금 ${name(now)}의 열 해를 지나고 있습니다. ${tell(now)}`)] : []),
      ...(next ? [p(`${now ? '' : `${r.name}은 `}${next.startYear}년부터는 ${name(next)}의 열 해로 넘어갑니다. ${tell(next)}`)] : []),
    ];
  };
  const nowGroup = (r: Reader): string => { const d = r.decades.filter(x => x.startYear <= COUPLE_YEAR).at(-1); return d ? GROUP_OF[branchGod(r.me, d.branch)] : ''; };
  return {
    title: '열 해와 열 해',
    blocks: [
      open(13, bond),
      h('두 사람이 지나는 큰 흐름'), ...decade(a), ...decade(b),
      h('해마다 겹쳐 보기'),
      { kind: 'table', head: ['해', a.name, b.name, '둘이 함께'], rows: pairs.map(x => {
        const { stem, branch } = luckYears.getAnnualLuck(x.year);
        return [`${x.year} ${stem}${branch}(${STEM_HANJA[stem]}${BRANCH_HANJA[branch]})`, T.OUTLOOK_WORD[a.outlooks[x.i]], T.OUTLOOK_WORD[b.outlooks[x.i]], say(x.key, x.words)];
      }) },
      p(together ? fill(T.YEAR_SUM.together, { YEARS: together }) : T.YEAR_SUM.togetherNone),
      ...(covers.length ? [p(fill(T.YEAR_SUM.cover, { N: covers.length, CARRY: carry }))] : []),
      p(low ? fill(T.YEAR_SUM.low, { YEARS: low }) : T.YEAR_SUM.lowNone),
      h('열 해 뒤의 두 사람'),
      p(`${last}년이면 ${a.name}은 ${last - a.birthYear + 1}세, ${b.name}은 ${last - b.birthYear + 1}세입니다. ${each(a, b, then, g => T.FUTURE[g]).join(' ')} ${T.FUTURE_CLOSE[bond]}`),
      p(T.DECADE_CLOSE[nowGroup(a) === nowGroup(b) ? 'same' : 'differ']),
    ],
    basis: '해마다 들어오는 두 글자가 저마다의 사주에 도움이 되는지를 보았습니다. 해는 입춘에 바뀝니다',
  };
}

interface CoupleMonth { period: string; key: T.MonthKey; words: Words; days: string[]; kinds: [MonthKind, MonthKind] }
function monthsOf(a: Reader, b: Reader): CoupleMonth[] {
  const days = pickCoupleDays(COUPLE_YEAR, a.taekil, b.taekil);
  return a.months.map((kind, i) => {
    const { key, words } = pairUp(MONTH_KINDS, a, b, kind, b.months[i]);
    return { period: getSolarPeriodLabel(COUPLE_YEAR, i + 1).replace(/^양력 /, ''), key: key as T.MonthKey, words, days: (days[i]?.days ?? []).map(d => d.label), kinds: [kind, b.months[i]] };
  });
}
const KEY_ORDER: T.MonthKey[] = ['lucky+lucky', 'lucky+plain', 'plain+plain'];
const rankOf = (m: CoupleMonth): number => (KEY_ORDER.indexOf(m.key) + KEY_ORDER.length + 1) % (KEY_ORDER.length + 1);
/** 봄·여름·가을·겨울마다 둘에게 가장 좋은 달의 첫 좋은 날. 한 날만 꼽으면 늦게 산 사람에게는 지난 날이 된다 */
function seasonDays(months: CoupleMonth[]): string[] {
  return [0, 3, 6, 9].flatMap(from => {
    const open = months.slice(from, from + 3).filter(m => m.days.length);
    const best = open.sort((x, y) => rankOf(x) - rankOf(y))[0];
    return best ? [best.days[0]] : [];
  });
}

function dates14({ a, b, bond }: Pair): CoupleChapter {
  const say = takeTurns(T.MONTH_PAIR);
  const months = monthsOf(a, b);
  return {
    title: '달과 날',
    blocks: [
      open(14, bond),
      { kind: 'table', head: ['기간', a.name, b.name, '둘이 함께', '함께 좋은 날'], rows: months.map(m => [m.period, T.MONTH_WORD[m.kinds[0]], T.MONTH_WORD[m.kinds[1]], say(m.key, m.words), m.days.length ? m.days.join(', ') : '따로 없음']) },
      p(`함께 좋은 날은 두 사람 모두에게 피할 것이 없고 만남의 기운이 드는 날로 골랐습니다. ${T.DAY_USE[bond]}`),
      p(bond === 'past' ? T.DATE_CLOSE_PAST : T.DATE_CLOSE),
    ],
    basis: `${COUPLE_YEAR}년 입춘부터 열두 절기달 / 두 사람 모두에게 부딪히는 날은 뺐습니다`,
  };
}

function promise15({ a, b, bond, old }: Pair): CoupleChapter {
  const talk = pairUp(TALKS, a, b, a.talk, b.talk);
  const days = seasonDays(monthsOf(a, b));
  const lines = [
    fill(T.PROMISE_TALK[talk.key], talk.words),
    T.PROMISE_MONEY[bond],
    fill(T.PROMISE_FIGHT[b.element], { P: b.name, Q: a.name }),
    fill(T.PROMISE_WALL[a.wall], { P: a.name, Q: b.name }),
    days.length ? fill(T.PROMISE_DAY[bond], { DATE: days.join(', ') }) : '한 달에 하루는 둘의 날로 비워 둡니다.',
  ];
  const words = a.me === b.me
    ? [{ label: '서로에게', text: `“${PERSON_TEXT[a.me].hear}”` }]
    : [{ label: `${b.name}이 ${a.name}에게`, text: `“${PERSON_TEXT[a.me].hear}”` }, { label: `${a.name}이 ${b.name}에게`, text: `“${PERSON_TEXT[b.me].hear}”` }];
  const [na, nb] = [a.need.yongshin, b.need.yongshin];
  const side = bond === 'work' ? 'work' : 'love';
  const ask = (who: string, lines: string[]): Array<{ label: string; text: string }> => lines.map(text => ({ label: `${who}에게 물어볼 것`, text: `${text}.` }));
  const all = (r: Reader): string[] => [T.TOPIC_WALL[r.wall], T.TOPIC_MONEY[r.money], T.TOPIC_HOME[seatGroup(r)][side]];
  const [ta, tb] = [all(a), all(b)];
  const topics = [...ask('서로', ta.filter(t => tb.includes(t))), ...ask(a.name, ta.filter(t => !tb.includes(t))), ...ask(b.name, tb.filter(t => !ta.includes(t)))];
  return {
    title: '약속과 첫걸음',
    blocks: [
      p(T.PROMISE_OPEN[bond]),
      { kind: 'rows', rows: lines.map((text, i) => ({ label: `약속 ${i + 1}`, text })) },
      h('건네면 좋은 말'), { kind: 'rows', rows: words },
      h('함께하면 좋은 일'),
      p(na === nb ? `두 사람에게 똑같이 좋은 것은 ${TOGETHER_TEXT[na]}입니다.` : `${a.name}을 위해서는 ${TOGETHER_TEXT[na]}, ${b.name}을 위해서는 ${TOGETHER_TEXT[nb]}이 좋습니다. 한 번씩 번갈아 고르세요.`),
      h('마주 앉아 나눌 이야기'), { kind: 'rows', rows: topics },
      h('오늘의 첫걸음'), p(T.FIRST_STEP[bond]),
      p(fill(T.LAST[old.verdict], { SCENE: sceneName(a, b) })),
      p(T.LAST_QUESTION[bond]),
    ],
    basis: '6장, 8장, 10장, 11장, 14장에서 한 줄씩 옮겼습니다',
  };
}

function appendixOf({ a, b }: Pair): CoupleChapter {
  const rows = SLOTS.flatMap(s => {
    const [x, y] = [pillarAt(a, s), pillarAt(b, s)];
    if (!x || !y) return [];
    const stems = stemRelations(x.stem, y.stem);
    const branches = branchRelations(x.branch, y.branch);
    return [
      [`${SLOT_NAME[s]} 윗글자`, stemLabel(x.stem), stemLabel(y.stem), relationNames(stems) || (x.stem === y.stem ? '같은 글자' : '걸리는 것 없음')],
      [`${SLOT_NAME[s]} 아랫글자`, branchLabel(x.branch), branchLabel(y.branch), relationNames(branches) || (x.branch === y.branch ? '같은 글자' : '걸리는 것 없음')],
    ];
  });
  return {
    title: '붙임. 글자의 만남과 낱말 풀이',
    blocks: [
      p('이 글이 어느 글자에서 나왔는지 직접 확인하실 수 있도록 같은 자리의 글자끼리 만나는 모양을 모두 적었습니다.'),
      { kind: 'table', head: ['자리', a.name, b.name, '만나는 모양'], rows },
      { kind: 'rows', rows: T.GLOSSARY.map(([label, text]) => ({ label, text })) },
    ],
    basis: [a, b].some(r => !r.hourKnown) ? '태어난 시간을 모르는 자리는 비워 두었습니다' : '',
  };
}

function glanceOf(pair: Pair): CoupleBook['glance'] {
  const { a, b, old } = pair;
  const clashes = clashesOf(a, b);
  const signals = signalsOf(pair);
  const months = monthsOf(a, b);
  const need = (r: Reader, other: Reader): string => `${r.name}에게 필요한 ${ELEMENT_NAME[r.need.yongshin]}의 기운이 ${other.name}에게 ${other.counts[r.need.yongshin] ? `${other.counts[r.need.yongshin]}개 있습니다` : '없습니다'}.`;
  const good = YEARS.filter((_, i) => a.outlooks[i] === 'good' && b.outlooks[i] === 'good');
  const days = seasonDays(months);
  const talk = pairUp(TALKS, a, b, a.talk, b.talk);
  return [
    { label: '어떤 사이인가', text: `${sceneName(a, b)}. ${M.VERDICT_NAME[old.verdict]}` },
    { label: '무엇이 끌었는가', text: `${signals.map(s => M.SIGNAL[s.id].label).join(', ')}.` },
    { label: '무엇을 채우는가', text: `${need(a, b)} ${need(b, a)}` },
    { label: '어디를 조심하는가', text: clashes.length ? `${T.CLASHING[clashes[0].kind]!.name}. ${T.CLASHING[clashes[0].kind]!.fix}` : `부딪히는 글자는 없습니다. ${fill(T.PROMISE_TALK[talk.key], talk.words)}` },
    { label: '언제가 좋은가', text: `${good.length ? `해로는 ${listed(good.map(y => `${y}년`))}, ` : ''}${days.length ? `날로는 ${days.join(', ')}입니다.` : '날은 달마다 적은 것을 보세요.'}` },
  ];
}

/** 두 사람의 글. 앞에 놓은 사람이 산 사람이다 */
export function buildCoupleBook(first: CouplePerson, second: CouplePerson, relation?: string, standard?: SajuStandard): CoupleBook {
  const [personA, personB] = [toSolar(first), toSolar(second)];
  const [a, b] = [readPerson(personA, standard), readPerson(personB, standard)];
  if (a.name === b.name) b.name = `상대 ${b.name}`;
  const pair: Pair = { a, b, bond: bondOf(relation), old: gunghapEngine.calculate(personA, personB, `${COUPLE_YEAR}-02-04`, standard) };
  return {
    title: '두 사람의 궁합',
    subtitle: `${and(a.name)} ${b.name}의 여덟 글자를 나란히 놓고, 만나는 자리마다 하나씩 풀었습니다.`,
    glance: glanceOf(pair),
    chapters: [me1, scene2, pull3, give4, fill5, talk6, home7, money8, role9, fight10, wall11, around12, years13, dates14, promise15].map(write => write(pair)),
    appendix: appendixOf(pair),
  };
}
