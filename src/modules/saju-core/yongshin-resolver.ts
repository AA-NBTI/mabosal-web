/**
 * 용신·희신 결정 규칙 (단일 기준)
 * - 유료·무료 리포트, 대운 점수, 회원 행운지수, 행운·마기달력, 2027 길일이 모두 이 함수를 쓴다.
 *   화면마다 따로 계산하면 같은 사람에게 서로 다른 용신이 나가므로, 규칙은 여기서만 바꾼다.
 *
 * 규칙
 * - 신강(극강·신강·중화신강): 용신 = 식상(기운을 덜어냄), 희신 = 관성(기운을 다스림)
 * - 신약(극약·신약·중화신약): 용신 = 인성(기운을 채움), 희신 = 비겁(같은 편)
 * - 중화: 용신 = 원국에서 가장 적은 오행, 희신 = 가장 많은 오행이 극하는 오행
 * - 기신(경계할 기운): 신강 = 인성, 신약 = 관성, 중화 = 가장 많은 오행
 */

import { BRANCH_INFO, STEM_INFO } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement, FourPillars, HeavenlyStem } from '../../core/types.js';
import { FiveElementsEngine } from './five-elements.js';
import { StrengthEngine } from './strength-engine.js';
import { ELEMENT_CONTROLS, ELEMENT_PRODUCES } from './ten-gods.js';

const ELEMENTS: FiveElement[] = ['목', '화', '토', '금', '수'];

/** 나를 낳는 오행 (인성) */
const producerOf = (el: FiveElement): FiveElement => ELEMENTS.find(e => ELEMENT_PRODUCES[e] === el) ?? el;
/** 나를 극하는 오행 (관성) */
const controllerOf = (el: FiveElement): FiveElement => ELEMENTS.find(e => ELEMENT_CONTROLS[e] === el) ?? el;

interface PillarLike {
  stem?: string;
  branch?: string;
}

export interface YongshinInput {
  pillars: { year?: PillarLike; month?: PillarLike; day?: PillarLike; hour?: PillarLike | null };
  /** 엔진이 집계한 오행 분포. 값은 숫자 또는 { count } */
  distribution?: Partial<Record<FiveElement, number | { count?: number }>> | null;
  /** 엔진이 판정한 최다 오행 */
  dominantElement?: string;
  /** 일간 강약 분류 (극강~극약) */
  classification?: string;
}

export interface YongshinResult {
  yongshin: FiveElement;
  heeshin: FiveElement;
  /** 경계할 기운 */
  gishin: FiveElement;
  strength: 'strong' | 'weak' | 'balanced';
  counts: Record<FiveElement, number>;
  /** 원국에서 가장 많은 오행 */
  dominant: FiveElement;
  /** 원국에서 가장 적은 오행 */
  deficient: FiveElement;
}

/** 엔진 분포를 우선 쓰고, 빠진 오행만 원국 글자에서 직접 센다 */
function countElements({ pillars, distribution }: YongshinInput): Record<FiveElement, number> {
  const counts: Record<FiveElement, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  for (const p of [pillars.year, pillars.month, pillars.day, pillars.hour]) {
    const stemElement = STEM_INFO[p?.stem as HeavenlyStem]?.element;
    const branchElement = BRANCH_INFO[p?.branch as EarthlyBranch]?.element;
    if (stemElement) counts[stemElement] += 1;
    if (branchElement) counts[branchElement] += 1;
  }
  for (const el of ELEMENTS) {
    const entry = distribution?.[el];
    const count = typeof entry === 'number' ? entry : entry?.count;
    if (typeof count === 'number') counts[el] = count;
  }
  return counts;
}

export function resolveYongshin(input: YongshinInput): YongshinResult {
  const counts = countElements(input);
  // 개수가 같으면 목화토금수 순서에서 앞선 오행을 택한다
  const mostCommon = ELEMENTS.reduce((a, b) => (counts[b] > counts[a] ? b : a));
  const deficient = ELEMENTS.reduce((a, b) => (counts[b] < counts[a] ? b : a));
  const dominant = ELEMENTS.find(el => el === input.dominantElement) ?? mostCommon;

  const self = STEM_INFO[input.pillars.day?.stem as HeavenlyStem]?.element ?? '토';
  const classification = input.classification ?? '중화';
  const base = { counts, dominant, deficient };

  if (classification.includes('강')) {
    return { ...base, strength: 'strong', yongshin: ELEMENT_PRODUCES[self], heeshin: controllerOf(self), gishin: producerOf(self) };
  }
  if (classification.includes('약')) {
    return { ...base, strength: 'weak', yongshin: producerOf(self), heeshin: self, gishin: controllerOf(self) };
  }
  return { ...base, strength: 'balanced', yongshin: deficient, heeshin: ELEMENT_CONTROLS[dominant], gishin: dominant };
}

/** 사주 엔진 결과(fact)에서 바로 용신을 정한다 */
export function resolveYongshinFromFact(fact: {
  four_pillars: YongshinInput['pillars'];
  five_elements?: Pick<YongshinInput, 'distribution' | 'dominantElement'>;
  day_master_strength?: Pick<YongshinInput, 'classification'>;
}): YongshinResult {
  return resolveYongshin({
    pillars: fact.four_pillars,
    distribution: fact.five_elements?.distribution,
    dominantElement: fact.five_elements?.dominantElement,
    classification: fact.day_master_strength?.classification,
  });
}

const fiveElementsEngine = new FiveElementsEngine();
const strengthEngine = new StrengthEngine();

/** 네 기둥만 있을 때 강약과 오행 분포까지 계산해 용신을 정한다 */
export function resolveYongshinFromPillars(pillars: FourPillars): YongshinResult {
  const { distribution, dominantElement } = fiveElementsEngine.calculate(pillars);
  const { classification } = strengthEngine.calculate(pillars);
  return resolveYongshin({ pillars, distribution, dominantElement, classification });
}
