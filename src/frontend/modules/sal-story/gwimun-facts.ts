/**
 * 귀문관살 이야기에 끼울 사실만 뽑는다. 문장은 gwimun-story.ts가 맡는다.
 * - 태어난 시간에서만 생기는 귀문관살은 이야기의 주인공으로 세우지 않는다 (기준서 1장 ⑤)
 */

import { BRANCH_INFO, STEM_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../../core/types.js';
import { NOBLE_BRANCHES, getSolarPeriodLabel } from '../../../modules/daily-fortune/auspicious-day-engine.js';
import { LUCK_MONTH_BRANCHES } from '../../../modules/luck/month-kind-engine.js';
import { GWIMUN_PAIRS } from '../../../modules/relationship/branch-harm-destruction.js';
import { ELEMENT_CONTROLS, ELEMENT_PRODUCES } from '../../../modules/saju-core/ten-gods.js';
import { resolveYongshinFromFact } from '../../../modules/saju-core/yongshin-resolver.js';
import { splitPeriod } from '../month-flow/index.js';
import type { SelfIntroFact } from '../month-flow/self-intro.js';

/** 태어난 시간은 주인공이 되지 못하므로 여기에 없다 */
export type DoorPosition = 'year' | 'month' | 'day';
/** 필요한 기운이 나에게 무엇인가: 꺼냄, 받쳐 줌, 같은 편, 결과, 매듭 */
export type NeedRelation = 'output' | 'support' | 'peer' | 'result' | 'order';
/** 필요한 기운을 어떤 모습으로 타고났나: 눌림, 없음, 적음, 있음 */
export type NeedState = 'pressed' | 'none' | 'few' | 'enough';

export interface FlowMonth {
  /** 0 = 인월(2월) … 11 = 축월(이듬해 1월) */
  index: number;
  branch: EarthlyBranch;
  from: string;
  to: string;
}

export interface DoorMonth extends FlowMonth {
  /** 들어온 글자가 만나는 내 글자와 그 자리 */
  meets: EarthlyBranch;
  position: DoorPosition;
  /** 필요한 기운을 누르는 기운이 달의 윗글자로 함께 들어오는가 */
  pressing: boolean;
}

export interface GwimunFacts {
  dayStem: HeavenlyStem;
  monthBranch: EarthlyBranch;
  hourBranch: EarthlyBranch | null;
  /** 해 → 달 → 날의 차례 */
  pair: [{ position: DoorPosition; branch: EarthlyBranch }, { position: DoorPosition; branch: EarthlyBranch }];
  need: FiveElement;
  needRelation: NeedRelation;
  needState: NeedState;
  needCount: number;
  /** 한 해의 윗글자와 같은 글자를 타고난 자리 */
  sameStemAt: 'year' | 'month' | 'hour' | null;
  doors: [DoorMonth, DoorMonth];
  /** 필요한 기운이 들어오는 때. 이어진 달은 하나로 묶는다 */
  helps: Array<{ first: FlowMonth; last: FlowMonth }>;
  /** 그해의 아랫글자가 귀인인가 */
  yearIsNoble: boolean;
  /** 그해의 아랫글자가 문을 만든 두 글자 가운데 하나인가 */
  yearHoldsDoor: boolean;
}

const STEMS = Object.keys(STEM_INFO) as HeavenlyStem[];
const POSITIONS: DoorPosition[] = ['year', 'month', 'day'];
/** 부딪히는 자리의 차례: 날 → 달 → 해 */
const WEIGHT: Record<DoorPosition, number> = { day: 3, month: 2, year: 1 };

function relationOf(self: FiveElement, need: FiveElement): NeedRelation {
  if (self === need) return 'peer';
  if (ELEMENT_PRODUCES[self] === need) return 'output';
  if (ELEMENT_PRODUCES[need] === self) return 'support';
  return ELEMENT_CONTROLS[self] === need ? 'result' : 'order';
}

export function readGwimunFacts(fact: SelfIntroFact, year: { year: number; stem: HeavenlyStem; branch: EarthlyBranch }): GwimunFacts | null {
  const pillars = fact.four_pillars;
  const at = (position: DoorPosition): EarthlyBranch => pillars[position].branch;

  const found = GWIMUN_PAIRS.flatMap(([a, b]) => POSITIONS.flatMap(p => POSITIONS
    .filter(q => at(p) === a && at(q) === b)
    .map(q => [p, q].sort((x, y) => POSITIONS.indexOf(x) - POSITIONS.indexOf(y)) as [DoorPosition, DoorPosition])));
  if (!found.length) return null;
  const [first, second] = found.reduce((best, now) =>
    (WEIGHT[now[0]] + WEIGHT[now[1]] > WEIGHT[best[0]] + WEIGHT[best[1]] ? now : best));

  const { yongshin: need } = resolveYongshinFromFact(fact);
  const month = (index: number): FlowMonth => {
    const [from, to] = splitPeriod(getSolarPeriodLabel(year.year, index + 1), year.year);
    return { index, branch: LUCK_MONTH_BRANCHES[index], from, to };
  };
  const stemOfMonth = (index: number): HeavenlyStem => STEMS[((STEMS.indexOf(year.stem) % 5) * 2 + 2 + index) % 10];

  // 들어온 글자는 짝이 되는 글자를 건드린다. 토끼의 달에는 원숭이의 자리가 흔들린다
  const door = (incoming: DoorPosition, hit: DoorPosition): DoorMonth => {
    const base = month(LUCK_MONTH_BRANCHES.indexOf(at(incoming)));
    return { ...base, meets: at(hit), position: hit, pressing: ELEMENT_CONTROLS[STEM_INFO[stemOfMonth(base.index)].element] === need };
  };
  const doors = [door(first, second), door(second, first)].sort((a, b) => a.index - b.index) as [DoorMonth, DoorMonth];

  const helps: GwimunFacts['helps'] = [];
  LUCK_MONTH_BRANCHES.forEach((branch, index) => {
    if (BRANCH_INFO[branch].element !== need) return;
    const now = month(index);
    const last = helps[helps.length - 1];
    if (last && last.last.index === index - 1) last.last = now;
    else helps.push({ first: now, last: now });
  });

  const all = [pillars.year, pillars.month, pillars.day, ...(pillars.hour ? [pillars.hour] : [])];
  const inBranches = all.filter(p => BRANCH_INFO[p.branch].element === need).length;
  const stems = all.filter(p => STEM_INFO[p.stem].element === need);
  const needCount = inBranches + stems.length;
  const pressed = inBranches === 0 && stems.length > 0
    && stems.every(p => p !== pillars.day && ELEMENT_CONTROLS[BRANCH_INFO[p.branch].element] === need);

  return {
    dayStem: pillars.day.stem,
    monthBranch: pillars.month.branch,
    hourBranch: pillars.hour?.branch ?? null,
    pair: [{ position: first, branch: at(first) }, { position: second, branch: at(second) }],
    need,
    needRelation: relationOf(STEM_INFO[pillars.day.stem].element, need),
    needState: needCount === 0 ? 'none' : pressed ? 'pressed' : needCount <= 2 ? 'few' : 'enough',
    needCount,
    sameStemAt: (['month', 'year', 'hour'] as const).find(p => pillars[p]?.stem === year.stem) ?? null,
    doors,
    helps,
    yearIsNoble: NOBLE_BRANCHES[pillars.day.stem].includes(year.branch),
    yearHoldsDoor: at(first) === year.branch || at(second) === year.branch,
  };
}
