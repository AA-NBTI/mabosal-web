/**
 * 절기월별 개인 길일·주의일 판정 엔진
 * - 날짜마다 실제 일진(60갑자)을 계산하고, 의뢰인의 일간·일지·용신과 대조해 판정한다 (난수·임의 날짜 없음).
 * - 명리에서 말하는 1월(인월)은 양력 1월이 아니라 입춘~경칩 전날이다. 그래서 날짜는 항상 절기로 나눈
 *   실제 양력 기간 안에서 고르고, 양력 날짜로 돌려준다.
 *
 * 판정 규칙
 * - 주의일: 일진 지지가 의뢰인의 일지와 충(沖)하는 날 전부
 * - 길일 제외: 일지와 충·형인 날, 월지와 충하는 날(월파일)
 * - 길일 선정: 용신·희신 일진, 일지와의 합, 천을귀인, 일간합 점수를 더해 높은 순으로 3일
 */

import { NOBLE_BRANCHES } from '../saju-ledger/relations.js';
export { NOBLE_BRANCHES };
import { BRANCH_INFO, STEM_INFO } from '../../core/constants.js';
import type { SolarTermName } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../core/types.js';
import { getYearSolarTerms } from '../calendar/solar-term-engine.js';
import { DayPillarEngine } from '../pillar/day-pillar-engine.js';
import { SIX_CLASHES } from '../relationship/branch-clash.js';
import { SIX_DESTRUCTIONS, SIX_HARMS } from '../relationship/branch-harm-destruction.js';
import { SIX_HARMONIES, TRIPLE_HARMONIES } from '../relationship/branch-harmony.js';
import { STEM_CLASHES, STEM_COMBINATIONS } from '../relationship/stem-relationship.js';

const DAY_MS = 86_400_000;
const LUCKY_DAY_COUNT = 3;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** 절기월 시작 절기 (인월=입춘 … 축월=다음 해 소한) */
const MONTH_START_TERMS: { term: SolarTermName; branch: EarthlyBranch }[] = [
  { term: '입춘', branch: '인' }, { term: '경칩', branch: '묘' }, { term: '청명', branch: '진' },
  { term: '입하', branch: '사' }, { term: '망종', branch: '오' }, { term: '소서', branch: '미' },
  { term: '입추', branch: '신' }, { term: '백로', branch: '유' }, { term: '한로', branch: '술' },
  { term: '입동', branch: '해' }, { term: '대설', branch: '자' }, { term: '소한', branch: '축' },
];


/** 일지와 형(刑)이 되는 지지 */
export const PUNISHMENTS: Partial<Record<EarthlyBranch, EarthlyBranch[]>> = {
  인: ['사', '신'], 사: ['인', '신'], 신: ['인', '사'],
  축: ['술', '미'], 술: ['축', '미'], 미: ['축', '술'],
  자: ['묘'], 묘: ['자'],
  진: ['진'], 오: ['오'], 유: ['유'], 해: ['해'],
};

export interface DayPick {
  /** 양력 날짜 (YYYY-MM-DD) */
  date: string;
  /** 화면 표시용 날짜. 예: '2월 9일(화)', 해가 바뀌면 '2028년 1월 9일(일)' */
  label: string;
  /** 그날의 일진. 예: '기미' */
  ganji: string;
  /** 판정 근거 (중요한 순) */
  reasons: string[];
}

export interface MonthDayPicks {
  monthBranch: EarthlyBranch;
  startDate: string;
  endDate: string;
  /** 예: '양력 2월 4일 ~ 3월 5일' */
  periodLabel: string;
  luckyDays: DayPick[];
  cautionDays: DayPick[];
}

export interface AuspiciousDayInput {
  dayStem: HeavenlyStem;
  dayBranch: EarthlyBranch;
  /** 일지를 제외한 원국 지지 (년·월·시) */
  otherBranches: EarthlyBranch[];
  /** 띠만 알 때는 비운다 */
  yongshin?: FiveElement;
  heeshin?: FiveElement;
}

const dayPillarEngine = new DayPillarEngine();

interface MonthPeriod {
  branch: EarthlyBranch;
  startMs: number;
  endMs: number;
}
const periodCache = new Map<number, MonthPeriod[]>();

const toIso = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

function formatDate(ms: number, baseYear: number, withWeekday: boolean): string {
  const d = new Date(ms);
  const year = d.getUTCFullYear() === baseYear ? '' : `${d.getUTCFullYear()}년 `;
  const weekday = withWeekday ? `(${WEEKDAYS[d.getUTCDay()]})` : '';
  return `${year}${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일${weekday}`;
}

/** 해당 연도 12개 절기월의 양력 기간 (절입일 ~ 다음 절입일 전날) */
function getMonthPeriods(year: number): MonthPeriod[] {
  const cached = periodCache.get(year);
  if (cached) return cached;

  const termDayMs = (termYear: number, name: SolarTermName): number => {
    const record = getYearSolarTerms(termYear).find(t => t.termName === name);
    if (!record) throw new Error(`${termYear}년 ${name} 절기를 찾을 수 없습니다.`);
    return Date.UTC(record.kst.year, record.kst.month - 1, record.kst.day);
  };

  const starts = MONTH_START_TERMS.map(m => termDayMs(m.term === '소한' ? year + 1 : year, m.term));
  starts.push(termDayMs(year + 1, '입춘'));
  const periods = MONTH_START_TERMS.map((m, i) => ({
    branch: m.branch,
    startMs: starts[i],
    endMs: starts[i + 1] - DAY_MS,
  }));
  periodCache.set(year, periods);
  return periods;
}

/** 명리 월(1월=인월 … 12월=축월)의 실제 양력 기간. 예: '양력 2월 4일~3월 5일' */
export function getSolarPeriodLabel(year: number, month: number): string {
  const period = getMonthPeriods(year)[month - 1];
  if (!period) throw new Error(`월은 1~12여야 합니다: ${month}`);
  return `양력 ${formatDate(period.startMs, year, false)}~${formatDate(period.endMs, year, false)}`;
}

/** 손님에게 보이는 달 이름. 명리의 달 번호는 양력과 달라 실제 기간으로 적는다. 예: '6월 6일~7월 6일(丙午월)' */
export function formatLuckMonth(periodLabel: string, ganjiHanja: string): string {
  return `${periodLabel.replace(/^양력 /, '').replace(' ~ ', '~')}(${ganjiHanja}월)`;
}

const isTripleHarmony = (a: EarthlyBranch, b: EarthlyBranch): boolean =>
  a !== b && TRIPLE_HARMONIES.some(t => [t.birth, t.peak, t.grave].includes(a) && [t.birth, t.peak, t.grave].includes(b));

/** 날을 재는 데 필요한 나의 글자. 띠만 알 때는 dayBranch에 띠를 넣고 나머지는 비운다 */
export interface DayRuleInput {
  dayStem?: HeavenlyStem;
  dayBranch?: EarthlyBranch;
  otherBranches?: EarthlyBranch[];
  yongshin?: FiveElement;
  heeshin?: FiveElement;
}

export interface DayReading {
  points: number;
  reasons: string[];
  /** 태어난 날과 충 */
  clash: boolean;
  /** 태어난 날과 형 */
  penalty: boolean;
  /** 태어난 달과 충 (월파) */
  monthBroken: boolean;
}

/** 하루의 좋고 나쁨을 정하는 단 하나의 규칙 (docs/saju-standard.md 4장) */
export function readDay(
  stem: HeavenlyStem,
  branch: EarthlyBranch,
  monthBranch: EarthlyBranch | null,
  input: DayRuleInput
): DayReading {
  const { dayStem, dayBranch, otherBranches = [], yongshin, heeshin } = input;
  const clash = !!dayBranch && SIX_CLASHES[dayBranch]?.partner === branch;
  const penalty = !!dayBranch && !!PUNISHMENTS[dayBranch]?.includes(branch);
  const monthBroken = !!monthBranch && SIX_CLASHES[monthBranch]?.partner === branch;

  let points = 0;
  const reasons: string[] = [];
  const elements = [STEM_INFO[stem].element, BRANCH_INFO[branch].element];
  const yongCount = elements.filter(el => el === yongshin).length;
  const heeCount = heeshin && heeshin !== yongshin ? elements.filter(el => el === heeshin).length : 0;

  if (dayStem && NOBLE_BRANCHES[dayStem].includes(branch)) {
    points += 3;
    reasons.push('천을귀인');
  }
  if (dayBranch && SIX_HARMONIES[dayBranch]?.partner === branch) {
    points += 3;
    reasons.push(`일지와 ${SIX_HARMONIES[dayBranch].name}`);
  } else if (dayBranch && isTripleHarmony(dayBranch, branch)) {
    points += 2;
    reasons.push('일지와 삼합');
  }
  if (yongCount > 0) {
    points += yongCount * 3;
    reasons.push(`용신 ${yongshin} 기운`);
  }
  if (heeCount > 0) {
    points += heeCount * 2;
    reasons.push(`희신 ${heeshin} 기운`);
  }
  if (dayStem && STEM_COMBINATIONS[dayStem]?.partner === stem) {
    points += 1;
    reasons.push('일간과 천간합');
  }

  if (dayStem && STEM_CLASHES[dayStem]?.partner === stem) points -= 2;
  if (otherBranches.some(b => SIX_CLASHES[b]?.partner === branch)) points -= 2;
  if (dayBranch && SIX_DESTRUCTIONS[dayBranch]?.partner === branch) points -= 1;
  if (dayBranch && SIX_HARMS[dayBranch]?.partner === branch) points -= 1;

  return { points, reasons, clash, penalty, monthBroken };
}

/** 양력 날짜가 드는 절기월의 아랫글자 */
export function getSolarMonthBranch(date: Date): EarthlyBranch | null {
  const ms = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const periods = [...getMonthPeriods(date.getFullYear() - 1), ...getMonthPeriods(date.getFullYear())];
  return periods.find(p => p.startMs <= ms && ms <= p.endMs)?.branch ?? null;
}

/** 절기월 하나의 길일·주의일. baseYear와 다른 해의 날짜에는 연도를 붙여 표시한다 */
function getPeriodDayPicks(period: MonthPeriod, baseYear: number, input: AuspiciousDayInput): MonthDayPicks {
  const { branch: monthBranch, startMs, endMs } = period;
  const candidates: { ms: number; score: number; pick: DayPick }[] = [];
  const cautionDays: DayPick[] = [];

  for (let ms = startMs; ms <= endMs; ms += DAY_MS) {
    const date = toIso(ms);
    const { stem, branch } = dayPillarEngine.calculate(date, date).dayPillar;
    const base = { date, label: formatDate(ms, baseYear, true), ganji: `${stem}${branch}` };

    const clash = SIX_CLASHES[input.dayBranch];
    if (clash?.partner === branch) {
      cautionDays.push({ ...base, reasons: [`일지와 ${clash.name}`] });
      continue;
    }
    const day = readDay(stem, branch, monthBranch, input);
    if (!day.penalty && !day.monthBroken && day.points > 0 && day.reasons.length > 0) {
      candidates.push({ ms, score: day.points, pick: { ...base, reasons: day.reasons } });
    }
  }

  const luckyDays = candidates
    .sort((a, b) => b.score - a.score || a.ms - b.ms)
    .slice(0, LUCKY_DAY_COUNT)
    .sort((a, b) => a.ms - b.ms)
    .map(c => c.pick);

  return {
    monthBranch,
    startDate: toIso(startMs),
    endDate: toIso(endMs),
    periodLabel: `양력 ${formatDate(startMs, baseYear, false)} ~ ${formatDate(endMs, baseYear, false)}`,
    luckyDays,
    cautionDays,
  };
}

export interface LuckMonthDay {
  date: string;
  label: string;
  stem: HeavenlyStem;
  branch: EarthlyBranch;
}

export interface LuckMonthDays {
  monthBranch: EarthlyBranch;
  periodLabel: string;
  days: LuckMonthDay[];
}

const yearDaysCache = new Map<number, LuckMonthDays[]>();

/** 해당 연도(입춘 기준) 열두 절기달의 모든 날과 일진. 날을 고르는 다른 모듈이 함께 쓴다 */
export function listYearDays(year: number): LuckMonthDays[] {
  const cached = yearDaysCache.get(year);
  if (cached) return cached;
  const months = getMonthPeriods(year).map(({ branch, startMs, endMs }) => {
    const days: LuckMonthDay[] = [];
    for (let ms = startMs; ms <= endMs; ms += DAY_MS) {
      const date = toIso(ms);
      const { dayPillar } = dayPillarEngine.calculate(date, date);
      days.push({ date, label: formatDate(ms, year, true), stem: dayPillar.stem, branch: dayPillar.branch });
    }
    return { monthBranch: branch, periodLabel: `${formatDate(startMs, year, false)} ~ ${formatDate(endMs, year, false)}`, days };
  });
  yearDaysCache.set(year, months);
  return months;
}

/** 해당 연도(입춘 기준) 12개 절기월의 개인 길일·주의일 */
export function getYearlyDayPicks(year: number, input: AuspiciousDayInput): MonthDayPicks[] {
  return getMonthPeriods(year).map(period => getPeriodDayPicks(period, year, input));
}

/**
 * 양력 한 달(1일~말일)에 드는 개인 길일·주의일
 * - 달력 화면용. 절기월마다 고른 날짜에서 해당 양력 달만 추리므로 getYearlyDayPicks의 날짜와 항상 같다.
 * - 양력 한 달은 절기월 두 개에 걸치므로 길일 수는 3일보다 많거나 적을 수 있다.
 */
export function getSolarMonthDayPicks(
  year: number,
  month: number,
  input: AuspiciousDayInput
): { luckyDays: DayPick[]; cautionDays: DayPick[] } {
  const firstMs = Date.UTC(year, month - 1, 1);
  const lastMs = Date.UTC(year, month, 0);
  const picks = [...getMonthPeriods(year - 1), ...getMonthPeriods(year)]
    .filter(period => period.startMs <= lastMs && period.endMs >= firstMs)
    .map(period => getPeriodDayPicks(period, year, input));

  const inMonth = (d: DayPick): boolean => d.date >= toIso(firstMs) && d.date <= toIso(lastMs);
  return {
    luckyDays: picks.flatMap(p => p.luckyDays).filter(inMonth),
    cautionDays: picks.flatMap(p => p.cautionDays).filter(inMonth),
  };
}

/** 하루의 판정. 점수는 손님에게 보이지 않는다 */
export type DayVerdict = 'good' | 'plain' | 'rest';

export const DAY_VERDICT_LABEL: Record<DayVerdict, string> = { good: '좋은 날', plain: '보통 날', rest: '쉬어 갈 날' };

/** 유료 길일·주의일과 같은 판정: 길일로 뽑힌 날은 좋은 날, 태어난 날과 충이면 쉬어 갈 날 */
export function judgeDay(date: Date, input: AuspiciousDayInput): { verdict: DayVerdict; reasons: string[] } {
  const iso = toIso(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const { luckyDays, cautionDays } = getSolarMonthDayPicks(date.getFullYear(), date.getMonth() + 1, input);
  const rest = cautionDays.find(d => d.date === iso);
  if (rest) return { verdict: 'rest', reasons: rest.reasons };
  const good = luckyDays.find(d => d.date === iso);
  return good ? { verdict: 'good', reasons: good.reasons } : { verdict: 'plain', reasons: [] };
}
