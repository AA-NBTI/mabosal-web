/**
 * Phase 14~26: Frontend Application State Management
 * 
 * 원칙:
 * 1. View 상태, 분석 결과(ResultState), 상담 상태(ConsultationState), 리포트 모드(ReportState)를 분리 관리합니다.
 * 2. 원국 분석 결과(MabosalSessionState)는 상담(Consultation) 중에도 절대 변조되지 않습니다.
 * 3. Phase 17~25의 IntegratedAnalysisResult 및 상품 티어, 결제 상태를 보존합니다.
 * 4. 상태 변경 시 구독자에게 알림을 전송하는 경량 옵저버 패턴을 채택합니다.
 */

import { ConsultationAnswer } from '../../modules/phase11/phase11-types.js';
import { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import type { CalendarType } from '../../modules/phase17_25/types.js';

export type AppViewType = 
  | 'landing' 
  | 'page-saju' 
  | 'page-grade' 
  | 'page-ma' 
  | 'page-story' 
  | 'page-gwimun' 
  | 'page-fortune' 
  | 'page-career' 
  | 'page-wealth' 
  | 'page-love' 
  | 'page-calendar' 
  | 'analyze' 
  | 'loading' 
  | 'result' 
  | 'consult' 
  | 'partner' 
  | 'admin' 
  | 'member-dashboard' 
  | 'magi-calendar' 
  | 'lucky-calendar' 
  | 'store' 
  | 'study' 
  | 'cart' 
  | 'checkout'
  | 'ebook-reader'
  | 'destiny-report'
  | 'subscription';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'mabosal';
  text: string;
  answer?: ConsultationAnswer;
  timestamp: string;
}

export type ProductTierTab = 'FREE' | 'ENTRY' | 'PAID' | 'CONFLICT_MALSAL' | 'PREMIUM' | 'YEAR_2027' | 'CHEMISTRY' | 'CAREER' | 'WEALTH' | 'LOVE_REUNION' | 'GWIMUN' | 'WALL_BOOK' | 'SAJU_REPORT';

/** 궁합 세트에서 지금 누구의 글을 보는가 */
export type ViewPerson = 'me' | 'partner';

/** 궁합에서 함께 보는 상대방의 출생 정보 */
export interface PartnerInfo {
  name: string;
  gender: 'male' | 'female';
  calendarType: 'solar' | 'lunar';
  isLeapMonth: boolean;
  birthDate: string;
  birthTime: string;
  isHourUnknown: boolean;
  relation: string;
}

export interface AppStateData {
  currentView: AppViewType;
  sessionState: MabosalSessionState | null;
  chatMessages: ChatMessage[];
  isAnalyzing: boolean;
  loadingStepText: string;
  errorMessage: string | null;
  // Phase 18~26 신규 상태
  calendarType: CalendarType;
  isLeapMonth: boolean;
  gender: 'male' | 'female';
  userName?: string;
  userTroubleText: string;
  activeTierTab: ProductTierTab;
  // 8번 요구사항: 2인 궁합(CHEMISTRY) 상대방 사주 정보
  partnerInfo?: PartnerInfo;
  /** 궁합 세트에서 상대방의 글을 볼 때만 'partner'. 이때 partnerInfo는 산 사람이다 */
  viewPerson?: ViewPerson;
  isOnboarding?: boolean;
}

export type StateListener = (state: AppStateData) => void;

class AppStateManager {
  private state: AppStateData = {
    currentView: 'landing',
    sessionState: null,
    chatMessages: [],
    isAnalyzing: false,
    loadingStepText: '',
    errorMessage: null,
    calendarType: 'solar',
    isLeapMonth: false,
    gender: 'female',
    userName: '',
    userTroubleText: '특별한 문제는 없고 올해 전체적인 운의 흐름과 기회를 알고 싶어요.',
    activeTierTab: 'FREE',
  };

  private listeners: StateListener[] = [];

  public getState(): AppStateData {
    return { ...this.state };
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    for (const listener of this.listeners) {
      listener(this.getState());
    }
  }

  public setView(view: AppViewType) {
    this.state.currentView = view;
    this.state.errorMessage = null;
    this.notify();
  }

  public setSession(session: MabosalSessionState) {
    this.state.sessionState = session;
    this.state.isAnalyzing = false;
    this.notify();
  }

  public setCalendarType(type: CalendarType) {
    this.state.calendarType = type;
    this.notify();
  }

  public setLeapMonth(isLeap: boolean) {
    this.state.isLeapMonth = isLeap;
    this.notify();
  }

  public setGender(gender: 'male' | 'female') {
    this.state.gender = gender;
    this.notify();
  }

  public setUserName(name: string) {
    this.state.userName = name;
    this.notify();
  }

  public setUserTroubleText(text: string) {
    this.state.userTroubleText = text;
    this.notify();
  }

  public setLoading(isAnalyzing: boolean, stepText = '') {
    this.state.isAnalyzing = isAnalyzing;
    this.state.loadingStepText = stepText;
    if (isAnalyzing) {
      this.state.currentView = 'loading';
    }
    this.notify();
  }

  public addChatMessage(message: ChatMessage) {
    this.state.chatMessages.push(message);
    this.notify();
  }

  public setPartnerInfo(info: PartnerInfo | undefined) {
    this.state.partnerInfo = info;
    this.notify();
  }

  public setViewPerson(person: ViewPerson) {
    this.state.viewPerson = person;
    this.notify();
  }

  public setActiveTierTab(tab: ProductTierTab) {
    this.state.activeTierTab = tab;
    this.notify();
  }

  public getActiveTierTab(): ProductTierTab | undefined {
    return this.state.activeTierTab;
  }

  public setError(error: string | null) {
    this.state.errorMessage = error;
    this.notify();
  }

  public clearSession() {
    this.state.sessionState = null;
    this.notify();
  }

  public resetSession() {
    this.state.sessionState = null;
    this.state.chatMessages = [];
    this.state.currentView = 'landing';
    this.state.errorMessage = null;
    this.notify();
  }

  public setOnboarding(isOnboarding: boolean) {
    this.state.isOnboarding = isOnboarding;
    this.notify();
  }

  /**
   * 로그아웃 또는 최고관리자 접속 시 이전 이용자의 입력 및 분석 정보를 완벽히 초기화
   */
  public resetAllUserData() {
    this.state.userName = '';
    this.state.userTroubleText = '특별한 문제는 없고 올해 전체적인 운의 흐름과 기회를 알고 싶어요.';
    this.state.activeTierTab = 'FREE';
    this.state.calendarType = 'solar';
    this.state.isLeapMonth = false;
    this.state.gender = 'male';
    this.state.isAnalyzing = false;
    this.state.loadingStepText = '';
    this.state.isOnboarding = false;
    this.state.sessionState = null;
    this.state.partnerInfo = undefined;
    this.state.chatMessages = [];
    this.state.currentView = 'landing';
    this.state.errorMessage = null;
    this.notify();
  }
}

export const appState = new AppStateManager();
