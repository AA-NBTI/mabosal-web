/**
 * 운명 감정서 (세트에만 들어 있다)
 * - 글은 saju-report 모듈이 만든다. 인쇄본과 화면이 같은 글을 쓴다
 * - 인쇄용 모양이 사이트의 모양과 섞이지 않도록 화면에서는 따로 떨어진 칸(saju-report-page) 안에 그린다
 */

import { buildSajuReport, type SajuReport } from '../../modules/saju-report/index.js';
import { reportCss, reportScreenCss } from '../../modules/saju-report/style.js';
import { renderEmptySajuGuideView } from '../components/common-components.js';
import { resolveBirthDate } from '../modules/birth-date/index.js';
import { resolveBirthTime } from '../modules/birth-time/index.js';
import { YEAR_STORY_YEAR } from '../modules/year-story/index.js';
import type { AppStateData } from '../state/app-state.js';
import { escapeHtml, readerName } from './YearStoryView.js';

let last: { key: string; report: SajuReport } | null = null;

export function readSajuReport(state: AppStateData): SajuReport | null {
  const { solarDate } = resolveBirthDate(state, '');
  const fact = state.sessionState?.fact;
  if (!fact || !solarDate) return null;
  const input = {
    name: readerName(state), birthDate: solarDate, birthTime: resolveBirthTime(state),
    gender: state.sessionState?.request?.gender ?? state.gender,
    // 첫 화면은 태어난 곳을 묻지 않는다. 모르는 곳을 적지 않도록 비워 둔다
    year: YEAR_STORY_YEAR, standard: fact.saju_standard,
  };
  // 화면을 다시 그릴 때마다 긴 글을 새로 만들지 않는다
  const key = JSON.stringify(input);
  if (last?.key !== key) last = { key, report: buildSajuReport(input) };
  return last.report;
}

/** 화면에서 감정서를 그리는 칸. 차례를 누르면 그 장으로 간다 */
export function defineSajuReportPage(): void {
  if (typeof customElements === 'undefined' || customElements.get('saju-report-page')) return;
  customElements.define('saju-report-page', class extends HTMLElement {
    connectedCallback(): void {
      const template = this.querySelector('template');
      if (this.shadowRoot || !template) return;
      const root = this.attachShadow({ mode: 'open' });
      root.append(template.content.cloneNode(true));
      const titles = [...root.querySelectorAll('h2')].filter(h => !h.closest('.toc'));
      root.querySelectorAll('.toc li').forEach((li, i) => li.addEventListener('click', () => titles[i]?.scrollIntoView({ behavior: 'smooth' })));
    }
  });
}

export function renderSajuReportView(state: AppStateData): string {
  const report = readSajuReport(state);
  if (!report) return renderEmptySajuGuideView('운명 감정서');
  defineSajuReportPage();
  return `
  <div class="ys-report sr-report">
    <header class="ys-head">
      <span class="ys-eyebrow">운명 감정서</span>
      <h1>${escapeHtml(readerName(state))}님의 사주 감정서</h1>
      <p>원국부터 백 년의 세운, ${YEAR_STORY_YEAR}년 날마다의 일진까지 모두 적었습니다. 차례를 누르면 그 장으로 갑니다.</p>
    </header>
    <section class="ys-save no-print">
      <p>종이에 맞춰 만든 글이라 PDF로 저장하면 가장 보기 좋습니다.</p>
      <div>
        <button type="button" class="btn-download-pdf ys-save-main">PDF 저장·인쇄</button>
        <button type="button" class="btn-cta-secondary btn-download-txt">TXT 저장</button>
      </div>
    </section>
    <saju-report-page><template><style>${reportCss(report.decadeCount, ':host')}${reportScreenCss}</style>${report.content}</template></saju-report-page>
  </div>`;
}

/** 인쇄본을 새 창에 띄우고 인쇄 창을 연다. 막혔으면 false */
export function printSajuReport(state: AppStateData): boolean {
  const report = readSajuReport(state);
  const page = report && window.open('', '_blank');
  if (!report || !page) return false;
  page.document.write(report.html);
  page.document.close();
  page.setTimeout(() => page.print(), 400);
  return true;
}
