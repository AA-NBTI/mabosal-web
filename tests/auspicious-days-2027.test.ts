import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getYearlyDayPicks } from '../src/modules/daily-fortune/auspicious-day-engine.js';
import { DailyFortuneEngine } from '../src/modules/daily-fortune/daily-fortune-engine.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { dailyZodiacMagiEngine } from '../src/frontend/services/DailyZodiacMagiEngine.js';
import { appState } from '../src/frontend/state/app-state.js';
import { extractReportContext } from '../src/frontend/components/tier-templates.js';
import { resolvePrimaryYongshinEl } from '../src/frontend/components/PaidReportEnhancementSuite.js';
import { buildDynamicMonthlyScores } from '../src/frontend/components/tier-templates.js';
import { toDashboardOptions } from '../src/frontend/modules/fortune-adapter/index.js';
import { createMemoryStorage, setStorageBackend } from '../src/frontend/modules/persistence/index.js';
import { UserSajuStore } from '../src/frontend/state/user-saju-store.js';
import { renderMemberLuckyCalendarWidget, renderMemberMagiCalendarWidget } from '../src/frontend/views/MemberCalendarWidgets.js';
import { buildYear2027MonthDetails, getYear2027FullReportMarkdown } from '../src/frontend/views/Year2027StoryEngine.js';

const engine = new MabosalSessionEngine();
const PEOPLE = [
  ['1988-03-21', '14:15', 'female'], // 신강
  ['1993-08-15', '12:15', 'male'], // 중화
  ['1979-11-02', null, 'female'], // 신약, 시간 미상
  ['2000-06-30', '22:15', 'male'], // 신강
  ['1966-08-02', '10:15', 'male'], // 극약
] as const;

const createState = (person: (typeof PEOPLE)[number]) => {
  const [birthDate, birthTime, gender] = person;
  const r = engine.createSession({ birthDate, birthTime, gender, region: '서울', depthMode: 'STANDARD' });
  if (!r.success || !r.data) throw new Error(`세션 생성 실패: ${birthDate}`);
  return { ...appState.getState(), userName: '테스트', gender, sessionState: r.data };
};

/** 2027 상품 화면이 실제로 쓰는 월별 길일 */
const picksFor = (state: ReturnType<typeof createState>) =>
  buildYear2027MonthDetails(state, extractReportContext(state), buildDynamicMonthlyScores(state, 2027));

const toLocalDate = (iso: string): Date => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

describe('2027 길일·주의일은 실제 일진으로 계산한다', () => {
  it('절기월을 실제 양력 기간으로 나눈다 (1월 = 양력 2월 4일 입춘부터)', () => {
    const periods = getYearlyDayPicks(2027, { dayStem: '을', dayBranch: '해', otherBranches: [], yongshin: '화' });
    expect(periods.map(m => m.startDate)).toEqual([
      '2027-02-04', '2027-03-06', '2027-04-05', '2027-05-06', '2027-06-06', '2027-07-07',
      '2027-08-08', '2027-09-08', '2027-10-08', '2027-11-08', '2027-12-07', '2028-01-06',
    ]);
    const shown = picksFor(createState(PEOPLE[0])).map(m => m.periodLabel);
    expect(shown).toEqual(periods.map(m => m.periodLabel));
    expect(shown[0]).toBe('양력 2월 4일 ~ 3월 5일');
    expect(shown[11]).toBe('양력 2028년 1월 6일 ~ 2028년 2월 3일');
    for (const m of periods) {
      for (const d of [...m.luckyDays, ...m.cautionDays]) expect(d.date >= m.startDate && d.date <= m.endDate).toBe(true);
    }
  });

  it('표시한 일진이 별도 계산기와 일치한다', () => {
    for (const person of PEOPLE) {
      for (const month of picksFor(createState(person))) {
        expect(month.luckyDays).toHaveLength(3);
        expect(month.cautionDays.length).toBeGreaterThanOrEqual(2);
        for (const day of [...month.luckyDays, ...month.cautionDays]) {
          expect(day.ganji).toBe(DailyFortuneEngine.getDailyPillar(toLocalDate(day.date)).pillarName);
          expect(day.reasons.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('사람마다 길일이 다르다', () => {
    const signatures = PEOPLE.map(p => picksFor(createState(p)).flatMap(m => m.luckyDays.map(d => d.date)).join());
    expect(new Set(signatures).size).toBe(PEOPLE.length);
  });

  it('소장용 문서에도 양력 기간·일진·근거가 함께 실린다', () => {
    const state = createState(PEOPLE[0]);
    const md = getYear2027FullReportMarkdown(state);
    const first = picksFor(state)[0];
    expect(md).toContain('**해당 기간:** 양력 2월 4일 ~ 3월 5일');
    expect(md).toContain(`${first.luckyDays[0].label} ${first.luckyDays[0].ganji}일 — ${first.luckyDays[0].reasons.join(', ')}`);
    expect(md).not.toMatch(/undefined|\[object Object\]/);
  });

  it('용신이 두 개 적혀 있으면 먼저 적힌 쪽을 1순위로 본다', () => {
    expect(resolvePrimaryYongshinEl('금(金) / 목(木)', '토')).toBe('금');
    expect(resolvePrimaryYongshinEl('수(水) / 화(火)', '토')).toBe('수');
    expect(resolvePrimaryYongshinEl('', '토')).toBe('토');
  });
});

describe('회원 행운·마기달력은 2027 상품과 같은 길일을 보여준다', () => {
  /** 2027 상품이 다루는 기간(2027-02-04 ~ 2028-02-03)에 걸친 양력 달 */
  const SOLAR_MONTHS = Array.from({ length: 13 }, (_, i) => (i < 11 ? [2027, i + 2] : [2028, i - 10]) as [number, number]);
  const inProduct = (iso: string): boolean => iso >= '2027-02-04' && iso <= '2028-02-03';
  const isoOf = (y: number, m: number, d: number): string => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  beforeEach(() => setStorageBackend(createMemoryStorage()));
  afterEach(() => vi.useRealTimers());

  it('양력 달력의 대길일이 2027 상품의 길일과 날짜·일진·근거까지 같다', () => {
    for (const person of PEOPLE) {
      const state = createState(person);
      const product = picksFor(state);
      // 회원 달력이 실제로 받는 값 (리포트 문맥 없이 회원 사주만 사용)
      const context = { sajuCore: toDashboardOptions(state.sessionState).sajuCore };

      const calendarLucky: string[] = [];
      const clashDays: string[] = [];
      for (const [y, m] of SOLAR_MONTHS) {
        const lucky = dailyZodiacMagiEngine.getPersonalizedMonthlyLuckyCalendarData(y, m, context);
        const magi = dailyZodiacMagiEngine.getPersonalizedMonthlyMagiCalendarData(y, m, context);
        const golden = lucky.days.filter(d => d.isGoldenDay).map(d => isoOf(y, m, d.date));
        expect(golden).toEqual(lucky.luckyPicks.map(d => d.date));
        calendarLucky.push(...lucky.luckyPicks.filter(d => inProduct(d.date)).map(d => `${d.date} ${d.ganji} ${d.reasons.join()}`));

        for (const d of magi.days) {
          const iso = isoOf(y, m, d.date);
          if (d.isWarningDay) expect(golden, `${person[0]} ${iso}이 길일이면서 경보일`).not.toContain(iso);
          if (d.isClash && inProduct(iso)) {
            expect(d.isWarningDay).toBe(true);
            clashDays.push(iso);
          }
        }
      }
      expect(calendarLucky).toEqual(product.flatMap(m => m.luckyDays.map(d => `${d.date} ${d.ganji} ${d.reasons.join()}`)));
      expect(clashDays).toEqual(product.flatMap(m => m.cautionDays.map(d => d.date)));
    }
  }, 30_000);

  it('저장된 회원 사주로 그린 달력 화면에도 같은 날짜가 나온다', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 5, 15, 12) });
    for (const [solarBirthDate, birthTime, gender] of PEOPLE) {
      UserSajuStore.saveProfile({ solarBirthDate, birthTime, isUnknownTime: !birthTime, gender, birthRegion: '서울' });
      const state = createState([solarBirthDate, birthTime, gender] as (typeof PEOPLE)[number]);
      const expected = picksFor(state).flatMap(m => m.luckyDays).filter(d => d.date.startsWith('2027-06'));

      const html = renderMemberLuckyCalendarWidget({ ...appState.getState(), sessionState: null });
      expect(html.match(/>대길<\/span>/g) ?? []).toHaveLength(expected.length);
      for (const d of expected) {
        expect(html).toContain(`<strong>${d.label}</strong> ${d.ganji}일 · ${d.reasons.join(', ')}`);
      }
      expect(renderMemberMagiCalendarWidget({ ...appState.getState(), sessionState: null })).not.toMatch(/undefined|\[object Object\]/);
    }
  }, 30_000);

  it('사주를 등록하지 않은 손님에게도 오류 없이 기본 달력을 그린다', () => {
    const html = renderMemberLuckyCalendarWidget({ ...appState.getState(), sessionState: null });
    expect(html).toContain('생년월일시를 등록하면');
    expect(html).not.toMatch(/undefined|\[object Object\]/);
  });
});
