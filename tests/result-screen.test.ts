import { beforeEach, describe, expect, it, vi } from 'vitest';
import { frontendAdapter } from '../src/frontend/adapter/engine-adapter.js';
import { extractReportContext, generateDownloadableReportText } from '../src/frontend/components/tier-templates.js';
import { renderResultView } from '../src/frontend/components/views.js';
import { createMemoryStorage, setStorageBackend } from '../src/frontend/modules/persistence/index.js';
import { appState, type ProductTierTab } from '../src/frontend/state/app-state.js';
import { UserSajuStore } from '../src/frontend/state/user-saju-store.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';

const bought = new Set<string>();
vi.mock('../src/frontend/modules/entitlement/index.js', async importOriginal => ({
  ...(await importOriginal<typeof import('../src/frontend/modules/entitlement/index.js')>()),
  canViewTier: (tier: string) => tier === 'FREE' || bought.has(tier),
}));

/** 견본은 늘 스카이(양력 1975-12-04 23:40) */
const SKY = { userName: '스카이', birthDate: '1975-12-04', birthTime: '23:40', gender: 'male', calendarType: 'solar' } as const;
const SKY_SAVED = { userName: '스카이', solarBirthDate: '1975-12-04', birthTime: '23:40', isUnknownTime: false, gender: 'male', calendarType: 'solar', isLeapMonth: false } as const;
const sessionOf = (birthDate: string, birthTime: string, gender: 'male' | 'female') =>
  new MabosalSessionEngine().createSession({ birthDate, birthTime, gender, region: '서울' }).data!;
const show = (): string => renderResultView(appState.getState());

beforeEach(() => {
  setStorageBackend(createMemoryStorage());
  appState.resetAllUserData();
  bought.clear();
});

describe('결과 화면은 하나다', () => {
  const PATHS: [string, () => unknown][] = [
    ['입력하고 바로 보기', () => frontendAdapter.analyzeBirthInfo(SKY)],
    ['화면을 옮기지 않고 계산', () => frontendAdapter.analyzeBirthInfoInBackground(SKY)],
    ['무료 입구에서 사주만 만든 경우', () => appState.setSession(sessionOf('1975-12-04', '23:40', 'male'))],
    ['회원 정보에서 사주를 고친 경우', () => UserSajuStore.syncUserSajuProfile(SKY)],
    ['저장된 사주로 다시 열기', () => { UserSajuStore.saveProfile(SKY_SAVED); UserSajuStore.restoreLastActiveAnalysis(); }],
    ['산 주문으로 열기', () => UserSajuStore.ensureAnalysisReadyFromOrder({ productId: 'prod-free-experience', status: 'completed', deliveryType: 'saju_report', category: 'report', sajuInput: SKY_SAVED }, true, 'FREE')],
  ];

  it.each(PATHS)('%s도 같은 화면, 같은 사주다', async (_label, open) => {
    await open();
    appState.setActiveTierTab('FREE');
    const html = show();
    expect(html).toContain('free-result-view');
    expect(html).toContain('갑신');
    // 옛 화면의 흔적
    expect(html).not.toMatch(/engine-test-compat-layer|세부 신호 현황판|근거 보기|QUICK|149,000/);
  });

  it('사지 않은 상품은 잠금 안내를, 산 상품은 그 상품의 화면을 연다', async () => {
    await frontendAdapter.analyzeBirthInfoInBackground(SKY);
    appState.setActiveTierTab('GWIMUN');
    expect(show()).not.toContain('gw-ch-1');
    bought.add('GWIMUN');
    expect(show()).toContain('gw-ch-8');
  });

  it('남의 공유 링크를 본 뒤에도 내 결과는 내 사주로 연다', () => {
    UserSajuStore.saveProfile(SKY_SAVED);
    appState.setUserName('지은');
    appState.setGender('female');
    appState.setSession(sessionOf('1993-09-30', '10:15', 'female'));
    UserSajuStore.ensureAnalysisReady('FREE');
    const state = appState.getState();
    expect([state.userName, state.gender, state.sessionState?.request.birthDate]).toEqual(['스카이', 'male', '1975-12-04']);
  });

  it('처음 온 사람이 상대방까지 적어도 궁합이 나온다', async () => {
    bought.add('CHEMISTRY');
    appState.setPartnerInfo({ name: '지은', gender: 'female', calendarType: 'solar', isLeapMonth: false, birthDate: '1993-09-30', birthTime: '', isHourUnknown: true, relation: '연인' });
    await frontendAdapter.analyzeBirthInfo(SKY);
    appState.setActiveTierTab('CHEMISTRY');
    expect(show()).toContain('스카이님과 지은님의 여덟 글자를');
    const text = generateDownloadableReportText(appState.getState());
    for (const title of ['나와 너', '다툼과 화해', '약속과 첫걸음']) expect(text).toContain(title);
  });

  it('사주를 계산하지 못하면 입력 화면으로 돌아가 까닭을 알린다', async () => {
    await expect(frontendAdapter.analyzeBirthInfo({ ...SKY, birthDate: '1975-13-40' })).rejects.toThrow();
    expect(appState.getState()).toMatchObject({ currentView: 'analyze', isAnalyzing: false });
    expect(appState.getState().errorMessage).toBeTruthy();
  });
});

describe('받아 두는 글은 산 상품의 글이다', () => {
  const textOf = (tier: ProductTierTab): string => {
    appState.setActiveTierTab(tier);
    return generateDownloadableReportText(appState.getState());
  };
  beforeEach(async () => { await frontendAdapter.analyzeBirthInfoInBackground(SKY); });

  it('사지 않았으면 어느 자리에서 눌러도 무료 글만 준다', () => {
    const free = textOf('FREE');
    for (const tier of ['PAID', 'PREMIUM', 'CONFLICT_MALSAL', 'YEAR_2027', 'GWIMUN', 'CAREER'] as const) {
      expect(textOf(tier)).toBe(free);
    }
  });

  it.each([
    ['GWIMUN', '귀문 흐름의 달력'],
    ['CAREER', '직장·이직, 머무를 때와 움직일 때'],
    ['WEALTH', '돈이 들어오는 때와 지킬 때'],
    ['LOVE_REUNION', '다가가기 좋은 때와 쉬어 갈 때'],
    ['YEAR_2027', '2027년 열두 달'],
    ['PAID', '사주 원장'],
  ] as const)('%s를 사면 그 글을 준다', (tier, words) => {
    bought.add(tier);
    const text = textOf(tier);
    expect(text).toContain(words);
    expect(text).not.toMatch(/undefined|<[a-z]/);
    if (tier !== 'PAID') expect(text).not.toContain('사주 원장');
  });

  it('사주를 모르면 다른 사람의 사주를 대신 쓰지 않는다', () => {
    appState.clearSession();
    expect(() => extractReportContext(appState.getState())).toThrow('생년월일');
  });
});
