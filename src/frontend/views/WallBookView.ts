/**
 * 내 벽의 해법서
 * - 글은 wall-book 엔진이 만들고, 여기서는 옮겨 적기만 한다 (화면·TXT·PDF가 같은 글을 쓴다)
 * - 배우는 힘에 귀문관이 든 사주는 그림이 따로 있는 귀문관살 화면을 그대로 쓴다
 */

import type { EarthlyBranch, HeavenlyStem } from '../../core/types.js';
import type { YearSignsFact } from '../../modules/year-signs/index.js';
import { renderEmptySajuGuideView } from '../components/common-components.js';
import { readDaewoonRecords } from '../components/tier-templates.js';
import { resolveBirthDate } from '../modules/birth-date/index.js';
import { GWIMUN_STORY_YEAR, type SalStory } from '../modules/sal-story/gwimun-story.js';
import { buildWallBook, usesGwimunStory, type WallBookInput } from '../modules/wall-book/index.js';
import type { AppStateData } from '../state/app-state.js';
import { getGwimunStoryMarkdown, renderGwimunSingleProductView } from './GwimunSingleProductView.js';
import { storyImage } from './LedgerView.js';
import { escapeHtml, paragraphs, readerName, rich } from './YearStoryView.js';

/** 벽, 그 앞의 나, 벽의 까닭, 마 / 2027년, 법, 적어 두기, 맺음 */
const CHAPTER_ART = [11, 22, 10, 19, 12, 26, 18, 29];
const NOTICE = '사주는 앞날을 보장하지 않습니다. 건강, 법, 큰돈이 걸린 일은 전문가와 먼저 의논해 주세요.';
const CALENDAR_TITLE = `${GWIMUN_STORY_YEAR}년 벽의 달력`;

const factOf = (state: AppStateData): YearSignsFact | undefined => {
  const fact = state.sessionState?.fact;
  return fact?.four_pillars ? (fact as unknown as YearSignsFact) : undefined;
};

/** 2027년에 지나는 대운. 계산하지 못하면 대운 이야기만 뺀다 */
function readDecade(state: AppStateData): WallBookInput['decade'] {
  const { solarDate } = resolveBirthDate(state, '');
  if (!solarDate) return undefined;
  try {
    const now = readDaewoonRecords(state, solarDate).filter(r => r.startYear <= GWIMUN_STORY_YEAR).at(-1);
    return now && { stem: now.stem as HeavenlyStem, branch: now.branch as EarthlyBranch, startYear: now.startYear };
  } catch {
    return undefined;
  }
}

export function readWallBook(state: AppStateData): SalStory | null {
  const fact = factOf(state);
  return fact ? buildWallBook(fact, readerName(state), { decade: readDecade(state) }) : null;
}

/** 소장용 TXT의 바탕글 */
export function getWallBookMarkdown(state: AppStateData): string {
  const fact = factOf(state);
  if (fact && usesGwimunStory(fact)) return getGwimunStoryMarkdown(state);
  const book = readWallBook(state);
  if (!book) return '';
  return [
    `**${book.letters}**`,
    ...book.chapters.flatMap(c => [`## ${c.title}(${c.hanja})`, ...c.paragraphs]),
    `## 붙임. ${CALENDAR_TITLE}`, book.calendar.map(row => `- ${row.period}: ${row.text}`).join('\n'),
    NOTICE,
  ].join('\n\n');
}

export function renderWallBookView(state: AppStateData): string {
  const fact = factOf(state);
  if (fact && usesGwimunStory(fact)) return renderGwimunSingleProductView(state);
  const book = readWallBook(state);
  if (!book) return renderEmptySajuGuideView('내 벽의 해법서');
  return `
  <div class="result-view-container single-product-view ys-report ls-report wb-report">
    <header class="ys-head">
      <span class="ys-eyebrow">내 벽의 해법서</span>
      <h1>${escapeHtml(book.title)}</h1>
      <p class="wb-letters">${escapeHtml(book.letters ?? '')}</p>
      <p>${escapeHtml(book.subtitle)}</p>
    </header>
    <nav class="ys-nav no-print" aria-label="해법서 바로가기">
      ${book.chapters.map((c, i) => `<button type="button" data-y27-scroll="wb-ch-${i + 1}">${escapeHtml(`${c.title} ${c.hanja}`)}</button>`).join('')}
      <button type="button" data-y27-scroll="wb-calendar">달력</button>
    </nav>
    ${book.chapters.map((c, i) => `
    <section class="ys-chapter" id="wb-ch-${i + 1}">
      ${storyImage(CHAPTER_ART[i])}
      <h2>${escapeHtml(c.title)}<span>${escapeHtml(c.hanja)}</span></h2>
      ${paragraphs(c.paragraphs)}
    </section>`).join('')}
    <section class="ys-part" id="wb-calendar">
      <h2 class="ys-part-title">${CALENDAR_TITLE}</h2>
      <ul class="sl-rows">${book.calendar.map(row => `<li><b>${escapeHtml(row.period)}</b><span>${rich(row.text)}</span></li>`).join('')}</ul>
    </section>
    <p class="ys-notice">${NOTICE}</p>
    <section class="ys-save no-print">
      <p>이 해법서를 파일로 간직하실 수 있습니다.</p>
      <div>
        <button type="button" class="btn-download-pdf ys-save-main">PDF 저장·인쇄</button>
        <button type="button" class="btn-cta-secondary btn-download-txt">TXT 저장</button>
      </div>
    </section>
  </div>`;
}
