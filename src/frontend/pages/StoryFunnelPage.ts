/**
 * 독립 실험 트랙 (/story): 《당기시오》 5장 완결 서사 페이지 모듈
 */

import { PageModule, PageContext } from './types.js';
import { renderStoryFunnelView, type StoryFunnelStage } from '../views/StoryFunnelView.js';
import { STORY_CONCERNS, type StoryConcern } from '../modules/story-packs/ma-world.js';
import { rememberStoryConcern } from '../modules/story-packs/story-choice.js';
import type { GradeFunnelFormState } from '../views/GradeFunnelView.js';
import {
  INITIAL_GRADE_FUNNEL_FORM,
  hasFullBirthDigits,
  readTimeInput,
  resolveSolarBirthDate,
} from './GradeFunnelPage.js';
import { MabosalSessionEngine } from '../../modules/phase13/mabosal-session.js';
import type { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import { ProductGenerator } from '../../modules/product-generator/product-generator.js';
import { generateAllProductOutputs, type CommonCaseInput } from '../../modules/product-output/index.js';
import { appState, type ProductTierTab } from '../state/app-state.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { navigateTo } from '../modules/router/index.js';
import { createDestinySnapshot } from '../modules/report-snapshot/report-snapshot-store.js';

const sessionEngine = new MabosalSessionEngine();

let currentStage: StoryFunnelStage = 'intro';
let currentConcern: StoryConcern = 'all';
let isDoorPushed = false;
let currentSession: MabosalSessionState | null = null;
let loadingTimeouts: number[] = [];

const formState: GradeFunnelFormState = { ...INITIAL_GRADE_FUNNEL_FORM };

function clearTimers(): void {
  for (const t of loadingTimeouts) window.clearTimeout(t);
  loadingTimeouts = [];
}

function showInlineError(container: HTMLElement, msg: string): void {
  const errEl = container.querySelector('#story-step-error') as HTMLElement | null;
  if (!errEl) return;
  errEl.textContent = msg;
  errEl.style.display = 'block';
}

function rerender(container: HTMLElement): void {
  container.innerHTML = renderStoryFunnelView({
    stage: currentStage,
    concern: currentConcern,
    isDoorPushed,
    form: formState,
    session: currentSession,
  });
  bindEvents(container);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function runStoryAnalysisAndLoading(container: HTMLElement): void {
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
  rememberStoryConcern(res.data, currentConcern);
  currentStage = 'loading';
  const displayName = formState.userName.trim() || '손님';
  const concernLabel = STORY_CONCERNS.find(c => c.id === currentConcern)?.label ?? '그냥 다';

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

    try {
      const generator = new ProductGenerator();
      const latestProduct = generator.generateProduct(
        {
          birthDate: resolved.solarDate,
          birthTime: birthTimeVal || undefined,
          gender: formState.gender,
          currentEvent: '당기시오 — 막힌 이유와 2027년 열리기 쉬운 때',
          userTrouble: `요즘 가장 안 풀리는 것: ${concernLabel}`,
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
        coreTrouble: `열심히 사는데 막히는 이유를 알고 싶습니다. (가장 안 풀리는 것: ${concernLabel})`,
        desiredQuestion: '2027년에 언제 풀리기 쉽고, 그때까지 무엇을 하면 좋을까요?',
        targetYear: new Date().getFullYear(),
      };
      appState.setProductOutputSet(generateAllProductOutputs(commonInput));
    } catch {
      // ignore secondary output failure
    }

    createDestinySnapshot({
      userName: displayName,
      gender: formState.gender,
      calendarType: formState.calendarType,
      isLeapMonth: formState.isLeapMonth,
      birthDate: resolved.solarDate,
      birthTime: birthTimeVal,
      personaId: 'mabosal_classic',
      tier: 'FREE',
      generationMeta: { storyConcern: currentConcern },
    });
  } catch {
    // ignore storage errors
  }

  const getLiveContainer = (): HTMLElement =>
    (document.getElementById('page-outlet') as HTMLElement | null) || container;

  rerender(getLiveContainer());
  clearTimers();

  loadingTimeouts.push(
    window.setTimeout(() => {
      const txt = getLiveContainer().querySelector('#story-loading-text');
      if (txt) txt.textContent = `${displayName}님의 이야기를 엮고 있습니다...`;
    }, 1100)
  );

  loadingTimeouts.push(
    window.setTimeout(() => {
      currentStage = 'webtoon';
      rerender(getLiveContainer());
    }, 2300)
  );
}

function bindEvents(container: HTMLElement): void {
  container.querySelector('#story-btn-push')?.addEventListener('click', () => {
    isDoorPushed = true;
    rerender(container);
  });

  container.querySelector('#story-btn-start')?.addEventListener('click', () => {
    currentStage = 'concern';
    rerender(container);
  });

  container.querySelectorAll('[data-concern]').forEach(btn => {
    btn.addEventListener('click', () => {
      const picked = STORY_CONCERNS.find(c => c.id === btn.getAttribute('data-concern'));
      if (!picked) return;
      currentConcern = picked.id;
      currentStage = 'step1';
      rerender(container);
    });
  });

  container.querySelector('#story-btn-back')?.addEventListener('click', () => {
    if (currentStage === 'concern') currentStage = 'intro';
    else if (currentStage === 'step1') currentStage = 'concern';
    else if (currentStage === 'step2') currentStage = 'step1';
    else if (currentStage === 'step3') currentStage = 'step2';
    else if (currentStage === 'step4') currentStage = 'step3';
    rerender(container);
  });

  container.querySelectorAll('.gf-seg-btn[data-cal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cal = btn.getAttribute('data-cal') as 'solar' | 'lunar';
      formState.calendarType = cal;
      if (cal === 'solar') formState.isLeapMonth = false;
      rerender(container);
    });
  });

  const leapCheck = container.querySelector('#story-leap-check') as HTMLInputElement | null;
  leapCheck?.addEventListener('change', () => {
    formState.isLeapMonth = leapCheck.checked;
  });

  const birthDigitsInput = container.querySelector('#story-birth-digits') as HTMLInputElement | null;
  birthDigitsInput?.addEventListener('input', () => {
    const digits = birthDigitsInput.value.replace(/\D/g, '').slice(0, 8);
    const formatted =
      digits.length > 6
        ? `${digits.slice(0, 4)} . ${digits.slice(4, 6)} . ${digits.slice(6, 8)}`
        : digits.length > 4
          ? `${digits.slice(0, 4)} . ${digits.slice(4, 6)}`
          : digits;
    if (birthDigitsInput.value !== formatted) birthDigitsInput.value = formatted;
    formState.birthYear = digits.slice(0, 4);
    formState.birthMonth = digits.length >= 6 ? String(Number(digits.slice(4, 6))) : '';
    formState.birthDay = digits.length === 8 ? String(Number(digits.slice(6, 8))) : '';
  });

  const timeDigitsInput = container.querySelector('#story-time-digits') as HTMLInputElement | null;
  timeDigitsInput?.addEventListener('input', () => {
    const digits = timeDigitsInput.value.replace(/\D/g, '').slice(0, 4);
    const formatted = digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2, 4)}` : digits;
    if (timeDigitsInput.value !== formatted) timeDigitsInput.value = formatted;
    if (digits.length === 4) {
      const hh = Number(digits.slice(0, 2));
      const mm = Number(digits.slice(2, 4));
      if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
        formState.birthTime = `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
        formState.isUnknownTime = false;
      }
    }
  });

  container.querySelectorAll('.gf-sijin-card[data-sijin-time]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sample = btn.getAttribute('data-sijin-time') || '12:00';
      formState.birthTime = sample;
      formState.isUnknownTime = false;
      rerender(container);
    });
  });

  container.querySelector('#story-toggle-unknown-time')?.addEventListener('click', () => {
    formState.isUnknownTime = !formState.isUnknownTime;
    if (formState.isUnknownTime) {
      formState.birthTime = '';
      currentStage = 'step3';
    }
    rerender(container);
  });

  container.querySelectorAll('.gf-gender-card[data-gender]').forEach(btn => {
    btn.addEventListener('click', () => {
      formState.gender = (btn.getAttribute('data-gender') as 'female' | 'male') || 'female';
      currentStage = 'step4';
      rerender(container);
    });
  });

  container.querySelector('#story-btn-next')?.addEventListener('click', () => {
    if (currentStage === 'step1') {
      const rawVal = (container.querySelector('#story-birth-digits') as HTMLInputElement | null)?.value || '';
      if (!hasFullBirthDigits(rawVal)) {
        showInlineError(container, '생년월일 8자리를 모두 입력해 주세요. (예: 19930815)');
        return;
      }
      const check = resolveSolarBirthDate(formState);
      if (!check.ok) {
        showInlineError(container, check.error || '생년월일을 확인해 주세요.');
        return;
      }
      currentStage = 'step2';
      rerender(container);
    } else if (currentStage === 'step2') {
      if (!formState.isUnknownTime) {
        const rawTime = (container.querySelector('#story-time-digits') as HTMLInputElement | null)?.value || '';
        const parsed = readTimeInput(rawTime);
        if ('error' in parsed) {
          showInlineError(container, parsed.error);
          return;
        }
        formState.birthTime = parsed.birthTime;
        formState.isUnknownTime = parsed.isUnknownTime;
      }
      currentStage = 'step3';
      rerender(container);
    } else if (currentStage === 'step3') {
      currentStage = 'step4';
      rerender(container);
    }
  });

  container.querySelector('#story-btn-submit')?.addEventListener('click', () => {
    const nameInput = container.querySelector('#story-user-name') as HTMLInputElement | null;
    if (nameInput) formState.userName = nameInput.value.trim();
    if (!formState.userName) {
      showInlineError(container, '이름 또는 별명을 입력해 주세요.');
      return;
    }
    runStoryAnalysisAndLoading(container);
  });

  const stepButtons = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-story-step]'));
  stepButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const isOn = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(isOn));
      btn.textContent = isOn ? '등불 켰어요' : '해 볼게요';
      btn.closest('.ds-step')?.classList.toggle('is-lit', isOn);
      const lit = stepButtons.filter(b => b.getAttribute('aria-pressed') === 'true').length;
      const note = container.querySelector('#story-steps-note');
      if (note) {
        note.textContent =
          lit === stepButtons.length
            ? '골목 끝까지 불이 켜졌어요. 이제 이 길로 걸으면 돼요.'
            : lit > 0
              ? `등불 ${lit}개가 켜졌어요. 한 걸음씩이면 돼요.`
              : '할 수 있는 것부터 눌러 보세요. 등불이 하나씩 켜져요.';
      }
    });
  });

  container.querySelector<HTMLInputElement>('#story-user-name')?.addEventListener('keydown', e => {
    // 한글을 조합하는 중의 Enter는 글자를 확정하는 키라서 넘기지 않는다
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    container.querySelector<HTMLButtonElement>('#story-btn-submit')?.click();
  });

  container.querySelectorAll('.story-admin-preview-btn[data-admin-tier]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tier = (btn.getAttribute('data-admin-tier') || 'PAID') as ProductTierTab;
      appState.setActiveTierTab(tier);
      navigateTo(`/result?tier=${tier}`);
    });
  });

  container.querySelector('#story-btn-retry')?.addEventListener('click', () => {
    Object.assign(formState, INITIAL_GRADE_FUNNEL_FORM);
    currentSession = null;
    currentStage = 'concern';
    rerender(container);
  });
}

export const StoryFunnelPage: PageModule = {
  id: 'page-story',
  render(_ctx: PageContext): string {
    return renderStoryFunnelView({
      stage: currentStage,
      concern: currentConcern,
      isDoorPushed,
      form: formState,
      session: currentSession,
    });
  },
  onMount(container: HTMLElement): void {
    bindEvents(container);
  },
};
