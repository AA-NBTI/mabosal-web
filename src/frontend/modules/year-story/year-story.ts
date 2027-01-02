/**
 * 신년운 한 편. 설계(planYearStory)를 받아 texts-2027.ts의 대목을 골라 잇는다 (docs/saju-standard.md 4장)
 * - 일어나는 일을 먼저 보여 주고 이름은 끝에 떨어뜨린다. 해 줄 말이 없는 장은 만들지 않는다
 * - 2027년(정미년) 글이라 다른 해에는 내지 않는다
 */

import { BRANCH_INFO, STEM_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FiveElement, FourPillars } from '../../../core/types.js';
import { NOBLE_BRANCHES, getSolarPeriodLabel, getYearlyDayPicks } from '../../../modules/daily-fortune/auspicious-day-engine.js';
import { BRANCH_ANIMAL, classifyLuckMonths, type MonthKindResult, type NatalPosition } from '../../../modules/luck/month-kind-engine.js';
import { ELEMENT_CONTROLS } from '../../../modules/saju-core/ten-gods.js';
import { resolveYongshinFromFact } from '../../../modules/saju-core/yongshin-resolver.js';
import { planYearStory, readCore, readCoreTurn, readNatalSals, type CoreReading, type GiftType, type YearSignsFact, type YearStoryPlan } from '../../../modules/year-signs/index.js';
import { splitPeriod } from '../month-flow/index.js';
import { ELEMENT_WORD } from '../month-flow/self-intro.js';
import { CORE_OVER, coreLine } from '../../../modules/year-signs/core-line.js';
import { WALL_TEXT, wallShows } from '../main-story/walls.js';
import { pickJosa } from '../text/josa.js';
import { withNatalHanja } from '../text/natal-hanja.js';
import { YEAR_MONEY_KEY } from './core-2027.js';
import { buildMonths, type StoryMonth } from './months-2027.js';
import { bondParagraphs, workParagraphs, type WorkBondInput } from './work-bond-2027.js';
import {
  FEAR_TEXT, GIFT_TEXT, needWhy, PAPER_TEXT, POWER_ORDER, POWER_PAIR, POWER_VERB, PRESSED_BY, SAL_TEXT, STEM_TEXT, TREASURE_TEXT, WALL_SCENE,
  type OpeningFear, type Title,
} from './texts-2027.js';

export const YEAR_STORY_YEAR = 2027;
/** 부록 달력의 날짜를 읽는 법 */
export const YEAR_STORY_DAYS_NOTE = '좋은 날은 그날의 글자가 나에게 필요한 기운이거나, 귀인이거나, 태어난 날의 글자와 손을 잡는 날입니다. 쉬어 갈 날은 태어난 날의 글자와 부딪히는 날입니다. 꼭 그날이어야 하는 것은 아니니, 날짜를 고를 수 있는 약속에만 쓰세요.';
export const YEAR_STORY_NOTICE = '사주는 앞날을 보장하지 않습니다. 삼재는 띠로 보는 민간의 풀이이고, 드문 정도는 가상의 사주를 계산해 어림한 것으로 인구 통계가 아닙니다. 건강, 법, 큰돈이 걸린 일은 전문가와 먼저 의논해 주세요.';

export interface YearStoryChapter {
  title: string;
  hanja: string;
  /** 굵은 글씨는 ** 로 표시한다 */
  paragraphs: string[];
}

export interface Keepsake {
  title: string;
  text: string;
}

export interface YearStory {
  title: string;
  subtitle: string;
  chapters: YearStoryChapter[];
  /** 태어난 시간을 모를 때만 */
  hourNote: string | null;
  /** 부록: "좋다고 했지", "조심하라고 했지"를 다시 찾는 곳 */
  keepsakes: { pride: Keepsake[]; arriving: Keepsake[]; careful: Keepsake[]; motto: string };
  /** 본편 뒤에 붙는 열두 달 */
  year: { intro: string[]; months: StoryMonth[] };
  calendar: Array<{
    period: string;
    animal: string;
    kind: string;
    todo: string;
    /** 날짜를 고를 수 있는 약속에 쓰는 날. 예: '2월 9일(화)' */
    goodDays: string[];
    restDays: string[];
  }>;
}

export interface YearStoryInput {
  /** 양력 태어난 해 */
  birthYear?: number;
  /** 지금 지나는 대운 */
  decade?: { branch: EarthlyBranch; startYear: number };
  /** 앞으로 올 대운 가운데 가장 높은 것. 지금이 가장 높으면 비워 둔다 */
  bestDecade?: { startYear: number };
}

type WrittenGift = keyof typeof GIFT_TEXT;

const iGa = (w: string): string => w + pickJosa(w, '이', '가');
const eunNeun = (w: string): string => w + pickJosa(w, '은', '는');
const gwaWa = (w: string): string => w + pickJosa(w, '과', '와');
const eulReul = (w: string): string => w + pickJosa(w, '을', '를');
const COUNT = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱'];
const NINES = ['아홉', '열아홉', '스물아홉', '서른아홉', '마흔아홉', '쉰아홉', '예순아홉', '일흔아홉', '여든아홉', '아흔아홉'];
const BORN_AT: Record<NatalPosition, string> = { year: '태어난 해', month: '태어난 달', day: '태어난 날', hour: '태어난 시간' };
const PLACE: Record<NatalPosition, string> = { year: '집안 어른', month: '부모와 형제, 일터', day: '배우자와 나 자신', hour: '자식과 아랫사람' };
const SEASON: Record<FiveElement, string> = { 목: '봄', 화: '여름', 토: '환절기', 금: '가을', 수: '겨울' };

/** 드문 정도를 사람 수로 말한다 */
function peopleOf(oneIn: number): string {
  if (oneIn >= 100) return '이백 명을 모아도 한 명이 있을까 말까 합니다.';
  if (oneIn >= 20) return '스무 명을 모아도 한 명을 찾기 어렵습니다.';
  if (oneIn >= 9) return '열 명을 모아도 한 명이 있을까 말까 합니다.';
  return '일곱 명을 모아야 한 명쯤 있습니다.';
}

/** 1 = 인월(2월) … 12 = 축월 */
const monthName = (month: number): string => (month === 12 ? '이듬해 1월' : `${month + 1}월`);
function listMonths(months: number[]): string {
  // 석 달 넘게 이어지면 묶어 부른다
  const runs: number[][] = [];
  for (const m of months) {
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1] === m - 1) last.push(m);
    else runs.push([m]);
  }
  const names = runs.flatMap(r => (r.length > 2 ? [`${monthName(r[0])}부터 ${monthName(r[r.length - 1])}까지`] : r.map(monthName)));
  return names.length === 2 && !names[0].endsWith('까지') ? `${gwaWa(names[0])} ${names[1]}` : names.join(', ');
}

function todoOf(m: MonthKindResult): string {
  if (m.cause?.type === 'help' && !m.helps.some(h => h.type !== 'yongshin')) return '미뤄 둔 일 시작하기';
  if (m.cause?.type === 'need' && !m.helps.some(h => h.type === 'noble')) return '알리고 보여 주기';
  if (m.byWorth && m.kind === 'magi' && !m.hits.some(h => h.type === 'clash' || h.type === 'gwimun' || h.type === 'wonjin')) {
    return m.cause?.type === 'full' ? '벌인 일 하나 줄이기' : m.cause?.type === 'drain' ? '쉬는 날 먼저 정하기' : '하던 일만 이어 가기';
  }
  if (m.kind === 'lucky') {
    if (m.helps.some(h => h.type === 'noble')) return '도와 달라고 말하기';
    return m.helps.some(h => h.type === 'yongshin') ? '알리고 보여 주기' : '사람 만나고 약속 맺기';
  }
  if (m.kind === 'plain') return '벌이지 않고 다지기';
  const first = m.hits[0]?.type;
  if (first === 'clash') return '보증과 큰돈 미루기';
  return first === 'gwimun' ? '정한 일 거두지 않기' : '서운한 말 하룻밤 묵히기';
}

const KIND_NAME = { lucky: '행운달', magi: '마기달', plain: '평달' } as const;

/** 2027년에 벽이 낮아지는가 높아지는가. 무료 글의 마지막 물음에 답한다 */
function wallIn2027(core: CoreReading, months: string): string {
  const year = readCoreTurn(core, '정', '미');
  const answer = year === 'key' ? '{N}의 벽은 2027년에 **낮아집니다.** 막힌 것을 풀어 주는 기운이 한 해 내내 들어와 있습니다.'
    : year === 'over' ? '{N}의 벽은 2027년에 **높아지기 쉽습니다.** 나쁜 해라는 말이 아닙니다. 늘 하던 대로 하면 벽이 더 높아지니, 푸는 쪽으로 먼저 움직이라는 뜻입니다.'
      : '{N}의 벽은 2027년에 **크게 달라지지 않습니다.** 해가 대신 넘겨주지는 않지만, 더 높아지지도 않습니다.';
  return `${answer} ${months ? `한 해 가운데 가장 낮아지는 때는 ${months}입니다. 그때까지 기다리지 말고, 그때 넘을 일을 오늘 하나 정해 두세요.` : ''}`.trim();
}

export function buildYearStory(fact: YearSignsFact, name: string, input: YearStoryInput = {}): YearStory {
  const N = `${name}님`;
  const { birthYear, decade, bestDecade } = input;
  const plan = planYearStory(fact, YEAR_STORY_YEAR, { birthYear, daewoonBranch: decade?.branch, bestDecadeAhead: bestDecade !== undefined });
  const { signs, turn, treasure } = plan;
  const { need } = signs;
  const pillars = fact.four_pillars;
  const needs = resolveYongshinFromFact(fact);
  const { counts, yongshin, heeshin } = needs;
  const kinds = classifyLuckMonths({ pillars, ...needs, year: YEAR_STORY_YEAR });
  const { months } = kinds;
  const monthsOf = (test: (m: MonthKindResult) => boolean): number[] => months.filter(test).map(m => m.month);

  const self = STEM_INFO[pillars.day.stem].element;
  const me = STEM_TEXT[pillars.day.stem];
  const W = ELEMENT_WORD[need.element];
  const own = [pillars.year, pillars.month, pillars.day, ...(pillars.hour ? [pillars.hour] : [])];
  const zodiac = BRANCH_ANIMAL[pillars.year.branch];
  const noSoil = counts['토'] === 0;
  const fire = pillars.day.stem !== '병' && pillars.day.stem !== '정' && treasure?.type === 'sun_and_lamp';

  const [firstPower, secondPower] = signs.powers;
  const core = readCore(fact, firstPower);
  const power = `${POWER_VERB[firstPower]}고 ${POWER_VERB[secondPower]}는 힘`;
  const pair = POWER_PAIR[[...signs.powers].sort((a, b) => POWER_ORDER.indexOf(a) - POWER_ORDER.indexOf(b)).join('+')];

  const fearName = plan.fear?.from === 'year' ? FEAR_TEXT[plan.fear.type as OpeningFear].name
    : plan.fear ? SAL_TEXT[plan.fear.sal].name : '';
  const gift = turn.gift === 'innate_power' ? null : GIFT_TEXT[turn.gift as WrittenGift];

  const short = gift ? gift.short ?? gift.name : '';

  const fill = (text: string): string => text
    .replaceAll('{NEED_ARRIVES}', need.element === '토'
      ? `양은 흙입니다. {N}에게 꼭 필요하던 바로 그 흙이${noSoil ? ', 여덟 글자에 드러난 적 없던 그 땅이' : ''} 한 해의 바탕이 되어 들어옵니다. 어느 한 철이 아니라 열두 달 내내입니다. **용신이 드는 해**입니다.`
      : '2027년의 하늘 글자는 정(丁), 사람이 켜는 등불입니다. {N}에게 꼭 필요하던 바로 그 불이 한 해 내내 하늘에 켜져 있습니다. **용신이 드는 해**입니다.')
    .replaceAll('{FIVE}', Object.values(counts).filter(n => n === 0).length === 1
      ? '나무와 불과 쇠와 물은 있는데 그것들이 딛고 설 땅이 없었던 것입니다. 2027년, 양이 그 흙을 지고 들어옵니다. 나무, 불, 흙, 쇠, 물, **오행**이 처음으로 한자리에 모이는 해입니다.'
      : '무엇을 세워도 딛고 설 땅이 없었던 것입니다. 2027년, 양이 그 흙을 지고 들어옵니다. 비어 있던 자리 하나에 처음으로 발을 딛는 해입니다.')
    .replaceAll('여덟 글자', own.length === 4 ? '여덟 글자' : '여섯 글자')
    .replaceAll('{N}', N).replaceAll('{Z}', zodiac).replaceAll('{W}', W)
    .replaceAll('{B}', signs.repeatsAt.map(p => BORN_AT[p]).join('도 '))
    .replaceAll('{A}', birthYear === undefined ? '아홉수' : NINES[Math.floor((YEAR_STORY_YEAR - birthYear + 1) / 10)] ?? '아홉수');

  const chapters: YearStoryChapter[] = [];
  const add = ([title, hanja]: Title, paragraphs: Array<string | null | false | undefined>): void => {
    chapters.push({ title, hanja, paragraphs: paragraphs.filter((p): p is string => Boolean(p)).map(fill) });
  };

  // ── 겁나는 이름과 타고난 살
  const closing = '여기까지만 보면 새해는 엎드려 지나갈 해입니다. 그런데 아직 펴지 않은 글자가 남아 있습니다.';
  const { wall } = plan;
  /** 벽과 뜻이 맞는 마가 없으면 벽이 한 장의 주인공이 된다 */
  const wallAlone = plan.chapters.some(c => c.role === 'wall');
  const toWall = wall && !wallAlone && `{N}을 가로막는 벽은 **${WALL_TEXT[wall.wall].name}**입니다. ${wallShows(wall)}`;
  if (plan.fear?.from === 'year') {
    const { title, scene } = FEAR_TEXT[plan.fear.type as OpeningFear];
    add(title, [
      ...scene,
      turn.gift === 'bok_samjae' && '그런데 삼재에는 사람들이 잘 모르는 이름이 하나 더 있습니다. 그 이름은 아무에게나 말해 주지 않습니다. 여덟 글자를 끝까지 펴 보고, 맞는 사람에게만 말합니다.',
      !plan.shadow && !wallAlone && closing,
    ]);
  } else if (plan.fear) {
    const { title, scene, name: sal } = SAL_TEXT[plan.fear.sal];
    add(title, [scene, `{N}은 ${eulReul(sal)} 타고났습니다. 태어날 때 받은 이름이라 해가 바뀌어도 떨어지지 않고, 2027년이라고 비켜 가지도 않습니다.`, !plan.shadow && toWall, !plan.shadow && closing]);
  }
  if (plan.shadow) {
    const { title, scene, name: sal } = SAL_TEXT[plan.shadow];
    add(title, [
      plan.fear?.from === 'year' ? '여덟 글자를 펴자마자 나온 것도 반가운 이름이 아니었습니다.' : '하나로 끝나지 않았습니다. 그 곁에 이름이 하나 더 있습니다.',
      scene,
      toWall,
      `${fearName}에 ${sal}까지 겹쳤습니다. ${closing}`,
    ]);
  }
  if (wall && wallAlone) {
    add(['장벽', '障壁'], [
      WALL_SCENE[wall.wall],
      `{N}을 가로막는 벽이 이것입니다. **${WALL_TEXT[wall.wall].name}**입니다. ${WALL_TEXT[wall.wall].stands}`,
      `${plan.fear ? '겁나는 이름보다 먼저 살펴야 할 것은 이 벽입니다. ' : ''}${closing}`,
    ]);
  }

  // ── 타고난 힘
  const others = own.length * 2 - 1;
  const powerText = [
    `{N}은 **${me.self}**입니다. ${me.line}`,
    signs.powerCount * 2 > others
      ? `그 ${me.self} 둘레에 모인 ${COUNT[others]} 글자 가운데 ${iGa(COUNT[signs.powerCount])} 한 곳을 가리킵니다.`
      : `그 ${me.self} 둘레에 모인 글자들에서 가장 두터운 둘을 골라 한데 부르면 이렇습니다.`,
    `**${power}입니다.**`,
    `${pair.why} 둘을 함께 가진 사람은 **${pair.both}** 재주는 배우면 늘고 돈은 빌릴 수도 있지만, 이 힘은 빌릴 데가 없습니다.`,
  ];
  if (turn.gift !== 'innate_power') {
    add(['일간', '日干'], [
      wallAlone ? '벽을 보았으니, 이제 그 앞에 선 사람을 볼 차례입니다. **나**를 뜻하는 글자는 태어난 날의 윗글자, **일간**입니다.' : plan.fear
        ? '띠는 태어난 해의 이름이고, 살은 글자끼리 만나 생긴 이름입니다. **나**의 이름은 따로 있습니다. 태어난 날의 윗글자, **일간**입니다.'
        : '겁나는 이름부터 찾아보았습니다. 삼재도, 상충도, 복음도, 이름난 살도 없었습니다. 그러면 남은 것은 **나**입니다. 태어난 날의 윗글자, **일간**입니다.',
      ...powerText,
      plan.lack === 'present'
        ? '그렇다면 이 힘은 무엇을 만났을 때 가장 멀리 갈까요.'
        : '그런데 이만한 힘을 가지고도 애쓴 만큼 나아가지 못한 때가 있었다면, 무엇이 붙들고 있었던 것일까요.',
    ]);
  }

  // ── 모자람
  const needMonths = monthsOf(m => BRANCH_INFO[m.branch].element === need.element);
  const lackText: Record<YearStoryPlan['lack'], string[]> = {
    pressed: [
      fire && need.element === '화'
        ? '{N}에게 불이 없었던 것은 아닙니다. 둘이나 있습니다. 하늘의 해와 사람이 켜는 등불입니다.'
        : `{N}에게 ${iGa(W)} 없었던 것은 아닙니다. ${COUNT[need.count]}${need.count > 1 ? '이나' : ''} 타고났습니다.`,
      `그런데 그 ${iGa(W)} 놓인 자리를 보십시오. ${need.count > 1 ? '하나같이 ' : ''}${PRESSED_BY[need.element]}${need.element === '화' && noSoil ? ' 물을 막아 줄 흙은 여덟 글자 어디에도 드러나 있지 않습니다. **앉을 땅이 없는 불**입니다.' : ''}`,
      '될 듯하다가 어그러진 일이 있었다면 까닭은 여기에 있습니다. 재주가 모자라서도, 끈기가 모자라서도 아니었습니다. **놓을 자리가 없었을 뿐입니다.**',
    ],
    hidden: turn.gift === 'hidden_need'
      ? [`그런데 여덟 글자를 다 보아도 ${iGa(W)} 보이지 않습니다. 꼭 있어야 할 것 하나를 못 가진 채로 여기까지 온 것입니다. 지친 날이 있었다면 약해서가 아닙니다. **없는 채로도 해낸 것입니다.**`]
      : [
        `그런데 여덟 글자를 겉으로만 보면 ${iGa(W)} 보이지 않습니다. 그래서 스스로도 없는 줄 알고 지나치기 쉽습니다.`,
        `한 겹을 들추면 다릅니다. ${need.hiddenAt.map(p => BORN_AT[p]).join(', ')}의 글자 속에 ${iGa(W)} 숨어 있습니다. 없는 것이 아니라 **아직 꺼내지 않은 것입니다.**`,
      ],
    absent: [`그런데 여덟 글자를 다 펴 보아도 ${iGa(W)} 보이지 않습니다. 겉에도 없고, 한 겹을 들추어도 없습니다. 남들이 하나쯤 가진 것을 못 가진 채로 여기까지 온 것입니다. 지친 날이 있었다면 약해서가 아닙니다. **없는 채로도 해낸 것입니다.**`],
    present: [`그 ${eulReul(W)} {N}은 이미 가지고 태어났습니다. ${need.count > 1 ? `${COUNT[need.count]}이나 됩니다. ` : '하나뿐이지만 제자리에 있습니다. '}꼭 필요한 것을 밖에서 구하지 않아도 되는 사람입니다. **남은 것은 그것을 크게 쓰는 일입니다.**`],
  };
  const visits = needMonths.length ? `${eunNeun(W)} ${listMonths(needMonths)}에 잠깐씩 다녀갑니다. ` : '';
  add(['용신', '用神'], [
    '같은 힘을 들여도 어떤 때는 멀리 가고 어떤 때는 제자리를 돕니다. 힘이 모자라서가 아닙니다. 나에게 꼭 필요한 기운 하나가 곁에 있고 없고의 차이입니다. 그 하나를 부르는 이름이 **용신**입니다.',
    needWhy(self, need),
    ...lackText[plan.lack],
    turn.gift === 'hidden_need' ? '정말 없는 것일까요.'
      : turn.gift === 'innate_power' ? `${visits}2027년이 그것을 통째로 들고 오는 해는 아닙니다. 그래도 기다리지 않아도 되는 까닭이 {N} 안에 있습니다.`
        : !turn.answersLack ? `${visits}그런데 2027년이 한 해를 통틀어 들고 오는 것은 따로 있습니다.`
          : plan.lack === 'present' ? '그것을 크게 쓸 때는 언제 올까요.'
            : plan.lack === 'pressed' ? `${need.element === '화' && noSoil ? '불이 앉을 땅. {N}에게 필요했던 것은 그것 하나입니다. 그것은' : `그 ${iGa(W)} 마음껏 놓일 때는`} 언제 올까요.` : '그것은 언제 올까요.',
  ]);

  // ── 꼭대기
  const byLamp = signs.target.stem === '정' && (['stem_union', 'cheondeok'].includes(turn.gift) || (turn.gift === 'yongshin' && need.element === '화'));
  // 이미 "없던 흙"을 말한 꼭대기에서는 같은 말을 다시 터뜨리지 않는다
  const soilTold = noSoil && ((turn.gift === 'bok_samjae' && need.relievedByYear) || (turn.gift === 'yongshin' && need.element === '토'));
  const bursts = plan.bursts.filter(g => !(g === 'new_element' && soilTold)) as WrittenGift[];
  const yearFear = plan.fear?.from === 'year' ? FEAR_TEXT[plan.fear.type as OpeningFear] : null;

  // 겁나는 이름이 뒤집히지 않으면 풀지 않은 채 두지 않는다
  const unanswered = !yearFear || turn.reversesFear ? null
    : signs.opening === 'nines' ? '아홉은 모자란 수가 아니라 **열을 앞둔 수**입니다. 문턱이 높다는 것은 그 너머가 다른 방이라는 말입니다.'
      : `${eunNeun(yearFear.name)} 서두르지 말라는 이름이지, **멈추라는 이름이 아닙니다.** 큰돈과 보증만 한 번 더 살피면 {N}의 걸음은 이어집니다.`;

  if (gift) {
    const lead = turn.gift === 'yongshin_daewoon' ? '**이미 와 있습니다.**'
      : yearFear && turn.reversesFear ? (turn.answersLack ? yearFear.answered : yearFear.turned)
        : turn.answersLack ? '**2027년에 옵니다.**'
          : byLamp ? '2027년의 하늘에는 등불이 하나 켜집니다.' : '2027년의 땅에는 양 한 마리가 들어섭니다.';
    const opened = bursts.map((g, i) => `${bursts.length === 1 ? '하나가 더 있습니다.' : ['아직 끝나지 않았습니다.', '하나가 더 있습니다.', '마지막 하나가 남았습니다.'][i]} ${GIFT_TEXT[g].burst}`);
    const labels = [soilTold && turn.gift === 'bok_samjae' ? '불이 앉을 땅' : gift.name, ...bursts.map(g => GIFT_TEXT[g].name)];
    const listed = labels.map((l, i) => (i < labels.length - 1 ? gwaWa(l) : l)).join(' ');
    add(gift.title, [
      lead,
      gift.body,
      ...(turn.gift === 'bok_samjae' ? bokSamjaeText(plan, own.map(p => p.branch), noSoil) : []),
      turn.gift === 'hidden_need' && (own.some(p => p.branch === '미')
        ? `그리고 {N}은 ${own.map((p, i) => (p.branch === '미' ? BORN_AT[(['year', 'month', 'day', 'hour'] as const)[i]] : '')).filter(Boolean).join(', ')}에 양을 이미 가지고 있습니다. 없던 것이 아니라 **열어 보지 못한 것이었습니다.** 새해에는 똑같은 창고가 하나 더 옵니다. 이번에는 열어 보라는 듯이.`
        : '땅 위에 드러난 나무라면 누구나 보고 지나갑니다. 창고에 든 나무는 여는 사람의 것이 됩니다. **{N}에게 없던 것이, 새해의 땅속에 쌓여서 옵니다.**'),
      ...opened,
      bursts.length > 0 && `${listed}. **${byLamp ? '등불 하나가' : '양 한 마리가'} ${eulReul(COUNT[labels.length])} 한꺼번에 ${byLamp ? '들고' : '지고'} 왔습니다.**`,
      turn.reversesFear ? yearFear?.reread : unanswered,
      turn.gift === 'yongshin_daewoon'
        ? '**2027년도 그 열 해 안에 있습니다.** 한 해의 이름이 무엇이든, 긴 흐름은 이미 {N}의 편입니다.'
        : `양의 해는 열두 해마다 오지만, 하늘에 등불을 켜고 오는 양의 해는 **예순 해에 한 번**입니다.${birthYear !== undefined && birthYear > 1967 ? ' {N}의 평생에는 이번이 처음입니다.' : ''}`,
      turn.gift !== 'yongshin_daewoon' && `**그 해가 하필 {N}에게, ${eulReul(short)} 들고 옵니다.**`,
    ]);
  } else {
    add(['일간', '日干'], [
      '해가 바뀔 때마다 들어왔다가 나가는 것들이 있습니다. 그러나 어느 해가 와도 나가지 않는 것이 하나 있습니다. **나**입니다. 태어난 날의 윗글자, **일간**입니다.',
      ...powerText,
      unanswered,
      '남이 가져다준 복은 해가 바뀌면 돌아갑니다. **{N}의 힘은 돌아갈 데가 없습니다. 처음부터 {N}의 것이기 때문입니다.**',
    ]);
  }

  // ── 타고난 보물, 살의 다른 얼굴
  const usedTitles = (): string[] => chapters.map(c => c.title);
  if (treasure) {
    const text = TREASURE_TEXT[treasure.type];
    const title = text.titles.find(([t]) => !usedTitles().includes(t)) ?? text.titles[0];
    const day = `${pillars.day.stem}${pillars.day.branch}`;
    const flips = plan.treasureFlips ? SAL_TEXT[plan.treasureFlips].name : null;
    add(title, [
      flips ? `앞에서 ${flips}이라는 이름을 들었습니다. 듣기만 해도 겁나는 이름이었습니다. 그런데 **바로 그 글자에, 옛사람들은 귀한 이름을 하나 더 붙여 두었습니다.**`
        : turn.gift === 'innate_power' ? '돌아갈 데가 없는 것이 하나 더 있습니다. 힘이 아니라 귀한 이름입니다.'
          : plan.peak === 'treasure' ? '한 해가 가져다주는 것은 한 해가 지나면 돌아갑니다. {N}에게는 돌아가지 않는 것이 있습니다.'
          : '새해가 가져온 것을 다 세었습니다. 그런데 {N}이 태어날 때부터 가지고 있던 것을 아직 세지 않았습니다.',
      `${text.body} ${text.days ? `예순 날 가운데 ${text.days}만 이 이름을 가집니다. {N}이 태어난 **${day}일**이 그날입니다.` : peopleOf(treasure.oneIn)}`,
      plan.treasureAlso.length > 0 && `한 자리에 하나가 더 앉아 있습니다. **${plan.treasureAlso.map(t => TREASURE_TEXT[t.type].name).join(', ')}**입니다. ${TREASURE_TEXT[plan.treasureAlso[0].type].keep}`,
      treasure.type === 'sun_and_lamp' && need.relievedByYear && noSoil && '물 위에서 흔들리던 그 둘이, 새해에는 땅 위에 앉습니다.',
      `여기에 **${power}**까지 있습니다. 귀한 것을 타고나고도 쓰지 못한 채 두는 사람이 많지만, 이 힘이 있는 사람은 끝내 꺼내 씁니다.`,
    ]);
  }
  if (plan.flip) {
    const { name: sal, flip } = SAL_TEXT[plan.flip];
    add(['양면', '兩面'], [
      `앞에서 ${sal}이라는 이름을 들었습니다. 그런데 살에는 얼굴이 둘 있습니다. 겁나는 얼굴은 널리 알려졌고, 다른 얼굴은 아는 사람만 압니다.`,
      flip,
      `그 얼굴을 **${power}**이 떠받치고 있습니다. 같은 이름을 타고나도 휘둘리는 사람이 있고 부리는 사람이 있습니다. **{N}은 부릴 수 있는 사람입니다.**`,
    ]);
  }

  // ── 일
  const seats: WorkBondInput = { pillars, self, counts, powers: signs.powers, coreKey: core?.key, months, monthName };
  add(['관성', '官星'], workParagraphs(seats));

  // ── 재물
  const wealth = ELEMENT_CONTROLS[self];
  const wealthCount = counts[wealth];
  const lucky = monthsOf(m => m.kind === 'lucky');
  const magi = monthsOf(m => m.kind === 'magi');
  const wealthComes = signs.gifts.includes('wealth') || signs.gifts.includes('wealth_store');
  add(['재물', '財物'], [
    signs.strength === 'weak'
      ? wealthCount > 0
        ? `돈 글자를 ${COUNT[wealthCount]}${wealthCount > 1 ? '이나' : ''} 타고났습니다. 돈이 없는 사주가 아니라 **돈이 지나가는 사주**입니다. 들어온 것이 다른 데로 먼저 가기 쉬우니, 새해의 순서는 하나입니다. 내 몫부터 떼어 놓고, 그다음에 나눕니다.`
        : '돈을 좇아 달릴수록 지치고, 힘을 채울수록 돈이 따라오는 사주입니다. 새해의 순서는 하나입니다. 배우고 쉬고 채우는 데 먼저 쓰고, 버는 일은 그 힘으로 합니다.'
      : wealthCount > 0
        ? `돈 글자를 ${COUNT[wealthCount]} 타고났고, 그것을 쥘 힘도 있습니다. 이런 사람이 적게 번다면 재주보다 값이 문제일 때가 많습니다. 처음 떠오른 값보다 조금 높게 부르셔도 됩니다.`
        : `돈 글자가 드러나 있지 않다고 가난한 사주가 아닙니다. 담을 힘이 먼저이고 담기는 것은 나중인데, {N}에게는 ${power}이 있습니다. ${wealthComes ? '모자랐던 것은 담을 거리였고, 그것이 새해에 들어옵니다.' : '그릇부터 키운 사람은 돈이 조금 늦게 보일 뿐입니다.'} 처음 떠오른 값보다 조금 높게 부르셔도 됩니다.`,
    core && YEAR_MONEY_KEY[core.key],
    gift && turn.gift !== 'yongshin_daewoon' && (wealthComes
      ? `${eunNeun(short)} 돈의 모습으로도 옵니다. 다만 땅으로 오기 때문에, 일군 사람의 것이 됩니다.`
      : `${eunNeun(short)} 돈다발로 오지 않습니다. 일이 되게 하는 모습으로 오고, 돈은 그 뒤를 따라옵니다.`),
    `${lucky.length ? `오늘 시작한 일은 ${listMonths(lucky)}에 힘을 받습니다. 값을 말하고 약속을 맺기 좋은 때입니다. ` : ''}${magi.length ? `${listMonths(magi)}에는 ${months.some(m => m.byWorth) ? '힘이 부치기 쉬우니' : '글자가 부딪히니'}, 보증과 큰돈은 하룻밤 더 묵히세요.` : ''}`,
  ]);

  // ── 사람
  const sals = readNatalSals({ ...pillars, hour: pillars.hour ?? null } as FourPillars);
  const nobleMonths = monthsOf(m => NOBLE_BRANCHES[pillars.day.stem].includes(m.branch));
  const natalNobles = (['cheoneul_guiin', 'cheondeok_guiin', 'woldeok_guiin'] as const).filter(id => sals.has(id))
    .map(id => ({ cheoneul_guiin: '천을귀인', cheondeok_guiin: '천덕귀인', woldeok_guiin: '월덕귀인' })[id]);
  const crowd = signs.cautions.find(c => c.type === 'crowd');
  // 태어난 날의 자리는 인연 장에서 말한다
  const hit = signs.cautions.flatMap(c => (c.type === 'clash' || c.type === 'wonjin') ? [{ type: c.type, positions: c.positions.filter(p => p !== 'day') }] : [])
    .find(c => c.positions.length > 0);
  add(['귀인', '貴人'], [
    natalNobles.length
      ? `복은 사람의 얼굴로도 옵니다. {N}은 **${natalNobles.join(', ')}**${pickJosa(natalNobles[natalNobles.length - 1], '을', '를')} 타고났습니다. ${signs.gifts.includes('cheoneul') ? '새해에는 그 집에 으뜸 귀인이 한 번 더 찾아옵니다.' : '고비마다 곁에 있던 사람을 떠올려 보면, 우연만은 아니었을 것입니다.'}`
      : `복은 사람의 얼굴로도 옵니다. ${signs.gifts.includes('cheoneul') ? '새해에는 그 얼굴이 으뜸 귀인입니다.' : '타고난 귀인의 별이 드러나 있지 않으니, {N}의 귀인은 저절로 오는 사람이 아니라 먼저 말을 건 사람 가운데에 있습니다.'}`,
    crowd && '새해의 양은 {N}의 글자들과 한편이 됩니다. 사람이 모이는 해입니다. 모이면 나눌 몫도 늘어나니, 몫은 웃으며 이야기할 수 있을 때 먼저 정해 두세요.',
    hit && `${hit.positions.map(p => PLACE[p]).join(', ')}의 자리에는 새해의 양이 ${hit.type === 'clash' ? '정면으로 부딪힙니다. 움직일 일이 생기면 막지 말고, 먼저 의논하고 움직이세요.' : '까닭 없는 서운함을 데려옵니다. 서운한 말은 하룻밤 묵혔다가 아침에 하세요.'}`,
    `혼자 해 온 사람일수록 도와 달라는 말이 서툽니다. 한 번만 먼저 말해 보세요. ${nobleMonths.length ? `${listMonths(nobleMonths)}에 귀인의 글자가 들어오지만, 달력을 기다릴 일은 아닙니다. ` : ''}**귀인은 부르는 집에 들어옵니다.**`,
  ]);

  // ── 인연
  add(['인연', '因緣'], bondParagraphs(seats));

  // ── 열 해의 운
  if (decade && bestDecade) {
    const best = bestDecade.startYear;
    const season = SEASON[BRANCH_INFO[decade.branch].element];
    const stays = signs.gifts.includes('yongshin_daewoon') ? season : '대운';
    add(['대운', '大運'], [
      plan.fear?.from === 'year' ? `${plan.fear.type === 'samjae' ? '삼재는 새해로 나갑니다' : '새해는 한 해로 지나갑니다'}. 그러면 복도 따라 나갈까요.` : '새해가 지나면 새해의 복도 지나갈까요.',
      `한 해의 운이 날씨라면 열 해의 운은 계절입니다. 날씨는 날마다 바뀌어도 계절은 쉽게 바뀌지 않습니다. 옛사람들은 그 긴 계절을 **대운**이라고 불렀습니다. {N}은 ${decade.startYear}년에 시작한 ${eulReul(season)} 지나고 있고, ${best}년부터는 앞으로 올 계절 가운데 가장 높은 자리에 섭니다.`,
      `**${plan.fear?.from === 'year' && plan.fear.type === 'samjae' ? `삼재는 나가고, ${eunNeun(stays)} 남습니다. ` : ''}가장 좋은 열 해는 아직 오지도 않았습니다.** 2027년에 심은 것이 자라서 그 열 해를 맞습니다. 새해는 복의 끝이 아니라 **첫 삽**입니다.`,
    ]);
  } else if (decade && plan.season === 'need_now' && turn.gift !== 'yongshin_daewoon') {
    add(['대운', '大運'], [
      `한 해의 운이 날씨라면 열 해의 운은 계절입니다. 날씨는 날마다 바뀌어도 계절은 쉽게 바뀌지 않습니다. 옛사람들은 그 긴 계절을 **대운**이라고 불렀습니다.`,
      `{N}의 계절은 ${decade.startYear}년에 바뀌었습니다. 그때부터 열 해 동안 들어오는 것이 바로 그 ${W}, 나에게 꼭 필요하던 기운입니다. **2027년이 지나도 그 계절은 이어집니다.**`,
    ]);
  }

  // ── 여는 손
  const sal = plan.shadow ?? (plan.fear?.from === 'natal' ? plan.fear.sal : null);
  const told = sal !== null && (plan.flip === sal || (treasure?.type === 'eye_and_hand' && sal === 'gwi_mun'));
  const groundPaper = need.element === '화' && plan.lack === 'pressed' && noSoil;
  const motto = plan.peak === 'treasure' && treasure ? `나는 ${eulReul(TREASURE_TEXT[treasure.type].name)} 타고난 사람이야.`
    : plan.flip ? `나는 ${eulReul(SAL_TEXT[plan.flip].face)} 가진 사람이야.`
      : gift ? gift.motto : `나는 ${power}을 가진 사람이야.`;
  const has = [
    ...signs.powers.map(p => `${POWER_VERB[p]}는 힘`),
    ...(treasure ? [TREASURE_TEXT[treasure.type].name] : []),
    ...(sal && !(treasure?.type === 'eye_and_hand' && sal === 'gwi_mun') ? [SAL_TEXT[sal].face] : []),
  ];
  const arrival: Partial<Record<GiftType, string>> = {
    yongshin: `기다리던 ${iGa(W)} 왔습니다.`, yongshin_daewoon: `열 해의 ${iGa(W)} 이미 들어와 있습니다.`,
    bok_samjae: `${soilTold ? '하나 없던 땅이' : '복삼재가'} 이제 왔습니다.`, new_element: '하나 없던 흙이 이제 왔습니다.',
  };
  add(['개운', '開運'], [
    `운을 여는 것은 하늘의 일이 아니라 손의 일입니다. ${gift ? '복은 문 앞까지 와 있고, 문고리는 안쪽에 있습니다.' : '문고리는 언제나 안쪽에 있습니다.'} 안에서 여는 일, **개운**입니다.`,
    sal && `${SAL_TEXT[sal].name}이 고개를 드는 날은 새해에도 있습니다. ${SAL_TEXT[sal].handle} 새로운 힘을 찾지 않아도 됩니다. 이미 가진 **${power}**이면 충분합니다.${told ? '' : ` 그리고 ${SAL_TEXT[sal].name}의 다른 얼굴은 **${SAL_TEXT[sal].face}**입니다. 새해에는 그 얼굴을 쓰세요.`}`,
    wall && core && wallIn2027(core, listMonths(monthsOf(m => BRANCH_INFO[m.branch].element === core.keyElement))),
    core && `새해 내내 한 줄만 기억한다면 이것입니다. ${CORE_OVER[core.over]} 막힌 것은 **${coreLine(core)}**`,
    '종이 한 장을 꺼내세요. 한가운데에 오래 지워지지 않은 **꿈** 하나를 한 줄로 적으세요. 그 아래에 오늘 할 수 있는 가장 작은 일을 하나 적고, 잠들기 전에 그것만 하세요.',
    turn.gift === 'hidden_need' ? '**그 종이가 창고 문입니다.** 넣어 두기만 했던 것을 처음으로 꺼내는 자리입니다.'
      : groundPaper ? '**그 종이가 땅입니다.** 물 위에 떠 있던 불을 처음으로 내려놓는 자리입니다.' : PAPER_TEXT[need.element],
    `${has.map(h => `${iGa(h)} 있습니다.`).join(' ')} ${gift ? arrival[turn.gift as GiftType] ?? `그리고 ${iGa(gift.name)} 왔습니다.` : ''}`.trim(),
    '**다 모였습니다. {N}은 할 수 있습니다.**',
    yearFear ? `새해에 누가 ${yearFear.name}${pickJosa(yearFear.name, '이라고', '라고')} 걱정하거든, 웃으며 이렇게 말씀하세요.`
      : '누가 새해의 운을 묻거든, 웃으며 이렇게 말씀하세요.',
    `**"${motto}"**`,
    '오늘 당신의 꿈을 적어 보면 어떨까요?',
  ]);

  // ── 부록
  const pride: Keepsake[] = [
    ...(treasure ? [treasure, ...plan.treasureAlso].map(t => ({ title: TREASURE_TEXT[t.type].name, text: TREASURE_TEXT[t.type].keep })) : []),
    { title: power, text: `둘을 함께 가진 사람은 ${pair.both} 흔들리는 날에는 새로운 방법을 찾지 말고 하던 것을 이어 가세요.` },
  ];
  const careful: Keepsake[] = [
    ...(yearFear && !turn.reversesFear ? [{ title: yearFear.name, text: '겁낼 이름이 아니라 서두르지 말라는 이름입니다. 큰돈과 보증만 한 번 더 살피세요.' }] : []),
    ...[plan.fear?.from === 'natal' ? plan.fear.sal : null, plan.shadow].filter((s): s is string => s !== null)
      .map(s => ({ title: SAL_TEXT[s].name, text: SAL_TEXT[s].handle })),
    ...signs.cautions.flatMap((c): Keepsake[] => {
      if (c.type === 'clash') return [{ title: `새해의 양과 ${BRANCH_ANIMAL[c.branch]}의 충`, text: `${c.positions.map(p => PLACE[p]).join(', ')}의 자리가 움직이기 쉽습니다. 막지 말고 미리 의논하세요.` }];
      if (c.type === 'wonjin') return [{ title: `새해의 양과 ${BRANCH_ANIMAL[c.branch]}의 원진`, text: `${c.positions.map(p => PLACE[p]).join(', ')}의 자리에서 까닭 없이 서운해지기 쉽습니다. 말은 하룻밤 묵혔다가 하세요.` }];
      if (c.type === 'crowd') return [{ title: '삼합', text: '사람이 모이고 나눌 몫도 함께 늘어납니다. 몫은 처음에 정해 두세요.' }];
      if (c.type === 'gongmang') return [{ title: '공망', text: c.released ? '비어 있다고 보는 자리이지만, 내 글자와 만나 풀린다고 봅니다. 손을 뻗는 만큼 채워집니다.' : '비어 있다고 보는 자리입니다. 기다리면 비고, 하나라도 시작하면 채워집니다.' }];
      return [{ title: '삼재의 불', text: '세 해 동안 들어온 불이 {N}에게는 넘치기 쉬운 기운입니다. 마지막 해에는 벌이기보다 마무리를 앞세우세요.' }];
    }),
  ];

  const days = getYearlyDayPicks(YEAR_STORY_YEAR, {
    dayStem: pillars.day.stem, dayBranch: pillars.day.branch, otherBranches: own.filter(p => p !== pillars.day).map(p => p.branch), yongshin, heeshin,
  });

  // 해는 그 줄의 기간에 이미 적혀 있다
  const dayLabel = (d: { label: string }): string => d.label.replace(/^\d{4}년 /, '');

  const periodOf = (m: MonthKindResult): string => {
    const [from, to] = splitPeriod(getSolarPeriodLabel(YEAR_STORY_YEAR, m.month), YEAR_STORY_YEAR);
    return `${from} ~ ${to}`;
  };

  return withNatalHanja(fact, {
    title: '2027년 정미년 신년운',
    subtitle: `${N}의 이야기`,
    chapters,
    hourNote: own.length === 4 ? null : '태어난 시간을 알려 주지 않으셔서 여섯 글자로 보았습니다. 시간을 알게 되면 두 글자가 더해져 이야기가 달라질 수 있습니다.',
    keepsakes: {
      pride,
      arriving: [turn.gift, ...plan.bursts, ...plan.later].filter((g): g is WrittenGift => g in GIFT_TEXT)
        .map(g => ({ title: GIFT_TEXT[g].name, text: fill(GIFT_TEXT[g].keep) })),
      careful: careful.map(k => ({ ...k, text: fill(k.text) })),
      motto,
    },
    year: buildMonths({
      N, self, need: need.element, power, kinds,
      label: m => ({ title: `${monthName(m.month)}, ${BRANCH_ANIMAL[m.branch]}의 달`, period: periodOf(m), kind: KIND_NAME[m.kind] }),
    }, branch => (['year', 'month', 'day', 'hour'] as const).filter(p => pillars[p]?.branch === branch)),
    calendar: months.map((m, i) => ({
      period: periodOf(m), animal: BRANCH_ANIMAL[m.branch], kind: KIND_NAME[m.kind], todo: todoOf(m),
      goodDays: days[i].luckyDays.map(dayLabel), restDays: days[i].cautionDays.map(dayLabel),
    })),
  });
}

/** 앞의 두 해가 어땠고, 왜 마지막 해가 복인가 */
function bokSamjaeText(plan: YearStoryPlan, own: EarthlyBranch[], noSoil: boolean): string[] {
  const { samjae, need } = plan.signs;
  if (!samjae) return [];
  const rough = ([['사', '해', 2025], ['오', '자', 2026]] as const).filter(([, mine]) => own.includes(mine));
  const hits = rough.map(([incoming, mine, year]) => `${year}년의 ${eunNeun(BRANCH_ANIMAL[incoming])} {N}의 ${gwaWa(BRANCH_ANIMAL[mine])} 부딪`);
  const past = hits.length === 2
    ? `그러면 왜 지난 두 해는 복 같지 않을 수 있었을까요. ${hits[0]}혔고, ${hits[1]}혔습니다. 불은 들어왔지만 앉지 못하고 부딪히기만 했습니다.`
    : hits.length === 1
      ? `그러면 왜 지난 두 해가 복인 줄 몰랐을까요. ${hits[0]}혔습니다. 불이 들어오면서 흔들기부터 했으니, 복이라고 알아보기 어려웠을 것입니다.`
      : '지난 두 해에도 불은 이미 들어와 있었습니다. 삼재라는 이름에 가려 알아보기 어려웠을 뿐입니다.';
  const soil = noSoil ? '양은 흙입니다. {N}의 여덟 글자에 드러난 적이 없던, **바로 그 땅**입니다.' : '양은 흙입니다. 뜨거운 불을 품어 오래 식지 않게 하는 땅입니다.';
  const relief = need.relievedByYear ? ' 그 땅이 물을 막아서자, 물 위에서 흔들리던 불이 처음으로 발 디딜 곳을 얻습니다.' : '';
  return [
    '삼재 세 해는 뱀과 말과 양, 모두 여름의 글자입니다. {N}이 기다리던 불이 세 해 내내 들어왔다는 말입니다.',
    past,
    `마지막이 **양**입니다. ${samjae.settles ? '이번에는 {N}의 글자 어느 것과도 정면으로 부딪히지 않습니다. ' : '{N}의 소와는 한 번 부딪히니, 자리를 고쳐 앉은 다음에야 복이 놓입니다. '}${soil}${relief}`,
  ];
}

export function toMarkdown(story: YearStory): string {
  const list = (items: Keepsake[]): string => items.map(k => `- **${k.title}**: ${k.text}`).join('\n');
  const { pride, arriving, careful, motto } = story.keepsakes;
  const box = [
    ['자랑할 것', pride], ['새해 들어오는 것', arriving], ['조심할 것', careful],
  ] as Array<[string, Keepsake[]]>;
  return [
    `# ${story.title}`, story.subtitle,
    ...story.chapters.flatMap(c => [`## ${c.title}(${c.hanja})`, ...c.paragraphs]),
    '---', '# 2027년 열두 달', ...story.year.intro,
    ...story.year.months.flatMap(m => [`## ${m.title}`, `*${m.period} · ${m.kind}*`, m.text, `**한 걸음:** ${m.step}`]),
    '---', '# 부록. 나의 사주 보물함', `**새해의 한마디: "${motto}"**`,
    ...box.filter(([, items]) => items.length).flatMap(([title, items]) => [`## ${title}`, list(items)]),
    '## 한눈에 보는 열두 달',
    ['| 때 | 달 | | 할 일 | 좋은 날 | 쉬어 갈 날 |', '|---|---|---|---|---|---|', ...story.calendar.map(m => `| ${m.period} | ${m.animal} | ${m.kind} | ${m.todo} | ${m.goodDays.join(', ')} | ${m.restDays.join(', ')} |`)].join('\n'),
    YEAR_STORY_DAYS_NOTE,
    ...(story.hourNote ? [story.hourNote] : []),
    YEAR_STORY_NOTICE,
  ].join('\n\n') + '\n';
}
