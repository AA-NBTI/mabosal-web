/**
 * 태어난 곳의 해 시각으로 재면 시간 글자가 달라지는지 알려 준다 (docs/saju-standard.md 4장)
 * 사주는 바꾸지 않는다. 결과는 언제나 시계 시각으로 세운 네 기둥이고, 여기서는 견주기만 한다.
 */

import type { EarthlyBranch } from '../../core/types.js';
import { KOREA_DST_PERIODS, KOREA_HISTORICAL_TIMEZONES, KOREA_REGIONS } from '../calendar/korea-timezone.js';

const BRANCHES: readonly EarthlyBranch[] = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
const MINUTES_PER_DEGREE = 4;
const DAY_MINUTES = 1440;

export interface BirthPlaceTime {
  /** 태어난 곳. 모르면 null이고 전국의 서쪽 끝과 동쪽 끝으로 잰다 */
  region: string | null;
  /** 시계 시각에서 빼거나 더할 분. 서쪽 끝, 동쪽 끝 차례. 태어난 곳을 알면 둘이 같다 */
  shiftMinutes: [number, number];
  /** 태어난 곳의 시각 (HH:mm). 태어난 곳을 알면 둘이 같다 */
  localTime: [string, string];
  /** 시계 시각으로 본 시간 글자. 사주에 쓰는 글자다 */
  clockBranch: EarthlyBranch;
  /** 태어난 곳의 시각으로 본 시간 글자. 곳에 따라 갈리면 둘 */
  localBranches: EarthlyBranch[];
  /** same: 어디서 태어나도 같다, changed: 어디서 태어나도 다르다, depends: 곳에 따라 다르다 */
  verdict: 'same' | 'changed' | 'depends';
}

const wrap = (minutes: number): number => ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
const branchAt = (minutes: number): EarthlyBranch => BRANCHES[Math.floor(wrap(minutes + 60) / 120)];
const clock = (minutes: number): string => {
  const m = wrap(minutes);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** 양력 생일과 시계 시각을 받는다. 시간을 모르면 견주지 않는다 */
export function compareBirthPlaceTime(solarDate: string, birthTime: string | null | undefined, region?: string | null): BirthPlaceTime | null {
  const time = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(birthTime ?? '');
  if (!time) return null;

  const stamp = `${solarDate} ${birthTime}`;
  const dst = KOREA_DST_PERIODS.find(d => stamp >= d.startDate && stamp <= d.endDate)?.offsetMinutes ?? 0;
  const standard = Number(time[1]) * 60 + Number(time[2]) - dst;
  const offset = KOREA_HISTORICAL_TIMEZONES.find(t => solarDate >= t.startDate && solarDate <= t.endDate)?.offsetMinutes ?? 540;

  const known = region ? KOREA_REGIONS[region] : undefined;
  const longitudes = known ? [known.longitude] : Object.values(KOREA_REGIONS).map(r => r.longitude);
  // 표준시의 기준 경도는 15도에 한 시간이므로 분을 4로 나눈 값이다
  const shiftOf = (longitude: number): number => Math.round((longitude - offset / MINUTES_PER_DEGREE) * MINUTES_PER_DEGREE);
  const shifts: [number, number] = [shiftOf(Math.min(...longitudes)), shiftOf(Math.max(...longitudes))];

  const clockBranch = branchAt(standard);
  const localBranches = [...new Set(shifts.map(s => branchAt(standard + s)))];
  const verdict = localBranches.length > 1 ? 'depends' : localBranches[0] === clockBranch ? 'same' : 'changed';
  return {
    region: known ? region ?? null : null,
    shiftMinutes: shifts,
    localTime: [clock(standard + shifts[0]), clock(standard + shifts[1])],
    clockBranch,
    localBranches,
    verdict,
  };
}
