/**
 * 24절기 엔진
 * 모든 해를 태양의 자리 계산 하나로 셈한다(sun-position.ts). 손으로 적은 절기 표는 두지 않는다.
 */

import { MAJOR_SOLAR_TERMS, SolarTermName } from '../../core/constants.js';
import { findSolarLongitudeTime } from './sun-position.js';

export interface KSTDateComponents {
  year: number;
  month: number; // 1 ~ 12
  day: number;
  hour: number;
  minute: number;
  second: number;
  formatted: string;
}

export function toKSTComponents(utcDate: Date): KSTDateComponents {
  const kstMillis = utcDate.getTime() + 9 * 3600 * 1000;
  const d = new Date(kstMillis);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const hour = d.getUTCHours();
  const minute = d.getUTCMinutes();
  const second = d.getUTCSeconds();
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    formatted: `${year}-${pad(month)}-${pad(day)} ${pad(hour)}:${pad(minute)}:${pad(second)}`,
  };
}

export interface SolarTermRecord {
  termName: SolarTermName;
  solarLongitudeDeg: number;
  exactDateTimeUTC: Date;
  kst: KSTDateComponents;
}

// 24절기별 목표 태양 황경
export const SOLAR_TERM_DEGREES: Record<SolarTermName, number> = {
  춘분: 0,
  청명: 15,
  곡우: 30,
  입하: 45,
  소만: 60,
  망종: 75,
  하지: 90,
  소서: 105,
  대서: 120,
  입추: 135,
  처서: 150,
  백로: 165,
  추분: 180,
  한로: 195,
  상강: 210,
  입동: 225,
  소설: 240,
  대설: 255,
  동지: 270,
  소한: 285,
  대한: 300,
  입춘: 315,
  우수: 330,
  경칩: 345,
};

// 절기 대략 일자 맵
const APPROX_TERM_DATES: Record<SolarTermName, { month: number; day: number }> = {
  입춘: { month: 1, day: 4 }, // 2월 4일
  우수: { month: 1, day: 19 },
  경칩: { month: 2, day: 6 },  // 3월 6일
  춘분: { month: 2, day: 21 },
  청명: { month: 3, day: 5 },  // 4월 5일
  곡우: { month: 3, day: 20 },
  입하: { month: 4, day: 5 },  // 5월 5일
  소만: { month: 4, day: 21 },
  망종: { month: 5, day: 6 },  // 6월 6일
  하지: { month: 5, day: 21 },
  소서: { month: 6, day: 7 },  // 7월 7일
  대서: { month: 6, day: 23 },
  입추: { month: 7, day: 7 },  // 8월 7일
  처서: { month: 7, day: 23 },
  백로: { month: 8, day: 8 },  // 9월 8일
  추분: { month: 8, day: 23 },
  한로: { month: 9, day: 8 },  // 10월 8일
  상강: { month: 9, day: 23 },
  입동: { month: 10, day: 7 }, // 11월 7일
  소설: { month: 10, day: 22 },
  대설: { month: 11, day: 7 }, // 12월 7일
  동지: { month: 11, day: 22 },
  소한: { month: 0, day: 6 },  // 1월 6일
  대한: { month: 0, day: 20 },
};

const termsByYear = new Map<number, SolarTermRecord[]>();

/** 그해(양력)의 24절기를 시각 차례로 준다 */
export function getYearSolarTerms(year: number): SolarTermRecord[] {
  let terms = termsByYear.get(year);
  if (!terms) {
    terms = (Object.entries(SOLAR_TERM_DEGREES) as [SolarTermName, number][]).map(([termName, solarLongitudeDeg]) => {
      const approx = APPROX_TERM_DATES[termName];
      const exactDateTimeUTC = findSolarLongitudeTime(solarLongitudeDeg, Date.UTC(year, approx.month, approx.day));
      return { termName, solarLongitudeDeg, exactDateTimeUTC, kst: toKSTComponents(exactDateTimeUTC) };
    }).sort((a, b) => a.exactDateTimeUTC.getTime() - b.exactDateTimeUTC.getTime());
    termsByYear.set(year, terms);
  }
  return [...terms];
}

/**
 * 주어진 시각(UTC Date)의 직전 절기와 직후 절기 조회
 */
export function getSurroundingSolarTerms(targetDateUTC: Date): {
  previousTerm: SolarTermRecord;
  nextTerm: SolarTermRecord;
  previousMajorTerm: SolarTermRecord; // 12절 중 직전 절 (월지 결정용)
  nextMajorTerm: SolarTermRecord;     // 12절 중 직후 절
} {
  const kstComp = toKSTComponents(targetDateUTC);
  const year = kstComp.year;

  // 연말/연초 경계를 커버하기 위해 전년, 당해년, 익년 절기 합산
  const terms = [
    ...getYearSolarTerms(year - 1),
    ...getYearSolarTerms(year),
    ...getYearSolarTerms(year + 1),
  ].sort((a, b) => a.exactDateTimeUTC.getTime() - b.exactDateTimeUTC.getTime());

  const targetTime = targetDateUTC.getTime();
  let prevTerm = terms[0];
  let nextTerm = terms[terms.length - 1];

  for (let i = 0; i < terms.length; i++) {
    if (terms[i].exactDateTimeUTC.getTime() <= targetTime) {
      prevTerm = terms[i];
    } else {
      nextTerm = terms[i];
      break;
    }
  }

  // 12절(월지 변경 절) 필터링
  const majorTermNames = new Set(MAJOR_SOLAR_TERMS.map(m => m.term));
  const majorTerms = terms.filter(t => majorTermNames.has(t.termName));

  let prevMajor = majorTerms[0];
  let nextMajor = majorTerms[majorTerms.length - 1];
  for (let i = 0; i < majorTerms.length; i++) {
    if (majorTerms[i].exactDateTimeUTC.getTime() <= targetTime) {
      prevMajor = majorTerms[i];
    } else {
      nextMajor = majorTerms[i];
      break;
    }
  }

  return {
    previousTerm: prevTerm,
    nextTerm: nextTerm,
    previousMajorTerm: prevMajor,
    nextMajorTerm: nextMajor,
  };
}

/** 그해의 입춘 시각 */
export function getIpchun(year: number): SolarTermRecord {
  return getYearSolarTerms(year).find(t => t.termName === '입춘')!;
}
