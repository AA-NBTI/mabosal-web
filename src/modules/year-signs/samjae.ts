/**
 * 삼재와 복삼재 (docs/saju-standard.md 4장)
 * - 띠로 세 해를 정하고, 복삼재인지는 띠가 아니라 용신으로 가린다.
 */

import { BRANCH_INFO, EARTHLY_BRANCHES, HEAVENLY_STEMS } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../core/types.js';
import { TRIPLE_HARMONIES } from '../relationship/branch-harmony.js';

export type SamjaePhase = 'entering' | 'staying' | 'leaving';

export const SAMJAE_PHASE_NAME: Record<SamjaePhase, string> = {
  entering: '들삼재', staying: '눌삼재', leaving: '날삼재',
};

const PHASES: SamjaePhase[] = ['entering', 'staying', 'leaving'];

export interface YearGanji {
  year: number;
  stem: HeavenlyStem;
  branch: EarthlyBranch;
}

export interface SamjaeYear extends YearGanji {
  phase: SamjaePhase;
}

export interface Samjae {
  phase: SamjaePhase;
  /** 들·눌·날삼재 세 해 */
  years: [SamjaeYear, SamjaeYear, SamjaeYear];
  /** 세 해가 들고 오는 기운 */
  element: FiveElement;
}

/** 그해(입춘부터)의 두 글자 */
export function getYearGanji(year: number): YearGanji {
  const mod = (n: number, by: number): number => ((n % by) + by) % by;
  return { year, stem: HEAVENLY_STEMS[mod(year - 4, 10)], branch: EARTHLY_BRANCHES[mod(year - 4, 12)] };
}

/** 삼재가 드는 세 글자. 같은 편(삼합)의 첫 글자와 충하는 글자에서 시작해 세 해를 잇는다 */
export function getSamjaeBranches(zodiac: EarthlyBranch): [EarthlyBranch, EarthlyBranch, EarthlyBranch] {
  const group = TRIPLE_HARMONIES.find(t => t.birth === zodiac || t.peak === zodiac || t.grave === zodiac);
  if (!group) throw new Error(`띠를 알 수 없습니다: ${zodiac}`);
  const start = EARTHLY_BRANCHES.indexOf(group.birth) + 6;
  const at = (offset: number): EarthlyBranch => EARTHLY_BRANCHES[(start + offset) % 12];
  return [at(0), at(1), at(2)];
}

/** 삼재가 아닌 해이면 null */
export function getSamjae(zodiac: EarthlyBranch, year: number): Samjae | null {
  const branches = getSamjaeBranches(zodiac);
  const index = branches.indexOf(getYearGanji(year).branch);
  if (index < 0) return null;
  const at = (i: number): SamjaeYear => ({ ...getYearGanji(year - index + i), phase: PHASES[i] });
  return { phase: PHASES[index], years: [at(0), at(1), at(2)], element: BRANCH_INFO[branches[0]].element };
}
