import { beforeEach, describe, expect, it, vi } from 'vitest';
import { frontendAdapter } from '../src/frontend/adapter/engine-adapter.js';
import { ensurePaidReportSnapshot } from '../src/frontend/components/PaidReportEnhancementSuite.js';
import { buildDynamicDaewunProps, extractReportContext, generateDownloadableReportText } from '../src/frontend/components/tier-templates.js';
import { resolveBirthDate, toLunarBirthDate, toSolarBirthDate } from '../src/frontend/modules/birth-date/index.js';
import { createMemoryStorage, setStorageBackend } from '../src/frontend/modules/persistence/index.js';
import { getEvidencePacketFromState } from '../src/frontend/modules/result-v2/enriched-report-builder.js';
import { normalizeBirthDate } from '../src/frontend/modules/saju-profile/profile-core.js';
import { INITIAL_GRADE_FUNNEL_FORM, resolveSolarBirthDate } from '../src/frontend/pages/GradeFunnelPage.js';
import { appState, type AppStateData } from '../src/frontend/state/app-state.js';
import { UserSajuStore } from '../src/frontend/state/user-saju-store.js';
import { renderConflictResultView } from '../src/frontend/views/ConflictResultView.js';
import { renderEntryResultView } from '../src/frontend/views/EntryResultView.js';
import { renderFreeResultView } from '../src/frontend/views/FreeResultView.js';
import { renderPaidResultView } from '../src/frontend/views/PaidResultView.js';
import { renderPremiumResultView } from '../src/frontend/views/PremiumResultView.js';
import { renderYearStoryView } from '../src/frontend/views/YearStoryView.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';

vi.mock('../src/frontend/modules/entitlement/index.js', async importOriginal => ({
  ...(await importOriginal<typeof import('../src/frontend/modules/entitlement/index.js')>()),
  canViewTier: () => true,
}));

const pillarsOf = (s: AppStateData['sessionState']): string => {
  if (!s) throw new Error('세션 없음');
  const { year, month, day } = s.fact.four_pillars;
  return [year, month, day].map(p => p.stem + p.branch).join(' ');
};

// 음력 1993년 8월 15일(추석) = 양력 1993년 9월 30일
const LUNAR = '1993-08-15';
const SOLAR = '1993-09-30';
const RIGHT = '계유 신유 갑인';

const lunarState = (): AppStateData => {
  const r = new MabosalSessionEngine().createSession({ birthDate: SOLAR, birthTime: '10:15', gender: 'female', region: '서울', depthMode: 'STANDARD' });
  if (!r.success || !r.data) throw new Error('세션 생성 실패');
  return { ...appState.getState(), userName: '테스트', gender: 'female', calendarType: 'lunar', isLeapMonth: false, isPaidUser: true, productOutputSet: null, sessionState: r.data };
};

beforeEach(() => {
  setStorageBackend(createMemoryStorage());
  appState.clearSession();
});

describe('음력 생일은 양력으로 바꿔 계산한다', () => {
  it('등급 진단은 양력으로 계산하고 고객이 적은 날짜도 보존한다', () => {
    const form = { ...INITIAL_GRADE_FUNNEL_FORM, birthYear: '1993', birthMonth: '8', birthDay: '15' };
    expect(resolveSolarBirthDate({ ...form, calendarType: 'lunar' })).toMatchObject({ ok: true, solarDate: SOLAR, enteredDate: LUNAR });
    expect(resolveSolarBirthDate(form)).toMatchObject({ ok: true, solarDate: LUNAR, enteredDate: LUNAR });
  });

  it('산 결과를 다시 불러와도 같은 사주다 (예전에 잘못 저장된 주문도 바로잡는다)', () => {
    const parts = { userName: '테스트', birthYear: 1993, birthMonth: 8, birthDay: 15, birthTime: '10:15', isUnknownTime: false, gender: 'female' as const, calendarType: 'lunar' as const, isLeapMonth: false };
    for (const solarBirthDate of [LUNAR, SOLAR]) {
      UserSajuStore.ensureAnalysisReadyFromOrder({ productId: 'prod-saju-all', reportTier: 'YEAR_2027', status: 'completed', sajuInput: { ...parts, solarBirthDate } }, true, 'PAID');
      expect(pillarsOf(appState.getState().sessionState)).toBe(RIGHT);
      expect(appState.getState().activeTierTab).toBe('PAID');
      UserSajuStore.saveProfile({ ...parts, solarBirthDate });
      expect(UserSajuStore.getProfile()?.solarBirthDate).toBe(LUNAR);
    }
  });

  it('윤달을 구분하고, 없는 음력 날짜는 알려준다', () => {
    const check = (y: string, m: string, d: string, isLeapMonth = false) =>
      resolveSolarBirthDate({ ...INITIAL_GRADE_FUNNEL_FORM, calendarType: 'lunar', birthYear: y, birthMonth: m, birthDay: d, isLeapMonth });
    // 1993년에는 윤3월이 있다
    expect(check('1993', '3', '10', true).solarDate).not.toBe(check('1993', '3', '10').solarDate);
    expect(check('1993', '8', '15', true)).toMatchObject({ ok: false, error: expect.stringContaining('윤8월이 없습니다') });
    expect(check('1993', '8', '31').ok).toBe(false);
    // 양력에는 없지만 음력에는 있는 2월 30일
    expect(check('1992', '2', '30').ok || check('1993', '2', '30').ok).toBe(true);
    expect(normalizeBirthDate('19930230', 'lunar')?.iso).toBe('1993-02-30');
    expect(normalizeBirthDate('19930230')).toBeNull();
  });

  it('회원 정보·주문·관리자 화면이 모두 같은 사주를 만든다', async () => {
    UserSajuStore.saveProfile({ solarBirthDate: LUNAR, birthTime: '10:15', isUnknownTime: false, gender: 'female', calendarType: 'lunar', isLeapMonth: false });
    expect(pillarsOf(UserSajuStore.calculateSessionForUser())).toBe(RIGHT);

    UserSajuStore.ensureAnalysisReady('PAID');
    expect(pillarsOf(appState.getState().sessionState)).toBe(RIGHT);
    expect(appState.getState().productOutputSet?.common.input.solarBirthDate).toBe(SOLAR);
    expect(UserSajuStore.getProfile()?.solarBirthDate).toBe(LUNAR);

    const admin = await frontendAdapter.analyzeBirthInfoInBackground({ birthDate: LUNAR, birthTime: '10:15', gender: 'female', calendarType: 'lunar' });
    expect(pillarsOf(admin)).toBe(RIGHT);
  });

  it('리포트는 이미 바꾼 날짜를 다시 바꾸지 않는다', () => {
    const lunar = lunarState();
    const solar = { ...lunar, calendarType: 'solar' as const };
    expect(buildDynamicDaewunProps(lunar)).toEqual(buildDynamicDaewunProps(solar));
    expect(extractReportContext(lunar).currentDaewunTitle).toBe(extractReportContext(solar).currentDaewunTitle);
    expect(getEvidencePacketFromState(lunar)?.wh.natalLayer.pillars.slice(0, 3).map(p => p.stem + p.branch).join(' ')).toBe(RIGHT);
  });

  it.each([
    ['무료', renderFreeResultView],
    ['입문', renderEntryResultView],
    ['유료', renderPaidResultView],
    ['상충·마·살', renderConflictResultView],
    ['프리미엄', renderPremiumResultView],
    ['2027 신년운세', renderYearStoryView],
    ['소장용 TXT', generateDownloadableReportText],
  ] as [string, (s: AppStateData) => string][])('%s 리포트는 음력 날짜를 음력으로 적는다', (_label, render) => {
    const html = render(lunarState());
    expect(html).toMatch(/1993-08-15 10:15 (· 음력|\(음력\))/);
    expect(html).not.toMatch(/1993-09-30 10:15 (· 음력|\(음력\))/);
  });

  it('감정서는 적은 날짜로 저장되고, 다시 열면 같은 사주가 나온다', () => {
    const state = lunarState();
    const snap = ensurePaidReportSnapshot(state, extractReportContext(state), 'PAID');
    expect(snap).toMatchObject({ birthDate: LUNAR, calendarType: 'lunar', isLeapMonth: false });
    expect(toSolarBirthDate(snap)).toBe(SOLAR);
  });

  it('양력으로 저장된 회원 사주는 그대로 계산한다', () => {
    UserSajuStore.saveProfile({ solarBirthDate: SOLAR, birthTime: '10:15', gender: 'female', calendarType: 'solar' });
    expect(pillarsOf(UserSajuStore.calculateSessionForUser())).toBe(RIGHT);
    const empty = { ...appState.getState(), sessionState: null, productOutputSet: null };
    expect(resolveBirthDate(empty, '1990-01-01')).toMatchObject({ solarDate: SOLAR, birthDate: SOLAR, calendarLabel: '양력' });
  });

  it.each([
    ['1988년 설날', '1988-01-01', false, '1988-02-18'],
    ['1997년 설날', '1997-01-01', false, '1997-02-08'],
    ['2012년 윤3월 1일', '2012-03-01', true, '2012-04-21'],
    ['2017년 윤5월 1일', '2017-05-01', true, '2017-06-24'],
    ['2025년 추석', '2025-08-15', false, '2025-10-06'],
    ['2027년 설날', '2027-01-01', false, '2027-02-07'],
  ])('중국 음력이 아닌 한국 음력을 쓴다: %s', (_label, birthDate, isLeapMonth, solar) => {
    expect(toSolarBirthDate({ birthDate, calendarType: 'lunar', isLeapMonth })).toBe(solar);
    expect(toLunarBirthDate(solar)).toEqual({ birthDate, isLeapMonth });
  });

  it('1920~2026년 모든 날짜에서 양력→음력→양력이 같은 날로 돌아온다', () => {
    const wrong: string[] = [];
    for (let t = Date.UTC(1920, 2, 1); t < Date.UTC(2027, 0, 1); t += 86400000) {
      const solar = new Date(t).toISOString().slice(0, 10);
      if (toSolarBirthDate({ ...toLunarBirthDate(solar), calendarType: 'lunar' }) !== solar) wrong.push(solar);
    }
    expect(wrong).toEqual([]);
  });
});
