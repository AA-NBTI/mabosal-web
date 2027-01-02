/**
 * 평생 총운: 기승전결 네 장, 붙임, 열 해마다의 운, 사주 원장 (대본: docs/stories/chongun-sky.md)
 * - 기: 타고난 모순을 묻는다 → 승: 막는 것을 몰아 보여 준다 → 전: 알고 보니 → 결: 장점을 키우고 물음에 답한다
 * - 벽과 마는 무료 글과 같은 것(readWall)을 말한다. 넷째 기준까지 산 글은 readMa가 고른 마를 말한다. 신년운과 달리 특정한 해의 일은 말하지 않는다
 * - 힘이 떨어지는 대운은 떨어진다고 말하지 않고, 그때 할 일을 말한다 (docs/saju-standard.md)
 */

import { BRANCH_INFO, STEM_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FiveElement, FourPillars, HeavenlyStem } from '../../../core/types.js';
import type { DaewoonWarehouseRecord } from '../../../modules/life-analysis/life-analysis-warehouse.js';
import { ELEMENT_CONTROLS, ELEMENT_PRODUCES, TenGodsEngine } from '../../../modules/saju-core/ten-gods.js';
import { SINSAL_DEFINITIONS } from '../../../modules/sinsal/sinsal-db.js';
import { readCore, readCoreTurn, readWall, readYearSigns, readTreasures, type PowerType, type YearSignsFact } from '../../../modules/year-signs/index.js';
import { ELEMENT_WORD } from '../month-flow/self-intro.js';
import { BORN_SEASON, fillPlaces, readMa, WALL_SAL_TEXT, WALL_TEXT } from '../main-story/index.js';
import { buildIncomingLedger, buildNatalLedger, incomingRelations, natalRelations, HARD_KINDS, NOBLE_BRANCHES, POSITION_NAME, type LedgerRow, type LedgerSection, type RelationKind } from '../../../modules/saju-ledger/index.js';
import { openingOf, SEASON_OF } from './openings.js';
import { CORE_OVER, coreLine } from '../../../modules/year-signs/core-line.js';
import { pickJosa } from '../text/josa.js';
import { withNatalHanja } from '../text/natal-hanja.js';
import type { YearStoryInput } from '../year-story/index.js';
import { needWhy, POWER_ORDER, POWER_PAIR, PRESSED_BY, STEM_TEXT, TREASURE_TEXT } from '../year-story/texts-2027.js';
import {
  BODY_CORE, FAMILY_CORE, GIFT_TEN, GROUND_TEN, HARD_AGAIN, INSIDE, JOIN_TURN, KEY_HOW, KEY_ROLE, KEY_TURN, keyText, LEFT_TEN, LOVE_CORE, OVER_TURN, SKY_TEN,
  WORK_KEY, WORK_OVER,
} from './core-texts.js';
import {
  DECADE_BEST, DECADE_GROUND, DECADE_NOW, DECADE_SKY, JOB_LIFE, LOVE_POWER, MA_FACE, MONEY_COUNT, MONEY_HABIT, NEED_LIFE, OFFICE_LIFE, POWER_FLIP,
  POWER_LIFE, SAL_LIFE, SEASON_LIFE, SEAT_LIFE, STEM_LIFE, STRENGTH_LIFE, TURN_LIFE, type LifeTurn,
} from './texts.js';

export interface LifeChapter {
  title: string;
  hanja: string;
  /** 무엇을 말하는 장인가 */
  about: string;
  /** 굵은 글씨는 ** 로 표시한다 */
  paragraphs: string[];
}

export interface LifeDecade {
  years: string;
  ages: string;
  text: string;
  tag: '지금' | '가장 힘이 실리는 때' | null;
  ganji: string;
  /** 평생의 흐름에서 이 열 해의 자리 */
  place: string;
  /** 막는 것 → 뒤집는 것 → 남는 것 */
  steps: Array<{ label: string; text: string }>;
  ledger: LedgerRow[];
}

export interface LifeStory {
  chapters: LifeChapter[];
  /** 모든 편을 여는 물음 */
  question: string;
  extras: Array<{ title: string; paragraphs: string[] }>;
  /** 사주에 보이는 것 전부 (없는 것 포함) */
  ledger: LedgerSection[];
  decades: LifeDecade[];
  hourNote: string | null;
}

export type LifeDecadeRecord = Pick<DaewoonWarehouseRecord, 'startYear' | 'startAge' | 'stem' | 'branch' | 'level'>;

export interface LifeStoryInput extends YearStoryInput {
  records?: LifeDecadeRecord[];
  /** 읽는 해 */
  year: number;
}

const tenGods = new TenGodsEngine();
const LAST_START_AGE = 80;
const LATE_AGE = 45;
const STEM_NAME: Record<HeavenlyStem, string> = {
  갑: '갑목(甲木)', 을: '을목(乙木)', 병: '병화(丙火)', 정: '정화(丁火)', 무: '무토(戊土)', 기: '기토(己土)', 경: '경금(庚金)', 신: '신금(辛金)', 임: '임수(壬水)', 계: '계수(癸水)',
};
const STRENGTH_WORD = { strong: '나를 돕는 힘이 넉넉한 편', balanced: '돕는 힘과 쓰는 힘이 고른 편', weak: '쓰는 곳이 많아 채워 가며 사는 편' } as const;
const PAST_GIFT: Record<PowerType, string> = { learn: '배우고 도움받는', endure: '함께 버티는', nurture: '밖으로 꺼내 놓는', build: '거두고 일구는', guard: '자리를 지키는' };
const LEFT: Record<PowerType, string> = { learn: '아는 것과 자격이', endure: '끈기와 사람이', nurture: '솜씨와 만든 것이', build: '살림을 다루는 눈이', guard: '믿음과 이름이' };
const countIndex = (n: number): 0 | 1 | 2 => (n === 0 ? 0 : n < 3 ? 1 : 2);

/** [지나온 때의 말, 앞으로의 말] */
const HARD_LINE: Partial<Record<RelationKind, [string, string]>> = {
  천간충: ['생각이 서로 맞부딪쳐, 마음을 정하기까지 안에서 여러 번 다투었을 것입니다.', '생각이 서로 맞부딪치기 쉬우니, 큰 결정은 적어 놓고 하루를 둡니다.'],
  충: ['자리가 흔들려, 옮기고 바꾸고 다시 시작하는 일이 있었을 것입니다.', '자리가 흔들리기 쉬우니, 옮기고 바꾸는 일은 미리 준비하고 합니다.'],
  형: ['그냥 넘어가지 못하는 일이 생겨, 따지고 고치느라 힘을 썼을 것입니다.', '따지고 고칠 일이 생기기 쉬우니, 문서와 약속을 분명히 해 둡니다.'],
  파: ['다 되어 가던 것에 금이 가서, 마무리를 두 번 해야 하는 일이 있었을 것입니다.', '다 되어 가던 것에 금이 가기 쉬우니, 마무리를 한 번 더 살핍니다.'],
  해: ['잘해 주고도 서운한 말이 돌아와, 혼자 삼킨 날이 있었을 것입니다.', '잘해 주고도 서운한 말이 돌아오기 쉬우니, 바라는 것을 먼저 말해 둡니다.'],
  원진: ['까닭 없이 가까운 사람이 거슬려, 스스로를 탓한 날이 있었을 것입니다.', '까닭 없이 가까운 사람이 거슬리기 쉬우니, 그런 날은 말을 아낍니다.'],
  귀문: ['남들은 흘려보내는 것이 안에 남아, 쉬어도 쉰 것 같지 않았을 것입니다.', '생각이 안에 오래 남기 쉬우니, 밤에 정하지 않고 낮에 정합니다.'],
};
const PRAISE: Record<PowerType, string> = {
  learn: '모르는 것 앞에서 도망가지 않는 사람', endure: '남들이 손 놓은 뒤에도 남아 있는 사람', nurture: '곁에 있는 사람을 자라게 하는 사람', build: '아무것도 없는 데서 될 일을 알아보는 사람', guard: '맡긴 것을 끝까지 지키는 사람',
};
const LUCKY_SALS = ['cheoneul_guiin', 'cheondeok_guiin', 'woldeok_guiin', 'munchang_guiin', 'jang_seong', 'ban_an', 'hwa_gae', 'dohwa_major', 'yeok_ma', 'hong_yeom'];
const ELEMENT_BODY: Record<FiveElement, string> = {
  목: '눈과 목, 어깨를 자주 풀어 주고 아침에 몸을 길게 펴는 일', 화: '밤에 열을 식히고 정해진 시간에 잠드는 일', 토: '끼니를 거르지 않고 속을 편하게 두는 일', 금: '숨을 깊게 쉬고 맑은 공기를 걷는 일', 수: '몸을 따뜻하게 하고 물을 자주 마시며 푹 자는 일',
};
const FAMILY_LINE: Record<PowerType, { parents: string; later: string }> = {
  learn: { parents: '윗사람에게서 배우고 도움을 받는 모양', later: '뒷날에도 배움이 곁을 떠나지 않는 모양' },
  endure: { parents: '형제와 동료처럼 함께 크는 모양', later: '뒷날에도 같은 길을 가는 사람이 곁에 있는 모양' },
  nurture: { parents: '일찍부터 내 손으로 만들고 챙겨야 했던 모양', later: '뒷날에 기르고 가르치는 보람이 있는 모양' },
  build: { parents: '일찍 살림과 돈을 알게 되는 모양', later: '뒷날에 거두고 남기는 것이 있는 모양' },
  guard: { parents: '기대와 규칙이 분명한 모양', later: '뒷날까지 책임지고 맡는 자리가 있는 모양' },
};

const POWER_WORD: Record<PowerType, string> = { learn: '배우는', endure: '견디는', nurture: '살리는', build: '일구는', guard: '지키는' };

/** 상대 글자가 나에게 하는 일 */
function powerFor(self: FiveElement, other: FiveElement): PowerType {
  if (self === other) return 'endure';
  if (ELEMENT_PRODUCES[self] === other) return 'nurture';
  if (ELEMENT_CONTROLS[self] === other) return 'build';
  return ELEMENT_CONTROLS[other] === self ? 'guard' : 'learn';
}

export function buildLifeStory(fact: YearSignsFact, name: string, input: LifeStoryInput): LifeStory {
  const { four_pillars: pillars } = fact;
  const { powers: [main, second], need, strength } = readYearSigns(fact, input.year, { birthYear: input.birthYear, daewoonBranch: input.decade?.branch });
  const wall = readWall(fact, main);
  const old = readMa(fact, input);
  const sal = wall ? wall.sal : old.sal;
  /** 오늘 할 일과, 어떤 사람인가 */
  const ma = wall?.sal ? WALL_SAL_TEXT[wall.sal] : old.ma;
  /** 핵심 하나. 셋째 기준까지의 글에는 없다 */
  const core = readCore(fact, main);
  const me = pillars.day.stem;
  const self = STEM_INFO[me].element;
  const birth = STEM_LIFE[me];
  const power = POWER_LIFE[main];
  const others = [pillars.year.stem, pillars.month.stem, pillars.hour?.stem].filter((s): s is HeavenlyStem => !!s).map(s => STEM_INFO[s].element)
    .concat([pillars.year.branch, pillars.month.branch, pillars.day.branch, pillars.hour?.branch].filter((b): b is EarthlyBranch => !!b).map(b => BRANCH_INFO[b].element));
  const countOf = (kind: PowerType): number => others.filter(el => powerFor(self, el) === kind).length;
  const treasures = readTreasures({ ...pillars, hour: pillars.hour ?? null } as FourPillars, undefined, strength);
  const treasure = treasures[0];
  const pairText = POWER_PAIR[[main, second].sort((a, b) => POWER_ORDER.indexOf(a) - POWER_ORDER.indexOf(b)).join('+')];

  const records = (input.records ?? []).filter(r => r.startAge < LAST_START_AGE);
  const now = records.filter(r => r.startYear <= input.year).at(-1);
  const before = now && records[records.indexOf(now) - 1];
  const best = records.find(r => r.startYear === input.bestDecade?.startYear);
  const isStrong = (r: LifeDecadeRecord): boolean => r.level === '대길' || r.level === '호운';
  /** 가장 좋은 때는 아니어도 앞에 남은 힘 실리는 열 해 */
  const next = records.find(r => r.startYear > input.year && isStrong(r));
  const skyOf = (r: LifeDecadeRecord): PowerType => powerFor(self, STEM_INFO[r.stem as HeavenlyStem].element);
  const groundOf = (r: LifeDecadeRecord): PowerType => powerFor(self, BRANCH_INFO[r.branch as EarthlyBranch].element);
  const skyGod = (r: LifeDecadeRecord) => tenGods.getTenGodForStem(me, r.stem as HeavenlyStem);
  const groundGod = (r: LifeDecadeRecord) => tenGods.getTenGodForBranchMain(me, r.branch as EarthlyBranch);
  const turnOf = (r: LifeDecadeRecord) => core && readCoreTurn(core, r.stem as HeavenlyStem, r.branch as EarthlyBranch);
  /** 앞으로 올 열 해의 윗글자가 하는 일 */
  const aheadOf = (r: LifeDecadeRecord): string => (core ? SKY_TEN[skyGod(r)][1] : `${DECADE_SKY[skyOf(r)]}.`) + (turnOf(r) === 'key' ? ' {N}을 풀어 주는 기운이 함께 실려 옵니다.' : '');
  /** 가장 좋은 때가 멀 때 그 앞에서 짚어 줄 열 해 */
  const nearer = best && records.find(r => r.startYear > input.year && r.startYear < best.startYear && (isStrong(r) || turnOf(r) === 'key'));
  const turn: LifeTurn = best ? (best.startAge >= LATE_AGE ? 'late' : 'ahead') : now && (now.level === '대길' || now.level === '호운') ? 'now' : 'steady';

  const fill = (text: string): string => (pillars.hour ? fillPlaces(fact, sal, text, wall?.at) : fillPlaces(fact, sal, text, wall?.at).replaceAll('여덟 글자', '여섯 글자')).replaceAll('{N}', `${name}님`);
  /** 지난 열 해를 부르는 말 */
  const pastOf = (r: LifeDecadeRecord): string => `${DECADE_SKY[skyOf(r)].replace(/됩니다$/, '되는').replace(/나옵니다$/, '나오는').replace(/늘어납니다$/, '늘어나는')} 때`;
  const chapter = ([title, hanja]: [string, string], about: string, paragraphs: Array<string | undefined | null | false>): LifeChapter =>
    ({ title, hanja, about, paragraphs: paragraphs.filter((p): p is string => !!p).map(fill) });

  const needWord = ELEMENT_WORD[need.element];
  const flip = sal ? SAL_LIFE[sal] : POWER_FLIP[main];
  const needState = need.count === 0
    ? `그런데 {N}의 여덟 글자에는 ${needWord}${pickJosa(needWord, '이', '가')} 겉으로 드러나 있지 않습니다. 없다고 나쁜 사주는 아닙니다. 저절로 되지 않으니 일부러 챙겨야 한다는 뜻입니다.`
    : need.pressedAt.length
      ? `{N}은 이 글자를 타고났지만, 그 글자가 ${PRESSED_BY[need.element]} 그래서 가지고 있으면서도 마음껏 쓰지 못한 때가 많았을 것입니다.`
      : `다행히 {N}은 이 글자를 이미 타고났습니다. 새로 구할 것이 아니라 더 자주 꺼내 쓰면 됩니다.`;

  const keyWord = core ? ELEMENT_WORD[core.keyElement] : '';
  /** 같은 오행이라도 나에게 하는 일이 사람마다 다르다. 핵심 한 줄과 말이 어긋나지 않게 그 일로 말한다 */
  const needMeans = !core ? `${NEED_LIFE[need.element].what} ${needState}`
    : core.keyElement === need.element
      ? `같은 ${needWord}${pickJosa(needWord, '이라도', '라도')} 사람마다 하는 일이 다릅니다. {N}에게 ${needWord} 기운은 **${KEY_ROLE[core.key]}**입니다. ${needState}`
      : `그런데 {N}은 이 기운을 이미 넉넉히 타고났습니다. 그래서 더 채우는 것보다, 가진 것을 움직여 줄 짝을 곁에 두는 일이 먼저입니다. 그 짝이 ${keyWord} 기운이고, {N}에게는 **${KEY_ROLE[core.key]}**입니다.`;

  const opening = openingOf(me, pillars.month.branch, !!wall);
  const natal = natalRelations({ ...pillars, hour: pillars.hour ?? null } as FourPillars);
  const told = new Set(natal.filter(n => (sal === 'gwi_mun' && n.kind === '귀문') || (sal === 'won_jin' && n.kind === '원진')).map(n => n.letters));
  const hard: string[] = [];
  const toldHard = new Set<RelationKind>();
  for (const kind of HARD_KINDS) {
    const hit = natal.find(n => n.kind === kind && !told.has(n.letters));
    const line = HARD_LINE[kind];
    if (!hit || !line || hard.length >= 4) continue;
    told.add(hit.letters);
    toldHard.add(kind);
    const [first, last] = hit.positions.map(at => POSITION_NAME[at]);
    hard.push(`${first}${pickJosa(first, '과', '와')} ${last}의 ${hit.letters}, **${kind}**입니다. ${core && !hit.positions.includes('day') ? HARD_AGAIN[kind][0] : line[0]}`);
  }
  const ledger = buildNatalLedger(pillars as FourPillars, `${strength === 'strong' ? '신강' : strength === 'weak' ? '신약' : '중화'}, ${STRENGTH_WORD[strength]}`);
  const salSection = ledger[ledger.length - 1];
  const lucky = LUCKY_SALS.filter(id => id !== wall?.sal).flatMap(id => {
    const def = SINSAL_DEFINITIONS[id];
    const found = def && salSection.rows.find(row => row.present && row.name === def.name);
    return found ? [`- **${found.name}**: ${found.note}`] : [];
  });
  const empty = (Object.keys(ELEMENT_BODY) as FiveElement[]).filter(el => !others.concat(self).includes(el));

  const chapters = [
    chapter(birth.word, '타고난 나', [
      `**${opening.question}**`,
      `{N}은 아주 특별한 이야기를 타고났습니다. ${opening.setting}`,
      `사주는 태어난 해, 달, 날, 시간을 글자로 옮긴 것입니다. 그 가운데 태어난 날의 윗글자가 나를 뜻합니다. {N}의 그 글자는 **${STEM_NAME[me]}**입니다. ${birth.self}`,
      birth.seen,
      `같은 ${STEM_TEXT[me].self}${pickJosa(STEM_TEXT[me].self, '이라도', '라도')} 어느 철에 태어났느냐에 따라 사는 모습이 다릅니다. {N}은 ${BORN_SEASON[pillars.month.branch]}에 태어났습니다. ${SEASON_LIFE[self][SEASON_OF[pillars.month.branch]]}`,
      STRENGTH_LIFE[strength],
    ]),
    chapter(['호사다마', '好事多魔'], '막히는 까닭', [
      ...(wall ? [
        '그런데 타고난 길이 처음부터 평탄하지는 않았습니다. 좋은 일에는 마가 많이 낀다는 말이 **호사다마**입니다. 여기서 마는 귀신이 아닙니다. 될 만한 일 앞을 가로막는 **벽** 같은 것입니다. 벽은 누구에게나 하나씩 있지만, 생긴 모양은 사람마다 다릅니다.',
        `{N}의 일생을 막는 벽은 **${WALL_TEXT[main].name}**입니다. ${WALL_TEXT[main].why}`,
        MA_FACE[main],
        sal && `이 벽을 닮은 글자도 타고났습니다. ${SAL_LIFE[sal].what}`,
        sal && SAL_LIFE[sal].life,
        !sal && WALL_TEXT[main].stands,
      ] : [
        '그런데 타고난 길이 처음부터 평탄하지는 않았습니다. 좋은 일에는 마가 많이 낀다는 말이 **호사다마**입니다. 일이 될 듯하다가 까닭 없이 어그러질 때 옛사람들은 “마가 끼었다”고 했습니다. 마는 처음부터 안 될 일에는 끼지 않습니다. 될 만한 일에 낍니다.',
        `{N}의 일생에 자주 끼는 마는 **${old.ma.ma}**입니다.`,
        sal ? SAL_LIFE[sal].what : '{N}의 사주에 이름난 살은 없습니다. 그러니 이 마는 어떤 살이 불러온 것이 아닙니다. 가장 많이 타고난 힘이 넘칠 때 생깁니다.',
        sal ? SAL_LIFE[sal].life : undefined,
        `${sal ? '이 마를 키우는 것이 하나 더 있습니다. 뒤에서 이야기할' : '그 힘은 바로 {N}이 타고난'} ${POWER_WORD[main]} 힘입니다. ${MA_FACE[main]}`,
      ]),
      hard.length > 0 && `${wall ? '벽' : '마'} 하나로 끝나지 않습니다. 여덟 글자를 더 펴 보면 막는 것이 또 있습니다.`,
      ...hard,
      need.count === 0
        ? `게다가 {N}에게 꼭 필요한 ${needWord} 기운은 여덟 글자 겉에 하나도 없습니다.`
        : need.pressedAt.length > 0 && `게다가 {N}에게 꼭 필요한 ${needWord} 기운은 다른 글자에 눌려 있습니다.`,
      core && `이름은 여럿이어도, 그것들을 키우는 것은 하나입니다. **${CORE_OVER[core.over]}**`,
      '여기까지만 보면 쉽지 않은 사주입니다. 남보다 돌아가고, 남보다 오래 걸렸을 것입니다. 그런데 아직 펴지 않은 글자가 남아 있습니다.',
    ]),
    chapter(power.word, '알고 보니', [
      '**알고 보니, 막던 것과 살리는 것이 같은 데서 나왔습니다.**',
      flip.flip.replace(/^그런데 /, ''),
      power.meaning,
      `${power.shown} ${power.use}`,
      `여기에 **${POWER_WORD[second]} 힘**이 하나 더 있습니다. ${pairText.why} 그런데 {N}은 둘을 함께 가지고 있어, **${pairText.both}**`,
      treasure && `흔하지 않은 것도 하나 가지고 태어났습니다. ${TREASURE_TEXT[treasure.type].body}`,
      lucky.length > 0 && `그리고 {N}의 편에 서는 이름들이 있습니다.\n${lucky.join('\n')}`,
      `무엇이 도움이 될까요. ${needWhy(self, need)} 이렇게 한쪽으로 기운 것을 바로잡아 주는 기운을 **용신**이라고 합니다. ${needMeans}`,
      core && `그러니 {N}의 사주에서 딱 하나만 기억한다면 이것입니다. 막힌 것은 **${coreLine(core)}** 뒤에 나오는 일과 돈, 사람 이야기도 모두 이 한 줄에서 갈라져 나옵니다.`,
    ]),
    chapter(TURN_LIFE[turn].word, '큰 운의 흐름', [
      '운은 열 해마다 크게 바뀝니다. 이것을 **대운**이라고 합니다. 한 해의 운이 그날의 날씨라면 대운은 계절에 가깝습니다. 계절을 알면 언제 심고 언제 거둘지 정할 수 있습니다.',
      TURN_LIFE[turn].meaning,
      before && core && `{N}이 지나온 ${before.startYear}년부터의 열 해에는 **${GIFT_TEN[groundGod(before)]}**${pickJosa(GIFT_TEN[groundGod(before)], '이', '가')} 바탕에 있었습니다. 애쓴 만큼 드러나지 않았더라도, 그것은 사라지지 않고 지금의 밑천이 되어 있습니다.`,
      before && !core && `{N}이 지나온 ${before.startYear}년부터의 열 해는 ${pastOf(before)}로 봅니다. 그때 애쓴 일이 바로 결과로 돌아오지 않았더라도, 그 열 해에 익힌 것은 지금의 바탕이 되어 있습니다.`,
      now && `지금 지나고 있는 대운은 ${now.startYear}년에 시작했습니다. ${DECADE_NOW[groundOf(now)]}`,
      best
        ? `앞으로 가장 힘이 실리는 때는 **${best.startYear}년, ${best.startAge}세 무렵부터의 열 해**입니다. ${aheadOf(best)} ${DECADE_BEST[groundOf(best)]}. ${core && nearer ? `그 전에 ${nearer.startYear}년부터의 열 해에도 ${isStrong(nearer) ? '힘이 실립니다' : '{N}을 풀어 주는 기운이 들어옵니다'}. ` : ''}${core && best.startYear - input.year <= 3 ? '바로 앞에 와 있습니다. 무엇을 거둘지 지금 정해 두세요.' : '그렇다고 그때까지 기다리라는 말은 아닙니다. 그때 거둘 것은 지금 심은 것입니다.'} 준비 없이 맞은 좋은 때는 바쁘기만 하다가 지나갑니다.`
        : turn === 'now' && now
          ? `${DECADE_BEST[groundOf(now)]}. 다만 좋은 때라고 해서 가만히 있어도 이루어지지는 않습니다. 하고 싶던 일 가운데 하나를 골라, ${now.startYear + 9 - input.year > 1 ? `이 열 해가 끝나는 ${now.startYear + 9}년까지` : '이 열 해가 끝나기 전에'} 무엇을 남길지 정해 보세요.`
          : next
            ? `앞으로 힘이 실리는 열 해가 **${next.startYear}년, ${next.startAge}세 무렵**에 ${records.some(r => r.startYear < input.year && isStrong(r)) ? '다시 ' : ''}옵니다. ${aheadOf(next)} ${DECADE_BEST[groundOf(next)]}. 그렇다고 그때까지 기다리라는 말은 아닙니다. 그때 거둘 것은 지금 심은 것입니다.`
          : '{N}의 대운은 어느 한 때에 몰려 있지 않습니다. 크게 한 번 터지는 것보다, 해 온 일을 이어 가면서 조금씩 넓히는 쪽이 잘 맞습니다. 그러니 언제가 좋은지를 묻기보다 무엇을 이어 갈지를 정하는 것이 먼저입니다.',
      `평생 써먹을 방법은 두 가지입니다. 첫째, ${core ? KEY_HOW[core.key] : NEED_LIFE[need.element].how} 둘째, ${flip.handle}`,
      `오늘 할 일은 하나입니다. ${ma.todo}`,
      `처음에 물었습니다. **${opening.question}** ${opening.answer}`,
      `{N}은 ${PRAISE[main]}이고, ${PRAISE[second]}입니다. 둘을 함께 가진 사람은 흔하지 않습니다. 돌아온 길이 길었던 만큼 {N}이 아는 것은 깊습니다. 그것은 누가 가져갈 수 없는 {N}의 것입니다.`,
      `${birth.closing} **${ma.truth.replace(/^그러니 /, '').replaceAll('**', '')}** ${core ? `다시 막히는 날에는 이 한 줄로 돌아오세요. 막힌 것은 **${coreLine(core)}**` : '이제 그 까닭을 알았으니, 같은 자리에서 다시 멈추더라도 전과는 다르게 지나갈 수 있습니다.'}`,
    ]),
  ];

  /** 모자란 불을 챙긴다면서 열을 식히라고 하지 않는다 */
  const bodyOf = (el: FiveElement): string => (core && el === '화' ? '볕을 쬐며 걷고 몸을 따뜻하게 하는 일' : ELEMENT_BODY[el]);
  const extra = (title: string, paragraphs: Array<string | false | null | undefined>) => ({ title, paragraphs: paragraphs.filter((p): p is string => !!p).map(fill) });
  const places = (r: LifeDecadeRecord, index: number): string =>
    r === best ? '거두고 빛나는 때' : r.startAge < 20 ? '뿌리를 내리는 때' : r.level === '주의' ? '속을 채우며 다지는 때' : index > 0 && r.level === '호운' ? '크게 뻗는 때' : r.startAge >= 60 ? '익혀서 나누는 때' : '자라며 넓히는 때';
  /** 이미 쓴 말의 횟수. 한 사람의 열 해들에서 같은 말을 되풀이하지 않으려고 센다 */
  const told10 = new Map<string, number>([...toldHard].map(kind => [`hard-${kind}`, 1]));
  const turnNo = (key: string): number => {
    const n = told10.get(key) ?? 0;
    told10.set(key, n + 1);
    return n;
  };
  const pick = (lines: string[], key: string): string => lines[Math.min(turnNo(key), lines.length - 1)];
  /** 넷째 기준의 열 해: 십신 열 갈래로 풀고, 남는 것은 핵심으로 돌아온다 */
  const decadeByCore = (r: LifeDecadeRecord, past: boolean): Pick<LifeDecade, 'text' | 'steps'> | null => {
    if (!core) return null;
    const stem = r.stem as HeavenlyStem;
    const branch = r.branch as EarthlyBranch;
    const when = past ? 'past' : 'ahead';
    const tense = past ? 0 : 1;
    const met = incomingRelations({ ...pillars, hour: pillars.hour ?? null } as FourPillars, stem, branch);
    // 육합으로 묶인 두 글자의 형과 파는 말하지 않는다. 손을 잡는다면서 금이 간다고 하게 된다
    const clash = met.filter(h => HARD_KINDS.includes(h.kind) && HARD_LINE[h.kind]
      && !((h.kind === '형' || h.kind === '파') && met.some(j => j.kind === '육합' && j.position === h.position)));
    // 충이 가장 크다. 충이 없을 때만 아직 말하지 않은 것을 고른다
    const hit = clash.find(h => h.kind === '충') ?? clash.reduce<typeof clash[number] | undefined>((a, b) => (a && (told10.get(`hard-${a.kind}`) ?? 0) <= (told10.get(`hard-${b.kind}`) ?? 0) ? a : b), undefined);
    const block = hit
      ? `${POSITION_NAME[hit.position]}의 글자와 ${hit.kind}${pickJosa(hit.kind, '을', '를')} 이룹니다. ${turnNo(`hard-${hit.kind}`) % 2 === 0 ? HARD_LINE[hit.kind]![tense] : HARD_AGAIN[hit.kind][tense]}`
      : pick(INSIDE[core.over][when], `inside-${when}`);
    const joined = met.find(h => !HARD_KINDS.includes(h.kind));
    const gift = GIFT_TEN[groundGod(r)];
    const found = [
      NOBLE_BRANCHES[me].includes(branch) && `이 열 해의 아랫글자 ${branch}${pickJosa(branch, '은', '는')} {N}의 **천을귀인**, 길을 열어 주는 사람의 글자입니다.`,
      joined && `${POSITION_NAME[joined.position]}의 글자와 ${joined.kind}${pickJosa(joined.kind, '을', '를')} 이룹니다. ${JOIN_TURN[joined.kind]?.[tense] ?? `사람과 일이 ${past ? '붙었습니다' : '붙습니다'}.`}`,
      `바탕에는 **${gift}**${pickJosa(gift, '이', '가')} ${past ? '있었습니다' : '있습니다'}.`,
    ].filter((x): x is string => !!x).join(' ');
    const coreTurn = turnOf(r);
    const left = coreTurn === 'key' ? pick(KEY_TURN[core.key][when], `key-${when}`)
      : coreTurn === 'over' ? pick(OVER_TURN[core.over][when], `over-${when}`)
        : LEFT_TEN[skyGod(r)][tense];
    return {
      text: past ? SKY_TEN[skyGod(r)][0] : `${SKY_TEN[skyGod(r)][1]} ${pick(GROUND_TEN[groundGod(r)], `ground-${groundGod(r)}`)}`,
      steps: [
        { label: '막는 것', text: fill(block) },
        { label: '알고 보니', text: fill(found) },
        { label: '남는 것', text: fill(left) },
      ],
    };
  };
  const decadeOf = (r: LifeDecadeRecord, index: number): LifeDecade => {
    const stem = r.stem as HeavenlyStem;
    const branch = r.branch as EarthlyBranch;
    const past = !!now && r.startYear < now.startYear;
    const clash = incomingRelations({ ...pillars, hour: pillars.hour ?? null } as FourPillars, stem, branch).filter(h => HARD_KINDS.includes(h.kind));
    const sky = skyOf(r);
    const ground = groundOf(r);
    const hit = clash[0];
    const block = hit && HARD_LINE[hit.kind]
      ? `${POSITION_NAME[hit.position]}의 글자와 ${hit.kind}${pickJosa(hit.kind, '을', '를')} 이룹니다. ${HARD_LINE[hit.kind]![past ? 0 : 1]}`
      : '타고난 글자와 크게 부딪치는 것이 없습니다. 걸림이 적은 만큼 스스로 정하지 않으면 그냥 지나가기 쉬운 열 해입니다.';
    const joined = incomingRelations({ ...pillars, hour: pillars.hour ?? null } as FourPillars, stem, branch).find(h => !HARD_KINDS.includes(h.kind));
    const noble = NOBLE_BRANCHES[me].includes(branch);
    const found = [
      noble && `이 열 해의 아랫글자 ${branch}는 {N}의 **천을귀인**, 길을 열어 주는 사람의 글자입니다.`,
      joined && `${POSITION_NAME[joined.position]}의 글자와 ${joined.kind}${pickJosa(joined.kind, '을', '를')} 이루어 사람과 일이 ${past ? '붙었습니다' : '붙습니다'}.`,
      `${PAST_GIFT[ground]} 기운이 바탕에서 {N}을 받쳐 ${past ? '주었습니다' : '줍니다'}.`,
    ].filter((x): x is string => !!x).join(' ');
    return {
      years: `${r.startYear}~${r.startYear + 9}년`, ages: `${r.startAge}~${r.startAge + 9}세`,
      text: past ? `${pastOf(r)}였습니다.` : `${DECADE_SKY[sky]}. ${DECADE_GROUND[ground]}`,
      tag: r === now ? '지금' : r === best ? '가장 힘이 실리는 때' : null,
      ganji: `${stem}${branch} 대운`,
      place: places(r, index),
      steps: [
        { label: '막는 것', text: fill(block) },
        { label: '알고 보니', text: fill(found) },
        { label: '남는 것', text: fill(past ? `이때를 지나며 얻은 ${LEFT[sky]} 지금의 {N}에게 남아 있습니다.` : `이 열 해를 지나면 ${LEFT[sky]} {N}의 것이 됩니다.`) },
      ],
      ledger: buildIncomingLedger(pillars as FourPillars, stem, branch),
      ...decadeByCore(r, past),
    };
  };

  return withNatalHanja(fact, {
    question: opening.question,
    ledger,
    chapters,
    extras: [
      extra('나의 일', [JOB_LIFE[main], OFFICE_LIFE[countIndex(countOf('guard'))], core && `${WORK_OVER[core.over]} ${WORK_KEY[core.over][core.key] ?? ''}`]),
      extra('나의 돈', [
        core ? MONEY_COUNT[countIndex(countOf('build'))].replace('이 글자를 알맞게', '돈의 글자를 모자라지 않게').replace('이 글자를 여럿', '돈의 글자를 여럿') : MONEY_COUNT[countIndex(countOf('build'))],
        MONEY_HABIT[main],
        core && keyText('money', core.over, core.key),
      ]),
      extra('가까운 사람', [
        `사주에서 태어난 날의 윗글자가 나라면, 바로 아래 글자는 가장 가까운 사람의 자리입니다. 짝이 있으면 짝의 자리이고, 없으면 앞으로 곁에 올 사람의 자리입니다. ${SEAT_LIFE[powerFor(self, BRANCH_INFO[pillars.day.branch].element)]}`,
        core && `${LOVE_CORE.over[core.over]} ${keyText('love', core.over, core.key)}`,
        LOVE_POWER[second],
      ]),
      extra('가족과 뒷날', [
        `태어난 달은 부모 형제의 자리입니다. {N}의 그 자리는 ${FAMILY_LINE[powerFor(self, BRANCH_INFO[pillars.month.branch].element)].parents}입니다.`,
        pillars.hour ? `태어난 시간은 자식과 뒷날의 자리입니다. {N}의 그 자리는 ${FAMILY_LINE[powerFor(self, BRANCH_INFO[pillars.hour.branch].element)].later}입니다.` : undefined,
        core && `${FAMILY_CORE.over[core.over]} ${keyText('family', core.over, core.key)}`,
      ]),
      extra('몸 돌보기', [
        empty.length
          ? `{N}의 여덟 글자에는 ${empty.map(el => ELEMENT_WORD[el]).join(', ')} 기운이 겉에 없습니다. 일부러 챙겨 주면 좋은 것은 ${empty.map(bodyOf).join(', ')}입니다.`
          : `{N}은 다섯 기운을 모두 타고났습니다. 그 가운데 꼭 필요한 ${needWord} 기운을 채우는 버릇, 곧 ${bodyOf(need.element)}이 잘 맞습니다.`,
        core && BODY_CORE[core.over],
        '사주는 몸의 상태를 진단하지 않습니다. 불편한 곳이 있으면 병원에서 확인하세요.',
      ]),
    ],
    decades: records.map(decadeOf),
    hourNote: pillars.hour ? null : '태어난 시간을 몰라 여섯 글자로 풀었습니다. 시간을 알게 되면 힘과 돈, 일에 관한 풀이가 조금 달라질 수 있습니다.',
  });
}
