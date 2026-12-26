/**
 * 천기문 스타일 고전환 무료 진입 퍼널 페이지 모듈 (/grade)
 * - 1화면 1질문 스텝 입력 -> 먹물/원국 부상 로딩 -> 희소성 등급 + 5컷 마보살 웹툰 + 클리프행어
 * - 기존 MabosalSessionEngine 및 UserSajuStore / appState와 안전하게 연동
 */

import { toSolarBirthDate, validateLunarDate } from '../modules/birth-date/index.js';
import { PageModule, PageContext } from './types.js';
import {
  renderGradeFunnelView,
  type GradeFocusTopic,
  type GradeFunnelFormState,
  type GradeFunnelStage,
} from '../views/GradeFunnelView.js';
import { MabosalSessionEngine } from '../../modules/phase13/mabosal-session.js';
import type { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import { ProductGenerator } from '../../modules/product-generator/product-generator.js';
import { generateAllProductOutputs, type CommonCaseInput } from '../../modules/product-output/index.js';
import { appState, type ProductTierTab } from '../state/app-state.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { navigateTo } from '../modules/router/index.js';
import { createDestinySnapshot } from '../modules/report-snapshot/report-snapshot-store.js';


const sessionEngine = new MabosalSessionEngine();

let currentStage: GradeFunnelStage = 'intro';
let currentSession: MabosalSessionState | null = null;
let currentFocusTopic: GradeFocusTopic = 'year2027';
let currentSnapshotToken = '';
let hydratedOnce = false;
let isSyncingAppState = false;
let loadingTimeouts: number[] = [];

/** 처음 방문한 고객의 입력값. 생년월일과 출생 시간은 고객이 직접 적기 전까지 비워 둔다. */
export const INITIAL_GRADE_FUNNEL_FORM: Readonly<GradeFunnelFormState> = {
  calendarType: 'solar',
  isLeapMonth: false,
  birthYear: '',
  birthMonth: '',
  birthDay: '',
  birthTime: '',
  isUnknownTime: false,
  gender: 'female',
  userName: '',
};

const formState: GradeFunnelFormState = { ...INITIAL_GRADE_FUNNEL_FORM };

/** 생년월일 8자리를 모두 적었는지 확인한다. 덜 적은 날짜(예: 1993081)를 1일로 잘못 읽지 않게 한다. */
export const hasFullBirthDigits = (raw: string): boolean => raw.replace(/\D/g, '').length === 8;

/** 시간 칸에 적힌 값을 읽는다. 비어 있으면 시간을 지어내지 않고 '시간 모름'으로 다룬다. */
export function readTimeInput(raw: string): { birthTime: string; isUnknownTime: boolean } | { error: string } {
  if (!raw.trim()) return { birthTime: '', isUnknownTime: true };
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 4) {
    return { error: '정확한 시각 4자리(예: 1430)를 입력하거나 아래 12시진 중 하나를 눌러주세요.' };
  }
  const hh = digits.slice(0, 2);
  const mm = digits.slice(2, 4);
  if (Number(hh) > 23 || Number(mm) > 59) {
    return { error: '시각은 00:00 ~ 23:59 사이 4자리로 입력해 주세요.' };
  }
  return { birthTime: `${hh}:${mm}`, isUnknownTime: false };
}

function clearTimers(): void {
  for (const t of loadingTimeouts) {
    window.clearTimeout(t);
  }
  loadingTimeouts = [];
}

function hydrateFromExistingUserProfile(): void {
  if (hydratedOnce) return;
  hydratedOnce = true;
  const saved = UserSajuStore.getProfile();
  if (!saved) return;
  if (saved.userName && !formState.userName) {
    formState.userName = saved.userName;
  }
  if (saved.solarBirthDate && /^\d{4}-\d{2}-\d{2}$/.test(saved.solarBirthDate)) {
    const [y, m, d] = saved.solarBirthDate.split('-');
    formState.birthYear = y;
    formState.birthMonth = String(Number(m));
    formState.birthDay = String(Number(d));
    formState.calendarType = saved.calendarType === 'lunar' ? 'lunar' : 'solar';
    formState.isLeapMonth = formState.calendarType === 'lunar' && Boolean(saved.isLeapMonth);
  }
  if (saved.birthTime) {
    formState.birthTime = saved.birthTime;
    formState.isUnknownTime = false;
  } else if (saved.isUnknownTime) {
    formState.isUnknownTime = true;
  }
  if (saved.gender === 'male' || saved.gender === 'female') {
    formState.gender = saved.gender;
  }
}

/** enteredDate는 고객이 적은 날짜, solarDate는 계산에 쓰는 양력 날짜 */
export function resolveSolarBirthDate(
  form: GradeFunnelFormState
): { ok: boolean; solarDate: string; enteredDate: string; error?: string } {
  const y = Number(form.birthYear);
  const m = Number(form.birthMonth);
  const d = Number(form.birthDay);

  if (!Number.isInteger(y) || y < 1920 || y > 2026) {
    return { ok: false, solarDate: '', enteredDate: '', error: '출생 연도는 1920~2026 사이의 숫자로 입력해 주세요.' };
  }
  if (!Number.isInteger(m) || m < 1 || m > 12) {
    return { ok: false, solarDate: '', enteredDate: '', error: '출생 월은 1~12 사이로 입력해 주세요.' };
  }
  if (!Number.isInteger(d) || d < 1 || d > 31) {
    return { ok: false, solarDate: '', enteredDate: '', error: '출생 일은 1~31 사이로 입력해 주세요.' };
  }

  const pad = (n: number) => String(n).padStart(2, '0');

  const enteredDate = `${y}-${pad(m)}-${pad(d)}`;
  if (form.calendarType === 'lunar') {
    const error = validateLunarDate(y, m, d, form.isLeapMonth);
    if (error) return { ok: false, solarDate: '', enteredDate: '', error };
    const solarDate = toSolarBirthDate({ birthDate: enteredDate, calendarType: 'lunar', isLeapMonth: form.isLeapMonth });
    return { ok: true, solarDate, enteredDate };
  }

  const candidate = new Date(y, m - 1, d);
  if (
    candidate.getFullYear() !== y ||
    candidate.getMonth() !== m - 1 ||
    candidate.getDate() !== d
  ) {
    return { ok: false, solarDate: '', enteredDate: '', error: '존재하지 않는 날짜입니다. 월과 일을 다시 확인해 주세요.' };
  }

  return { ok: true, solarDate: enteredDate, enteredDate };
}

function showInlineError(container: HTMLElement, msg: string): void {
  const errEl = container.querySelector('#gf-step-error') as HTMLElement | null;
  if (!errEl) return;
  errEl.textContent = msg;
  errEl.style.display = 'block';
}

function rerender(container: HTMLElement): void {
  container.innerHTML = renderGradeFunnelView({
    stage: currentStage,
    form: formState,
    session: currentSession,
  });
  bindEvents(container);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function runAnalysisAndLoading(container: HTMLElement): void {
  const resolved = resolveSolarBirthDate(formState);
  if (!resolved.ok) {
    currentStage = 'step1';
    rerender(container);
    showInlineError(container, resolved.error || '생년월일을 확인해 주세요.');
    return;
  }

  const birthTimeVal = formState.isUnknownTime ? null : (formState.birthTime || null);
  const res = sessionEngine.createSession({
    birthDate: resolved.solarDate,
    birthTime: birthTimeVal,
    gender: formState.gender,
    region: '서울',
    depthMode: 'STANDARD',
  });

  if (!res.success || !res.data) {
    showInlineError(container, res.userMessage || '사주 원국을 계산하는 중 문제가 발생했습니다.');
    return;
  }

  currentSession = res.data;
  currentStage = 'loading';

  // 사용자 입력 사주를 UserSajuStore 및 appState에 동기화 (이후 유료 결제/결과지 즉시 연동)
  // 주의: appState.set* 호출 시 main.ts가 mountPageToOutlet을 재실행하므로 isSyncingAppState로 타이머 보호
  const displayName = formState.userName.trim() || '의뢰인';
  isSyncingAppState = true;
  try {
    UserSajuStore.saveProfile({
      userName: displayName,
      solarBirthDate: resolved.enteredDate,
      birthYear: Number(formState.birthYear),
      birthMonth: Number(formState.birthMonth),
      birthDay: Number(formState.birthDay),
      birthTime: birthTimeVal,
      isUnknownTime: !birthTimeVal,
      gender: formState.gender,
      calendarType: formState.calendarType,
      isLeapMonth: formState.isLeapMonth,
    });
    appState.setUserName(displayName);
    appState.setGender(formState.gender);
    appState.setCalendarType(formState.calendarType);
    appState.setLeapMonth(formState.isLeapMonth);
    appState.setSession(res.data);

    // 유료 결과지(Entry/Paid/Conflict/Premium)가 방금 입력한 사주와 100% 일치하도록 전체 출력 세트 생성
    try {
      const generator = new ProductGenerator();
      const latestProduct = generator.generateProduct(
        {
          birthDate: resolved.solarDate,
          birthTime: birthTimeVal || undefined,
          gender: formState.gender,
          currentEvent: '올해 전반적인 흐름과 현실 조언',
          userTrouble: '올해 전반적인 흐름과 현실 조언',
          targetYear: new Date().getFullYear(),
        },
        { insightDepth: 5, prescription: true }
      );
      appState.setLatestProduct(latestProduct);

      const commonInput: CommonCaseInput = {
        solarBirthDate: resolved.solarDate,
        birthTime: birthTimeVal,
        isUnknownTime: formState.isUnknownTime,
        gender: formState.gender,
        calendarType: formState.calendarType,
        isLeapMonth: formState.isLeapMonth,
        birthRegion: '서울',
        coreTrouble: '올해 전반적인 운의 흐름과 기회를 알고 싶어요.',
        desiredQuestion: '앞으로 어떤 선택을 하는 것이 가장 유리할까요?',
        targetYear: new Date().getFullYear(),
      };
      appState.setProductOutputSet(generateAllProductOutputs(commonInput));
    } catch {
      // 보조 산출물 예외는 기본 세션 진행을 막지 않음
    }

    const snap = createDestinySnapshot({
      userName: displayName,
      gender: formState.gender,
      calendarType: formState.calendarType,
      isLeapMonth: formState.isLeapMonth,
      birthDate: resolved.enteredDate,
      birthTime: birthTimeVal,
      personaId: 'mabosal_classic',
      tier: 'FREE',
    });
    currentSnapshotToken = snap.token;
  } catch {
    // 저장소 예외는 퍼널 진행을 막지 않음
  } finally {
    isSyncingAppState = false;
  }

  const getLiveContainer = (): HTMLElement =>
    (document.getElementById('page-outlet') as HTMLElement | null) || container;

  rerender(getLiveContainer());

  clearTimers();
  const safeName = displayName;
  loadingTimeouts.push(
    window.setTimeout(() => {
      const msgEl = getLiveContainer().querySelector('#gf-loading-msg');
      if (msgEl) {
        msgEl.textContent = `${safeName}님의 사주 원국과 오행 균형이 떠올랐습니다...`;
      }
    }, 1000)
  );
  loadingTimeouts.push(
    window.setTimeout(() => {
      const msgEl = getLiveContainer().querySelector('#gf-loading-msg');
      if (msgEl) {
        msgEl.textContent = '희소성 등급과 숨겨진 마(魔)의 징후 판독 완료!';
      }
    }, 2000)
  );
  loadingTimeouts.push(
    window.setTimeout(() => {
      currentStage = 'webtoon';
      rerender(getLiveContainer());
    }, 2800)
  );
}

function bindEvents(container: HTMLElement): void {
  // Stage 0: 시작하기
  container.querySelector('#gf-btn-start')?.addEventListener('click', () => {
    currentStage = 'step1';
    rerender(container);
  });

  // 이전 단계
  container.querySelector('#gf-btn-prev')?.addEventListener('click', () => {
    if (currentStage === 'step1') currentStage = 'intro';
    else if (currentStage === 'step2') currentStage = 'step1';
    else if (currentStage === 'step3') currentStage = 'step2';
    else if (currentStage === 'step4') currentStage = 'step3';
    rerender(container);
  });

  // Step 1: 양력/음력 토글 & 윤달
  container.querySelectorAll('.gf-seg-btn[data-cal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cal = btn.getAttribute('data-cal') as 'solar' | 'lunar';
      formState.calendarType = cal;
      if (cal === 'solar') formState.isLeapMonth = false;
      rerender(container);
    });
  });

  const leapEl = container.querySelector('#gf-leap-month') as HTMLInputElement | null;
  leapEl?.addEventListener('change', () => {
    formState.isLeapMonth = leapEl.checked;
  });

  // Step 1: 8자리 생년월일 원스톱 포맷팅 입력
  const birthDigitsInput = container.querySelector('#gf-birth-digits') as HTMLInputElement | null;
  const syncBirthDigits = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    formState.birthYear = digits.slice(0, 4);
    formState.birthMonth = digits.length >= 6 ? String(Number(digits.slice(4, 6))) : digits.slice(4, 6);
    formState.birthDay = digits.length === 8 ? String(Number(digits.slice(6, 8))) : digits.slice(6, 8);

    let formatted = digits;
    if (digits.length > 6) formatted = `${digits.slice(0, 4)} . ${digits.slice(4, 6)} . ${digits.slice(6, 8)}`;
    else if (digits.length > 4) formatted = `${digits.slice(0, 4)} . ${digits.slice(4, 6)}`;
    if (birthDigitsInput && birthDigitsInput.value !== formatted) {
      birthDigitsInput.value = formatted;
    }

    const hintEl = container.querySelector('#gf-birth-hint');
    if (hintEl && digits.length === 8) {
      const check = resolveSolarBirthDate(formState);
      hintEl.textContent = check.ok
        ? `✓ ${formState.calendarType === 'lunar' ? '음력' : '양력'} ${formState.birthYear}년 ${formState.birthMonth}월 ${formState.birthDay}일 확인됨`
        : (check.error || '날짜를 다시 확인해 주세요.');
    }
  };
  birthDigitsInput?.addEventListener('input', () => {
    syncBirthDigits(birthDigitsInput.value);
  });
  birthDigitsInput?.addEventListener('keydown', (e: Event) => {
    if ((e as KeyboardEvent).key === 'Enter') {
      e.preventDefault();
      (container.querySelector('#gf-btn-next') as HTMLButtonElement | null)?.click();
    }
  });

  // Step 2: 4자리 시각 직접 입력 (예: 1430 -> 14:30)
  const timeDigitsInput = container.querySelector('#gf-time-digits') as HTMLInputElement | null;
  timeDigitsInput?.addEventListener('input', () => {
    const digits = timeDigitsInput.value.replace(/\D/g, '').slice(0, 4);
    const formatted = digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2, 4)}` : digits;
    if (timeDigitsInput.value !== formatted) {
      timeDigitsInput.value = formatted;
    }
    if (digits.length === 4) {
      const hh = Number(digits.slice(0, 2));
      const mm = Number(digits.slice(2, 4));
      if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
        formState.birthTime = `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
        formState.isUnknownTime = false;
      }
    }
  });
  timeDigitsInput?.addEventListener('keydown', (e: Event) => {
    if ((e as KeyboardEvent).key === 'Enter') {
      e.preventDefault();
      (container.querySelector('#gf-btn-next') as HTMLButtonElement | null)?.click();
    }
  });

  // Step 2: 12시진 원클릭 카드 선택 -> 즉시 시간 반영 후 다음 단계로
  container.querySelectorAll('.gf-sijin-card[data-sijin-time]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sample = btn.getAttribute('data-sijin-time') || '12:30';
      formState.birthTime = sample;
      formState.isUnknownTime = false;
      currentStage = 'step3';
      rerender(container);
    });
  });

  // Step 2: 시간 모름 원클릭 -> 바로 다음 단계로
  container.querySelector('#gf-toggle-unknown-time')?.addEventListener('click', () => {
    formState.isUnknownTime = true;
    currentStage = 'step3';
    rerender(container);
  });

  // Step 3: 성별 선택 -> 원클릭 즉시 마지막 단계로 자동 전환
  container.querySelectorAll('.gf-gender-card[data-gender]').forEach(card => {
    card.addEventListener('click', () => {
      const g = card.getAttribute('data-gender') as 'female' | 'male';
      formState.gender = g;
      currentStage = 'step4';
      rerender(container);
    });
  });

  // 다음 버튼 (Step 1~3)
  container.querySelector('#gf-btn-next')?.addEventListener('click', () => {
    if (currentStage === 'step1') {
      if (birthDigitsInput) syncBirthDigits(birthDigitsInput.value);
      if (!hasFullBirthDigits(birthDigitsInput?.value ?? '')) {
        showInlineError(container, '생년월일 8자리를 정확히 입력해 주세요. (예: 19930815)');
        birthDigitsInput?.focus();
        return;
      }
      const check = resolveSolarBirthDate(formState);
      if (!check.ok) {
        showInlineError(container, check.error || '생년월일을 다시 확인해 주세요.');
        birthDigitsInput?.focus();
        return;
      }
      currentStage = 'step2';
      rerender(container);
    } else if (currentStage === 'step2') {
      const time = readTimeInput(timeDigitsInput?.value ?? '');
      if ('error' in time) {
        showInlineError(container, time.error);
        return;
      }
      formState.birthTime = time.birthTime;
      formState.isUnknownTime = time.isUnknownTime;
      currentStage = 'step3';
      rerender(container);
    } else if (currentStage === 'step3') {
      currentStage = 'step4';
      rerender(container);
    }
  });

  // Step 4: 최종 실행
  const submitTrigger = () => {
    const nameInput = container.querySelector('#gf-user-name') as HTMLInputElement | null;
    const val = nameInput?.value.trim() || '';
    if (!val) {
      showInlineError(container, '마보살이 불러드릴 이름(또는 닉네임)을 입력해 주세요.');
      nameInput?.focus();
      return;
    }
    formState.userName = val;
    runAnalysisAndLoading(container);
  };

  container.querySelector('#gf-btn-submit')?.addEventListener('click', submitTrigger);
  container.querySelector('#gf-user-name')?.addEventListener('keydown', (e: Event) => {
    if ((e as KeyboardEvent).key === 'Enter') {
      e.preventDefault();
      submitTrigger();
    }
  });

  // Stage 3: 인터랙티브 고민 매듭 선택 -> 스크롤 튀지 않고 제4장·제5장 대사 및 쇼케이스 즉시 전환
  container.querySelectorAll('.gf-focus-btn[data-focus-topic]').forEach(btn => {
    btn.addEventListener('click', () => {
      const nextTopic = btn.getAttribute('data-focus-topic') as GradeFocusTopic | null;
      if (!nextTopic || nextTopic === currentFocusTopic) return;
      currentFocusTopic = nextTopic;
      container.innerHTML = renderGradeFunnelView({
        stage: currentStage,
        form: formState,
        session: currentSession,
        focusTopic: currentFocusTopic,
      });
      bindEvents(container);
    });
  });

  // Stage 3: 하단 고정 CTA -> 업그레이드 영역으로 부드럽게 이동
  container.querySelector('#gf-btn-sticky-cta')?.addEventListener('click', () => {
    const target = container.querySelector('#gf-upgrade-section');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // 최고 관리자 프리패스: 결제 과정 없이 모든 유료 사주풀이 화면 즉시 열람 (새로고침 시에도 ?tier=... 그대로 유지)
  container.querySelectorAll('.gf-admin-preview-btn[data-admin-tier]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tier = btn.getAttribute('data-admin-tier') as ProductTierTab;
      if (!tier) return;
      UserSajuStore.ensureAnalysisReady(tier);
      if (currentSession) {
        appState.setSession(currentSession);
      }
      appState.setActiveTierTab(tier);
      navigateTo('/result', { query: { tier } });
    });
  });

  // 전용 운명 설계서 웹 뷰어(/r/:token) 열기
  container.querySelector('#gf-btn-open-destiny-viewer')?.addEventListener('click', () => {
    if (currentSnapshotToken) {
      navigateTo(`/r/${currentSnapshotToken}`);
    } else {
      appState.setActiveTierTab('FREE');
      navigateTo('/result');
    }
  });

  // 다시 측정하기
  container.querySelector('#gf-btn-retry')?.addEventListener('click', () => {
    clearTimers();
    currentStage = 'step1';
    rerender(container);
  });
}

export const GradeFunnelPage: PageModule = {
  id: 'grade-funnel',
  render(_ctx: PageContext): string {
    hydrateFromExistingUserProfile();
    return renderGradeFunnelView({
      stage: currentStage,
      form: formState,
      session: currentSession,
      focusTopic: currentFocusTopic,
    });
  },
  onMount(container: HTMLElement): void {
    bindEvents(container);
  },
  onDestroy(): void {
    // appState 동기화로 인한 동일 페이지 재마운트 중에는 로딩 타이머를 취소하지 않음
    if (isSyncingAppState || currentStage === 'loading') return;
    clearTimers();
  },
};
