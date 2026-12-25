/**
 * 천기문식 고유 결과 URL 페이지 모듈 (/r/:token)
 * - URL 경로에서 토큰을 추출해 비로그인 상태에서도 전용 웹 리포트를 렌더링
 */

import { PageModule, PageContext } from './types.js';
import {
  getDestinySnapshot,
  listMyDestinySnapshots,
  type DestinyReportSnapshot,
} from '../modules/report-snapshot/report-snapshot-store.js';
import {
  renderDestinyReportViewer,
  type DestinyViewerTab,
} from '../views/DestinyReportViewer.js';
import { MabosalSessionEngine } from '../../modules/phase13/mabosal-session.js';
import type { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import { appState } from '../state/app-state.js';
import { navigateTo } from '../modules/router/index.js';
import { printReportWithTitle } from '../components/PdfPrintCover.js';

const engine = new MabosalSessionEngine();

let activeTab: DestinyViewerTab = 'profile';
let activeSnapshot: DestinyReportSnapshot | null = null;
let activeSession: MabosalSessionState | null = null;
let copiedLink = false;

function resolveToken(ctx: PageContext): string {
  if (ctx.params?.token) return ctx.params.token;
  const match = ctx.pathname.match(/^\/r\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

function loadSnapshotAndSession(token: string): void {
  let snap = getDestinySnapshot(token);
  if (!snap) {
    const recent = listMyDestinySnapshots();
    snap = recent[0] || null;
  }
  activeSnapshot = snap;
  if (!snap) {
    activeSession = null;
    return;
  }

  const res = engine.createSession({
    birthDate: snap.birthDate,
    birthTime: snap.birthTime,
    gender: snap.gender,
    region: '서울',
    depthMode: 'STANDARD',
  });
  if (res.success && res.data) {
    activeSession = res.data;
    appState.setUserName(snap.userName);
    appState.setGender(snap.gender);
    appState.setSession(res.data);
  }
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

function rerender(container: HTMLElement): void {
  if (!activeSnapshot || !activeSession) {
    container.innerHTML = renderNotFound();
  } else {
    container.innerHTML = renderDestinyReportViewer({
      snapshot: activeSnapshot,
      session: activeSession,
      activeTab,
      copiedLink,
    });
  }
  bindEvents(container);
}

export const DestinyReportPage: PageModule = {
  id: 'destiny-report',
  render(ctx: PageContext): string {
    const token = resolveToken(ctx);
    loadSnapshotAndSession(token);
    if (!activeSnapshot || !activeSession) {
      return renderNotFound();
    }
    return renderDestinyReportViewer({
      snapshot: activeSnapshot,
      session: activeSession,
      activeTab,
      copiedLink,
    });
  },
  onMount(container: HTMLElement): void {
    bindEvents(container);
  },
};
