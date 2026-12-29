/** 열두 달 팩을 화면으로 그린다 */

import { tellStory } from '../../../modules/story-engine/index.js';
import type { ReportMetaContext } from '../../components/tier-templates.js';
import type { AppStateData } from '../../state/app-state.js';
import type { Year2027MonthDetail } from '../../views/Year2027StoryEngine.js';
import { MONTHS_PACK, type MonthStory, type TwelveMonthsStory } from './months-pack.js';
import { readSajuMeaning } from './saju-meaning.js';
import { recallStoryConcern } from './story-choice.js';

export function buildTwelveMonthsStory(
  state: AppStateData,
  ctx: ReportMetaContext,
  monthDetails: Year2027MonthDetail[]
): TwelveMonthsStory {
  return tellStory(MONTHS_PACK, readSajuMeaning(state, ctx, monthDetails), recallStoryConcern(state.sessionState) ?? 'all');
}

export function renderMonthStoryCard(m: MonthStory): string {
  return `
    <article class="sm-card is-${m.flow}">
      <header class="sm-head">
        <span class="sm-flow">${m.flowLabel}</span>
        <h4>${m.headline}</h4>
        <p class="sm-period">${m.periodText}</p>
      </header>
      ${m.ma ? `<p class="sm-ma">${m.ma}</p>` : ''}
      ${m.notes.map(note => `<p class="sm-note">${note}</p>`).join('')}
      <dl class="sm-lines">
        ${m.lines.map(line => `<div><dt>${line.label}</dt><dd>${line.text}</dd></div>`).join('')}
      </dl>
      <p class="sm-act"><strong>이달의 한 걸음</strong>${m.act}</p>
      <div class="sm-days">
        <strong>좋은 날</strong>
        <ul>${m.goodDays.map(d => `<li><b>${d.label}</b> ${d.why}</li>`).join('')}</ul>
        ${m.avoidDays.length > 0 ? `<strong>피할 날</strong><p><b>${m.avoidDays.join(', ')}</b> 일정이 바뀌기 쉬워요. 중요한 약속은 비켜 잡아요.</p>` : ''}
      </div>
      <details class="sm-evidence">
        <summary>사주 근거 보기</summary>
        <ul>${m.evidence.map(line => `<li>${line}</li>`).join('')}</ul>
      </details>
    </article>
  `;
}

export function renderTwelveMonthsSection(story: TwelveMonthsStory, selfIntro = ''): string {
  return `
    <section id="pr-almanac-2027" class="paid-almanac-2027-section sm-section">
      <header class="sm-intro">
        <h3>2027년, 열두 달 길 안내</h3>
        <p>사주의 한 해는 1월 1일이 아니라 2월 초에 시작해요. 그래서 달마다 실제 날짜를 적었어요.</p>
        <dl>
          <div><dt>가장 열리기 쉬운 때</dt><dd>${story.bestPeriod}</dd></div>
          <div><dt>마를 조심할 때</dt><dd>${story.carefulPeriod}</dd></div>
          <div><dt>마가 자주 하는 말</dt><dd>“${story.whisper}”</dd></div>
          <div><dt>이렇게 받아쳐요</dt><dd>“${story.answer}”</dd></div>
        </dl>
      </header>
      ${selfIntro}
      ${story.seasons
        .map(
          season => `
        <h4 class="sm-season">${season.name} <span>${season.from}부터</span></h4>
        <div class="sm-list">${season.months.map(renderMonthStoryCard).join('')}</div>`
        )
        .join('')}
    </section>
  `;
}
