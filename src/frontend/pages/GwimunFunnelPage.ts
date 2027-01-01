/**
 * 독립 전용 페이지 (/gwimun): 2027 정미년 귀문관살 무료 확인 입구 + 8장 풀이 페이지
 */

import { PageModule, PageContext } from './types.js';
import type { GradeFunnelFormState } from '../views/GradeFunnelView.js';
import {
  INITIAL_GRADE_FUNNEL_FORM,
  hasFullBirthDigits,
  readTimeInput,
  resolveSolarBirthDate,
} from './GradeFunnelPage.js';
import {
  renderGwimunInputView,
  renderGwimunSingleProductView,
} from '../views/GwimunSingleProductView.js';
import { MabosalSessionEngine } from '../../modules/phase13/mabosal-session.js';
import { appState } from '../state/app-state.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { canViewTier } from '../modules/entitlement/index.js';

const sessionEngine = new MabosalSessionEngine();

let stage: 'input' | 'result' = 'input';
const formState: GradeFunnelFormState = { ...INITIAL_GRADE_FUNNEL_FORM };

function showError(container: HTMLElement, msg: string): void {
  const errEl = container.querySelector('#gw-form-error') as HTMLElement | null;
  if (!errEl) return;
  errEl.textContent = msg;
  errEl.style.display = 'block';
}

function syncFormFromDom(container: HTMLElement): void {
  const nameEl = container.querySelector('#gw-input-name') as HTMLInputElement | null;
  const birthEl = container.querySelector('#gw-input-birth') as HTMLInputElement | null;
  const timeEl = container.querySelector('#gw-input-time') as HTMLInputElement | null;
  const unknownEl = container.querySelector('#gw-input-unknown-time') as HTMLInputElement | null;
  const leapEl = container.querySelector('#gw-input-leap') as HTMLInputElement | null;

  if (nameEl) formState.userName = nameEl.value.trim();
  if (birthEl) {
    const d = birthEl.value.replace(/\D/g, '').slice(0, 8);
    formState.birthYear = d.slice(0, 4);
    formState.birthMonth = d.slice(4, 6);
    formState.birthDay = d.slice(6, 8);
  }
  if (unknownEl) formState.isUnknownTime = unknownEl.checked;
  if (timeEl && !formState.isUnknownTime) {
    const t = timeEl.value.replace(/\D/g, '').slice(0, 4);
    formState.birthTime = t.length === 4 ? `${t.slice(0, 2)}:${t.slice(2, 4)}` : t;
  }
  if (leapEl) formState.isLeapMonth = leapEl.checked;
}

function runGwimunDiagnosis(container: HTMLElement): void {
  syncFormFromDom(container);
  const birthRaw = `${formState.birthYear}${formState.birthMonth}${formState.birthDay}`;
  if (!hasFullBirthDigits(birthRaw)) {
    showError(container, '생년월일 8자리(예: 19751204)를 정확히 입력해 주세요.');
    return;
  }

  const resolved = resolveSolarBirthDate(formState);
  if (!resolved.ok) {
    showError(container, resolved.error || '생년월일을 확인해 주세요.');
    return;
  }

  let birthTimeVal: string | null = null;
  if (!formState.isUnknownTime) {
    const timeEl = container.querySelector('#gw-input-time') as HTMLInputElement | null;
    const parsedTime = readTimeInput(timeEl?.value || '');
    if ('error' in parsedTime) {
      showError(container, parsedTime.error);
      return;
    }
    birthTimeVal = parsedTime.isUnknownTime ? null : parsedTime.birthTime;
    formState.isUnknownTime = parsedTime.isUnknownTime;
    formState.birthTime = parsedTime.birthTime;
  }

  const res = sessionEngine.createSession({
    birthDate: resolved.solarDate,
    birthTime: birthTimeVal,
    gender: formState.gender,
    region: '서울',
    depthMode: 'STANDARD',
    // 이 상품을 전에 산 사람에게는 산 날의 기준으로 보여 준다
    sajuStandard: UserSajuStore.standardForTier('GWIMUN'),
  });

  if (!res.success || !res.data) {
    showError(container, res.userMessage || '사주를 계산하는 중 문제가 발생했습니다.');
    return;
  }

  const displayName = formState.userName.trim() || '손님';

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
  } catch {
    // storage fallback
  }

  appState.setUserName(displayName);
  appState.setGender(formState.gender);
  appState.setCalendarType(formState.calendarType);
  appState.setLeapMonth(formState.isLeapMonth);
  appState.setSession(res.data);
  appState.setActiveTierTab('GWIMUN');

  stage = 'result';
  rerender(container);
}

function rerender(container: HTMLElement): void {
  if (stage === 'input') {
    container.innerHTML = renderGwimunInputView(formState);
  } else {
    const canViewFull = canViewTier('GWIMUN');
    container.innerHTML = renderGwimunSingleProductView(appState.getState(), {
      previewOnly: !canViewFull,
      showBackToInput: true,
    });
  }
  bindEvents(container);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function bindEvents(container: HTMLElement): void {
  const formEl = container.querySelector('#gw-entry-form') as HTMLFormElement | null;
  if (formEl) {
    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      runGwimunDiagnosis(container);
    });
  }

  container.querySelectorAll<HTMLButtonElement>('[data-gw-gender]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncFormFromDom(container);
      formState.gender = btn.dataset.gwGender === 'male' ? 'male' : 'female';
      rerender(container);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-gw-cal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncFormFromDom(container);
      formState.calendarType = btn.dataset.gwCal === 'lunar' ? 'lunar' : 'solar';
      if (formState.calendarType === 'solar') formState.isLeapMonth = false;
      rerender(container);
    });
  });

  const unknownTimeEl = container.querySelector('#gw-input-unknown-time') as HTMLInputElement | null;
  const timeInputEl = container.querySelector('#gw-input-time') as HTMLInputElement | null;
  if (unknownTimeEl && timeInputEl) {
    unknownTimeEl.addEventListener('change', () => {
      formState.isUnknownTime = unknownTimeEl.checked;
      timeInputEl.disabled = formState.isUnknownTime;
      if (formState.isUnknownTime) {
        timeInputEl.value = '';
        formState.birthTime = '';
      }
    });
  }

  const backBtn = container.querySelector('#btn-gw-back-input');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      stage = 'input';
      rerender(container);
    });
  }
}

export const GwimunFunnelPage: PageModule = {
  id: 'page-gwimun',
  render(_ctx: PageContext): string {
    return stage === 'input'
      ? renderGwimunInputView(formState)
      : renderGwimunSingleProductView(appState.getState(), {
          previewOnly: !canViewTier('GWIMUN'),
          showBackToInput: true,
        });
  },
  onMount(container: HTMLElement, _ctx: PageContext): void {
    stage = 'input';
    rerender(container);
  },
  onDestroy(): void {
    // no-op
  },
};
