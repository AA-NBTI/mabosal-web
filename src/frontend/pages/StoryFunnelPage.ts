/**
 * 독립 실험 트랙 (/story): 《네 탓이 아니야》 5장 완결 희망 서사 페이지 모듈
 */

import { PageModule, PageContext } from './types.js';
import { renderStoryFunnelView } from '../views/StoryFunnelView.js';
import type { GradeFunnelFormState, GradeFunnelStage } from '../views/GradeFunnelView.js';
import type { MaLiveAiScript } from '../views/MaFunnelView.js';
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
let loadingTimeouts: number[] = [];
let lastMemoSessionKey = '';
let cachedAiScript: MaLiveAiScript | null = null;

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

function escapeMemoHtml(val: string): string {
  return String(val || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function applyAiScriptToDom(script: MaLiveAiScript): void {
  script.cuts.forEach((lines, idx) => {
    const cutBox = document.querySelector(`#story-cut-dialogues-${idx}`) as HTMLElement | null;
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
  const liveBody = document.querySelector('#story-live-memo-body') as HTMLElement | null;
  const liveStatus = document.querySelector('#story-live-memo-status') as HTMLElement | null;
  if (liveBody && script.memoLines.length >= 2) {
    liveBody.innerHTML = script.memoLines
      .map(line => `<p class="ma-live-memo-line">“${escapeMemoHtml(line)}”</p>`)
      .join('');
  }
  if (liveStatus) liveStatus.textContent = '실시간 판독 완료';
}

function requestLiveStoryScript(): void {
  if (!currentSession) return;
  const pillars = currentSession.fact.four_pillars;
  const fourPillarsText = `${pillars.year.stem}${pillars.year.branch}년 ${pillars.month.stem}${pillars.month.branch}월 ${pillars.day.stem}${pillars.day.branch}일 ${pillars.hour ? `${pillars.hour.stem}${pillars.hour.branch}시` : '시주 미상'}`;
  const sessionKey = `${formState.userName.trim()}|${formState.gender}|${fourPillarsText}`;

  if (lastMemoSessionKey === sessionKey && cachedAiScript) {
    if (currentStage === 'webtoon') applyAiScriptToDom(cachedAiScript);
    return;
  }

  lastMemoSessionKey = sessionKey;
  cachedAiScript = null;

  const packet = buildPaMaDiagnosisPacket(currentSession);
  const dipMonthText = `2027년 ${packet.dipMonth2027.month}월(${packet.dipMonth2027.ganji}월)`;

  void generateFreeWebtoonScript({
    userName: formState.userName.trim() || '당신',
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
      if (currentStage === 'webtoon') applyAiScriptToDom(cachedAiScript);
    } else if (currentStage === 'webtoon') {
      const liveStatus = document.querySelector('#story-live-memo-status') as HTMLElement | null;
      if (liveStatus) liveStatus.textContent = '1:1 맞춤 판독 완료';
    }
  });
}

function rerender(container: HTMLElement): void {
  container.innerHTML = renderStoryFunnelView({
    stage: currentStage,
    form: formState,
    session: currentSession,
    aiScript: cachedAiScript,
  });
  bindEvents(container);
  if (currentStage === 'webtoon' && !cachedAiScript) {
    requestLiveStoryScript();
  }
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
  currentStage = 'loading';
  const displayName = formState.userName.trim() || '당신';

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
          currentEvent: '네 탓이 아니야 — 나의 기질과 2027년 세 가지 길',
          userTrouble: '일이 막혀 지친 이유와 2027년 나에게 맞는 길',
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
        coreTrouble: '열심히 사는데 일이 막히는 이유와 앞으로의 방향을 알고 싶습니다.',
        desiredQuestion: '2027년에 나에게 가장 잘 맞는 선택의 길은 무엇일까요?',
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
    });
  } catch {
    // ignore storage errors
  }

  const getLiveContainer = (): HTMLElement =>
    (document.getElementById('page-outlet') as HTMLElement | null) || container;

  rerender(getLiveContainer());
  requestLiveStoryScript();
  clearTimers();

  loadingTimeouts.push(
    window.setTimeout(() => {
      const txt = getLiveContainer().querySelector('#story-loading-text');
      if (txt) txt.textContent = `${displayName}님의 원국과 2027년 세 가지 길을 엮고 있습니다...`;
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
  container.querySelector('#story-btn-start')?.addEventListener('click', () => {
    currentStage = 'step1';
    rerender(container);
  });

  container.querySelector('#story-btn-back')?.addEventListener('click', () => {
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
    cachedAiScript = null;
    currentStage = 'step1';
    rerender(container);
  });
}

export const StoryFunnelPage: PageModule = {
  id: 'page-story',
  render(_ctx: PageContext): string {
    return renderStoryFunnelView({
      stage: currentStage,
      form: formState,
      session: currentSession,
      aiScript: cachedAiScript,
    });
  },
  onMount(container: HTMLElement): void {
    bindEvents(container);
    if (currentStage === 'webtoon' && !cachedAiScript) {
      requestLiveStoryScript();
    }
  },
};
