import { beforeEach, describe, expect, it } from 'vitest';
import { renderResultView } from '../src/frontend/components/views.js';
import { getEvidencePacketFromState } from '../src/frontend/modules/result-v2/enriched-report-builder.js';
import { profileStorageKey } from '../src/frontend/modules/saju-profile/profile-core.js';
import { getStorage } from '../src/frontend/modules/persistence/index.js';
import { appState } from '../src/frontend/state/app-state.js';
import { DEFAULT_USER_SAJU_PROFILE, UserSajuStore } from '../src/frontend/state/user-saju-store.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';

/** 생일을 모르는 사람에게 견본 생일로 풀이를 만들어 주지 않는다 */
describe('생일이 없으면 풀이하지 않는다', () => {
  const order = { productId: 'prod-saju-all', reportTier: 'YEAR_2027', status: 'completed' };

  beforeEach(() => {
    appState.resetAllUserData();
    getStorage().removeItem(profileStorageKey('guest'));
    getStorage().removeItem('mm_user_saju_profile');
  });

  it('빈 프로필에는 생일이 들어 있지 않다', () => {
    expect(DEFAULT_USER_SAJU_PROFILE.solarBirthDate).toBe('');
    expect(DEFAULT_USER_SAJU_PROFILE.birthTime).toBeNull();
    expect(UserSajuStore.hasSajuProfile()).toBe(false);
  });

  it('생일 없이 다른 정보만 저장해도 생일이 생기지 않는다', () => {
    UserSajuStore.saveProfile({ userTroubleText: '이직이 고민입니다' });
    expect(UserSajuStore.hasSajuProfile()).toBe(false);
  });

  it('결제한 주문에 생일이 없으면 결과 대신 입력 안내를 보인다', () => {
    UserSajuStore.ensureAnalysisReadyFromOrder(order, true);
    expect(appState.getState().productOutputSet).toBeNull();
    expect(appState.getState().sessionState).toBeNull();
    expect(renderResultView(appState.getState())).toContain('사주 분석 정보가 필요합니다');
  });

  it('바로 열기도 생일이 없으면 입력 안내를 보인다', () => {
    UserSajuStore.ensureAnalysisReady('PAID');
    expect(appState.getState().productOutputSet).toBeNull();
    expect(renderResultView(appState.getState())).toContain('사주 분석 정보가 필요합니다');
    expect(getEvidencePacketFromState(appState.getState())).toBeNull();
  });

  it('저장된 생일이 없어도 방금 계산한 사주가 있으면 그 생일로 연다', () => {
    const made = new MabosalSessionEngine().createSession({ birthDate: '1975-12-04', birthTime: '23:40', gender: 'male', region: '서울' });
    appState.setSession(made.data!);
    UserSajuStore.ensureAnalysisReady('PAID');
    expect(appState.getState().productOutputSet).toBeTruthy();
    expect(appState.getState().sessionState?.request.birthDate).toBe('1975-12-04');
  });
});
