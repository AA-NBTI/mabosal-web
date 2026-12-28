/**
 * B안 A/B 테스트 전용: 마보살 정통 파마(破魔) 진단 퍼널 페이지 모듈 (/ma · 44,900원)
 */

import { PageModule, PageContext } from './types.js';
import { renderMaFunnelView, type MaLiveAiScript } from '../views/MaFunnelView.js';
import type { GradeFunnelFormState, GradeFunnelStage } from '../views/GradeFunnelView.js';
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
import { createDestinySnapshot, generateFreeWebtoonScript } from '../modules/report-snapshot/report-snapshot-store.js';
import { buildPaMaDiagnosisPacket } from '../modules/pama-bridge/PaMaDiagnosisBridge.js';

const sessionEngine = new MabosalSessionEngine();

let currentStage: GradeFunnelStage = 'intro';
let currentSession: MabosalSessionState | null = null;
let isSyncingAppState = false;
let loadingTimeouts: number[] = [];
let lastMemoSessionKey = '';
let cachedAiScript: MaLiveAiScript | null = null;

const formState: GradeFunnelFormState = { ...INITIAL_GRADE_FUNNEL_FORM };

function clearTimers(): void {
  for (const t of loadingTimeouts) {
    window.clearTimeout(t);
  }
  loadingTimeouts = [];
}

function showInlineError(container: HTMLElement, msg: string): void {
  const errEl = container.querySelector('#ma-step-error') as HTMLElement | null;
  if (!errEl) return;
  errEl.textContent = msg;
  errEl.style.display = 'block';
}

function escapeMemoHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function applyAiScriptToLiveDom(script: MaLiveAiScript): void {
  script.cuts.forEach((lines, idx) => {
    const cutBox = document.querySelector(`#ma-cut-dialogues-${idx}`) as HTMLElement | null;
    if (!cutBox || !Array.isArray(lines) || lines.length < 2) return;
    cutBox.innerHTML = lines
      .map(
        line => `
      <div class="gf-speech-bubble">
        <span class="gf-speaker-tag">마보살</span>
        <p>"${escapeMemoHtml(line)}"</p>
      </div>
    `
      )
      .join('');
  });
  const liveBody = document.querySelector('#ma-live-memo-body') as HTMLElement | null;
  const liveStatus = document.querySelector('#ma-live-memo-status') as HTMLElement | null;
  if (liveBody && script.memoLines.length >= 2) {
    liveBody.innerHTML = script.memoLines
      .map(line => `<p class="ma-live-memo-line">“${escapeMemoHtml(line)}”</p>`)
      .join('');
  }
  if (liveStatus) liveStatus.textContent = '실시간 판독 완료';
}

function requestLiveWebtoonScript(): void {
  if (!currentSession) return;
  const pillars = currentSession.fact.four_pillars;
  const fourPillarsText = `${pillars.year.stem}${pillars.year.branch}년 ${pillars.month.stem}${pillars.month.branch}월 ${pillars.day.stem}${pillars.day.branch}일 ${pillars.hour ? `${pillars.hour.stem}${pillars.hour.branch}시` : '시주 미상'}`;
  const sessionKey = `${formState.userName.trim()}|${formState.gender}|${fourPillarsText}`;

  if (lastMemoSessionKey === sessionKey && cachedAiScript) {
    if (currentStage === 'webtoon') applyAiScriptToLiveDom(cachedAiScript);
    return;
  }

  lastMemoSessionKey = sessionKey;
  cachedAiScript = null;

  const packet = buildPaMaDiagnosisPacket(currentSession);
  const dipMonthText = `2027년 ${packet.dipMonth2027.month}월(${packet.dipMonth2027.ganji}월)`;

  void generateFreeWebtoonScript({
    userName: formState.userName.trim() || '의뢰인',
    gender: formState.gender,
    fourPillarsText,
    dayPillar: packet.dayPillarText,
    primarySinsalName: packet.primarySinsalName,
    primarySinsalLocationKor: packet.primarySinsalLocationKor,
    naturalMaPhrase: packet.naturalMaPhrase,
    dipMonthText,
    dipReason: packet.dipMonth2027.reason,
    strengthHeadline: packet.strengthHeadline,
  }).then(res => {
    if (lastMemoSessionKey !== sessionKey) return;
    if (res.ok && res.cuts && res.memoLines) {
      cachedAiScript = { cuts: res.cuts, memoLines: res.memoLines };
      if (currentStage === 'webtoon') {
        applyAiScriptToLiveDom(cachedAiScript);
      }
    } else if (currentStage === 'webtoon') {
      const liveStatus = document.querySelector('#ma-live-memo-status') as HTMLElement | null;
      if (liveStatus) liveStatus.textContent = '1:1 맞춤 판독 완료';
    }
  });
}

function rerender(container: HTMLElement): void {
  container.innerHTML = renderMaFunnelView({
    stage: currentStage,
    form: formState,
    session: currentSession,
    aiScript: cachedAiScript,
  });
  bindEvents(container);
  if (currentStage === 'webtoon' && !cachedAiScript) {
    requestLiveWebtoonScript();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function runMaAnalysisAndLoading(container: HTMLElement): void {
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
  const displayName = formState.userName.trim() || '의뢰인';

  isSyncingAppState = true;
  try {
    UserSajuStore.saveProfile({
      userName: displayName,
      solarBirthDate: resolved.solarDate,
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
          currentEvent: '반복되는 막힘과 마(魔)의 원인 진단 및 파마 해법',
          userTrouble: '일이 잘 풀리지 않고 막히는 원인과 파마 해법',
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
        coreTrouble: '일이 반복해서 막히는 원인과 마(魔) 차단 해법을 알고 싶습니다.',
        desiredQuestion: '2027년에 막힌 흐름을 끊고 반등하려면 무엇부터 바꿔야 할까요?',
        targetYear: new Date().getFullYear(),
      };
      appState.setProductOutputSet(generateAllProductOutputs(commonInput));
    } catch {
      // 보조 산출물 예외는 기본 진행을 막지 않음
    }

    createDestinySnapshot({
      userName: displayName,
      gender: formState.gender,
      calendarType: formState.calendarType,
      isLeapMonth: formState.isLeapMonth,
      birthDate: resolved.enteredDate,
      birthTime: birthTimeVal,
      personaId: 'mabosal_conflict',
      tier: 'FREE',
    });
  } catch {
    // ignore storage errors
  } finally {
    isSyncingAppState = false;
  }

  const getLiveContainer = (): HTMLElement =>
    (document.getElementById('page-outlet') as HTMLElement | null) || container;

  rerender(getLiveContainer());
  // 로딩 2.3초 동안 백그라운드에서 무료 5컷 전체 + 팩트 메모 AI 생성 선실행
  requestLiveWebtoonScript();
  clearTimers();

  loadingTimeouts.push(
    window.setTimeout(() => {
      const txt = getLiveContainer().querySelector('#ma-loading-text');
      if (txt) txt.textContent = `${displayName}님의 원국 상충과 신살·마(魔) 발동 지점을 대조하고 있습니다...`;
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
  container.querySelector('#ma-btn-start')?.addEventListener('click', () => {
    currentStage = 'step1';
    rerender(container);
  });

  container.querySelector('#ma-btn-back')?.addEventListener('click', () => {
    if (currentStage === 'step1') currentStage = 'intro';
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

  const leapCheck = container.querySelector('#ma-leap-check') as HTMLInputElement | null;
  leapCheck?.addEventListener('change', () => {
    formState.isLeapMonth = leapCheck.checked;
  });

  const birthDigitsInput = container.querySelector('#ma-birth-digits') as HTMLInputElement | null;
  const syncBirthDigits = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    formState.birthYear = digits.slice(0, 4);
    formState.birthMonth = digits.length >= 6 ? String(Number(digits.slice(4, 6))) : '';
    formState.birthDay = digits.length === 8 ? String(Number(digits.slice(6, 8))) : '';
  };
  birthDigitsInput?.addEventListener('input', () => {
    const digits = birthDigitsInput.value.replace(/\D/g, '').slice(0, 8);
    const formatted =
      digits.length > 6
        ? `${digits.slice(0, 4)} . ${digits.slice(4, 6)} . ${digits.slice(6, 8)}`
        : digits.length > 4
          ? `${digits.slice(0, 4)} . ${digits.slice(4, 6)}`
          : digits;
    if (birthDigitsInput.value !== formatted) birthDigitsInput.value = formatted;
    syncBirthDigits(digits);
  });
  birthDigitsInput?.addEventListener('keydown', (e: Event) => {
    if ((e as KeyboardEvent).key === 'Enter') {
      e.preventDefault();
      (container.querySelector('#ma-btn-next') as HTMLButtonElement | null)?.click();
    }
  });

  const timeDigitsInput = container.querySelector('#ma-time-digits') as HTMLInputElement | null;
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
      formState.birthTime = btn.getAttribute('data-sijin-time') || '12:00';
      formState.isUnknownTime = false;
      rerender(container);
    });
  });

  container.querySelector('#ma-toggle-unknown-time')?.addEventListener('click', () => {
    formState.isUnknownTime = true;
    currentStage = 'step3';
    rerender(container);
  });

  container.querySelectorAll('.gf-gender-card[data-gender]').forEach(card => {
    card.addEventListener('click', () => {
      formState.gender = (card.getAttribute('data-gender') as 'female' | 'male') || 'female';
      currentStage = 'step4';
      rerender(container);
    });
  });

  container.querySelector('#ma-btn-next')?.addEventListener('click', () => {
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

  const submitTrigger = () => {
    const nameInput = container.querySelector('#ma-user-name') as HTMLInputElement | null;
    const val = nameInput?.value.trim() || '';
    if (!val) {
      showInlineError(container, '마보살이 불러드릴 이름(또는 닉네임)을 입력해 주세요.');
      nameInput?.focus();
      return;
    }
    formState.userName = val;
    runMaAnalysisAndLoading(container);
  };

  container.querySelector('#ma-btn-submit')?.addEventListener('click', submitTrigger);
  container.querySelector('#ma-user-name')?.addEventListener('keydown', (e: Event) => {
    if ((e as KeyboardEvent).key === 'Enter') {
      e.preventDefault();
      submitTrigger();
    }
  });

  container.querySelectorAll('.ma-admin-preview-btn[data-admin-tier]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tier = btn.getAttribute('data-admin-tier') as ProductTierTab;
      if (!tier) return;
      UserSajuStore.ensureAnalysisReady(tier);
      if (currentSession) appState.setSession(currentSession);
      appState.setActiveTierTab(tier);
      navigateTo('/result', { query: { tier } });
    });
  });

  container.querySelector('#ma-btn-retry')?.addEventListener('click', () => {
    clearTimers();
    currentStage = 'step1';
    rerender(container);
  });
}

export const MaFunnelPage: PageModule = {
  id: 'ma-funnel',
  render(_ctx: PageContext): string {
    return renderMaFunnelView({
      stage: currentStage,
      form: formState,
      session: currentSession,
    });
  },
  onMount(container: HTMLElement): void {
    bindEvents(container);
  },
  onDestroy(): void {
    if (isSyncingAppState || currentStage === 'loading') return;
    clearTimers();
  },
};
