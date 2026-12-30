/**
 * [birth-date] 음력·양력 날짜 변환 (순수 함수)
 *
 * 규칙: 저장(회원 사주·주문·감정서)은 고객이 적은 날짜와 양력/음력 구분을 그대로 두고,
 * 사주 계산(세션·상품 출력·창고)에는 언제나 양력 날짜만 넘긴다.
 */
import {
  convertLunarToSolar,
  convertSolarToLunar,
  getLeapMonth,
  getLeapMonthDays,
  getLunarMonthDays,
} from '../../../modules/phase17_25/lunar-calendar.js';

export type BirthCalendar = 'solar' | 'lunar';

export interface EnteredBirthDate {
  /** 고객이 적은 날짜 'YYYY-MM-DD' (음력이면 음력 날짜) */
  birthDate: string;
  calendarType?: BirthCalendar;
  isLeapMonth?: boolean;
}

const split = (date: string): [number, number, number] => {
  const [y, m, d] = date.replace(/\./g, '-').split('-').map(Number);
  return [y, m, d];
};
const join = (y: number, m: number, d: number): string =>
  `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** 음력 날짜가 실제로 있는 날인지 확인한다. 문제가 없으면 null */
export function validateLunarDate(y: number, m: number, d: number, isLeapMonth: boolean): string | null {
  if (y < 1900 || y > 2050) return '음력은 1900~2050년만 지원합니다.';
  if (isLeapMonth && getLeapMonth(y) !== m) return `음력 ${y}년에는 윤${m}월이 없습니다. 윤달 선택을 확인해 주세요.`;
  const days = isLeapMonth ? getLeapMonthDays(y) : getLunarMonthDays(y, m);
  return d > days ? `음력 ${y}년 ${isLeapMonth ? '윤' : ''}${m}월은 ${days}일까지 있습니다.` : null;
}

/** 고객이 적은 날짜 → 계산용 양력 날짜 */
export function toSolarBirthDate({ birthDate, calendarType, isLeapMonth }: EnteredBirthDate): string {
  if (calendarType !== 'lunar') return birthDate;
  const [y, m, d] = split(birthDate);
  if (!y || !m || !d || y < 1900 || y > 2050) return birthDate;
  return convertLunarToSolar(y, m, d, Boolean(isLeapMonth)).dateString;
}

/**
 * 3.2.85까지 웹툰 입구들은 음력 손님의 날짜를 양력으로 바꾼 뒤 '음력'이라고 저장했다.
 * 그 기록을 그대로 쓰면 두 번 바뀌어 다른 사주가 되므로, 함께 남은 연·월·일로 고객이 적은 날짜를 되살린다.
 */
export function restoreEnteredDate<T extends {
  solarBirthDate?: string; calendarType?: BirthCalendar; isLeapMonth?: boolean; birthYear?: number; birthMonth?: number; birthDay?: number;
}>(saved: T): T {
  const { solarBirthDate, calendarType, isLeapMonth, birthYear, birthMonth, birthDay } = saved;
  if (calendarType !== 'lunar' || !solarBirthDate || !birthYear || !birthMonth || !birthDay) return saved;
  const entered = join(birthYear, birthMonth, birthDay);
  return entered !== solarBirthDate && toSolarBirthDate({ birthDate: entered, calendarType, isLeapMonth }) === solarBirthDate
    ? { ...saved, solarBirthDate: entered }
    : saved;
}

/** 계산용 양력 날짜 → 음력 날짜 */
export function toLunarBirthDate(solarDate: string): { birthDate: string; isLeapMonth: boolean } {
  const [y, m, d] = split(solarDate);
  const { lunarYear, lunarMonth, lunarDay } = convertSolarToLunar(y, m, d);
  // convertSolarToLunar의 윤달 표시는 윤달 다음 달에도 남으므로, 되돌려 같은 날이 되는지로 판단한다
  const isLeapMonth =
    getLeapMonth(lunarYear) === lunarMonth &&
    convertLunarToSolar(lunarYear, lunarMonth, lunarDay, true).dateString === join(y, m, d);
  return { birthDate: join(lunarYear, lunarMonth, lunarDay), isLeapMonth };
}
