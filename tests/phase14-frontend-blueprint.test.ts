/**
 * Phase 14: Product Blueprint 기반 완성형 프론트엔드 검증 테스트
 * 
 * 검증 항목:
 * 1. Design System & CSS 토큰 무결성
 * 2. Landing View (핵심 메시지, CTA, 특징)
 * 3. Birth Input View (필수값, 시간 미상, 성별, 유효성 검사)
 * 4. Analysis Flow & 5단계 로딩 연출
 * 5. 결과 화면 (길마다 같은 화면인지는 tests/result-screen.test.ts)
 * 9. Consultation View (채팅 버블, 4단 답변 구조, 추천 질문)
 * 12. Error Handling & PII 방어
 * 13. Data Immutability (상담 중 원국 불변성)
 */

import { describe, expect, it } from 'vitest';
import { frontendAdapter } from '../src/frontend/adapter/engine-adapter.js';
import {
  renderBirthInputView,
  renderConsultationView,
  renderHeader,
  renderLandingView,
  renderLoadingView,
  renderResultView,
} from '../src/frontend/components/views.js';
import { appState } from '../src/frontend/state/app-state.js';

describe('Phase 14: Complete Frontend Blueprint Audit Suite', () => {
  const sampleRequest = { birthDate: '1992-05-15', birthTime: '10:30', gender: 'male', calendarType: 'solar' } as const;

  // ========================================================
  // 1. Design System & Header
  // ========================================================
  describe('1. Design System & Header', () => {
    it('헤더가 서비스 로고, 브랜드 태그, 내비게이션 링크를 완벽히 렌더링한다', () => {
      const state = appState.getState();
      const html = renderHeader(state);

      expect(html).toContain('마보살');
      expect(html).toContain('>명리 상담<');
      expect(html).toContain('내 사주 보기');
    });
  });

  // ========================================================
  // 2. Landing View
  // ========================================================
  describe('2. Landing View Blueprint', () => {
    it('랜딩 페이지가 핵심 카피, 시작 CTA, 3대 안내 카드를 충실히 제공한다', () => {
      const html = renderLandingView();

      expect(html).toContain('당신의 사주를 읽고');
      expect(html).toContain('지금 무엇이 중요한지 알려드립니다');
      expect(html).toContain('내 사주 보기');
      expect(html).toContain('나의 기본 구조');
      expect(html).toContain('6대 삶의 영역');
      expect(html).toContain('마보살과 직접 대화');
    });
  });

  // ========================================================
  // 3. Birth Input View
  // ========================================================
  describe('3. Birth Input View', () => {
    it('출생일자, 출생시간(시진/직접입력), 시간 미상 체크박스, 성별 토글 입력 요소를 완비한다', () => {
      const state = appState.getState();
      const html = renderBirthInputView(state);

      expect(html).toContain('input-birth-date');
      expect(html).toContain('analyze-time-preset');
      expect(html).toContain('input-birth-time');
      expect(html).toContain('check-missing-hour');
      expect(html).toContain('출생시간 모름');
      expect(html).toContain('analyze-gender');
      expect(html).toContain('analyze-calendar');
    });

    it('오류 메시지 존재 시 친절한 알림 박스를 표시한다', () => {
      appState.setError('생년월일을 올바른 형식(YYYY-MM-DD)으로 입력해 주십시오.');
      const html = renderBirthInputView(appState.getState());

      expect(html).toContain('form-error-alert');
      expect(html).toContain('생년월일을 올바른 형식');
      appState.setError(null);
    });
  });

  // ========================================================
  // 4. Analysis Flow & Loading View
  // ========================================================
  describe('4. Analysis Flow & Loading View', () => {
    it('분석 중 5단계 진행 문구가 표시되는 로딩 화면이 정상 렌더링된다', () => {
      appState.setLoading(true, '21개 마(Ma) 잠재 신호의 활성화 상태를 계산하고 있습니다...');
      const html = renderLoadingView(appState.getState());

      expect(html).toContain('loading-spinner-ring');
      expect(html).toContain('21개 마(Ma) 잠재 신호');
      expect(html).toContain('태어난 날의 Fact와 21개 Ma 신호를 교차 검증 중');
      appState.setLoading(false);
    });
  });

  // ========================================================
  // 5. 결과 화면
  // ========================================================
  describe('5. Result View', () => {
    it('출생정보를 분석하면 그 사주로 결과 화면을 연다', async () => {
      const session = await frontendAdapter.analyzeBirthInfo(sampleRequest);
      const state = appState.getState();
      expect(state.currentView).toBe('result');

      const html = renderResultView(state);
      expect(html).toContain('free-result-view');
      const { day } = session.fact.four_pillars;
      expect(html).toContain(`${day.stem}${day.branch}`);
    });
  });

  // ========================================================
  // 9. Consultation View (마보살 상담)
  // ========================================================
  describe('9. Consultation View', () => {
    it('채팅 패널, 추천 질문 칩, 4단 답변 구조가 온전히 렌더링된다', async () => {
      const session = appState.getState().sessionState!;
      const answer = await frontendAdapter.askConsultation(session, '직장생활이 저에게 맞는 편인가요?');

      appState.addChatMessage({
        id: 'msg_u1',
        sender: 'user',
        text: '직장생활이 저에게 맞는 편인가요?',
        timestamp: new Date().toISOString(),
      });
      appState.addChatMessage({
        id: 'msg_m1',
        sender: 'mabosal',
        text: answer.conclusion,
        answer,
        timestamp: new Date().toISOString(),
      });

      const html = renderConsultationView(appState.getState());
      expect(html).toContain('마보살 1:1 상담실');
      expect(html).toContain('핵심 결론');
      expect(html).toContain('명리적 근거');
      expect(html).toContain('구조 및 상호작용');
      expect(html).toContain('현실적 조언');
      expect(html).toContain('💰 재물운 구조');
      expect(html).toContain('🏢 직장 적합도');
      expect(html).toContain('⚖️ 직장 vs 사업 비교');
    });
  });

  // ========================================================
  // 12. Data Immutability during Consultation
  // ========================================================
  describe('12. Data Immutability during Consultation', () => {
    it('상담 질의를 수행해도 원국의 FourPillars, Fact, RSI가 결코 변조되지 않는다', async () => {
      const session = appState.getState().sessionState!;
      const originalDayMaster = session.fact.day_stem;
      const originalRsi = session.phase7Output.rsi.band;
      const originalSignalsCount = Object.keys(session.signalSet.signals).length;

      await frontendAdapter.askConsultation(session, '사업을 하면 돈을 버나요?');
      await frontendAdapter.askConsultation(session, '왜 그렇게 해석했나요?');

      expect(session.fact.day_stem).toBe(originalDayMaster);
      expect(session.phase7Output.rsi.band).toBe(originalRsi);
      expect(Object.keys(session.signalSet.signals).length).toBe(originalSignalsCount);
    });
  });
});
