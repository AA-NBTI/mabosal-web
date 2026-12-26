/**
 * 천기문식 고유 결과 URL 페이지 모듈 (/r/:token)
 * - URL 경로에서 토큰을 추출해 로컬/Supabase DB에서 스냅샷 복원
 * - 다중 모델 폴백 루프 Edge Function(generate-destiny-report) 연동 지원
 */

import { toSolarBirthDate } from '../modules/birth-date/index.js';
import { PageModule, PageContext } from './types.js';
import {
  fetchDestinySnapshotByToken,
  generateAiDestinySection,
  getDestinySnapshot,
  listMyDestinySnapshots,
  type DestinyPartKey,
  type DestinyReportSnapshot,
} from '../modules/report-snapshot/report-snapshot-store.js';
import {
  renderDestinyReportViewer,
  type DestinyViewerTab,
} from '../views/DestinyReportViewer.js';
import { renderYear2027MasterpieceView } from '../views/Year2027StoryEngine.js';
import { computeSajuGradeProfile } from '../views/GradeFunnelView.js';
import { MabosalSessionEngine } from '../../modules/phase13/mabosal-session.js';
import type { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import { appState } from '../state/app-state.js';
import { navigateTo } from '../modules/router/index.js';
import { printReportWithTitle } from '../components/PdfPrintCover.js';

const engine = new MabosalSessionEngine();

let activeTab: DestinyViewerTab = 'profile';
let activeSnapshot: DestinyReportSnapshot | null = null;
let activeSession: MabosalSessionState | null = null;
let activeSessionKey = '';
let copiedLink = false;
let generatingPart: string | null = null;
let generationNote: string | null = null;

function resolveToken(ctx: PageContext): string {
  if (ctx.params?.token) return ctx.params.token;
  const match = ctx.pathname.match(/^\/r\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

function hydrateSessionForSnapshot(snap: DestinyReportSnapshot | null): void {
  activeSnapshot = snap;
  if (!snap) {
    activeSession = null;
    return;
  }

  // appState 변경 → 앱 전체 재렌더 → render() → 다시 이 함수로 돌아온다.
  // 이미 반영한 값을 또 설정하면 끝없이 반복되므로, 같은 사주면 세션을 재사용하고 달라진 값만 설정한다.
  const solarDate = toSolarBirthDate(snap);
  const sessionKey = `${solarDate}|${snap.birthTime ?? ''}|${snap.gender}`;
  if (activeSession && activeSessionKey === sessionKey) {
    syncAppState(snap, activeSession);
    return;
  }

  const res = engine.createSession({
    birthDate: solarDate,
    birthTime: snap.birthTime,
    gender: snap.gender,
    region: '서울',
    depthMode: 'STANDARD',
  });
  if (res.success && res.data) {
    activeSession = res.data;
    activeSessionKey = sessionKey;
    syncAppState(snap, res.data);
  }
}

function syncAppState(snap: DestinyReportSnapshot, session: MabosalSessionState): void {
  if (appState.getState().userName !== snap.userName) appState.setUserName(snap.userName);
  if (appState.getState().gender !== snap.gender) appState.setGender(snap.gender);
  if (appState.getState().calendarType !== snap.calendarType) appState.setCalendarType(snap.calendarType);
  if (appState.getState().isLeapMonth !== Boolean(snap.isLeapMonth)) appState.setLeapMonth(Boolean(snap.isLeapMonth));
  if (appState.getState().sessionState !== session) appState.setSession(session);
}

function loadLocalSnapshot(token: string): void {
  let snap = getDestinySnapshot(token);
  if (!snap && !token) {
    const recent = listMyDestinySnapshots();
    snap = recent[0] || null;
  }
  hydrateSessionForSnapshot(snap);
}

function renderNotFound(): string {
  return `
    <div style="max-width:540px; margin:3.5rem auto; padding:2rem 1.25rem; text-align:center;">
      <div style="background:rgba(16,21,35,0.92); border:1px solid rgba(242,202,80,0.35); border-radius:18px; padding:2.5rem 1.5rem;">
        <span class="material-symbols-outlined" style="font-size:40px; color:var(--primary); margin-bottom:0.75rem;">description</span>
        <h2 style="font-family:var(--font-serif); font-size:1.35rem; color:#fff; margin:0 0 0.6rem;">감정서 링크를 찾을 수 없습니다</h2>
        <p style="font-size:0.88rem; color:#9aa7bd; line-height:1.6; margin:0 0 1.5rem;">
          사주 정보를 입력하시면 바로 나만의 희소성 등급과 고유 운명 설계서 링크를 발급해 드립니다.
        </p>
        <button type="button" id="drv-btn-go-home" class="gf-primary-btn">
          내 사주 등급 확인하러 가기
        </button>
      </div>
    </div>
  `;
}

function bindEvents(container: HTMLElement): void {
  container.querySelector('#drv-btn-go-home')?.addEventListener('click', () => {
    navigateTo('/');
  });

  container.querySelectorAll('.drv-tab-btn[data-drv-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-drv-tab') as DestinyViewerTab;
      if (!next) return;
      activeTab = next;
      generationNote = null;
      rerender(container);
    });
  });

  container.querySelectorAll('.drv-reveal-trigger').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-reveal-target');
      if (!id) return;
      const body = container.querySelector(`#drv-reveal-${id}`) as HTMLElement | null;
      if (!body) return;
      const isOpen = body.style.display !== 'none';
      body.style.display = isOpen ? 'none' : 'block';
      btn.classList.toggle('opened', !isOpen);
    });
  });

  container.querySelectorAll('.btn-generate-ai-part[data-ai-part]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!activeSnapshot || !activeSession || generatingPart) return;
      const part = btn.getAttribute('data-ai-part') as DestinyPartKey;
      if (!part) return;

      const profile = computeSajuGradeProfile(activeSession);
      const p = activeSession.fact.four_pillars;
      const fourPillarsText = `년주:${p.year.stem}${p.year.branch} 월주:${p.month.stem}${p.month.branch} 일주:${p.day.stem}${p.day.branch} 시주:${p.hour ? p.hour.stem + p.hour.branch : '미상'}`;

      generatingPart = part;
      generationNote = null;
      rerender(container);

      const res = await generateAiDestinySection({
        token: activeSnapshot.token,
        part,
        fact: {
          userName: activeSnapshot.userName,
          gender: activeSnapshot.gender,
          birthDate: toSolarBirthDate(activeSnapshot),
          birthTime: activeSnapshot.birthTime,
          dayPillar: profile.dayPillarText,
          fourPillarsText,
          dayElementKor: profile.dayElementKor,
          strongestElementKor: profile.strongestElementKor,
          weakestElementKor: profile.weakestElementKor,
          strengthLabel: profile.strengthLabel,
          gradeCode: profile.gradeCode,
          gradeTitle: profile.gradeTitle,
          topPercent: profile.topPercent,
          dominantMaName: profile.dominantMaName,
          cautionMaName: profile.cautionMaName,
          nobleActivated: profile.nobleActivated,
        },
      });

      generatingPart = null;
      if (res.ok) {
        const refreshed = getDestinySnapshot(activeSnapshot.token);
        if (refreshed) activeSnapshot = refreshed;
      } else {
        generationNote = res.error || 'AI 심층 생성에 일시적 지연이 발생했습니다. 기본 정밀 풀이로 표시합니다.';
      }
      rerender(container);
    });
  });

  container.querySelector('#drv-btn-copy-link')?.addEventListener('click', async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      copiedLink = true;
      rerender(container);
      window.setTimeout(() => {
        copiedLink = false;
      }, 2500);
    } catch {
      window.prompt('아래 링크를 복사해 보관하세요:', url);
    }
  });

  container.querySelector('#drv-btn-print')?.addEventListener('click', () => {
    const title = activeSnapshot
      ? `마보살_운명설계서_${activeSnapshot.userName}`
      : '마보살_운명설계서';
    printReportWithTitle(title);
  });
}

function renderActiveSnapshotHtml(): string {
  if (!activeSnapshot || !activeSession) {
    return renderNotFound();
  }
  if (activeSnapshot.tier === 'YEAR_2027' || activeSnapshot.personaId === 'mabosal_2027') {
    return renderYear2027MasterpieceView(appState.getState());
  }
  return renderDestinyReportViewer({
    snapshot: activeSnapshot,
    session: activeSession,
    activeTab,
    copiedLink,
    generatingPart,
    generationNote,
  });
}

function rerender(container: HTMLElement): void {
  container.innerHTML = renderActiveSnapshotHtml();
  bindEvents(container);
}

export const DestinyReportPage: PageModule = {
  id: 'destiny-report',
  render(ctx: PageContext): string {
    const token = resolveToken(ctx);
    loadLocalSnapshot(token);
    return renderActiveSnapshotHtml();
  },
  onMount(container: HTMLElement, ctx: PageContext): void {
    bindEvents(container);
    const token = resolveToken(ctx);
    if (token) {
      void fetchDestinySnapshotByToken(token).then(remote => {
        if (remote) {
          hydrateSessionForSnapshot(remote);
          rerender(container);
        }
      });
    }
  },
};
