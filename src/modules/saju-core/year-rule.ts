/**
 * 한 해와 대운의 좋고 나쁨을 정하는 단 하나의 규칙 (docs/saju-standard.md 4장).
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
