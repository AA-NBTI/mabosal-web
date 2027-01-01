/**
 * Phase 18: Lunar Calendar Engine (음력/양력/윤달 변환 엔진)
 * 
 * 1900년부터 2050년까지의 KASI(한국천문연구원) 표준 음력 삭망월 및 윤달 비트맵 데이터를 기반으로
 * 음력 <-> 양력 상호 정밀 변환을 수행합니다.
 * 
 * 기준일: 1900년 1월 31일 (음력 1900년 1월 1일)
 */

import { RawBirthInput, StandardBirthDate } from './types.js';

// 1900 ~ 2050년 한국 음력 데이터 테이블 (151개년)
// 출처: korean_lunar_calendar(한국천문연구원 기준 공개 자료). 중국 음력과는 초하루와 윤달이 다른 해가 있으므로
// 인터넷에 흔한 중국 음력표로 바꾸지 말 것. (예: 2017년 한국은 윤5월, 중국은 윤6월)
// 형식: 하위 4비트=윤달(없으면 0), 0x8000~0x10=1~12월 큰달(30일) 여부, 0x10000=윤달이 30일인지
export const LUNAR_INFO = [
  0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
  0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x0da95,0x0b550,0x056a0,0x0ada2,0x095d0,0x04bb7,
  0x049b0,0x0a4b0,0x0b4b5,0x06a90,0x0ad40,0x0bb54,0x02b60,0x095b0,0x05372,0x04970,
  0x06566,0x0e4a0,0x0ea50,0x16a95,0x05b50,0x02b60,0x18ae3,0x092e0,0x1c8d7,0x0c950,
  0x0d4a0,0x1d8a6,0x0b690,0x056d0,0x125b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0d557,
  0x0b4a0,0x0b550,0x15555,0x04db0,0x025b0,0x18573,0x052b0,0x0a9b8,0x06950,0x06aa0,
  0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05270,0x07263,0x0d950,0x06b57,0x056a0,
  0x09ad0,0x04dd5,0x04ae0,0x0a4e0,0x0d4d4,0x0d250,0x0d598,0x0b540,0x0d6a0,0x195a6,
  0x095b0,0x049b0,0x0a9b4,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0b756,0x02b60,0x095b0,
  0x04b75,0x04970,0x064b0,0x074a3,0x0ea50,0x06d98,0x05ad0,0x02b60,0x096e5,0x092e0,
  0x0c960,0x0e954,0x0d4a0,0x0da50,0x07552,0x056c0,0x0abb7,0x025d0,0x092d0,0x0cab5,
  0x0a950,0x0b4a0,0x1b4a3,0x0b550,0x055d9,0x04ba0,0x0a5b0,0x05575,0x052b0,0x0a950,
  0x0b954,0x06aa0,0x0ad50,0x06b52,0x04b60,0x0a6e6,0x0a570,0x05270,0x06a65,0x0d930,
  0x05aa0,0x0b6a3,0x096d0,0x04afb,0x04ae0,0x0a4d0,0x1d0d6,0x0d250,0x0d520,0x0dd45,
  0x0b6a0,0x096d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0b250,0x1b255,0x06d40,0x0ada0,
  0x18b63
];

const BASE_SOLAR_DATE = new Date(Date.UTC(1900, 0, 31)); // 1900-01-31

export function getLeapMonth(y: number): number {
  if (y < 1900 || y >= 1900 + LUNAR_INFO.length) return 0;
  return LUNAR_INFO[y - 1900] & 0xf;
}

export function getLeapMonthDays(y: number): number {
  if (getLeapMonth(y)) {
    return (LUNAR_INFO[y - 1900] & 0x10000) ? 30 : 29;
  }
  return 0;
}

export function getLunarMonthDays(y: number, m: number): number {
  if (y < 1900 || y >= 1900 + LUNAR_INFO.length) return 30;
  return (LUNAR_INFO[y - 1900] & (0x10000 >> m)) ? 30 : 29;
}

export function getLunarYearDays(y: number): number {
  let sum = 348;
  for (let i = 0x8000; i > 0x8; i >>= 1) {
    sum += (LUNAR_INFO[y - 1900] & i) ? 1 : 0;
  }
  return sum + getLeapMonthDays(y);
}

export function convertLunarToSolar(
  lunarYear: number,
  lunarMonth: number,
  lunarDay: number,
  isLeapMonth: boolean = false
): { year: number; month: number; day: number; dateString: string } {
  if (lunarYear < 1900 || lunarYear >= 1900 + LUNAR_INFO.length) {
    throw new Error(`음력 변환 지원 범위는 1900년~2050년입니다 (입력: ${lunarYear})`);
  }

  let offsetDays = 0;

  // 1. 이전 연도들의 일수 합산
  for (let y = 1900; y < lunarYear; y++) {
    offsetDays += getLunarYearDays(y);
  }

  // 2. 해당 연도 월별 일수 합산
  const leap = getLeapMonth(lunarYear);
  for (let m = 1; m < lunarMonth; m++) {
    offsetDays += getLunarMonthDays(lunarYear, m);
    if (leap > 0 && leap === m) {
      offsetDays += getLeapMonthDays(lunarYear);
    }
  }

  // 만약 현재 월이 윤달인 경우, 앞선 평달 일수 추가
  if (isLeapMonth && leap === lunarMonth) {
    offsetDays += getLunarMonthDays(lunarYear, lunarMonth);
  }

  // 3. 일자 더하기
  offsetDays += (lunarDay - 1);

  // 기준 양력일자에 offsetDays 가산
  const solarDate = new Date(BASE_SOLAR_DATE.getTime() + offsetDays * 86400000);
  const year = solarDate.getUTCFullYear();
  const month = solarDate.getUTCMonth() + 1;
  const day = solarDate.getUTCDate();
  const dateString = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return { year, month, day, dateString };
}

export function standardizeBirthDate(raw: RawBirthInput): StandardBirthDate {
  if (raw.calendar_type === 'solar') {
    const dateStr = `${raw.birth_year}-${String(raw.birth_month).padStart(2, '0')}-${String(raw.birth_day).padStart(2, '0')}`;
    return {
      solar_year: raw.birth_year,
      solar_month: raw.birth_month,
      solar_day: raw.birth_day,
      solar_date_string: dateStr,
      is_leap_applied: false,
      original_input: { ...raw },
    };
  }

  // 음력인 경우 양력으로 변환
  const converted = convertLunarToSolar(
    raw.birth_year,
    raw.birth_month,
    raw.birth_day,
    raw.is_leap_month
  );

  return {
    solar_year: converted.year,
    solar_month: converted.month,
    solar_day: converted.day,
    solar_date_string: converted.dateString,
    is_leap_applied: raw.is_leap_month,
    original_input: { ...raw },
  };
}

export function convertSolarToLunar(solarYear: number, solarMonth: number, solarDay: number): {
  lunarYear: number;
  lunarMonth: number;
  lunarDay: number;
  isLeapMonth: boolean;
} {
  const solarDate = new Date(Date.UTC(solarYear, solarMonth - 1, solarDay));
  let offset = Math.floor((solarDate.getTime() - BASE_SOLAR_DATE.getTime()) / 86400000);

  if (offset < 0) {
    return { lunarYear: 1900, lunarMonth: 1, lunarDay: 1, isLeapMonth: false };
  }

  let iYear = 1900;
  for (; iYear < 1900 + LUNAR_INFO.length && offset > 0; iYear++) {
    const daysOfYear = getLunarYearDays(iYear);
    if (offset < daysOfYear) break;
    offset -= daysOfYear;
  }

  const lunarYear = iYear;
  const leap = getLeapMonth(lunarYear);
  // 그해의 달을 차례로 센다. 윤달은 같은 번호의 평달 바로 뒤에 한 번만 온다
  for (let month = 1; month <= 12; month++) {
    const days = getLunarMonthDays(lunarYear, month);
    if (offset < days) return { lunarYear, lunarMonth: month, lunarDay: offset + 1, isLeapMonth: false };
    offset -= days;
    if (month === leap) {
      const leapDays = getLeapMonthDays(lunarYear);
      if (offset < leapDays) return { lunarYear, lunarMonth: month, lunarDay: offset + 1, isLeapMonth: true };
      offset -= leapDays;
    }
  }
  throw new Error(`음력 변환 지원 범위를 벗어났습니다: ${solarYear}-${solarMonth}-${solarDay}`);
}
