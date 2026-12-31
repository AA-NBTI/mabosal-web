/**
 * 손 없는 날 (전통). 음력 날짜의 끝자리로 정한다.
 * 손 없는 날을 따지는 곳은 모두 이 파일을 쓴다.
 */

import { convertSolarToLunar } from '../phase17_25/lunar-calendar.js';

/** 음력 끝자리마다 손이 있는 쪽. 9와 0에는 손이 없다 */
const SON_DIRECTION: Readonly<Record<number, string>> = {
  1: '동쪽', 2: '동쪽', 3: '남쪽', 4: '남쪽', 5: '서쪽', 6: '서쪽', 7: '북쪽', 8: '북쪽',
};

export interface SonFreeReading {
  lunarMonth: number;
  lunarDay: number;
  isLeapMonth: boolean;
  /** 손 없는 날인가 */
  free: boolean;
  /** 손이 있는 쪽. 손 없는 날에는 null */
  direction: string | null;
}

/** 양력 날짜(YYYY-MM-DD)의 손 */
export function readSonFree(date: string): SonFreeReading {
  const [y, m, d] = date.split('-').map(Number);
  const { lunarMonth, lunarDay, isLeapMonth } = convertSolarToLunar(y, m, d);
  const direction = SON_DIRECTION[lunarDay % 10] ?? null;
  return { lunarMonth, lunarDay, isLeapMonth, free: direction === null, direction };
}
