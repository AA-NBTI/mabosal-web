/**
 * 그해에 드는 것을 뽑고 거르는 엔진 (docs/saju-standard.md 4장 "그해에 드는 것")
 * - 글자와 까닭만 돌려준다. 문장은 만들지 않는다.
 * - 좋고 나쁨의 점수를 새로 매기지 않으며, 다른 엔진의 계산값을 바꾸지 않는다.
 */

import { BRANCH_INFO, EARTHLY_BRANCHES, HEAVENLY_STEMS, STEM_INFO } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem, Pillar } from '../../core/types.js';
import { NOBLE_BRANCHES } from '../daily-fortune/auspicious-day-engine.js';
import type { NatalPosition } from '../luck/month-kind-engine.js';
import { SIX_CLASHES } from '../relationship/branch-clash.js';
import { WONJIN_PAIRS } from '../relationship/branch-harm-destruction.js';
import { SIX_HARMONIES, TRIPLE_HARMONIES } from '../relationship/branch-harmony.js';
import { PURE_HIDDEN_STEMS } from '../saju-core/hidden-stems.js';
import { ELEMENT_CONTROLS, ELEMENT_PRODUCES } from '../saju-core/ten-gods.js';
import { resolveYongshinFromFact, type YongshinResult } from '../saju-core/yongshin-resolver.js';
import { getSamjae, getYearGanji, type Samjae, type SamjaeYear, type YearGanji } from './samjae.js';

/** 겁나는 이름. 앞에 있을수록 먼저 내세운다 */
export const FEAR_ORDER = ['samjae', 'zodiac_clash', 'zodiac_wonjin', 'bokeum', 'day_clash', 'nines', 'own_zodiac', 'gongmang'] as const;
export type FearType = (typeof FEAR_ORDER)[number];

/** 귀한 것. 다른 조건이 같으면 앞에 있는 것이 먼저다 */
export const GIFT_ORDER = [
  'bok_samjae', 'yongshin', 'hidden_need', 'cheoneul', 'wealth', 'new_element', 'wealth_store', 'stem_union', 'day_union',
  'cheondeok', 'woldeok', 'munchang', 'geumyeo', 'amnok', 'yongshin_daewoon',
] as const;
export type GiftType = (typeof GIFT_ORDER)[number];

export type DropReason = 'same_cause' | 'too_weak_to_hold' | 'guarded_element';
export type PowerType = 'learn' | 'endure' | 'nurture' | 'build' | 'guard';

export const POWER_NAME: Record<PowerType, string> = {
  learn: '배우는 힘', endure: '견디는 힘', nurture: '살리는 힘', build: '일구는 힘', guard: '지키는 힘',
};

export type YearCaution =
  | { type: 'clash' | 'wonjin'; branch: EarthlyBranch; positions: NatalPosition[] }
  /** 삼합이 이미 넘치거나 경계할 기운을 키운다: 사람도 나눌 몫도 늘어난다 */
  | { type: 'crowd'; branches: EarthlyBranch[]; element: FiveElement }
  /** released: 내 글자와 합이나 충이 있어 비어 있던 자리가 풀린다 */
  | { type: 'gongmang'; branch: EarthlyBranch; released: boolean }
  | { type: 'guarded_samjae'; element: FiveElement };

export interface YongshinNeed {
  element: FiveElement;
  /** 그 기운이 필요한 까닭. 강약인지, 태어난 철인지 */
  reason: YongshinResult['reason'];
  count: number;
  /** 겉에는 없지만 아랫글자 속에 용신이 숨어 있는 자리 */
  hiddenAt: NatalPosition[];
  /** 바로 아래 글자가 누르고 있는 용신 윗글자의 자리 */
  pressedAt: NatalPosition[];
  /** 그해의 아랫글자가 누르는 기운을 막아 주는가 */
  relievedByYear: boolean;
}

export interface YearSigns {
  target: YearGanji;
  samjae: (Samjae & {
    isBok: boolean;
    /** 세 해 가운데 내 글자와 충이 없는 해 */
    calmYears: SamjaeYear[];
    /** 복삼재이면서 그해에 충이 없을 때만 true */
    settles: boolean;
  }) | null;
  fears: FearType[];
  /** 복음: 그해의 두 글자를 똑같이 타고난 자리 */
  repeatsAt: NatalPosition[];
  gifts: GiftType[];
  dropped: Array<{ gift: GiftType; reason: DropReason }>;
  cautions: YearCaution[];
  need: YongshinNeed;
  powers: [PowerType, PowerType];
  /** 나를 뺀 글자 가운데 위의 두 힘에 드는 수 */
  powerCount: number;
  strength: YongshinResult['strength'];
  /** 이야기를 여는 이름. 없으면 지어내지 않고 null. 꼭대기는 year-story-plan.ts가 정한다 */
  opening: FearType | null;
}

export type YearSignsFact = Parameters<typeof resolveYongshinFromFact>[0] & {
  four_pillars: { year: Pillar; month: Pillar; day: Pillar; hour?: Pillar | null };
};

export interface YearSignsOptions {
  /** 양력 태어난 해. 아홉수(세는나이)에만 쓴다 */
  birthYear?: number;
  /** 그해에 지나는 대운의 아랫글자 */
  daewoonBranch?: EarthlyBranch;
}

const STEM_UNION: Record<HeavenlyStem, HeavenlyStem> = {
  갑: '기', 기: '갑', 을: '경', 경: '을', 병: '신', 신: '병', 정: '임', 임: '정', 무: '계', 계: '무',
};
export const MUNCHANG: Record<HeavenlyStem, EarthlyBranch> = {
  갑: '사', 을: '오', 병: '신', 정: '유', 무: '신', 기: '유', 경: '해', 신: '자', 임: '인', 계: '묘',
};
export const GEUMYEO: Record<HeavenlyStem, EarthlyBranch> = {
  갑: '진', 을: '사', 병: '미', 정: '신', 무: '미', 기: '신', 경: '술', 신: '해', 임: '축', 계: '인',
};
const AMNOK: Record<HeavenlyStem, EarthlyBranch> = {
  갑: '해', 을: '술', 병: '신', 정: '미', 무: '신', 기: '미', 경: '사', 신: '진', 임: '인', 계: '축',
};
/** 태어난 달의 아랫글자로 찾는 덕. 윗글자일 때도 아랫글자일 때도 있다 */
const CHEONDEOK: Record<EarthlyBranch, { stem: HeavenlyStem } | { branch: EarthlyBranch }> = {
  자: { branch: '사' }, 축: { stem: '경' }, 인: { stem: '정' }, 묘: { branch: '신' }, 진: { stem: '임' }, 사: { stem: '신' },
  오: { branch: '해' }, 미: { stem: '갑' }, 신: { stem: '계' }, 유: { branch: '인' }, 술: { stem: '병' }, 해: { stem: '을' },
};
const WOLDEOK: Record<EarthlyBranch, HeavenlyStem> = {
  인: '병', 오: '병', 술: '병', 신: '임', 자: '임', 진: '임', 사: '경', 유: '경', 축: '경', 해: '갑', 묘: '갑', 미: '갑',
};
/** 재물의 기운을 담는 창고 글자. 흙은 창고를 정하는 설이 갈려 넣지 않는다 */
export const STORE_OF: Partial<Record<FiveElement, EarthlyBranch>> = { 목: '미', 화: '술', 금: '축', 수: '진' };

export function powerOf(self: FiveElement, el: FiveElement): PowerType {
  if (el === self) return 'endure';
  if (ELEMENT_PRODUCES[el] === self) return 'learn';
  if (ELEMENT_PRODUCES[self] === el) return 'nurture';
  return ELEMENT_CONTROLS[self] === el ? 'build' : 'guard';
}

function gongmangOf(day: Pillar): EarthlyBranch[] {
  const start = EARTHLY_BRANCHES.indexOf(day.branch) - HEAVENLY_STEMS.indexOf(day.stem) + 12;
  return [EARTHLY_BRANCHES[(start + 10) % 12], EARTHLY_BRANCHES[(start + 11) % 12]];
}

/** 아랫글자 속에 그 기운이 숨어 있는가 (지장간) */
function holds(branch: EarthlyBranch, element: FiveElement): boolean {
  const { initial, middle, main } = PURE_HIDDEN_STEMS[branch];
  return [initial, middle, main].some(stem => stem !== undefined && STEM_INFO[stem].element === element);
}

/** 많은 힘 둘. 나 자신은 빼고 센다. 같으면 태어난 달의 힘, 그다음은 강약에 맞는 힘을 앞세운다 */
function readPowers(pillars: Array<[NatalPosition, Pillar]>, self: FiveElement, strength: YongshinResult['strength']): { powers: [PowerType, PowerType]; powerCount: number } {
  const count: Record<PowerType, number> = { learn: 0, endure: 0, nurture: 0, build: 0, guard: 0 };
  let monthPower: PowerType = 'endure';
  for (const [position, p] of pillars) {
    if (position !== 'day') count[powerOf(self, STEM_INFO[p.stem].element)] += 1;
    const power = powerOf(self, BRANCH_INFO[p.branch].element);
    count[power] += 1;
    if (position === 'month') monthPower = power;
  }
  const order: PowerType[] = strength === 'weak'
    ? ['nurture', 'build', 'guard', 'learn', 'endure']
    : ['learn', 'endure', 'nurture', 'build', 'guard'];
  const [first, second] = [...order].sort((a, b) =>
    count[b] - count[a] || Number(b === monthPower) - Number(a === monthPower) || order.indexOf(a) - order.indexOf(b));
  return { powers: [first, second], powerCount: count[first] + count[second] };
}

export function readYearSigns(fact: YearSignsFact, year: number, options: YearSignsOptions = {}): YearSigns {
  const { four_pillars: natal } = fact;
  const { yongshin, gishin, dominant, strength, counts, reason } = resolveYongshinFromFact(fact);
  const target = getYearGanji(year);
  const incoming = BRANCH_INFO[target.branch].element;
  const incomingStem = STEM_INFO[target.stem].element;
  const self = STEM_INFO[natal.day.stem].element;
  const zodiac = natal.year.branch;

  const pillars: Array<[NatalPosition, Pillar]> = [['year', natal.year], ['month', natal.month], ['day', natal.day]];
  if (natal.hour) pillars.push(['hour', natal.hour]);
  const own = [...new Set(pillars.map(([, p]) => p.branch))];
  const positionsOf = (branch: EarthlyBranch): NatalPosition[] => pillars.filter(([, p]) => p.branch === branch).map(([at]) => at);

  // 삼재
  const base = getSamjae(zodiac, year);
  const isCalm = (branch: EarthlyBranch): boolean => !own.includes(SIX_CLASHES[branch].partner);
  const isBok = base?.element === yongshin;
  const samjae = base && {
    ...base, isBok, calmYears: base.years.filter(y => isCalm(y.branch)), settles: isBok && isCalm(target.branch),
  };

  const repeatsAt = pillars.filter(([, p]) => p.stem === target.stem && p.branch === target.branch).map(([at]) => at);
  const isGongmang = gongmangOf(natal.day).includes(target.branch);

  // 겁나는 이름
  const fearRules: Record<FearType, boolean> = {
    samjae: samjae !== null,
    zodiac_clash: SIX_CLASHES[target.branch].partner === zodiac,
    zodiac_wonjin: WONJIN_PAIRS[target.branch].partner === zodiac,
    bokeum: repeatsAt.length > 0,
    day_clash: SIX_CLASHES[target.branch].partner === natal.day.branch,
    nines: options.birthYear !== undefined && (year - options.birthYear + 1) % 10 === 9,
    own_zodiac: target.branch === zodiac,
    gongmang: isGongmang,
  };
  const fears = FEAR_ORDER.filter(type => fearRules[type]);

  // 귀한 것 뽑기
  const wealth = ELEMENT_CONTROLS[self];
  const deok = CHEONDEOK[natal.month.branch];
  const giftRules: Record<GiftType, boolean> = {
    bok_samjae: isBok,
    yongshin: incoming === yongshin || incomingStem === yongshin,
    // 겉에 없던 용신을 그해의 글자가 속에 품고 온다
    hidden_need: counts[yongshin] === 0 && incoming !== yongshin && incomingStem !== yongshin && holds(target.branch, yongshin),
    cheoneul: NOBLE_BRANCHES[natal.day.stem].includes(target.branch),
    wealth: incoming === wealth,
    new_element: counts[incoming] === 0,
    wealth_store: STORE_OF[wealth] === target.branch,
    stem_union: STEM_UNION[natal.day.stem] === target.stem,
    day_union: SIX_HARMONIES[target.branch].partner === natal.day.branch,
    cheondeok: 'stem' in deok ? deok.stem === target.stem : deok.branch === target.branch,
    woldeok: WOLDEOK[natal.month.branch] === target.stem,
    munchang: MUNCHANG[natal.day.stem] === target.branch,
    geumyeo: GEUMYEO[natal.day.stem] === target.branch,
    amnok: AMNOK[natal.day.stem] === target.branch,
    yongshin_daewoon: options.daewoonBranch !== undefined && BRANCH_INFO[options.daewoonBranch].element === yongshin,
  };

  // 거르기: 두 번 세거나 앞뒤가 어긋나는 것
  const dropReason = (gift: GiftType): DropReason | null => {
    if (gift === 'yongshin' && isBok) return 'same_cause';
    if ((gift === 'wealth' || gift === 'wealth_store') && strength === 'weak') return 'too_weak_to_hold';
    if (gift === 'new_element' && incoming === gishin) return 'guarded_element';
    return null;
  };
  const gifts: GiftType[] = [];
  const dropped: YearSigns['dropped'] = [];
  for (const gift of GIFT_ORDER) {
    if (!giftRules[gift]) continue;
    const reason = dropReason(gift);
    if (reason) dropped.push({ gift, reason });
    else gifts.push(gift);
  }

  // 조심할 것: 귀한 것이 있어도 숨기지 않는다
  const cautions: YearCaution[] = [];
  for (const branch of own) {
    if (SIX_CLASHES[target.branch].partner === branch) cautions.push({ type: 'clash', branch, positions: positionsOf(branch) });
    if (WONJIN_PAIRS[target.branch].partner === branch) cautions.push({ type: 'wonjin', branch, positions: positionsOf(branch) });
  }
  const triple = TRIPLE_HARMONIES.find(t => [t.birth, t.peak, t.grave].includes(target.branch));
  const others = triple ? [triple.birth, triple.peak, triple.grave].filter(b => b !== target.branch) : [];
  const completes = triple !== undefined && others.every(b => own.includes(b));
  if (triple && completes) {
    const { element } = triple;
    if (element === dominant || element === gishin) cautions.push({ type: 'crowd', branches: others, element });
  }
  if (isGongmang) {
    const released = completes || own.some(b => SIX_HARMONIES[target.branch].partner === b || SIX_CLASHES[target.branch].partner === b);
    cautions.push({ type: 'gongmang', branch: target.branch, released });
  }
  if (samjae && samjae.element === gishin) cautions.push({ type: 'guarded_samjae', element: gishin });

  // 용신이 이미 있어도 눌려 있을 수 있다
  const pressed = pillars.filter(([, p]) =>
    STEM_INFO[p.stem].element === yongshin && ELEMENT_CONTROLS[BRANCH_INFO[p.branch].element] === yongshin);
  const need: YongshinNeed = {
    element: yongshin,
    reason,
    count: counts[yongshin],
    hiddenAt: counts[yongshin] > 0 ? [] : pillars.filter(([, p]) => holds(p.branch, yongshin)).map(([at]) => at),
    pressedAt: pressed.map(([at]) => at),
    // 그해의 기운이 "용신을 누르는 기운"을 다시 눌러 주는가 (예: 흙이 물을 막아 불을 지킨다)
    relievedByYear: pressed.length > 0 && ELEMENT_CONTROLS[ELEMENT_CONTROLS[incoming]] === yongshin,
  };

  return {
    target, samjae, fears, repeatsAt, gifts, dropped, cautions, need,
    ...readPowers(pillars, self, strength),
    strength,
    opening: fears[0] ?? null,
  };
}
