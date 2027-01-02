/**
 * 용신·희신 결정 규칙 (단일 기준)
 * - 유료·무료 리포트, 대운 점수, 회원 행운지수, 행운·마기달력, 2027 길일이 모두 이 함수를 쓴다.
 *   화면마다 따로 계산하면 같은 사람에게 서로 다른 용신이 나가므로, 규칙은 여기서만 바꾼다.
 *
 * 둘째·셋째 기준 (지금): 다섯 기운에 점수를 주고 가장 높은 것을 용신으로 한다
 * - 강약이 중심(3점·2점), 계절표가 거듦(2점·1점), 나머지는 작은 점수. 표는 docs/saju-standard.md 3장
 * - 기신 = 용신을 다스리는 기운, 희신 = 기신을 빼고 둘째로 높은 기운
 *
 * 첫째 기준 (2027년 1월 1일 전에 산 글을 열 때만)
 * - 신강(극강·신강·중화신강): 용신 = 식상(기운을 덜어냄), 희신 = 관성(기운을 다스림)
 * - 신약(극약·신약·중화신약): 용신 = 인성(기운을 채움), 희신 = 비겁(같은 편)
 * - 중화: 용신 = 원국에서 가장 적은 오행, 희신 = 가장 많은 오행이 극하는 오행
 * - 기신(경계할 기운): 신강 = 인성, 신약 = 관성, 중화 = 가장 많은 오행
 */

import { BRANCH_INFO, STEM_INFO } from '../../core/constants.js';
import { PURE_HIDDEN_STEMS } from '../../core/myeongli-rule-spec.js';
import type { EarthlyBranch, FiveElement, FourPillars, HeavenlyStem } from '../../core/types.js';
import { FiveElementsEngine } from './five-elements.js';
import { CURRENT_SAJU_STANDARD, type SajuStandard } from './saju-standard.js';
import { seasonElements } from './season-table.js';
import { StrengthEngine } from './strength-engine.js';
import { ELEMENT_CONTROLS, ELEMENT_PRODUCES } from './ten-gods.js';

const ELEMENTS: FiveElement[] = ['목', '화', '토', '금', '수'];
const fiveElementsEngine = new FiveElementsEngine();
const strengthEngine = new StrengthEngine();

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
  /** 어느 기준으로 정할지. 적지 않으면 지금 기준 */
  standard?: SajuStandard;
}

/** 그 기운이 나에게 하는 일 */
export type NeedRole = 'peer' | 'output' | 'wealth' | 'order' | 'support';

export interface YongshinResult {
  yongshin: FiveElement;
  heeshin: FiveElement;
  /** 경계할 기운 */
  gishin: FiveElement;
  strength: 'strong' | 'weak' | 'balanced';
  /** 용신이 나에게 하는 일 */
  role: NeedRole;
  /** 용신이 된 까닭. strength: 강약, season: 태어난 철, scarce: 가장 적은 기운(첫째 기준의 중화) */
  reason: 'strength' | 'season' | 'scarce';
  counts: Record<FiveElement, number>;
  /** 원국에서 가장 많은 오행 */
  dominant: FiveElement;
  /** 원국에서 가장 적은 오행 */
  deficient: FiveElement;
  /** 해·대운·달로 들어올 때 다섯 기운이 얼마나 반가운가. 셋째 기준부터 있고, 그 앞 기준은 null */
  worth: Record<FiveElement, number> | null;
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

export function needRoleOf(self: FiveElement, need: FiveElement): NeedRole {
  if (self === need) return 'peer';
  if (ELEMENT_PRODUCES[self] === need) return 'output';
  if (ELEMENT_PRODUCES[need] === self) return 'support';
  return ELEMENT_CONTROLS[self] === need ? 'wealth' : 'order';
}

/** 둘째 기준의 강약 점수 */
const ROLE_POINTS: Record<YongshinResult['strength'], Partial<Record<NeedRole, number>>> = {
  strong: { output: 3, wealth: 2, order: 2 },
  weak: { support: 3, peer: 2 },
  balanced: { output: 2, support: 2 },
};
const SEASON_POINTS = [2, 1];
const WINTER_FIRE_POINT = 1;
const OPEN_POINT = 0.5;
const ABSENT_POINT = -1;
const WINTER = '해자축';

/** 둘째 기준: 강약을 중심에 두고 계절표로 거든다 */
function resolveBySeason(pillars: YongshinInput['pillars'], self: FiveElement, strength: YongshinResult['strength']): Pick<YongshinResult, 'yongshin' | 'heeshin' | 'gishin' | 'role' | 'reason'> {
  const all = [pillars.year, pillars.month, pillars.day, pillars.hour].filter((p): p is PillarLike => !!p);
  const month = pillars.month?.branch as EarthlyBranch;
  const season = seasonElements(pillars.day?.stem as HeavenlyStem, month);
  const open = new Set(all.filter(p => p !== pillars.day).map(p => STEM_INFO[p.stem as HeavenlyStem]?.element));
  const inside = new Set(all.flatMap(p => {
    const hidden = PURE_HIDDEN_STEMS[p.branch as EarthlyBranch];
    return hidden ? [hidden.initial, hidden.middle, hidden.main].map(s => (s ? STEM_INFO[s].element : undefined)) : [];
  }));
  // 점수가 같으면 사주에 더 적은 기운. 글자 속에 든 것까지 센 세기로 견준다
  const full = all.every(p => STEM_INFO[p.stem as HeavenlyStem] && BRANCH_INFO[p.branch as EarthlyBranch]) && pillars.year && pillars.month && pillars.day;
  const amount = full ? fiveElementsEngine.calculate({ ...pillars, hour: pillars.hour ?? null } as FourPillars).distribution : null;

  const ranked = ELEMENTS.map(el => {
    const role = needRoleOf(self, el);
    const byStrength = ROLE_POINTS[strength][role] ?? 0;
    const points = byStrength
      + (SEASON_POINTS[season.indexOf(el)] ?? 0)
      + (el === '화' && month && WINTER.includes(month) ? WINTER_FIRE_POINT : 0)
      + (open.has(el) ? OPEN_POINT : inside.has(el) ? 0 : ABSENT_POINT);
    return { el, role, byStrength, points, amount: amount?.[el].rawScore ?? 0 };
  }).sort((a, b) => b.points - a.points || a.amount - b.amount || ELEMENTS.indexOf(a.el) - ELEMENTS.indexOf(b.el));

  const [first, ...rest] = ranked;
  const gishin = controllerOf(first.el);
  return {
    yongshin: first.el,
    heeshin: (rest.find(r => r.el !== gishin) ?? rest[0]).el,
    gishin,
    role: first.role,
    reason: first.byStrength > 0 ? 'strength' : 'season',
  };
}

/** 운으로 들어올 때의 값. 강약에 맞으면 반갑고 어긋나면 짐이 된다. 표는 기준서 4장 */
const LUCK_ROLE_POINTS: Record<YongshinResult['strength'], Partial<Record<NeedRole, number>>> = {
  strong: { output: 3, wealth: 2, order: 2, support: -3, peer: -2 },
  weak: { support: 3, peer: 2, order: -3, output: -2, wealth: -2 },
  balanced: { output: 2, support: 2 },
};

/** 다섯 기운이 운으로 들어올 때 얼마나 반가운가. 강약에 태어난 철을 더한다 */
function luckWorth(pillars: YongshinInput['pillars'], self: FiveElement, strength: YongshinResult['strength']): Record<FiveElement, number> {
  const month = pillars.month?.branch as EarthlyBranch;
  const season = seasonElements(pillars.day?.stem as HeavenlyStem, month);
  return Object.fromEntries(ELEMENTS.map(el => [el,
    (LUCK_ROLE_POINTS[strength][needRoleOf(self, el)] ?? 0)
      + (SEASON_POINTS[season.indexOf(el)] ?? 0)
      + (el === '화' && month && WINTER.includes(month) ? WINTER_FIRE_POINT : 0),
  ])) as Record<FiveElement, number>;
}

/**
 * 넷째 기준: 기신과 희신이 운의 점수와 어긋나지 않게 한다.
 * - 기신은 용신을 누르는 기운이다. 그것이 반가운 기운이면 용신이 누르는 짐 가운데서, 그마저 아니면 값이 가장 낮은 기운으로 한다
 * - 희신은 짐이 되는 기운이면 값이 가장 높은 기운으로 바꾼다
 */
function alignWithLuck(
  { yongshin, heeshin, gishin }: Pick<YongshinResult, 'yongshin' | 'heeshin' | 'gishin'>,
  worth: Record<FiveElement, number>,
): Pick<YongshinResult, 'heeshin' | 'gishin'> {
  const others = ELEMENTS.filter(el => el !== yongshin);
  const lowest = others.reduce((a, b) => (worth[b] < worth[a] ? b : a));
  const held = ELEMENT_CONTROLS[yongshin];
  const guarded = worth[gishin] <= 0 ? gishin : worth[held] < 0 ? held : lowest;
  const rest = others.filter(el => el !== guarded);
  const helper = heeshin !== guarded && worth[heeshin] > 0 ? heeshin : rest.reduce((a, b) => (worth[b] > worth[a] ? b : a));
  return { heeshin: helper, gishin: guarded };
}

export function resolveYongshin(input: YongshinInput): YongshinResult {
  const counts = countElements(input);
  // 개수가 같으면 목화토금수 순서에서 앞선 오행을 택한다
  const mostCommon = ELEMENTS.reduce((a, b) => (counts[b] > counts[a] ? b : a));
  const deficient = ELEMENTS.reduce((a, b) => (counts[b] < counts[a] ? b : a));
  const dominant = ELEMENTS.find(el => el === input.dominantElement) ?? mostCommon;

  const self = STEM_INFO[input.pillars.day?.stem as HeavenlyStem]?.element ?? '토';
  const classification = input.classification ?? '중화';
  const strength: YongshinResult['strength'] = classification.includes('강') ? 'strong' : classification.includes('약') ? 'weak' : 'balanced';
  const base = { counts, dominant, deficient, strength, worth: null };

  const standard = input.standard ?? CURRENT_SAJU_STANDARD;
  if (standard >= 2) {
    const worth = standard >= 3 ? luckWorth(input.pillars, self, strength) : null;
    const chosen = resolveBySeason(input.pillars, self, strength);
    return { ...base, ...chosen, ...(standard >= 4 && worth ? alignWithLuck(chosen, worth) : {}), worth };
  }

  // 첫째 기준. 전에 산 글을 그대로 열기 위해 남겨 둔다. 고치지 않는다
  if (strength === 'strong') {
    return { ...base, role: 'output', reason: 'strength', yongshin: ELEMENT_PRODUCES[self], heeshin: controllerOf(self), gishin: producerOf(self) };
  }
  if (strength === 'weak') {
    return { ...base, role: 'support', reason: 'strength', yongshin: producerOf(self), heeshin: self, gishin: controllerOf(self) };
  }
  return { ...base, role: needRoleOf(self, deficient), reason: 'scarce', yongshin: deficient, heeshin: ELEMENT_CONTROLS[dominant], gishin: dominant };
}

/** 사주 엔진 결과(fact)에서 바로 용신을 정한다 */
export function resolveYongshinFromFact(fact: {
  four_pillars: YongshinInput['pillars'];
  five_elements?: Pick<YongshinInput, 'distribution' | 'dominantElement'>;
  day_master_strength?: Pick<YongshinInput, 'classification'>;
  saju_standard?: SajuStandard;
}): YongshinResult {
  return resolveYongshin({
    pillars: fact.four_pillars,
    distribution: fact.five_elements?.distribution,
    dominantElement: fact.five_elements?.dominantElement,
    classification: fact.day_master_strength?.classification,
    standard: fact.saju_standard,
  });
}

/** 네 기둥만 있을 때 강약과 오행 분포까지 계산해 용신을 정한다 */
export function resolveYongshinFromPillars(pillars: FourPillars, standard?: SajuStandard): YongshinResult {
  const { distribution, dominantElement } = fiveElementsEngine.calculate(pillars);
  const { classification } = strengthEngine.calculate(pillars);
  return resolveYongshin({ pillars, distribution, dominantElement, classification, standard });
}
