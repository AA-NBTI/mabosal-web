/**
 * 감정서에만 쓰는 조견표. 널리 쓰는 표를 옮겼고, 유파가 갈리는 것은 감정서 부록 4에 밝힌다.
 */

import { EARTHLY_BRANCHES, HEAVENLY_STEMS } from '../../core/constants.js';
import { branchHanja, stemHanja } from '../saju-core/lookup.js';

export const S: string[] = [...HEAVENLY_STEMS];
export const B: string[] = [...EARTHLY_BRANCHES];
export const SH: Record<string, string> = Object.fromEntries(S.map(s => [s, stemHanja(s)]));
export const BH: Record<string, string> = Object.fromEntries(B.map(b => [b, branchHanja(b)]));
export const ANIMAL: Record<string, string> = Object.fromEntries(B.map((b, i) => [b, ['쥐','소','호랑이','토끼','용','뱀','말','양','원숭이','닭','개','돼지'][i]!]));
const NAPEUM = ['해중금','노중화','대림목','노방토','검봉금','산두화','간하수','성두토','백랍금','양류목','천중수','옥상토','벽력화','송백목','장류수','사중금','산하화','평지목','벽상토','금박금','복등화','천하수','대역토','차천금','상자목','대계수','사중토','천상화','석류목','대해수'];
export const gapjaIndex = (s: string, b: string): number => { for (let i = 0; i < 60; i++) if (S[i % 10] === s && B[i % 12] === b) return i; return -1; };
export const napeum = (s: string, b: string): string => NAPEUM[Math.floor(gapjaIndex(s, b) / 2)]!;

const byStem = (v: string): Record<string, string> => Object.fromEntries(S.map((s, i) => [s, v.split(' ')[i]!]));
/** 태어난 날의 윗글자로 아랫글자를 보는 별. [이름, 표, 뜻] */
export const STEM_STARS: Array<[string, Record<string, string>, string]> = [
  ['태극귀인', byStem('자오 자오 묘유 묘유 진술축미 진술축미 인해 인해 사신 사신'), '처음과 끝이 좋고 큰 뜻이 서는 별'],
  ['문곡귀인', byStem('해 자 인 묘 인 묘 사 오 신 유'), '글과 예술의 재주'],
  ['학당귀인', byStem('해 오 인 유 인 유 사 자 신 묘'), '배움의 복'],
  ['건록', byStem('인 묘 사 오 사 오 신 유 해 자'), '제 힘으로 벌어 서는 자리'],
  ['금여', byStem('진 사 미 신 미 신 술 해 축 인'), '배우자 덕과 편안한 수레'],
  ['암록', byStem('해 술 신 미 신 미 사 진 인 축'), '드러나지 않게 받는 도움'],
  ['국인귀인', byStem('술 해 축 인 축 인 진 사 미 신'), '도장을 맡는 신임'],
  ['천주귀인', byStem('사 오 사 오 신 유 해 자 인 묘'), '먹을 복'],
  ['낙정관', byStem('사 자 신 술 묘 사 자 신 술 묘'), '물가와 발밑을 살피라는 별'],
];
/** 태어난 날의 간지가 그 무리일 때 */
export const DAY_SETS: Array<[string, string, string]> = [
  ['고란', '갑인 을사 정사 무신 신해', '혼자 서는 힘, 짝과의 거리'],
  ['음양차착', '병자 정축 무인 신묘 임진 계사 병오 정미 무신 신유 임술 계해', '혼인과 친척 관계의 어긋남'],
  ['십악대패', '갑진 을사 병신 정해 무술 기축 경진 신사 임신 계해', '모은 것이 새는 것을 살피라는 날'],
  ['효신(일지 편인·정인)', '갑자 을해 병인 정묘 무오 기사 경진 경술 신축 신미 임신 계유', '어머니와의 깊은 인연'],
];

/** 태어난 해의 방합 무리로 보는 별 */
export const yearGroupStars = (yb: string): Array<[string, string, string]> => {
  const t: Record<string, [string, string]> = { 해: ['인','술'], 자: ['인','술'], 축: ['인','술'], 인: ['사','축'], 묘: ['사','축'], 진: ['사','축'], 사: ['신','진'], 오: ['신','진'], 미: ['신','진'], 신: ['해','미'], 유: ['해','미'], 술: ['해','미'] };
  const i = B.indexOf(yb);
  return [
    ['고신', t[yb]![0], '홀로 헤쳐 가는 기운'],
    ['과숙', t[yb]![1], '홀로 지내는 시간이 생기는 기운'],
    ['상문', B[(i + 2) % 12]!, '상갓집과 슬픈 소식을 살피는 자리'],
    ['조객', B[(i + 10) % 12]!, '문상과 걱정을 살피는 자리'],
  ];
};
/** 태어난 달로 보는 별 */
export const monthStars = (mb: string, db: string): Array<[string, string[], string]> => {
  const geup = '인묘진'.includes(mb) ? ['해','자'] : '사오미'.includes(mb) ? ['묘','미'] : '신유술'.includes(mb) ? ['인','술'] : ['축','진'];
  return [
    ['천의성', [B[(B.indexOf(mb) + 11) % 12]!], '아픈 곳을 살피고 고치는 재주'],
    ['급각', geup, '다리와 관절을 살피라는 별'],
  ];
};
