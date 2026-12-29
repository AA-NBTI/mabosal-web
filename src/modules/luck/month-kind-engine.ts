/**
 * 행운달·마기달·평달을 나누는 단일 기준 (docs/saju-standard.md 4장)
 * - 점수로 나누지 않는다. 그달의 아랫글자가 내 글자와 무엇을 하는지만 본다.
 * - 화면마다 따로 나누면 같은 달을 다르게 말하게 되므로, 규칙은 여기서만 바꾼다.
 *
 * 위에서부터 먼저 맞는 것
 * 1. 용신의 기운이거나 천을귀인 → 행운달
 * 2. 내 동물과 충·원진·귀문관살 → 마기달
 * 3. 내 동물과 합이고, 형·해도 없고, 경계할 기운(기신)도 아님 → 행운달
 * 4. 나머지 → 평달
 */

import { BRANCH_INFO } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../core/types.js';
import { NOBLE_BRANCHES, PUNISHMENTS } from '../daily-fortune/auspicious-day-engine.js';
import { SIX_CLASHES } from '../relationship/branch-clash.js';
import { GWIMUN_PAIRS, SIX_HARMS, WONJIN_PAIRS } from '../relationship/branch-harm-destruction.js';
import { SIX_HARMONIES, TRIPLE_HARMONIES } from '../relationship/branch-harmony.js';

/** 명리의 달은 호랑이(인월, 2월 초)에서 시작해 소(축월, 1월 초)에서 끝난다 */
export const LUCK_MONTH_BRANCHES: EarthlyBranch[] = ['인', '묘', '진', '사', '오', '미', '신', '유', '술', '해', '자', '축'];

export const BRANCH_ANIMAL: Record<EarthlyBranch, string> = {
  자: '쥐', 축: '소', 인: '호랑이', 묘: '토끼', 진: '용', 사: '뱀',
  오: '말', 미: '양', 신: '원숭이', 유: '닭', 술: '개', 해: '돼지',
};

export type MonthKind = 'lucky' | 'magi' | 'plain';
export type NatalPosition = 'day' | 'month' | 'year' | 'hour';
export type HelpType = 'yongshin' | 'noble' | 'harmony';
export type HitType = 'clash' | 'gwimun' | 'wonjin' | 'punishment' | 'harm';

export interface MonthHit {
  type: HitType;
  /** 건드려지는 내 글자 */
  branch: EarthlyBranch;
  positions: NatalPosition[];
}

export interface MonthKindResult {
  /** 1 = 인월 … 12 = 축월 */
  month: number;
  branch: EarthlyBranch;
  kind: MonthKind;
  helps: Array<{ type: HelpType; branch?: EarthlyBranch }>;
  /** 센 것부터: 충 → 귀문 → 원진 → 형 → 해. 행운달에도 남아 있을 수 있다 */
  hits: MonthHit[];
}

export interface MonthKindInput {
  pillars: {
    year: { branch: EarthlyBranch };
    month: { branch: EarthlyBranch };
    day: { stem: HeavenlyStem; branch: EarthlyBranch };
    hour?: { branch: EarthlyBranch } | null;
  };
  yongshin: FiveElement;
  /** 경계할 기운(기신). 합이 있어도 이 기운이 들어오는 달은 행운달로 부르지 않는다 */
  gishin: FiveElement;
}

export interface YearMonthKinds {
  months: MonthKindResult[];
  counts: Record<MonthKind, number>;
  /** 적은 쪽이 이야기의 주인공이다. 같거나 한쪽이 없으면 null */
  spotlight: 'lucky' | 'magi' | null;
  /** 마기달이 모두 이 동물(하나 또는 둘)을 건드릴 때만 채운다 */
  sharedTargets: EarthlyBranch[];
}

const HARD_HITS: HitType[] = ['clash', 'gwimun', 'wonjin'];

const isPair = (pairs: Array<[EarthlyBranch, EarthlyBranch]>, a: EarthlyBranch, b: EarthlyBranch): boolean =>
  pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** 육합, 또는 가운데 글자(자·오·묘·유)가 낀 반합 */
function isHarmony(a: EarthlyBranch, b: EarthlyBranch): boolean {
  if (SIX_HARMONIES[a]?.partner === b) return true;
  return TRIPLE_HARMONIES.some(t =>
    (a === t.peak && (b === t.birth || b === t.grave)) || (b === t.peak && (a === t.birth || a === t.grave)));
}

function hitTypes(incoming: EarthlyBranch, own: EarthlyBranch, natal: EarthlyBranch[]): HitType[] {
  const types: HitType[] = [];
  if (SIX_CLASHES[incoming]?.partner === own) types.push('clash');
  // 원진과 귀문은 겹치는 짝이 많아 하나만 부른다 (기준서 1장 ⑤).
  // 두 글자를 모두 타고났으면 타고난 귀문이 다시 깨어나는 것이고, 아니면 그달에만 드는 원진이다.
  const isGwimun = isPair(GWIMUN_PAIRS, incoming, own);
  const isWonjin = WONJIN_PAIRS[incoming]?.partner === own;
  if (isGwimun && (!isWonjin || natal.includes(incoming))) types.push('gwimun');
  else if (isWonjin) types.push('wonjin');
  if (PUNISHMENTS[incoming]?.includes(own)) types.push('punishment');
  if (SIX_HARMS[incoming]?.partner === own) types.push('harm');
  return types;
}

const HIT_ORDER: HitType[] = ['clash', 'gwimun', 'wonjin', 'punishment', 'harm'];

/** 마기달이 모두 건드리는 동물을 하나, 안 되면 둘까지 찾는다 */
function findSharedTargets(magi: MonthKindResult[], own: EarthlyBranch[]): EarthlyBranch[] {
  const covers = (targets: EarthlyBranch[]): boolean =>
    // 같은 동물끼리의 형(예: 말의 달과 말)은 "그 동물을 건드린다"고 보지 않는다
    magi.every(m => m.hits.some(h => h.branch !== m.branch && targets.includes(h.branch)));
  if (magi.length < 2) return [];
  const one = own.find(b => covers([b]));
  if (one) return [one];
  // 동물이 셋은 되어야 "그 가운데 둘"이라는 말에 뜻이 있다
  if (magi.length < 3 || own.length < 3) return [];
  for (let i = 0; i < own.length; i++) {
    for (let j = i + 1; j < own.length; j++) {
      if (covers([own[i], own[j]])) return [own[i], own[j]];
    }
  }
  return [];
}

export function classifyLuckMonths({ pillars, yongshin, gishin }: MonthKindInput): YearMonthKinds {
  const slots: Array<[NatalPosition, EarthlyBranch | undefined]> = [
    ['day', pillars.day.branch], ['month', pillars.month.branch], ['year', pillars.year.branch], ['hour', pillars.hour?.branch],
  ];
  const positionsOf = new Map<EarthlyBranch, NatalPosition[]>();
  for (const [position, branch] of slots) {
    if (branch) positionsOf.set(branch, [...(positionsOf.get(branch) ?? []), position]);
  }
  const own = [...positionsOf.keys()];

  const months = LUCK_MONTH_BRANCHES.map((branch, idx): MonthKindResult => {
    const helps: MonthKindResult['helps'] = [];
    if (BRANCH_INFO[branch].element === yongshin) helps.push({ type: 'yongshin' });
    if (NOBLE_BRANCHES[pillars.day.stem]?.includes(branch)) helps.push({ type: 'noble' });
    const strongHelp = helps.length > 0;
    for (const b of own) if (isHarmony(branch, b)) helps.push({ type: 'harmony', branch: b });

    const hits = own
      .flatMap(b => hitTypes(branch, b, own).map((type): MonthHit => ({ type, branch: b, positions: positionsOf.get(b) ?? [] })))
      .sort((a, b) => HIT_ORDER.indexOf(a.type) - HIT_ORDER.indexOf(b.type));

    let kind: MonthKind = 'plain';
    if (strongHelp) kind = 'lucky';
    else if (hits.some(h => HARD_HITS.includes(h.type))) kind = 'magi';
    else if (helps.length > 0 && hits.length === 0 && BRANCH_INFO[branch].element !== gishin) kind = 'lucky';
    return { month: idx + 1, branch, kind, helps, hits };
  });

  const counts: Record<MonthKind, number> = { lucky: 0, magi: 0, plain: 0 };
  for (const m of months) counts[m.kind] += 1;
  const { lucky, magi } = counts;

  return {
    months,
    counts,
    spotlight: lucky === magi || lucky === 0 || magi === 0 ? null : lucky < magi ? 'lucky' : 'magi',
    sharedTargets: findSharedTargets(months.filter(m => m.kind === 'magi'), own),
  };
}
