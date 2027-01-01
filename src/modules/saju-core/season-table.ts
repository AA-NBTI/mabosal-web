/**
 * 계절표 120칸: 태어난 날의 윗글자와 태어난 달을 짝지어 먼저 쓸 기운을 찾는다.
 * 《궁통보감》(위키문헌 窮通寶鑑)에서 그 달에 먼저 쓰라고 한 글자를 차례대로 옮겼다. 인월부터 축월까지다.
 */

import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../core/types.js';

const ROWS: Record<HeavenlyStem, string> = {
  갑: '丙癸 庚戊丁 庚壬丁 癸丁庚 癸丁庚 丁庚癸 丁庚壬 丁丙庚 丁癸庚 庚丁丙 丁庚丙 庚丁丙',
  을: '丙癸 丙癸 癸丙 癸丙 癸丙 癸丙 丙癸己 丙癸 癸辛 丙戊 丙 丙',
  병: '壬庚 壬庚 壬甲 壬庚 壬庚 壬庚 壬戊 壬癸 甲壬 甲戊庚 壬戊 壬甲',
  정: '庚甲 庚甲 甲庚 甲庚 壬庚癸 甲壬庚 甲庚丙 甲庚丙 甲庚 甲庚 甲庚 甲庚',
  무: '丙甲癸 丙甲癸 甲丙癸 甲丙癸 壬甲丙 癸丙甲 丙癸甲 丙癸 甲癸丙 甲丙 丙甲 丙甲',
  기: '丙庚甲 甲癸丙 丙癸甲 癸丙 癸丙 癸丙 癸丙 癸丙 甲癸丙 丙甲 丙甲 丙甲',
  경: '丙甲丁 丁甲庚 甲丁壬 壬戊丙 壬癸 丁甲 丁甲 丁甲丙 甲壬 丁丙甲 丁甲丙 丙丁甲',
  신: '己壬庚 壬甲 壬甲 壬甲 壬己癸 壬庚甲 壬甲戊 壬甲 壬甲 壬丙 壬丙 丙壬',
  임: '庚丙戊 戊辛庚 甲庚 壬辛庚 癸庚辛 辛甲癸 戊丁 甲庚 甲丙 戊丙庚 戊丙 丙丁甲',
  계: '辛丙庚 庚辛 丙辛甲 辛庚 庚辛壬 庚辛 丁 辛丙 辛甲癸 庚辛 丙辛 丙',
};

const MONTHS: EarthlyBranch[] = ['인', '묘', '진', '사', '오', '미', '신', '유', '술', '해', '자', '축'];
const STEMS = '甲乙丙丁戊己庚辛壬癸';
const ELEMENTS: FiveElement[] = ['목', '화', '토', '금', '수'];

/** 그 달에 먼저 쓸 기운. 첫째와 둘째만 쓴다 (한 가지뿐인 칸도 있다) */
export function seasonElements(dayStem: HeavenlyStem, monthBranch: EarthlyBranch): FiveElement[] {
  const cell = ROWS[dayStem]?.split(' ')[MONTHS.indexOf(monthBranch)] ?? '';
  return [...new Set([...cell].map(h => ELEMENTS[Math.floor(STEMS.indexOf(h) / 2)]))].slice(0, 2);
}
