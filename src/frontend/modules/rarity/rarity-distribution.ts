/**
 * 원국 종합 점수의 실측 분포표
 * - 1950~2010년 무작위 생년월일시 16,000건(8,000건 × 2회)을 같은 엔진으로 계산해 얻은 값이다.
 * - 값은 "해당 점수 이상인 사람의 비율(%)"이며, 인구 통계가 아니라 마보살 내부 점수 기준이다.
 * - computeRarityScore의 점수 규칙을 바꾸면 이 표도 다시 측정해야 한다.
 *   (tests/grade-funnel-integrity.test.ts가 표와 실제 분포의 차이를 검사한다)
 */
const SHARE_AT_OR_ABOVE: readonly (readonly [score: number, sharePercent: number])[] = [
  [94, 1.2], [92, 1.7], [91, 2.6], [90, 5.8], [89, 6.9], [88, 8.9], [87, 16.6], [86, 18.1],
  [85, 22.3], [84, 29.4], [83, 33.2], [82, 41.7], [81, 48.0], [80, 53.4], [79, 62.2], [78, 66.3],
  [77, 71.4], [76, 78.1], [75, 81.9], [74, 85.8], [73, 89.0], [72, 92.0], [71, 93.8], [70, 95.7],
  [69, 97.0], [68, 97.8], [67, 98.8], [66, 99.2],
];

export const RARITY_SAMPLE_NOTE =
  '무작위 생년월일시 16,000건을 같은 기준으로 계산해 비교한 값입니다. 인구 통계가 아닌 마보살 자체 점수 기준입니다.';

export type RarityGradeCode = 'SSS' | 'SS' | 'S' | 'A+' | 'A';

/** 점수가 실제로 상위 몇 %인지 (표본 오차를 감안해 정수로 올림) */
export function getRarityTopPercent(score: number): number {
  const row = SHARE_AT_OR_ABOVE.find(([s]) => score >= s);
  return row ? Math.ceil(row[1]) : 100;
}

/** 등급은 점수가 아니라 실측 비율로 나눈다 */
export function getRarityGradeCode(topPercent: number): RarityGradeCode {
  if (topPercent <= 3) return 'SSS';
  if (topPercent <= 10) return 'SS';
  if (topPercent <= 30) return 'S';
  if (topPercent <= 55) return 'A+';
  return 'A';
}

/** 감정서 배지 문구: 실제로 드문 경우에만 '희소'라고 표시 */
export function getRarityBadgeText(topPercent: number): string {
  if (topPercent <= 10) return `상위 약 ${topPercent}% 희소 원국`;
  if (topPercent <= 55) return `상위 약 ${topPercent}% 원국`;
  return '보편형 원국';
}
