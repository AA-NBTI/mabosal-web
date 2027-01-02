/**
 * 해·대운·달의 좋고 나쁨을 정하는 단 하나의 규칙 (docs/saju-standard.md 4장). 날은 auspicious-day-engine의 readDay다.
 * 화면, 인생 창고, 근거 패킷, 감정서, 열두 달이 모두 여기를 부른다.
 *
 * 셋째 기준 (지금): 용신을 정할 때 쓴 강약과 계절로 다섯 기운에 값을 매기고(worth), 들어오는 두 글자의 값을 더한다.
 *   충·합·원진은 점수에 넣지 않는다. 그때 생기는 일을 풀어 주는 이야기에만 쓴다.
 * 첫째·둘째 기준 (worth가 null일 때): 용신·희신·넘치는 기운과 충·원진·육합의 점수를 더한다.
 *   전에 산 글을 그대로 열기 위해 남겨 둔다. 고치지 않는다.
 */

import { BRANCH_INFO, STEM_INFO } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../core/types.js';
import { branchRelations } from '../saju-ledger/relations.js';
import { HIDDEN_STEMS_DETAIL } from './hidden-stems.js';
import type { YongshinResult } from './yongshin-resolver.js';

export type YearOutlook = 'good' | 'steady' | 'caution';
export type YearRelationKind = '충' | '원진' | '육합';
export interface YearRelation { slot: string; kind: YearRelationKind; natalBranch?: string }

/** 점수를 매기는 데 쓰는 것. 용신을 정한 결과를 그대로 넘긴다 */
export type LuckBasis = Pick<YongshinResult, 'yongshin' | 'heeshin' | 'dominant' | 'worth'>;

type ElementFactorKind = 'yongshin' | 'heeshin' | 'excess' | 'welcome' | 'burden';
export type YearRuleFactor =
  | { kind: ElementFactorKind; points: number; element: FiveElement; from: 'stem' | 'branch' }
  | { kind: YearRelationKind; points: number; slot: string; natalBranch?: string };

export interface LuckReading {
  factors: YearRuleFactor[];
  points: number;
  outlook: YearOutlook;
}

const STEMS = Object.keys(STEM_INFO) as HeavenlyStem[];
/** 인월부터 축월까지 */
export const LUCK_MONTHS: EarthlyBranch[] = ['인', '묘', '진', '사', '오', '미', '신', '유', '술', '해', '자', '축'];

/** 그해 열두 달의 윗글자 (오호둔월법) */
export function monthStemsOf(year: number): HeavenlyStem[] {
  const yearStem = ((year - 4) % 10 + 10) % 10;
  return LUCK_MONTHS.map((_, i) => STEMS[((yearStem % 5) * 2 + 2 + i) % 10]);
}

// ── 셋째 기준 ─────────────────────────────────────────────

/** 아랫글자는 윗글자보다 무겁다 */
const BRANCH_WEIGHT = 1.5;
const GOOD_FROM = 3;
const CAUTION_TO = 0;
const round = (n: number): number => Math.round(n * 1000) / 1000;

/** 아랫글자의 값: 겉 기운이 절반, 속에 든 글자(날수 비율)가 절반 */
function branchWorth(worth: Record<FiveElement, number>, branch: EarthlyBranch): number {
  const hidden = HIDDEN_STEMS_DETAIL[branch].reduce((sum, h) => sum + h.ratio * worth[h.element], 0);
  return round(BRANCH_WEIGHT * (worth[BRANCH_INFO[branch].element] + hidden) / 2);
}

function worthFactors({ yongshin, heeshin, worth }: LuckBasis & { worth: Record<FiveElement, number> }, stem: HeavenlyStem, branch: EarthlyBranch): Array<Extract<YearRuleFactor, { element: FiveElement }>> {
  return (['stem', 'branch'] as const).map(from => {
    const element = from === 'stem' ? STEM_INFO[stem].element : BRANCH_INFO[branch].element;
    const points = from === 'stem' ? worth[element] : branchWorth(worth, branch);
    const kind: ElementFactorKind = points < 0 ? 'burden' : element === yongshin ? 'yongshin' : element === heeshin ? 'heeshin' : 'welcome';
    return { kind, points, element, from };
  }).filter(f => f.points !== 0);
}

// ── 첫째·둘째 기준 ────────────────────────────────────────

function relationFactors({ yongshin, heeshin, dominant }: LuckBasis, stem: HeavenlyStem, branch: EarthlyBranch, relations: YearRelation[]): YearRuleFactor[] {
  const factors: YearRuleFactor[] = [];
  for (const from of ['stem', 'branch'] as const) {
    const element = from === 'stem' ? STEM_INFO[stem].element : BRANCH_INFO[branch].element;
    if (element === yongshin) factors.push({ kind: 'yongshin', points: 2, element, from });
    else if (element === heeshin) factors.push({ kind: 'heeshin', points: 1, element, from });
    else if (element === dominant) factors.push({ kind: 'excess', points: -1, element, from });
  }
  for (const { slot, kind, natalBranch } of relations) {
    const points = kind === '육합' ? 1 : kind === '원진' ? -1 : slot === '일지' || slot === '월지' ? -2 : -1;
    factors.push({ kind, points, slot, natalBranch });
  }
  return factors;
}

/** 들어오는 아랫글자가 타고난 아랫글자들과 맺는 관계 가운데 점수에 들던 것 */
export function readYearRelations(incoming: EarthlyBranch, natal: Array<[string, EarthlyBranch]>): YearRelation[] {
  return natal.flatMap(([slot, natalBranch]) =>
    branchRelations(natalBranch, incoming)
      .filter((k): k is YearRelationKind => k === '충' || k === '원진' || k === '육합')
      .map(kind => ({ slot, kind, natalBranch })));
}

// ── 해와 대운 ─────────────────────────────────────────────

/** 들어오는 두 글자의 좋고 나쁨. 해와 대운을 같은 규칙으로 잰다. natal은 [자리 이름, 아랫글자] */
export function readLuck(basis: LuckBasis, stem: HeavenlyStem, branch: EarthlyBranch, natal: Array<[string, EarthlyBranch]>): LuckReading {
  const { worth } = basis;
  const factors = worth
    ? worthFactors({ ...basis, worth }, stem, branch)
    : relationFactors(basis, stem, branch, readYearRelations(branch, natal));
  const points = round(factors.reduce((sum, f) => sum + f.points, 0));
  const [good, caution] = worth ? [GOOD_FROM, CAUTION_TO] : [2, -1];
  return { factors, points, outlook: points >= good ? 'good' : points <= caution ? 'caution' : 'steady' };
}

/** 창고와 근거 패킷의 점수 눈금. 가장 좋은 때와 나쁜 때가 모두 -50~50 안에 들게 한다 */
export const scaleLuck = (basis: LuckBasis, points: number): number => Math.round(points * (basis.worth ? 3 : 10) * 10) / 10;

// ── 달 ────────────────────────────────────────────────────

export interface MonthRuleInput {
  basis: LuckBasis;
  stem: HeavenlyStem;
  branch: EarthlyBranch;
  dayBranch: EarthlyBranch | '';
  natalBranches: EarthlyBranch[];
  /** 그해의 규칙 점수. 셋째 기준에서는 쓰지 않는다 */
  yearPoints: number;
}

export interface MonthRuleFactor {
  kind: 'year' | ElementFactorKind | 'dayHarmony' | 'dayClash' | 'clash' | 'harmony';
  points: number;
  /** 아랫글자에서 온 것. 점수가 같은 달을 가를 때 쓴다 */
  onBranch: boolean;
  element?: FiveElement;
}

/** 한 달의 점수에 드는 것. 점수는 출발점 + 요인의 합 */
export function monthRuleFactors({ basis, stem, branch, dayBranch: day, natalBranches, yearPoints }: MonthRuleInput): MonthRuleFactor[] {
  const { worth } = basis;
  if (worth) {
    return worthFactors({ ...basis, worth }, stem, branch)
      .map(({ kind, points, element, from }) => ({ kind, points: round(points * 2), onBranch: from === 'branch', element }));
  }
  const factors: MonthRuleFactor[] = [];
  const yearShift = Math.max(-8, Math.min(8, yearPoints * 2));
  if (yearShift !== 0) factors.push({ kind: 'year', points: yearShift, onBranch: false });
  for (const [element, onBranch] of [[STEM_INFO[stem].element, false], [BRANCH_INFO[branch].element, true]] as const) {
    if (element === basis.yongshin) factors.push({ kind: 'yongshin', points: 9, onBranch, element });
    else if (element === basis.heeshin) factors.push({ kind: 'heeshin', points: 5, onBranch, element });
    else if (element === basis.dominant) factors.push({ kind: 'excess', points: -5, onBranch, element });
  }
  const has = (natal: EarthlyBranch, kind: '충' | '육합') => branchRelations(natal, branch).includes(kind);
  if (day && has(day, '육합')) factors.push({ kind: 'dayHarmony', points: 8, onBranch: true });
  if (day && has(day, '충')) factors.push({ kind: 'dayClash', points: -11, onBranch: true });
  else if (natalBranches.some(b => has(b, '충'))) factors.push({ kind: 'clash', points: -6, onBranch: true });
  else if (natalBranches.some(b => has(b, '육합'))) factors.push({ kind: 'harmony', points: 4, onBranch: true });
  return factors;
}

/** 달 점수의 출발점 */
export const monthBase = (basis: LuckBasis): number => (basis.worth ? 70 : 73);

export const monthScoreOf = (basis: LuckBasis, factors: MonthRuleFactor[]): number =>
  round(monthBase(basis) + factors.reduce((sum, f) => sum + f.points, 0));

export const MONTH_FACTOR_LABEL: Record<MonthRuleFactor['kind'], string> = {
  year: '그해의 흐름', yongshin: '용신', heeshin: '희신', excess: '넘치는 기운', welcome: '반가운 기운', burden: '짐이 되는 기운',
  dayHarmony: '태어난 날과 육합', dayClash: '태어난 날과 충', clash: '타고난 글자와 충', harmony: '타고난 글자와 육합',
};
