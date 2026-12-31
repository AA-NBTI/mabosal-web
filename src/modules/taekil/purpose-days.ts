/**
 * 하는 일마다 좋은 날 (docs/saju-standard.md 4장)
 * 하루의 좋고 나쁨은 길일 엔진의 readDay가 정한다. 여기서는 그 가운데 하는 일에 맞는 날만 고른다.
 */

import type { EarthlyBranch, HeavenlyStem } from '../../core/types.js';
import { listYearDays, readDay, type AuspiciousDayInput, type DayPick, type LuckMonthDay } from '../daily-fortune/auspicious-day-engine.js';
import { branchGod, stemGod, type TenGod } from '../saju-ledger/ledger.js';
import { branchRelations, stemRelations } from '../saju-ledger/relations.js';
import { readSonFree } from './son-free.js';

export type TaekilPurpose = 'contract' | 'opening' | 'moving' | 'meeting' | 'exam';

export const TAEKIL_PURPOSE_LABEL: Record<TaekilPurpose, string> = {
  contract: '계약·문서',
  opening: '개업·시작',
  moving: '이사',
  meeting: '만남·고백',
  exam: '시험·면접',
};
export const TAEKIL_PURPOSES = Object.keys(TAEKIL_PURPOSE_LABEL) as TaekilPurpose[];

const PICK_COUNT = 3;

export interface TaekilPerson extends AuspiciousDayInput {
  gender: 'male' | 'female';
}

export interface TaekilMonth {
  monthBranch: EarthlyBranch;
  /** 예: '2월 4일 ~ 3월 5일' */
  periodLabel: string;
  days: DayPick[];
}

type GodGroup = '식상' | '재성' | '관성' | '인성';
const GOD_GROUP: Partial<Record<TenGod, GodGroup>> = {
  식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성',
};

/** 그날 하늘과 땅에 드는 십성 가운데 찾는 것 */
function godReasons(me: HeavenlyStem, day: LuckMonthDay, groups: readonly GodGroup[]): string[] {
  const found = [stemGod(me, day.stem), branchGod(me, day.branch)].flatMap(god => {
    const group = GOD_GROUP[god];
    return group && groups.includes(group) ? [`${group}이 드는 날`] : [];
  });
  return found.length === 2 && found[0] === found[1] ? [found[0].replace('이 드는', '이 겹쳐 드는')] : found;
}

/** 그날이 나와 합하는가 */
function unionReasons(person: TaekilPerson, day: LuckMonthDay): string[] {
  const reasons: string[] = [];
  if (stemRelations(person.dayStem, day.stem).includes('천간합')) reasons.push('나와 천간합');
  const kinds = branchRelations(person.dayBranch, day.branch);
  if (kinds.includes('육합')) reasons.push('태어난 날과 육합');
  else if (kinds.includes('삼합(반합)')) reasons.push('태어난 날과 삼합');
  return reasons;
}

function purposeReasons(purpose: TaekilPurpose, person: TaekilPerson, day: LuckMonthDay): string[] {
  switch (purpose) {
    case 'contract': return [...godReasons(person.dayStem, day, ['인성']), ...unionReasons(person, day)];
    case 'opening': return godReasons(person.dayStem, day, ['식상', '재성']);
    case 'moving': return readSonFree(day.date).free ? ['손 없는 날'] : [];
    case 'meeting': return [...godReasons(person.dayStem, day, [person.gender === 'male' ? '재성' : '관성']), ...unionReasons(person, day)];
    case 'exam': return godReasons(person.dayStem, day, ['인성', '관성']);
  }
}

/** 겹쳐 드는 까닭은 둘로 센다 */
const weightOf = (reasons: string[]): number => reasons.reduce((n, r) => n + (r.includes('겹쳐') ? 2 : 1), 0);

/** 빼는 날이면 null, 아니면 길일 엔진의 차례 값 */
function usablePoints(person: TaekilPerson, day: LuckMonthDay, monthBranch: EarthlyBranch): number | null {
  const read = readDay(day.stem, day.branch, monthBranch, person);
  return read.clash || read.penalty || read.monthBroken || read.points <= 0 ? null : read.points;
}

interface Candidate { day: LuckMonthDay; weight: number; points: number; reasons: string[] }

function pickMonths(year: number, read: (day: LuckMonthDay, monthBranch: EarthlyBranch) => Omit<Candidate, 'day'> | null): TaekilMonth[] {
  return listYearDays(year).map(({ monthBranch, periodLabel, days }) => ({
    monthBranch,
    periodLabel,
    days: days
      .flatMap((day): Candidate[] => {
        const result = read(day, monthBranch);
        return result ? [{ day, ...result }] : [];
      })
      .sort((a, b) => b.weight - a.weight || b.points - a.points || a.day.date.localeCompare(b.day.date))
      .slice(0, PICK_COUNT)
      .sort((a, b) => a.day.date.localeCompare(b.day.date))
      .map(({ day, reasons }) => ({ date: day.date, label: day.label, ganji: `${day.stem}${day.branch}`, reasons })),
  }));
}

/** 한 사람이 그 일을 하기 좋은 날. 입춘부터 열두 절기달, 달마다 셋까지 */
export function pickPurposeDays(year: number, purpose: TaekilPurpose, person: TaekilPerson): TaekilMonth[] {
  return pickMonths(year, (day, monthBranch) => {
    const points = usablePoints(person, day, monthBranch);
    const reasons = purposeReasons(purpose, person, day);
    return points === null || reasons.length === 0 ? null : { weight: weightOf(reasons), points, reasons };
  });
}

/** 결혼처럼 두 사람이 함께하는 날. 두 사람의 사주가 모두 있어야 고를 수 있다 */
export function pickCoupleDays(year: number, a: TaekilPerson, b: TaekilPerson): TaekilMonth[] {
  return pickMonths(year, (day, monthBranch) => {
    const pa = usablePoints(a, day, monthBranch);
    const pb = usablePoints(b, day, monthBranch);
    if (pa === null || pb === null) return null;
    const ra = purposeReasons('meeting', a, day);
    const rb = purposeReasons('meeting', b, day);
    if (ra.length + rb.length === 0) return null;
    const reasons = ra.length && rb.length ? ['두 사람 모두에게 만남의 기운이 드는 날'] : ['두 사람 모두 피할 것이 없고 한 사람에게 만남의 기운이 드는 날'];
    return { weight: weightOf(ra) + weightOf(rb), points: Math.min(pa, pb), reasons };
  });
}
