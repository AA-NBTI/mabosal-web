/**
 * 두 사람의 궁합, 열다섯 장
 * - 글은 src/modules/chemistry/couple 이 만들고, 여기서는 옮겨 적기만 한다 (화면·TXT·PDF가 같은 글을 쓴다)
 * - 일곱째 기준이 생기기 전에 산 궁합은 SingleProductViews의 여섯 장짜리 화면으로 연다
 */

import { buildCoupleBook, type CoupleBlock, type CoupleBook } from '../../modules/chemistry/couple/index.js';
import { CURRENT_SAJU_STANDARD } from '../../modules/saju-core/saju-standard.js';
import { renderPdfReportCover } from '../components/PdfPrintCover.js';
import { resolveBirthDate } from '../modules/birth-date/index.js';
import { formatBirthTime, resolveBirthTime } from '../modules/birth-time/index.js';
import type { AppStateData } from '../state/app-state.js';
import { storyImage } from './LedgerView.js';
import { escapeHtml, paragraphs, readerName } from './YearStoryView.js';

/** 장마다 쓰는 그림 */
const CHAPTER_ART = [4, 9, 7, 8, 2, 11, 25, 17, 24, 10, 26, 27, 16, 12, 23];
const NOTICE = '사주는 앞날을 보장하지 않습니다. 두 사람의 사이를 정하는 것은 두 사람입니다. 건강, 법, 큰돈이 걸린 일은 전문가와 먼저 의논해 주세요.';
const TONE: Record<string, string> = { 행운달: 'cb-good', 마기달: 'cb-low', '힘이 붙는 해': 'cb-good', '몸을 낮추는 해': 'cb-low' };
/** 이보다 긴 칸이 있는 표는 좁은 화면에서 한 줄씩 펼친다 */
const LONG_CELL = 20;

export const usesCoupleBook = (state: AppStateData): boolean => (state.sessionState?.fact?.saju_standard ?? CURRENT_SAJU_STANDARD) >= 7;

/** 두 사람의 생년월일을 모두 알아야 풀이한다. 없는 상대를 지어내지 않는다 */
function readCoupleBook(state: AppStateData): CoupleBook | null {
  const me = state.sessionState?.request;
  const partner = state.partnerInfo;
  if (!me?.birthDate || !partner?.birthDate) return null;
  return buildCoupleBook(
    { name: state.userName || '본인', gender: state.gender, birthDate: me.birthDate, birthTime: me.birthTime || null },
    { name: partner.name, gender: partner.gender, birthDate: partner.birthDate, birthTime: partner.isHourUnknown ? null : partner.birthTime || null, calendarType: partner.calendarType, isLeapMonth: partner.isLeapMonth },
    partner.relation,
    state.sessionState?.fact?.saju_standard
  );
}

const isWide = (rows: string[][]): boolean => rows.some(r => r.some(cell => cell.length > LONG_CELL));

function blockHtml(block: CoupleBlock): string {
  switch (block.kind) {
    case 'text': return paragraphs([block.text]);
    case 'head': return `<h3>${escapeHtml(block.text)}</h3>`;
    case 'rows': return `<ul class="sl-rows cb-rows">${block.rows.map(r => `<li><b>${escapeHtml(r.label)}</b><span>${escapeHtml(r.text)}</span></li>`).join('')}</ul>`;
    case 'table': return `
      <table class="cb-table${isWide(block.rows) ? ' cb-wide' : ''}">
        <thead><tr>${block.head.map(x => `<th scope="col">${escapeHtml(x)}</th>`).join('')}</tr></thead>
        <tbody>${block.rows.map(row => `<tr>${row.map((cell, i) => `<td data-label="${escapeHtml(block.head[i])}"${TONE[cell] ? ` class="${TONE[cell]}"` : ''}>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>`;
  }
}

const blockMarkdown = (block: CoupleBlock): string => {
  switch (block.kind) {
    case 'text': return block.text;
    case 'head': return `### ${block.text}`;
    case 'rows': return block.rows.map(r => `- ${r.label}: ${r.text}`).join('\n');
    // 메모장에서도 읽히도록 표를 한 줄씩 풀어 적는다
    case 'table': return block.rows.map(row => `- ${row[0]}: ${row.slice(1).map((cell, i) => `${block.head[i + 1]} ${cell}`).join(' / ')}`).join('\n');
  }
};

/** 소장용 TXT의 바탕글 */
export function getCoupleBookMarkdown(state: AppStateData): string {
  const book = readCoupleBook(state);
  if (!book) return '## 두 사람의 궁합\n\n상대방의 생년월일을 입력하시면 풀이해 드립니다.';
  const chapter = (c: CoupleBook['appendix']): string[] => [`## ${c.title}`, ...c.blocks.map(blockMarkdown), ...(c.basis ? [`근거: ${c.basis}`] : [])];
  return [
    ...book.chapters.flatMap(chapter),
    // 장 번호가 화면과 같도록 요약은 본문 뒤에 둔다
    '## 다섯 줄로 줄이면', book.glance.map(g => `- ${g.label}: ${g.text}`).join('\n'),
    ...chapter(book.appendix),
    NOTICE,
  ].join('\n\n');
}

/** 종이로 뽑을 때만 나오는 표지 */
function coverHtml(state: AppStateData, book: CoupleBook): string {
  const partner = state.partnerInfo!;
  const mine = resolveBirthDate(state, '');
  const day = book.chapters[0].blocks.find(b => b.kind === 'table');
  const [, , dayRow] = day?.kind === 'table' ? day.rows : [];
  return renderPdfReportCover({
    tierLabel: '두 사람의 궁합',
    reportTitle: book.chapters[1].title,
    reportSubtitle: book.subtitle,
    userName: `${readerName(state)} · ${partner.name}`,
    genderTag: partner.relation || '두 사람',
    birthSummary: `${mine.birthDate} ${formatBirthTime(resolveBirthTime(state))} (${mine.calendarLabel}) · ${partner.birthDate} ${formatBirthTime(partner.isHourUnknown ? null : partner.birthTime || null)} (${partner.calendarType === 'lunar' ? '음력' : '양력'})`,
    dayPillar: dayRow ? `${dayRow[1]} · ${dayRow[2]}` : '',
    chapterCount: book.chapters.length,
    volume: `${book.chapters.length}장 · 두 사람의 여덟 글자, 다섯 기운, 열 해와 열두 달 표 포함`,
  });
}

/** 상대방을 아직 모르면 null */
export function renderCoupleBookView(state: AppStateData): string | null {
  const book = readCoupleBook(state);
  if (!book) return null;
  const basis = (text: string): string => (text ? `<p class="cb-basis">${escapeHtml(text)}</p>` : '');
  return `
  <div class="result-view-container single-product-view ys-report ls-report cb-report">
    ${coverHtml(state, book)}
    <header class="ys-head">
      <span class="ys-eyebrow">두 사람의 궁합</span>
      <h1>${escapeHtml(book.chapters[1].title)}</h1>
      <p>${escapeHtml(book.subtitle)}</p>
    </header>
    <section class="cb-glance" id="cb-glance">
      <h2>먼저 보는 다섯 줄</h2>
      <ul class="sl-rows cb-rows">${book.glance.map(g => `<li><b>${escapeHtml(g.label)}</b><span>${escapeHtml(g.text)}</span></li>`).join('')}</ul>
    </section>
    <nav class="ys-nav no-print" aria-label="궁합 바로가기">
      ${book.chapters.map((c, i) => `<button type="button" data-y27-scroll="cb-ch-${i + 1}">${i + 1} ${escapeHtml(c.title)}</button>`).join('')}
      <button type="button" data-y27-scroll="cb-appendix">붙임</button>
    </nav>
    ${book.chapters.map((c, i) => `
    <section class="ys-chapter" id="cb-ch-${i + 1}">
      ${storyImage(CHAPTER_ART[i])}
      <h2>${escapeHtml(c.title)}<span>${i + 1}</span></h2>
      ${c.blocks.map(blockHtml).join('')}
      ${basis(c.basis)}
    </section>`).join('')}
    <section class="ys-part" id="cb-appendix">
      <h2 class="ys-part-title">${escapeHtml(book.appendix.title)}</h2>
      ${book.appendix.blocks.map(blockHtml).join('')}
      ${basis(book.appendix.basis)}
    </section>
    <p class="ys-notice">${NOTICE}</p>
    <section class="ys-save no-print">
      <p>두 사람의 글을 파일로 간직하실 수 있습니다.</p>
      <div>
        <button type="button" class="btn-download-pdf ys-save-main">PDF 저장·인쇄</button>
        <button type="button" class="btn-cta-secondary btn-download-txt">TXT 저장</button>
      </div>
    </section>
  </div>`;
}
