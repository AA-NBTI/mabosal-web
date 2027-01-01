/**
 * 화면과 사주 엔진을 잇는 곳
 *
 * 원칙:
 * 1. 화면은 사주를 직접 계산하지 않는다. 입력은 모두 여기로 들어와 사주 세션 하나로 나간다.
 * 2. 결과 화면의 모든 상품은 그 세션에서 글을 만든다.
 * 3. 오류가 나면 안쪽 사정 대신 고객이 알아들을 말을 돌려준다.
 */

import { toSolarBirthDate } from '../modules/birth-date/index.js';
import { MabosalSessionEngine } from '../../modules/phase13/mabosal-session.js';
import type { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import type { ConsultationAnswer } from '../../modules/phase11/phase11-types.js';
import { appState } from '../state/app-state.js';

export interface BirthInfoInput {
  userName?: string;
  /** 고객이 적은 날짜 그대로. 음력이면 여기서 양력으로 바꾼다 */
  birthDate: string;
  /** 모르면 null. 짐작해 채우지 않는다 */
  birthTime?: string | null;
  gender: 'male' | 'female';
  calendarType: 'solar' | 'lunar';
  isLeapMonth?: boolean;
  region?: string;
}

const ANALYSIS_STEPS = [
  '사주 여덟 글자와 오행의 기운을 읽고 있습니다...',
  '대운과 세운, 열두 달의 흐름을 살피고 있습니다...',
  '글자끼리 돕고 부딪히는 자리를 찾고 있습니다...',
  '올해 움직일 때와 쉬어 갈 때를 고르고 있습니다...',
  '당신의 풀이를 정리하고 있습니다...',
];

export class FrontendEngineAdapter {
  private sessionEngine = new MabosalSessionEngine();

  /** 화면을 옮기지 않고 사주만 계산해 둔다 */
  public async analyzeBirthInfoInBackground(input: BirthInfoInput): Promise<MabosalSessionState> {
    const isLeapMonth = input.calendarType === 'lunar' && Boolean(input.isLeapMonth);
    const res = this.sessionEngine.createSession({
      birthDate: toSolarBirthDate({ birthDate: input.birthDate, calendarType: input.calendarType, isLeapMonth }),
      birthTime: input.birthTime || null,
      gender: input.gender,
      region: input.region || '서울',
      depthMode: 'DEEP',
    });
    if (!res.success || !res.data) {
      throw new Error(res.userMessage || '사주 계산 중 오류가 발생했습니다.');
    }

    if (input.userName) appState.setUserName(input.userName);
    appState.setGender(input.gender);
    appState.setCalendarType(input.calendarType);
    appState.setLeapMonth(isLeapMonth);
    appState.setSession(res.data);
    return res.data;
  }

  /** 진행 안내를 보여 준 뒤 사주를 계산하고 결과 화면을 연다 */
  public async analyzeBirthInfo(input: BirthInfoInput): Promise<MabosalSessionState> {
    for (const step of ANALYSIS_STEPS) {
      appState.setLoading(true, step);
      await new Promise(resolve => setTimeout(resolve, 180));
    }

    try {
      const session = await this.analyzeBirthInfoInBackground(input);
      appState.setView('result');
      return session;
    } catch (err) {
      appState.setLoading(false);
      appState.setView('analyze');
      appState.setError(err instanceof Error ? err.message : '사주 분석 정보를 처리하는 중 문제가 발생했습니다.');
      throw err;
    }
  }

  public async askConsultation(
    session: MabosalSessionState,
    questionText: string
  ): Promise<ConsultationAnswer> {
    const res = this.sessionEngine.askQuestion(session, questionText);

    if (!res.success || !res.data) {
      throw new Error(res.userMessage || '상담 답변을 생성하는 중 일시적인 지연이 발생했습니다.');
    }

    return res.data;
  }
}

export const frontendAdapter = new FrontendEngineAdapter();
