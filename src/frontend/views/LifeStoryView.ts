/**
 * 평생 총운 본문
 * - 글은 life-story 엔진이 만들고, 여기서는 옮겨 적기만 한다 (결과 화면·TXT·PDF가 같은 글을 쓴다)
 */

import { resolveBirthDate } from '../modules/birth-date/index.js';
import { buildLifeStory, type LifeStory } from '../modules/life-story/index.js';
import { YEAR_STORY_YEAR } from '../modules/year-story/index.js';
import type { YearSignsFact } from '../../modules/year-signs/index.js';
import { readDaewoonRecords } from '../components/tier-templates.js';
import type { AppStateData } from '../state/app-state.js';
import { escapeHtml, paragraphs, readerName, rich, storyInput } from './YearStoryView.js';

const NOTICE = '사주는 앞날을 보장하지 않습니다. 건강, 법, 큰돈이 걸린 일은 전문가와 먼저 의논해 주세요.';

export function readLifeStory(state: AppStateData): LifeStory | null {
  const pillars = state.sessionState?.fact?.four_pillars ?? state.productOutputSet?.common?.pillars;
  if (!pillars) return null;
  const fact = (state.sessionState?.fact ?? { four_pillars: pillars }) as YearSignsFact;
  const { solarDate } = resolveBirthDate(state, '');
  let records: ReturnType<typeof readDaewoonRecords> = [];
  try {
    if (solarDate) records = readDaewoonRecords(state, solarDate);
  } catch { /* 대운을 계산하지 못하면 대운 이야기만 뺀다 */ }
  return buildLifeStory(fact, readerName(state), { ...storyInput(state), records, year: YEAR_STORY_YEAR });
}

/** 소장용 TXT의 바탕글 */
export function getLifeStoryMarkdown(state: AppStateData): string {
  const story = readLifeStory(state);
  if (!story) return '';
  return [
    ...story.chapters.flatMap(c => [`## ${c.title}(${c.hanja}) · ${c.about}`, ...c.paragraphs]),
    ...story.extras.flatMap(e => [`## ${e.title}`, ...e.paragraphs]),
    ...(story.decades.length ? ['## 열 해마다 바뀌는 운', story.decades.map(d => `- ${d.years} (${d.ages}${d.tag ? ` · ${d.tag}` : ''}) ${d.text}`).join('\n')] : []),
    ...(story.hourNote ? [story.hourNote] : []),
    NOTICE,
  ].join('\n\n');
}

export function renderLifeStory(state: AppStateData): string {
  const story = readLifeStory(state);
  if (!story) return '';
  const nav = [
    ...story.chapters.map((c, i) => ({ target: `ls-ch-${i + 1}`, label: c.about })),
    ...story.extras.map((e, i) => ({ target: `ls-ex-${i + 1}`, label: e.title })),
    ...(story.decades.length ? [{ target: 'ls-decades', label: '열 해마다의 운' }] : []),
  ];
  return `
  <div class="ys-report ls-report">
    <header class="ys-head">
      <span class="ys-eyebrow">평생 총운</span>
      <h1>${escapeHtml(readerName(state))}님의 일생 이야기</h1>
    </header>
    <nav class="ys-nav no-print" aria-label="총운 바로가기">
      ${nav.map(n => `<button type="button" data-y27-scroll="${n.target}">${escapeHtml(n.label)}</button>`).join('')}
    </nav>
    ${story.chapters.map((c, i) => `
    <section class="ys-chapter" id="ls-ch-${i + 1}">
      <span class="ys-eyebrow">${escapeHtml(c.about)}</span>
      <h2>${escapeHtml(c.title)}<span>${escapeHtml(c.hanja)}</span></h2>
      ${paragraphs(c.paragraphs)}
    </section>`).join('')}
    ${story.extras.map((e, i) => `
    <section class="ys-part" id="ls-ex-${i + 1}">
      <h2 class="ys-part-title">${escapeHtml(e.title)}</h2>
      ${paragraphs(e.paragraphs)}
    </section>`).join('')}
    ${story.decades.length ? `
    <section class="ys-part" id="ls-decades">
      <h2 class="ys-part-title">열 해마다 바뀌는 운</h2>
      <dl class="ys-keepsakes">${story.decades.map(d => `<div><dt>${d.years} · ${d.ages}${d.tag ? ` · ${d.tag}` : ''}</dt><dd>${rich(d.text)}</dd></div>`).join('')}</dl>
    </section>` : ''}
    ${story.hourNote ? `<p class="ys-notice">${escapeHtml(story.hourNote)}</p>` : ''}
    <p class="ys-notice">${NOTICE}</p>
  </div>`;
}
