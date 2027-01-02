/**
 * 벽의 해법서 스무 편 (docs/saju-standard.md 5장 "벽의 해법서 스무 편")
 * - 어떤 글을 펼지는 readWall 하나가 정한다. 여기서 다시 고르지 않는다
 * - 글은 편마다 써 두었고, 여기서는 그 사람의 글자, 자리, 때만 끼운다
 */

import { BRANCH_INFO, STEM_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../../core/types.js';
import { getSolarPeriodLabel } from '../../../modules/daily-fortune/auspicious-day-engine.js';
import { BRANCH_ANIMAL, LUCK_MONTH_BRANCHES, type NatalPosition } from '../../../modules/luck/month-kind-engine.js';
import { GWIMUN_PAIRS, WONJIN_PAIRS } from '../../../modules/relationship/branch-harm-destruction.js';
import {
  POWER_NAME, powerOf, readCore, readCoreTurn, readWall, readYearSigns, type CoreTurn, type PowerType, type WallReading, type YearSignsFact,
} from '../../../modules/year-signs/index.js';
import { splitPeriod } from '../month-flow/index.js';
import type { SelfIntroFact } from '../month-flow/self-intro.js';
import { buildGwimunStory, GWIMUN_STORY_YEAR, type SalStory } from '../sal-story/gwimun-story.js';
import { pickJosa } from '../text/josa.js';
import { BUILD_BOOKS } from './books/build.js';
import { ENDURE_BOOKS } from './books/endure.js';
import { GUARD_BOOKS } from './books/guard.js';
import { LEARN_BOOKS } from './books/learn.js';
import { NURTURE_BOOKS } from './books/nurture.js';
import type { BookKey, Slot, WallBooks } from './types.js';
import { WAY } from './ways.js';

/** 배우는 힘의 귀문관은 본보기 글(sal-story)을 그대로 쓰므로 여기에 없다 */
export const WALL_BOOKS: WallBooks = { ...LEARN_BOOKS, ...ENDURE_BOOKS, ...NURTURE_BOOKS, ...BUILD_BOOKS, ...GUARD_BOOKS };

export interface WallBookInput {
  /** 그해에 지나는 대운 */
  decade?: { stem: HeavenlyStem; branch: EarthlyBranch; startYear: number };
}

const YEAR = GWIMUN_STORY_YEAR;
const AT: Record<NatalPosition, string> = { year: '태어난 해', month: '태어난 달', day: '태어난 날', hour: '태어난 시간' };
const COUNT = ['없음', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱'];
const gwaWa = (all: string, next: string): string => `${all}${pickJosa(all, '과', '와')} ${next}`;
/** 둘은 '와'로 잇고, 셋부터는 쉼표로 늘어놓는다 */
const names = (all: string[]): string => (all.length > 2 ? all.join(', ') : all.reduce(gwaWa));
const iGa = (w: string): string => w + pickJosa(w, '이', '가');
const monthName = (index: number): string => (index === 11 ? '이듬해 1월' : `${index + 2}월`);

/** 막는 힘이 가장 잘 드러나는 자리. 앞에 있는 것을 쓴다 */
const SEAT: ReadonlyArray<[NatalPosition, string]> = [
  ['month', '태어난 달은 일터와 형제의 자리라고 봅니다. 그래서 이 모습은 일하는 곳에서 자주 나오기 쉽습니다.'],
  ['day', '태어난 날은 나와 가장 가까운 사람의 자리라고 봅니다. 밖에서는 티가 나지 않아도, 가까운 사람 앞에서는 이 모습이 나오기 쉽습니다.'],
  ['year', '태어난 해는 집안의 자리라고 봅니다. 그래서 어릴 때부터 몸에 밴 모습일 수 있습니다.'],
  ['hour', '태어난 시간은 자식과 훗날의 자리라고 봅니다. 그래서 나이가 들수록 이 모습이 또렷해지기 쉽습니다.'],
];

const YEAR_TURN: Record<CoreTurn, string> = {
  key: '2027년은 정미년입니다. {N}에게는 **벽이 낮아지는 해**입니다. 막힌 것을 풀어 주는 기운이 한 해 내내 들어와 있습니다. 같은 힘을 들여도 예전보다 수월하게 넘기 쉽습니다.',
  over: '2027년은 정미년입니다. {N}에게는 **벽이 높아지기 쉬운 해**입니다. 나쁜 해라는 말이 아닙니다. 늘 하던 대로 하면 벽도 늘 하던 만큼 더 높아지니, 푸는 쪽으로 먼저 움직이라는 뜻입니다.',
  plain: '2027년은 정미년입니다. {N}에게는 **벽이 그대로인 해**입니다. 해가 대신 넘겨주지는 않지만 막아서지도 않습니다. 내가 움직인 만큼 그대로 달라지는 해입니다.',
};
const DECADE_TURN: Record<CoreTurn, string> = {
  key: '지금 지나는 열 해의 운에도 푸는 기운이 들어 있습니다. {Y}년부터 열 해는 이 벽을 넘는 연습을 하기에 좋은 시기입니다.',
  over: '지금 지나는 열 해의 운에는 막는 힘이 함께 들어 있습니다. {Y}년 무렵부터 벽이 더 높게 느껴졌다면 그 때문일 수 있습니다. 사람이 약해진 것이 아닙니다.',
  plain: '{Y}년부터 지나는 열 해의 운은 이 벽을 높이지도 낮추지도 않습니다. 그래서 올해 무엇을 하느냐가 더 크게 남습니다.',
};

/** 마를 만든 글자. 그 글자의 달에 벽이 다시 높아진다 */
function readLetters(fact: YearSignsFact, { sal, at }: WallReading): EarthlyBranch[] {
  if (!sal || !at) return [];
  const { year, month, day } = fact.four_pillars;
  const mine = fact.four_pillars[at]!.branch;
  if (sal !== 'gwi_mun' && sal !== 'won_jin') return [mine];
  const own = [year.branch, month.branch, day.branch]; // 해 → 달 → 날의 차례로 부른다
  const other = sal === 'won_jin' ? WONJIN_PAIRS[mine].partner : GWIMUN_PAIRS.find(p => p.includes(mine))!.find(b => b !== mine)!;
  return [mine, other].sort((a, b) => own.indexOf(a) - own.indexOf(b));
}

export const bookKeyOf = ({ wall, sal }: WallReading): BookKey => `${wall}/${sal ?? 'none'}`;

/** 넷째 기준까지 산 글에는 벽이 없으므로 null이다. 다른 해의 글은 아직 없다 */
export function buildWallBook(fact: YearSignsFact, name: string, input: WallBookInput = {}, year: number = YEAR): SalStory | null {
  if (year !== YEAR) return null;
  const [over] = readYearSigns(fact, YEAR).powers;
  const wall = readWall(fact, over);
  const core = readCore(fact, over);
  if (!wall || !core) return null;
  if (wall.wall === 'learn' && wall.sal === 'gwi_mun') return buildGwimunStory(fact as SelfIntroFact, name);
  const book = WALL_BOOKS[bookKeyOf(wall)];
  const way = WAY[core.over][core.key];
  if (!book || !way) return null;

  const { day } = fact.four_pillars;
  const self = STEM_INFO[day.stem].element;
  const seats = (['year', 'month', 'day', 'hour'] as const).flatMap((at): Array<[NatalPosition, PowerType]> => {
    const p = fact.four_pillars[at];
    if (!p) return [];
    const branch: [NatalPosition, PowerType] = [at, powerOf(self, BRANCH_INFO[p.branch].element)];
    return at === 'day' ? [branch] : [[at, powerOf(self, STEM_INFO[p.stem].element)], branch];
  });
  const at = (power: PowerType): NatalPosition[] => seats.filter(([, p]) => p === power).map(([where]) => where);
  const overAt = at(core.over);
  const keyCount = at(core.key).length;

  const places = names([...new Set(overAt)].map(p => AT[p]));
  const seatLine = SEAT.find(([p]) => overAt.includes(p))![1];
  // 수가 같은 힘이 또 있으면 가장 많다고 하지 않는다
  const tied = (Object.keys(POWER_NAME) as PowerType[]).some(p => p !== core.over && at(p).length === overAt.length);
  const letters = `${tied ? `{N}의 사주에서 맨 앞에 서는 것은 ${POWER_NAME[core.over]}입니다.` : `{N}의 사주에는 ${iGa(POWER_NAME[core.over])} 가장 많습니다.`} 나를 뜻하는 글자를 뺀 ${seats.length === 7 ? '일곱' : '다섯'} 글자 가운데 **${COUNT[overAt.length]}**, ${places}에 있습니다. ${seatLine}`;

  const key = POWER_NAME[core.key];
  const state = keyCount === 0 ? `그런데 {N}의 글자에는 이 힘이 보이지 않습니다. 몰라서 못 한 것이 아니라, 하려고 할 때 꺼내 쓸 것이 넉넉하지 않았습니다. **타고나지 않은 힘은 날마다 조금씩 들여오면 됩니다.**`
    : keyCount === 1 ? `{N}도 ${key}을 타고났습니다. 다만 한 글자뿐이라 ${POWER_NAME[core.over]}에 쉽게 묻힙니다. **없는 것이 아니라 차례가 잘 오지 않았던 것입니다.**`
      : `{N}은 ${key}도 ${COUNT[keyCount]} 타고났습니다. **이미 가진 힘입니다.** 먼저 꺼내 쓰는 버릇이 들지 않았을 뿐입니다.`;

  const monthsOf = (test: (b: EarthlyBranch) => boolean): number[] => LUCK_MONTH_BRANCHES.flatMap((b, i) => (test(b) ? [i] : []));
  const ofElement = (el: FiveElement) => (b: EarthlyBranch): boolean => BRANCH_INFO[b].element === el;
  const mine = readLetters(fact, wall);
  const high = monthsOf(mine.length ? b => mine.includes(b) : ofElement(core.overElement));
  const low = monthsOf(ofElement(core.keyElement));
  const both = high.filter(i => low.includes(i));
  const list = (months: number[]): string => names(months.map(monthName));
  const head = (months: number[]): string => (mine.length
    ? `**${names(months.map(i => `${monthName(i)}, ${BRANCH_ANIMAL[LUCK_MONTH_BRANCHES[i]]}의 달`))}입니다.**` : `**${list(months)}입니다.**`);
  const overlap = both.length ? ` 그런데 ${list(both)}에는 푸는 기운도 함께 들어옵니다. 흔들리더라도 가라앉기 쉬운 때입니다.` : '';
  const flow = [
    { first: high[0], text: `${head(high)} ${book.high}${overlap}` },
    { first: low[0], text: `**${list(low)}입니다.** ${book.low}` },
  ].sort((a, b) => a.first - b.first).map(f => f.text);

  const { decade } = input;
  const slots: Record<Slot, string[]> = {
    '@LETTERS': [letters],
    '@WHY': [way.why, state],
    '@YEAR': [
      YEAR_TURN[readCoreTurn(core, '정', '미')],
      ...(decade ? [DECADE_TURN[readCoreTurn(core, decade.stem, decade.branch)].replaceAll('{Y}', String(decade.startYear))] : []),
    ],
    '@MONTHS': flow,
    '@WAY': [way.way],
  };
  const places2 = mine.map(b => {
    const where = (['year', 'month', 'day'] as const).find(p => fact.four_pillars[p].branch === b)!;
    return `${AT[where]}의 ${BRANCH_ANIMAL[b]}`;
  });
  const fill = (text: string): string => text
    .replaceAll('{PAIR}', places2.length ? places2.reduce(gwaWa) : '')
    .replaceAll('{ANI}', mine.length ? BRANCH_ANIMAL[mine[0]] : '')
    .replaceAll('{AT}', wall.at ? AT[wall.at] : '')
    .replaceAll('{N}', `${name}님`);

  const rows = (months: number[], text: string) => months
    .reduce<number[][]>((runs, m) => (runs.at(-1)?.at(-1) === m - 1 ? [...runs.slice(0, -1), [...runs.at(-1)!, m]] : [...runs, [m]]), [])
    .map(run => ({
      first: run[0], text,
      period: `${splitPeriod(getSolarPeriodLabel(YEAR, run[0] + 1), YEAR)[0]} ~ ${splitPeriod(getSolarPeriodLabel(YEAR, run.at(-1)! + 1), YEAR)[1]}`,
    }));

  return {
    title: book.title,
    subtitle: `${name}님의 2027년 이야기`,
    chapters: book.chapters.map(([title, hanja, paragraphs]) => ({
      title, hanja, paragraphs: paragraphs.flatMap(p => slots[p as Slot] ?? [p]).map(fill),
    })),
    calendar: [...rows(high, book.marks[0]), ...rows(low, book.marks[1])]
      .sort((a, b) => a.first - b.first).map(({ period, text }) => ({ period, text })),
  };
}
