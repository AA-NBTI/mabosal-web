/**
 * 2027 정미년 신년운 화면
 * - 글은 year-story 엔진이 만들고, 여기서는 옮겨 적기만 한다 (결과 화면·고유 링크·TXT·PDF가 같은 글을 쓴다)
 * - 본문에는 그림을 넣지 않는다
 */

import type { FourPillars } from '../../core/types.js';
import { buildIncomingLedger, type LedgerRow } from '../../modules/saju-ledger/index.js';
import { openingOf, type Opening } from '../modules/life-story/openings.js';
import { ledgerMarkdown, renderLedger, storyImage } from './LedgerView.js';
import { renderSavedDeepReading } from '../components/PaidReportEnhancementSuite.js';
import { renderPdfReportCover } from '../components/PdfPrintCover.js';
import { renderAffiliatePromoBanner, renderMiniSajuPillarsCard } from '../components/common-components.js';
import { readDaewoonRecords } from '../components/tier-templates.js';
import { resolveBirthDate } from '../modules/birth-date/index.js';
import { formatBirthTime, resolveBirthTime } from '../modules/birth-time/index.js';
import { createDestinySnapshot, getDestinySnapshot } from '../modules/report-snapshot/report-snapshot-store.js';
import {
  YEAR_STORY_DAYS_NOTE, YEAR_STORY_NOTICE, YEAR_STORY_YEAR, buildYearStory, pickDecades, type Keepsake, type YearStory, type YearStoryInput,
} from '../modules/year-story/index.js';
import type { YearSignsFact } from '../../modules/year-signs/index.js';
import type { AppStateData } from '../state/app-state.js';
import { AuthService } from '../state/auth-service.js';
import { UserSajuStore } from '../state/user-saju-store.js';

export const escapeHtml = (value: string): string => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** 글 속의 ** 표시만 굵은 글씨로 바꾼다 */
export const rich = (text: string): string => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
export const paragraphs = (items: string[]): string => items.map(p => `<p>${rich(p)}</p>`).join('');

const KIND_CLASS: Record<string, string> = { 행운달: 'is-lucky', 마기달: 'is-magi' };

export function readerName(state: AppStateData): string {
  const user = AuthService.getCurrentUser();
  return state.userName || UserSajuStore.getProfile()?.userName || (user.role !== 'guest' ? user.name : '의뢰인');
}

/** 태어난 해와 대운. 첫 화면 웹툰도 같은 값을 써야 말이 어긋나지 않는다 */
export function storyInput(state: AppStateData): YearStoryInput {
  const { solarDate } = resolveBirthDate(state, '');
  if (!solarDate) return {};
  const birthYear = Number(solarDate.slice(0, 4));
  try {
    return { birthYear, ...pickDecades(readDaewoonRecords(state, solarDate), YEAR_STORY_YEAR) };
  } catch {
    return { birthYear }; // 대운을 계산하지 못하면 대운 이야기만 뺀다
  }
}

/** 보고 있는 사주의 신년운. 사주가 없으면 null */
export function readYearStory(state: AppStateData): YearStory | null {
  const pillars = state.sessionState?.fact?.four_pillars ?? state.productOutputSet?.common?.pillars;
  if (!pillars) return null;
  const fact = (state.sessionState?.fact ?? { four_pillars: pillars }) as YearSignsFact;
  return buildYearStory(fact, readerName(state), storyInput(state));
}

const keepsakeGroups = ({ keepsakes }: YearStory): Array<[string, Keepsake[]]> =>
  ([['자랑할 것', keepsakes.pride], ['새해 들어오는 것', keepsakes.arriving], ['조심할 것', keepsakes.careful]] as Array<[string, Keepsake[]]>)
    .filter(([, items]) => items.length > 0);

function yearLedgerText(state: AppStateData): string[] {
  const pillars = state.sessionState?.fact?.four_pillars ?? state.productOutputSet?.common?.pillars;
  if (!pillars) return [];
  const { rows } = readYearFrame(pillars as FourPillars);
  return ['## 2027년 원장', ...ledgerMarkdown([{ title: '정미년이 내 글자와 만나는 것', rows }])];
}

/** 소장용 TXT의 바탕글 */
export function getYear2027FullReportMarkdown(state: AppStateData): string {
  const story = readYearStory(state);
  if (!story) return '';
  // 화면과 같은 순서: 여는 물음 → 본편 → 답 → 열두 달 → 부록 → 원장
  const pillars = state.sessionState?.fact?.four_pillars ?? state.productOutputSet?.common?.pillars;
  const opening = pillars ? readYearFrame(pillars as FourPillars).opening : null;
  return [
    ...(opening ? [`## ${opening.question}`, opening.setting] : []),
    ...story.chapters.flatMap(c => [`## ${c.title}(${c.hanja})`, ...c.paragraphs]),
    ...(opening ? [`## ${opening.question}`, opening.answer] : []),
    `## ${YEAR_STORY_YEAR}년 열두 달`, ...story.year.intro,
    ...story.year.months.flatMap(m => [`### ${m.title} (${m.period} · ${m.kind})`, m.text, `한 걸음: ${m.step}`]),
    '## 부록. 나의 사주 보물함', `새해의 한마디: "${story.keepsakes.motto}"`,
    ...keepsakeGroups(story).flatMap(([title, items]) => [`### ${title}`, items.map(k => `- ${k.title}: ${k.text}`).join('\n')]),
    '### 한눈에 보는 열두 달',
    story.calendar.map(m => `- ${m.period} · ${m.animal} · ${m.kind} · ${m.todo}\n  좋은 날: ${m.goodDays.join(', ') || '없음'} / 쉬어 갈 날: ${m.restDays.join(', ') || '없음'}`).join('\n'),
    YEAR_STORY_DAYS_NOTE,
    ...(story.hourNote ? [story.hourNote] : []),
    ...yearLedgerText(state),
    YEAR_STORY_NOTICE,
  ].join('\n\n');
}

/** 신년운을 여는 물음과 2027년 원장 */
function readYearFrame(pillars: FourPillars): { opening: Opening; rows: LedgerRow[] } {
  return { opening: openingOf(pillars.day.stem, pillars.month.branch), rows: buildIncomingLedger(pillars, '정', '미', true) };
}

/** 열두 장까지의 그림. 장 수가 늘면 처음부터 다시 쓴다 */
const YEAR_ART = [22, 19, 3, 2, 14, 15, 6, 8, 29, 21, 23, 27];

export function renderYearStoryView(state: AppStateData): string {
  const story = readYearStory(state);
  const pillars = state.sessionState?.fact?.four_pillars ?? state.productOutputSet?.common?.pillars;
  if (!story || !pillars) return '';

  const userName = readerName(state);
  const frame = readYearFrame(pillars as FourPillars);
  const gender = state.gender || UserSajuStore.getProfile()?.gender || 'female';
  const birth = resolveBirthDate(state, '1990-02-25');
  const birthTime = resolveBirthTime(state);
  const birthSummary = `${birth.birthDate} ${formatBirthTime(birthTime)} · ${birth.calendarLabel}`;
  const dayPillar = `${pillars.day.stem}${pillars.day.branch}일주`;

  // 고유 링크(/r/:token)로 다시 열면 이 화면이 나온다
  const created = createDestinySnapshot({
    userName,
    gender,
    calendarType: birth.calendarType,
    isLeapMonth: birth.isLeapMonth,
    birthDate: birth.birthDate,
    birthTime: birthTime || null,
    personaId: 'mabosal_2027',
    tier: 'YEAR_2027',
  });
  const snapshot = getDestinySnapshot(created.token) || created;
  const token = escapeHtml(snapshot.token);
  const saved = (['y27_part1', 'y27_part2', 'y27_part3', 'y27_part4'] as const)
    .map((key, i) => renderSavedDeepReading(snapshot.llmSections?.[key], `신년 풀이 ${i + 1}`))
    .join('');

  const nav = [
    ...story.chapters.map((c, i) => ({ target: `ys-ch-${i + 1}`, label: c.title })),
    { target: 'ys-months', label: '열두 달' },
    { target: 'ys-keep', label: '부록' },
    { target: 'ys-ledger', label: '2027 원장' },
  ];

  return `
  <div class="result-view-container single-product-view ys-report" data-y27-token="${token}">
    ${renderPdfReportCover({
      tierLabel: '2027 정미년(丁未年) 신년운',
      reportTitle: `${userName}님의 2027년 신년운`,
      reportSubtitle: '타고난 여덟 글자와 정미년이 만나 생기는 일을 본편, 열두 달, 부록으로 풀었습니다.',
      userName,
      genderTag: gender === 'female' ? '坤命 · 여성' : '乾命 · 남성',
      birthSummary,
      dayPillar,
      chapterCount: story.chapters.length + 2,
    })}

    <header class="ys-head">
      <span class="ys-eyebrow">2027 정미년(丁未年) 신년운</span>
      <h1>${escapeHtml(userName)}님의 이야기</h1>
      <p>${escapeHtml(birthSummary)} · ${escapeHtml(dayPillar)}</p>
    </header>

    <nav class="ys-nav no-print" aria-label="신년운 바로가기">
      ${nav.map(n => `<button type="button" data-y27-scroll="${n.target}">${escapeHtml(n.label)}</button>`).join('')}
    </nav>

    <section class="ys-chapter sl-open">
      ${storyImage(28)}
      <p class="sl-question">${escapeHtml(frame.opening.question)}</p>
      <p>${escapeHtml(userName)}님은 아주 특별한 이야기를 타고났습니다. ${escapeHtml(frame.opening.setting)}</p>
    </section>

    ${story.chapters.map((c, i) => `
    <section class="ys-chapter" id="ys-ch-${i + 1}">
      ${storyImage(YEAR_ART[i % YEAR_ART.length])}
      <h2>${escapeHtml(c.title)}<span>${escapeHtml(c.hanja)}</span></h2>
      ${paragraphs(c.paragraphs)}
    </section>`).join('')}

    <section class="ys-chapter sl-open">
      ${storyImage(29)}
      <p class="sl-question">${escapeHtml(frame.opening.question)}</p>
      <p>${escapeHtml(frame.opening.answer)}</p>
    </section>

    <section class="ys-part" id="ys-months">
      <h2 class="ys-part-title">2027년 열두 달</h2>
      ${paragraphs(story.year.intro)}
      ${story.year.months.map(m => `
      <article class="ys-month ${KIND_CLASS[m.kind] ?? ''}">
        <h3>${escapeHtml(m.title)}</h3>
        <div class="ys-month-meta"><span>${escapeHtml(m.period)}</span><b>${escapeHtml(m.kind)}</b></div>
        <p>${rich(m.text)}</p>
        <p class="ys-step"><strong>한 걸음</strong>${rich(m.step)}</p>
      </article>`).join('')}
    </section>

    <section class="ys-part" id="ys-keep">
      <h2 class="ys-part-title">부록. 나의 사주 보물함</h2>
      <p class="ys-motto"><span>새해의 한마디</span>“${escapeHtml(story.keepsakes.motto)}”</p>
      ${keepsakeGroups(story).map(([title, items]) => `
      <h3>${title}</h3>
      <dl class="ys-keepsakes">${items.map(k => `<div><dt>${escapeHtml(k.title)}</dt><dd>${rich(k.text)}</dd></div>`).join('')}</dl>`).join('')}
      <h3>한눈에 보는 열두 달</h3>
      <ul class="ys-calendar">
        ${story.calendar.map(m => `
        <li class="${KIND_CLASS[m.kind] ?? ''}"><span>${escapeHtml(m.period)}</span><b>${escapeHtml(m.kind)}</b><em>${escapeHtml(m.todo)}</em>
          ${m.goodDays.length ? `<small><i>좋은 날</i>${escapeHtml(m.goodDays.join(', '))}</small>` : ''}
          ${m.restDays.length ? `<small><i>쉬어 갈 날</i>${escapeHtml(m.restDays.join(', '))}</small>` : ''}</li>`).join('')}
      </ul>
      <p class="ys-notice">${YEAR_STORY_DAYS_NOTE}</p>
      <h3>나의 ${pillars.hour ? '여덟' : '여섯'} 글자</h3>
      ${renderMiniSajuPillarsCard({ year: pillars.year, month: pillars.month, day: pillars.day, hour: pillars.hour })}
      ${story.hourNote ? `<p class="ys-notice">${rich(story.hourNote)}</p>` : ''}
      <p class="ys-notice">${YEAR_STORY_NOTICE}</p>
    </section>

    ${renderLedger('ys-ledger', '2027년 원장', [{ title: '정미년이 내 글자와 만나는 것', rows: frame.rows }])}

    ${saved}

    <div class="ys-save no-print">
      <p>언제든 다시 꺼내 볼 수 있게 보관해 두세요.</p>
      <div>
        <button type="button" class="btn-y27-copy-link ys-save-main" data-y27-token="${token}">고유 링크 복사</button>
        <button type="button" class="btn-cta-secondary btn-download-txt">TXT 저장</button>
        <button type="button" class="btn-cta-secondary btn-download-pdf">PDF 저장</button>
      </div>
    </div>

    ${renderAffiliatePromoBanner()}
  </div>
  `;
}
