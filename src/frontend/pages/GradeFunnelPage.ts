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
import { renderMainStoryView } from '../views/MainStoryView.js';
import { TOPIC_LABEL, type StoryTopic } from '../modules/main-story/index.js';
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
/** main: 첫 화면(/)의 이야기 웹툰, grade: 예전 희소 등급(/grade). 입력 화면은 함께 쓴다 */
let mode: 'main' | 'grade' = 'grade';
let currentTopic: StoryTopic = 'all';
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
  // 신규 사주 입력 시 생년월일·출생시간·이름은 항상 빈칸에서 시작한다.
  if (hydratedOnce) return;
  hydratedOnce = true;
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

function renderCurrent(): string {
  const params = { stage: currentStage, form: formState, session: currentSession };
  return mode === 'main'
    ? renderMainStoryView({ ...params, topic: currentTopic })
    : renderGradeFunnelView({ ...params, stage: currentStage === 'topic' ? 'intro' : currentStage, focusTopic: currentFocusTopic });
}

function rerender(container: HTMLElement): void {
  container.innerHTML = renderCurrent();
  bindEvents(container);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const isFunnelPath = (): boolean => window.location.pathname === '/' || window.location.pathname === '/grade';

/** 단계를 옮길 때마다 방문 기록을 남겨, 뒤로가기가 사이트를 벗어나지 않고 앞 단계로 가게 한다 */
function goToStage(container: HTMLElement, stage: GradeFunnelStage): void {
  currentStage = stage;
  window.history.pushState({ ...(window.history.state ?? {}), funnel: stage }, '', window.location.href);
  rerender(container);
}

// main.ts가 화면을 다시 그리기 전에 단계를 먼저 맞춰 둔다
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('popstate', event => {
    if (!isFunnelPath()) return;
    const closeModal = document.querySelector<HTMLElement>('#modal-funnel-checkout .btn-close-funnel-modal');
    if (closeModal) {
      // 결제창이 떠 있으면 뒤로가기는 창만 닫는다
      closeModal.click();
      window.history.pushState({ ...(event.state ?? {}), funnel: currentStage }, '', window.location.href);
      event.stopImmediatePropagation();
      return;
    }
    clearTimers();
    currentStage = (event.state?.funnel as GradeFunnelStage | undefined) ?? 'intro';
  }, true);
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
        msgEl.textContent = mode === 'main' ? '왜 거기서 멈췄는지, 보이기 시작해요...' : '희소성 등급과 숨겨진 마(魔)의 징후 판독 완료!';
      }
    }, 2000)
  );
  loadingTimeouts.push(
    window.setTimeout(() => {
      if (isFunnelPath()) goToStage(getLiveContainer(), 'webtoon');
      else currentStage = 'webtoon';
    }, 2800)
  );
}

function bindEvents(container: HTMLElement): void {
  // Stage 0: 시작하기
  container.querySelector('#gf-btn-start')?.addEventListener('click', () => {
    goToStage(container, mode === 'main' ? 'topic' : 'step1');
  });

  // 첫 화면: 어디서 멈추는지 고르기
  container.querySelectorAll('[data-story-topic]').forEach(btn => {
    btn.addEventListener('click', () => {
      const topic = btn.getAttribute('data-story-topic') || '';
      currentTopic = topic in TOPIC_LABEL ? (topic as StoryTopic) : 'all';
      goToStage(container, 'step1');
    });
  });

  // 웹툰 12컷: 어느 쪽을 눌러도 다음 컷으로 간다
  container.querySelectorAll('[data-story-next]').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelector(`#${btn.getAttribute('data-story-next')}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // 이전 단계: 브라우저 뒤로가기와 같은 길을 쓴다
  container.querySelector('#gf-btn-prev')?.addEventListener('click', () => {
    if (window.history.state?.funnel) {
      window.history.back();
      return;
    }
    if (currentStage === 'step1') currentStage = mode === 'main' ? 'topic' : 'intro';
    else if (currentStage === 'topic') currentStage = 'intro';
    else if (currentStage === 'step2') currentStage = 'step1';
    else if (currentStage === 'step3') currentStage = 'step2';
    else if (currentStage === 'step4') currentStage = 'step3';
    rerender(container);
  });

  // Step 1: 8자리를 다 적거나 양력·음력을 누르면 바로 넘어간다
  const leapEl = container.querySelector('#gf-leap-month') as HTMLInputElement | null;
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
  /** 날짜가 다 차고 더 물을 것이 없으면 넘어간다. 그해에 윤달이 있는 음력 달은 윤달인지 먼저 묻는다 */
  const advanceBirth = (): boolean => {
    if (!birthDigitsInput || !hasFullBirthDigits(birthDigitsInput.value)) return false;
    syncBirthDigits(birthDigitsInput.value);
    if (!resolveSolarBirthDate(formState).ok) return false;
    const { calendarType, isLeapMonth, birthYear, birthMonth, birthDay } = formState;
    if (calendarType === 'lunar' && !isLeapMonth && !validateLunarDate(Number(birthYear), Number(birthMonth), Number(birthDay), true)) {
      const hintEl = container.querySelector('#gf-birth-hint');
      if (hintEl) hintEl.textContent = '이 해에는 윤달이 있습니다. 윤달에 태어났으면 위의 윤달 칸을, 아니면 [다음으로]를 눌러 주세요.';
      (container.querySelector('#gf-btn-next') as HTMLElement | null)?.removeAttribute('hidden');
      return false;
    }
    goToStage(container, 'step2');
    return true;
  };

  container.querySelectorAll('.gf-seg-btn[data-cal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cal = btn.getAttribute('data-cal') as 'solar' | 'lunar';
      formState.calendarType = cal;
      if (cal === 'solar') formState.isLeapMonth = false;
      if (!advanceBirth()) rerender(container);
    });
  });
  leapEl?.addEventListener('change', () => {
    formState.isLeapMonth = leapEl.checked;
    if (leapEl.checked) advanceBirth();
  });
  birthDigitsInput?.addEventListener('input', () => {
    syncBirthDigits(birthDigitsInput.value);
    advanceBirth();
  });
  birthDigitsInput?.addEventListener('keydown', (e: Event) => {
    if ((e as KeyboardEvent).key === 'Enter') {
      e.preventDefault();
      (container.querySelector('#gf-btn-next') as HTMLButtonElement | null)?.click();
    }
  });
  container.querySelector('#gf-btn-next')?.addEventListener('click', () => {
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
    goToStage(container, 'step2');
  });

  // Step 2: 4자리를 다 적으면 바로 넘어간다 (예: 1430 -> 14:30)
  const timeDigitsInput = container.querySelector('#gf-time-digits') as HTMLInputElement | null;
  timeDigitsInput?.addEventListener('input', () => {
    const digits = timeDigitsInput.value.replace(/\D/g, '').slice(0, 4);
    const formatted = digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2, 4)}` : digits;
    if (timeDigitsInput.value !== formatted) {
      timeDigitsInput.value = formatted;
    }
    if (digits.length !== 4) return;
    const time = readTimeInput(digits);
    if ('error' in time) {
      showInlineError(container, time.error);
      return;
    }
    formState.birthTime = time.birthTime;
    formState.isUnknownTime = false;
    goToStage(container, 'step3');
  });

  // Step 2: 시진 하나를 누르면 바로 넘어간다
  container.querySelectorAll('.gf-sijin-card[data-sijin-time]').forEach(btn => {
    btn.addEventListener('click', () => {
      formState.birthTime = btn.getAttribute('data-sijin-time') || '12:00';
      formState.isUnknownTime = false;
      goToStage(container, 'step3');
    });
  });

  // Step 2: 시간 모름
  container.querySelector('#gf-toggle-unknown-time')?.addEventListener('click', () => {
    formState.birthTime = '';
    formState.isUnknownTime = true;
    goToStage(container, 'step3');
  });

  // Step 3: 성별
  container.querySelectorAll('.gf-gender-card[data-gender]').forEach(card => {
    card.addEventListener('click', () => {
      formState.gender = card.getAttribute('data-gender') as 'female' | 'male';
      goToStage(container, 'step4');
    });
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
    goToStage(container, 'step1');
  });
}

export const GradeFunnelPage: PageModule = {
  id: 'grade-funnel',
  render(_ctx: PageContext): string {
    hydrateFromExistingUserProfile();
    mode = 'grade';
    return renderCurrent();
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

/** 첫 화면(/): 입력 방식은 그대로 쓰고, 이야기 웹툰에서 상품 선택까지 이어진다 */
export const MainStoryPage: PageModule = {
  ...GradeFunnelPage,
  id: 'main-story',
  render(): string {
    mode = 'main';
    return renderCurrent();
  },
};
