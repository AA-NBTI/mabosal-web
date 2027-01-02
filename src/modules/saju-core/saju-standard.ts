/**
 * 풀이 기준의 번호 (docs/saju-standard.md)
 * - 기준을 바꿔도 이미 산 글은 산 날의 기준으로 그대로 열려야 한다.
 * - 번호는 사주 자료(fact.saju_standard)에 적혀 다니고, 용신과 운의 점수를 정하는 곳이 이것만 보고 규칙을 고른다.
 */

/**
 * 1: 강약만으로 용신을 정한다.
 * 2: 강약을 중심에 두고 계절표로 거든다.
 * 3: 용신은 2와 같고, 해·대운·달의 좋고 나쁨도 같은 강약과 계절로 잰다.
 * 4: 운의 점수는 3과 같고, 희신과 기신이 그 점수와 어긋나지 않게 한다. 핵심 하나로 글을 묶는다.
 * 5: 셈은 모두 4와 같고, 벽을 먼저 정한 뒤 그 벽과 뜻이 맞는 마만 부른다.
 * 6: 셈은 모두 5와 같고, 글에서 원국의 글자를 부를 때 한자를 함께 적는다. 귀문관살은 문과 살 두 장을 채웠다.
 * 7: 셈은 모두 6과 같고, 두 사람의 궁합을 열다섯 장으로 푼다. 다른 글은 6과 같다.
 */
export type SajuStandard = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const CURRENT_SAJU_STANDARD: SajuStandard = 7;

/** 둘째 기준으로 풀기 시작한 때 */
export const STANDARD_2_SINCE = '2027-01-01T16:32:00+09:00';
/** 셋째 기준으로 풀기 시작한 때 */
export const STANDARD_3_SINCE = '2027-01-02T10:02:00+09:00';

/** 넷째 기준으로 풀기 시작한 때 */
export const STANDARD_4_SINCE = '2027-01-02T10:31:00+09:00';

/** 다섯째 기준으로 풀기 시작한 때 */
export const STANDARD_5_SINCE = '2027-01-02T12:28:00+09:00';

/** 여섯째 기준으로 풀기 시작한 때 */
export const STANDARD_6_SINCE = '2027-01-02T13:53:00+09:00';

/** 일곱째 기준으로 풀기 시작한 때 */
export const STANDARD_7_SINCE = '2027-01-02T17:15:00+09:00';

/** 산 날의 기준. 결제한 날을 알 수 없으면 전에 산 것으로 보고 글을 바꾸지 않는다 */
export function standardOfPurchase(paidAt: string | null | undefined): SajuStandard {
  const paid = Date.parse(paidAt ?? '');
  if (paid >= Date.parse(STANDARD_7_SINCE)) return 7;
  if (paid >= Date.parse(STANDARD_6_SINCE)) return 6;
  if (paid >= Date.parse(STANDARD_5_SINCE)) return 5;
  if (paid >= Date.parse(STANDARD_4_SINCE)) return 4;
  if (paid >= Date.parse(STANDARD_3_SINCE)) return 3;
  return paid >= Date.parse(STANDARD_2_SINCE) ? 2 : 1;
}
