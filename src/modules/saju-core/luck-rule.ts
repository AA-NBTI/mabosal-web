/**
 * 해·대운·달의 좋고 나쁨을 정하는 단 하나의 규칙 (docs/saju-standard.md 4장). 날은 auspicious-day-engine의 readDay다.
 * 화면, 인생 창고, 근거 패킷이 모두 여기를 부른다.
 */

import type { EarthlyBranch } from '../../core/types.js';
import { branchRelations } from '../saju-ledger/relations.js';

export type YearOutlook = 'good' | 'steady' | 'caution';
export type YearRelationKind = '충' | '원진' | '육합';
export interface YearRelation { slot: string; kind: YearRelationKind; natalBranch?: string }

export interface YearRuleInput {
  stemElement: string;
  branchElement: string;
  yongshin: string;
  heeshin: string;
  dominant: string;
  relations: YearRelation[];
}

export type YearRuleFactor =
  | { kind: 'yongshin' | 'heeshin' | 'excess'; points: number; element: string; from: 'stem' | 'branch' }
  | { kind: YearRelationKind; points: number; slot: string; natalBranch?: string };

/** 창고와 근거 패킷의 점수 눈금: 규칙 점수 1점이 10점이다 */
export const YEAR_POINT_SCALE = 10;

export function yearRuleFactors(input: YearRuleInput): YearRuleFactor[] {
  const factors: YearRuleFactor[] = [];
  for (const from of ['stem', 'branch'] as const) {
    const element = from === 'stem' ? input.stemElement : input.branchElement;
    if (element === input.yongshin) factors.push({ kind: 'yongshin', points: 2, element, from });
    else if (element === input.heeshin) factors.push({ kind: 'heeshin', points: 1, element, from });
    else if (element === input.dominant) factors.push({ kind: 'excess', points: -1, element, from });
  }
  for (const { slot, kind, natalBranch } of input.relations) {
    const points = kind === '육합' ? 1 : kind === '원진' ? -1 : slot === '일지' || slot === '월지' ? -2 : -1;
    factors.push({ kind, points, slot, natalBranch });
  }
  return factors;
}

/** 들어오는 아랫글자가 타고난 아랫글자들과 맺는 관계 가운데 점수에 드는 것 */
export function readYearRelations(incoming: EarthlyBranch, natal: Array<[string, EarthlyBranch]>): YearRelation[] {
  return natal.flatMap(([slot, natalBranch]) =>
    branchRelations(natalBranch, incoming)
      .filter((k): k is YearRelationKind => k === '충' || k === '원진' || k === '육합')
      .map(kind => ({ slot, kind, natalBranch })));
}

export const pointsOf = (factors: YearRuleFactor[]): number => factors.reduce((sum, f) => sum + f.points, 0);

export const outlookOfPoints = (points: number): YearOutlook =>
  points >= 2 ? 'good' : points <= -1 ? 'caution' : 'steady';

/** 달 점수의 출발점 */
export const MONTH_BASE = 73;

export interface MonthRuleInput {
  stemElement: string;
  branchElement: string;
  branch: EarthlyBranch;
  yongshin: string;
  heeshin: string;
  dominant: string;
  dayBranch: EarthlyBranch | '';
  natalBranches: EarthlyBranch[];
  /** 그해의 규칙 점수 */
  yearPoints: number;
}

export interface MonthRuleFactor {
  kind: 'year' | 'yongshin' | 'heeshin' | 'excess' | 'dayHarmony' | 'dayClash' | 'clash' | 'harmony';
  points: number;
  /** 아랫글자에서 온 것. 점수가 같은 달을 가를 때 쓴다 */
  onBranch: boolean;
  element?: string;
}

/** 한 달의 점수 = 73 + 요인의 합 */
export function monthRuleFactors(m: MonthRuleInput): MonthRuleFactor[] {
  const factors: MonthRuleFactor[] = [];
  const yearShift = Math.max(-8, Math.min(8, m.yearPoints * 2));
  if (yearShift !== 0) factors.push({ kind: 'year', points: yearShift, onBranch: false });
  for (const [element, onBranch] of [[m.stemElement, false], [m.branchElement, true]] as const) {
    if (element === m.yongshin) factors.push({ kind: 'yongshin', points: 9, onBranch, element });
    else if (element === m.heeshin) factors.push({ kind: 'heeshin', points: 5, onBranch, element });
    else if (element === m.dominant) factors.push({ kind: 'excess', points: -5, onBranch, element });
  }
  const has = (natal: EarthlyBranch, kind: '충' | '육합') => branchRelations(natal, m.branch).includes(kind);
  const day = m.dayBranch;
  if (day && has(day, '육합')) factors.push({ kind: 'dayHarmony', points: 8, onBranch: true });
  if (day && has(day, '충')) factors.push({ kind: 'dayClash', points: -11, onBranch: true });
  else if (m.natalBranches.some(b => has(b, '충'))) factors.push({ kind: 'clash', points: -6, onBranch: true });
  else if (m.natalBranches.some(b => has(b, '육합'))) factors.push({ kind: 'harmony', points: 4, onBranch: true });
  return factors;
}

export const monthScoreOf = (factors: MonthRuleFactor[]): number =>
  MONTH_BASE + factors.reduce((sum, f) => sum + f.points, 0);

export const MONTH_FACTOR_LABEL: Record<MonthRuleFactor['kind'], string> = {
  year: '그해의 흐름', yongshin: '용신', heeshin: '희신', excess: '넘치는 기운',
  dayHarmony: '태어난 날과 육합', dayClash: '태어난 날과 충', clash: '타고난 글자와 충', harmony: '타고난 글자와 육합',
};
