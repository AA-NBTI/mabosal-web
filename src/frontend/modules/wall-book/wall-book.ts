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
import { BRANCH_HANJA, STEM_HANJA } from '../../../modules/saju-ledger/index.js';
import {
  POWER_NAME, powerOf, readCore, readCoreTurn, readWall, readYearSigns, type CoreTurn, type PowerType, type WallReading, type YearSignsFact,
} from '../../../modules/year-signs/index.js';
import { splitPeriod } from '../month-flow/index.js';
import { ELEMENT_WORD, type SelfIntroFact } from '../month-flow/self-intro.js';
import { buildGwimunStory, eightLetters, GWIMUN_STORY_YEAR, SELF, type SalStory } from '../sal-story/gwimun-story.js';
import { pickJosa } from '../text/josa.js';
import { animalHanja, withNatalHanja, writesHanja } from '../text/natal-hanja.js';
import { BUILD_BOOKS } from './books/build.js';
import { ENDURE_BOOKS } from './books/endure.js';
import { GUARD_BOOKS } from './books/guard.js';
import { LEARN_BOOKS } from './books/learn.js';
import { NURTURE_BOOKS } from './books/nurture.js';
import type { BookKey, Slot, WallBooks } from './types.js';
import { ELEMENT_HANJA, OVER_LINE, WAY } from './ways.js';

/** 배우는 힘의 귀문관은 본보기 글(sal-story)을 그대로 쓰므로 여기에 없다 */
export const WALL_BOOKS: WallBooks = { ...LEARN_BOOKS, ...ENDURE_BOOKS, ...NURTURE_BOOKS, ...BUILD_BOOKS, ...GUARD_BOOKS };

export interface WallBookInput {
  /** 그해에 지나는 대운 */
  decade?: { stem: HeavenlyStem; branch: EarthlyBranch; startYear: number };
}

const YEAR = GWIMUN_STORY_YEAR;
const AT: Record<NatalPosition, string> = { year: '태어난 해', month: '태어난 달', day: '태어난 날', hour: '태어난 시간' };
const COUNT = ['없음', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱'];
const SEATS = ['year', 'month', 'day', 'hour'] as const;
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
  key: '그래서 2027년은 {N}에게 **벽이 낮아지는 해**입니다. 막힌 것을 풀어 주는 기운이 한 해 내내 들어와 있습니다. 같은 힘을 들여도 예전보다 수월하게 넘기 쉽습니다.',
  over: '그래서 2027년은 {N}에게 **벽이 높아지기 쉬운 해**입니다. 나쁜 해라는 말이 아닙니다. 늘 하던 대로 하면 벽도 늘 하던 만큼 더 높아지니, 푸는 쪽으로 먼저 움직이라는 뜻입니다.',
  plain: '그래서 2027년은 {N}에게 **벽이 그대로인 해**입니다. 해가 대신 넘겨주지는 않지만 막아서지도 않습니다. 내가 움직인 만큼 그대로 달라지는 해입니다.',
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

/** 배우는 힘에 귀문관이 든 사주. 본보기 글인 귀문관살을 그대로 편다 */
export function usesGwimunStory(fact: YearSignsFact): boolean {
  const wall = writesHanja(fact) ? readWall(fact, readYearSigns(fact, YEAR).powers[0]) : null;
  return wall?.wall === 'learn' && wall.sal === 'gwi_mun';
}

/** 다섯째 기준까지 산 글에는 이 글이 없었으므로 null이다. 다른 해의 글은 아직 없다 */
export function buildWallBook(fact: YearSignsFact, name: string, input: WallBookInput = {}, year: number = YEAR): SalStory | null {
  if (year !== YEAR || !writesHanja(fact)) return null;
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
  type Letter = { at: NatalPosition; power: PowerType; text: string };
  const letters = SEATS.flatMap((at): Letter[] => {
    const p = fact.four_pillars[at];
    if (!p) return [];
    const branch = { at, power: powerOf(self, BRANCH_INFO[p.branch].element), text: `${p.branch}(${BRANCH_HANJA[p.branch]})` };
    // 태어난 날의 윗글자는 나 자신이라 세지 않는다
    return at === 'day' ? [branch] : [{ at, power: powerOf(self, STEM_INFO[p.stem].element), text: `${p.stem}(${STEM_HANJA[p.stem]})` }, branch];
  });
  const of = (power: PowerType): Letter[] => letters.filter(l => l.power === power);
  /** 태어난 해에 기(己), 태어난 달에 축(丑) */
  const spell = (list: Letter[]): string => SEATS.flatMap(at => {
    const here = list.filter(l => l.at === at).map(l => l.text);
    return here.length ? [`${AT[at]}에 ${here.reduce(gwaWa)}`] : [];
  }).join(', ');
  const overs = of(core.over);
  const keys = of(core.key);
  const overWord = ELEMENT_WORD[core.overElement];
  const keyWord = ELEMENT_WORD[core.keyElement];

  // 수가 같은 힘이 또 있으면 가장 많다고 하지 않는다
  const tied = (Object.keys(POWER_NAME) as PowerType[]).some(p => p !== core.over && of(p).length >= overs.length);
  const seatLine = SEAT.find(([p]) => overs.some(l => l.at === p))![1];
  const ownLetters = [
    `{N}은 **${day.stem}${self}(${STEM_HANJA[day.stem]}${ELEMENT_HANJA[self]})**, ${SELF[day.stem]}${pickJosa(SELF[day.stem], '으로', '로')} 태어났습니다. ${OVER_LINE[core.over][self]} 그래서 ${iGa(overWord)} {N}에게는 **${POWER_NAME[core.over]}**입니다.`,
    `{N}의 글자를 보면 ${spell(overs)}, ${overs.length > 1 ? '이렇게 ' : ''}${iGa(overWord)} **${COUNT[overs.length]}** 있습니다. 나를 뜻하는 글자를 뺀 ${letters.length === 7 ? '일곱' : '다섯'} 글자 가운데 ${tied ? '맨 앞에 서는 기운입니다' : '가장 많은 기운입니다'}. ${seatLine}`,
  ];

  // 푸는 글자가 막는 글자와 한 기둥에 있으면 왜 묻히는지를 그 글자로 말한다
  const beside = keys.length === 1 ? overs.find(l => l.at === keys[0].at) : undefined;
  const state = keys.length === 0 ? `이 힘은 ${keyWord}에서 옵니다. 그런데 {N}의 글자에는 ${iGa(keyWord)} 보이지 않습니다. 몰라서 못 한 것이 아니라, 하려고 할 때 꺼내 쓸 것이 넉넉하지 않았습니다. **타고나지 않은 힘은 날마다 조금씩 들여오면 됩니다.**`
    : keys.length === 1 ? `이 힘은 ${keyWord}에서 옵니다. {N}도 타고났습니다. ${spell(keys)}, ${keyWord} 하나입니다. ${beside
      ? `그런데 같은 기둥에 ${beside.text}${pickJosa(beside.text, '이', '가')} 함께 서 있습니다. ${POWER_NAME[core.over]}이 바로 곁에서 먼저 나서니, 이 글자는 늘 한 걸음 늦었습니다.`
      : `다만 하나뿐이라 ${POWER_NAME[core.over]}에 쉽게 묻힙니다.`} **없는 것이 아니라 차례가 잘 오지 않았던 것입니다.**`
      : `이 힘은 ${keyWord}에서 옵니다. {N}은 ${spell(keys)}, ${keyWord}도 ${COUNT[keys.length]} 타고났습니다. **이미 가진 힘입니다.** 먼저 꺼내 쓰는 버릇이 들지 않았을 뿐입니다.`;
  const yearLetters = `2027년은 정미년(丁未年)입니다. 하늘의 글자 정(丁)은 불이고, 땅의 글자 미(未)는 흙입니다. {N}에게 불은 ${POWER_NAME[powerOf(self, '화')]}, 흙은 ${POWER_NAME[powerOf(self, '토')]}입니다.`;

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
    '@LETTERS': ownLetters,
    '@WHY': [way.why, state],
    '@YEAR': [
      `${yearLetters} ${YEAR_TURN[readCoreTurn(core, '정', '미')]}`,
      ...(decade ? [DECADE_TURN[readCoreTurn(core, decade.stem, decade.branch)].replaceAll('{Y}', String(decade.startYear))] : []),
    ],
    '@MONTHS': flow,
    '@WAY': [way.way],
  };
  const places2 = mine.map(b => {
    const where = (['year', 'month', 'day'] as const).find(p => fact.four_pillars[p].branch === b)!;
    return `${AT[where]}의 ${animalHanja(b)}`;
  });
  const fill = (text: string): string => text
    .replaceAll('{PAIR}', places2.length ? places2.reduce(gwaWa) : '')
    .replaceAll('{ANI}', mine.length ? animalHanja(mine[0]) : '')
    .replaceAll('{AT}', wall.at ? AT[wall.at] : '')
    .replaceAll('{N}', `${name}님`);

  const rows = (months: number[], text: string) => months
    .reduce<number[][]>((runs, m) => (runs.at(-1)?.at(-1) === m - 1 ? [...runs.slice(0, -1), [...runs.at(-1)!, m]] : [...runs, [m]]), [])
    .map(run => ({
      first: run[0], text,
      period: `${splitPeriod(getSolarPeriodLabel(YEAR, run[0] + 1), YEAR)[0]} ~ ${splitPeriod(getSolarPeriodLabel(YEAR, run.at(-1)! + 1), YEAR)[1]}`,
    }));

  return withNatalHanja(fact, {
    title: book.title,
    letters: eightLetters(book.chapters.map(([title, hanja]) => ({ title, hanja }))),
    subtitle: `${name}님의 2027년 이야기`,
    chapters: book.chapters.map(([title, hanja, paragraphs]) => ({
      title, hanja, paragraphs: paragraphs.flatMap(p => slots[p as Slot] ?? [p]).map(fill),
    })),
    calendar: [...rows(high, book.marks[0]), ...rows(low, book.marks[1])]
      .sort((a, b) => a.first - b.first).map(({ period, text }) => ({ period, text })),
  });
}
