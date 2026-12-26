/**
 * [fortune-adapter] 세션(MabosalSessionState) → 일일 지수 엔진(DailyFortuneEngine) 입력 변환 계약
 *
 * 배경: 세션은 { fact, signalSet } 을 만들지만, 지수 엔진은
 *   signal.axis5_baseline / signal.wealth / signal.output / relationship.summary / day_master_strength.yongshin
 * 을 읽는다. 이 모듈이 두 형식을 잇는 유일한 변환 지점이며, 계약은 tests/ 에서 검증한다.
 *
 * 순수 함수만 포함한다 (저장소·DOM 비의존).
 */
import type { FiveElement } from '../../../core/types.js';
import type { DailyFortuneInput } from '../../../modules/daily-fortune/daily-fortune-engine.js';
import { resolveYongshinFromFact } from '../../../modules/saju-core/yongshin-resolver.js';

const LEVEL: Record<string, number> = { LOW: 25, MODERATE: 50, HIGH: 72, VERY_HIGH: 90 };
const STATE: Record<string, number> = { DORMANT: 30, TRIGGERED: 55, ACTIVE: 70, DOMINANT: 85, OVERBURDENED: 60 };

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const level = (v?: string) => LEVEL[v || ''] ?? 50;
const stateScore = (v?: string) => STATE[v || ''] ?? 50;

export interface SessionLike {
  fact?: any;
  signalSet?: { signals?: Record<string, any> };
}

function blend(sig: any): number {
  if (!sig) return 50;
  return Math.round(stateScore(sig.activation?.state) * 0.5 + level(sig.qualitativeAxis?.intensity) * 0.5);
}

function avg(nums: number[], fallback = 50): number {
  return nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : fallback;
}

export interface FortuneAdapterResult {
  input: DailyFortuneInput;
  yongshin: FiveElement;
  heeshin: FiveElement;
}

/**
 * 세션 → DailyFortuneInput. 세션이 없거나 fact가 없으면 null (→ 엔진이 기본 천기 산출).
 */
export function toDailyFortuneInput(
  session: SessionLike | null | undefined,
  extras: { userName?: string; gender?: 'male' | 'female'; targetDate?: Date } = {}
): FortuneAdapterResult | null {
  const fact = session?.fact;
  if (!fact || !fact.four_pillars) return null;

  const signals = session?.signalSet?.signals || {};
  const strength = fact.day_master_strength || {};
  // 용신·희신은 리포트와 같은 규칙으로 정한다 (지수 엔진의 기본값은 '화/토' 고정이라 반드시 넘겨야 한다)
  const { yongshin, heeshin } = resolveYongshinFromFact(fact);

  // 1) 5대 축 기준선: 비활성(DORMANT)이 아닌 마(Ma)들의 기회/완충/압박 평균
  const live = Object.values(signals).filter((s: any) => s?.activation?.state && s.activation.state !== 'DORMANT');
  const axis5_baseline = {
    opportunity: avg(live.map((s: any) => level(s.qualitativeAxis?.opportunity))),
    mitigation: avg(live.map((s: any) => level(s.qualitativeAxis?.mitigation))),
    pressure: avg(live.map((s: any) => level(s.qualitativeAxis?.pressure))),
  };

  // 2) 재성/식상/비겁 신호 대용: 재물마·사업마·인마(비겁 분산 위험)
  const wealthSig = signals['ma_wealth'];
  const businessSig = signals['ma_business'] || signals['ma_career'];
  const socialSig = signals['ma_social'];
  const wealth = {
    structureScore: blend(wealthSig),
    sikSangProduceJae: blend(businessSig),
    biGeopDispersion: avg([level(wealthSig?.qualitativeAxis?.pressure), level(socialSig?.qualitativeAxis?.volatility)]),
    dayMasterCapacity: clamp(Math.round(30 + (Number(strength.totalStrengthScore) || 50) * 0.7)),
  };

  // 3) 추진력: 직장마·사업마·이동마의 활성도
  const output = {
    executionDrive: avg([signals['ma_career'], signals['ma_business'], signals['ma_movement']].filter(Boolean).map(blend)),
  };

  // 4) 관계: 충·형·해 개수로 마찰 점수 산정 (엔진은 summary.total_clash_score 사용)
  const clashes = (fact.branch_clashes || []).length;
  const punish = (fact.branch_punishments || []).length;
  const minor = (fact.minor_relations || []).length;
  const relationship = { summary: { total_clash_score: clamp(clashes * 12 + punish * 8 + minor * 3, 0, 80) } };

  const sajuCore = {
    ...fact,
    day_master_strength: { ...strength, yongshin, heeshin },
  };

  return {
    yongshin,
    heeshin,
    input: {
      sajuCore: sajuCore as any,
      signal: { axis5_baseline, wealth, output } as any,
      relationship: relationship as any,
      userName: extras.userName,
      gender: extras.gender,
      targetDate: extras.targetDate,
    },
  };
}

/** 대시보드 렌더러(renderCheonmyeongwonDailyDashboard) 옵션으로 변환 */
export function toDashboardOptions(
  session: SessionLike | null | undefined,
  extras: { userName?: string; gender?: 'male' | 'female' } = {}
): { sajuCore?: any; signal?: any; relationship?: any; yongshin?: string; gender?: 'male' | 'female'; userName?: string } {
  const r = toDailyFortuneInput(session, extras);
  if (!r) return { userName: extras.userName, gender: extras.gender };
  return {
    sajuCore: r.input.sajuCore,
    signal: r.input.signal,
    relationship: r.input.relationship,
    yongshin: r.yongshin,
    gender: extras.gender,
    userName: extras.userName,
  };
}
