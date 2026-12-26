/**
 * [birth-date] 지금 보고 있는 사주의 생년월일을 읽는 단일 지점
 */
import type { AppStateData } from '../../state/app-state.js';
import { UserSajuStore } from '../../state/user-saju-store.js';
import { toLunarBirthDate, toSolarBirthDate, type BirthCalendar } from './convert.js';

export * from './convert.js';

export interface ResolvedBirthDate {
  /** 계산용 양력 날짜 */
  solarDate: string;
  /** 고객이 적은 달력 기준 날짜 (화면 표시·감정서 저장용) */
  birthDate: string;
  calendarType: BirthCalendar;
  isLeapMonth: boolean;
  /** '양력' | '음력' | '음력(윤달)' */
  calendarLabel: string;
}

export function resolveBirthDate(
  state: Pick<AppStateData, 'sessionState' | 'productOutputSet' | 'calendarType'>,
  fallbackSolarDate: string
): ResolvedBirthDate {
  const saved = UserSajuStore.getProfile();
  const current = state.sessionState?.request?.birthDate || state.productOutputSet?.common?.input?.solarBirthDate;
  const useSaved = !current && Boolean(saved?.solarBirthDate);
  const calendarType: BirthCalendar = (useSaved ? saved?.calendarType : state.calendarType) || 'solar';
  const solarDate = (
    current ||
    (saved?.solarBirthDate
      ? toSolarBirthDate({ birthDate: saved.solarBirthDate, calendarType: saved.calendarType, isLeapMonth: saved.isLeapMonth })
      : fallbackSolarDate)
  ).replace(/\./g, '-');

  if (calendarType !== 'lunar') {
    return { solarDate, birthDate: solarDate, calendarType, isLeapMonth: false, calendarLabel: '양력' };
  }
  const lunar = toLunarBirthDate(solarDate);
  return { solarDate, ...lunar, calendarType, calendarLabel: lunar.isLeapMonth ? '음력(윤달)' : '음력' };
}
