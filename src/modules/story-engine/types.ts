/**
 * 스토리 엔진 공용 타입
 * - 엔진은 사주의 '뜻'까지만 안다. 어떤 세계와 말투로 보여 줄지는 이야기 팩이 정한다.
 */

/** 뜻으로 묶은 다섯 기운: 나·내 편 / 표현 / 대가 / 인정·자리 / 생각·쉼 */
export type EnergyGroup = 'self' | 'express' | 'reward' | 'position' | 'rest';
export const ENERGY_GROUPS: readonly EnergyGroup[] = ['self', 'express', 'reward', 'position', 'rest'];

/** 같은 기운이라도 차분한 쪽과 거센 쪽이 있다 */
export interface Energy {
  group: EnergyGroup;
  side: 'calm' | 'bold';
}

export type MonthFlow = 'best' | 'careful' | 'push' | 'slow' | 'steady';
/** 그 달이 타고난 자리를 건드리는 방식. self-* 는 내 자리(태어난 날)를 직접 건드린다 */
export type MonthTouch = 'self-shake' | 'self-bond' | 'shake' | 'bond' | 'none';
export type DayReason = 'helper' | 'bond' | 'needed' | 'support' | 'match' | 'shake';

export interface MeaningDay {
  /** 예: '6월 8일(화)' */
  label: string;
  reasons: DayReason[];
  /** 전문 용어로 적은 근거 */
  evidence: string;
}

export interface MeaningMonth {
  /** 양력 기간. 예: { from: '2027년 6월 6일', to: '7월 6일' } */
  period: { from: string; to: string };
  flow: MonthFlow;
  /** 왜 좋은 달인지, 조심할 달인지 한두 문장 */
  why?: string;
  /** 겉으로 드러나는 기운 */
  lead: Energy;
  /** 바탕에 깔리는 기운 */
  base: Energy;
  touch: MonthTouch;
  goodDays: MeaningDay[];
  avoidDays: MeaningDay[];
  evidence: string[];
}

/** 사주 엔진의 결과를 전문 용어 없이 옮긴 값. 이야기 팩이 받는 유일한 입력이다 */
export interface SajuMeaning {
  counts: Record<EnergyGroup, number>;
  /** 시간을 모르면 6, 알면 8 */
  letterCount: number;
  /** 사주 엔진이 꼽은 대표 기운. 가장 강한 기운이 여럿일 때만 쓴다 */
  leading?: EnergyGroup;
  months: MeaningMonth[];
}

/** 이야기의 뼈대가 되는 판정 */
export interface StoryReading {
  weak: { group: EnergyGroup; count: number };
  strong: { group: EnergyGroup; count: number; isTied: boolean };
  best: MeaningMonth;
  careful: MeaningMonth;
  /** 가장 좋은 달에 약한 기운이 들어오는가 */
  isWeakFilledAtBest: boolean;
  /** 가장 좋은 달을 설명할 때 쓸 기운 */
  bestEnergy: EnergyGroup;
  months: MeaningMonth[];
  letterCount: number;
}

export interface StoryPack<Choice extends string, Result> {
  id: string;
  /** 약한 기운이 여럿일 때, 손님의 선택에 따라 먼저 볼 순서 */
  weakOrder: Record<Choice, readonly EnergyGroup[]>;
  tell(reading: StoryReading, choice: Choice): Result;
}
