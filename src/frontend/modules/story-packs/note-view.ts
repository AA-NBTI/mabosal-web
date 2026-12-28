/** 유료 보고서의 첫 화면: 쪽지를 펼치는 장면과 답 한 장 */

import { tellStory } from '../../../modules/story-engine/index.js';
import type { ReportMetaContext } from '../../components/tier-templates.js';
import type { AppStateData } from '../../state/app-state.js';
import { NOTE_PACK } from './note-pack.js';
import { readSajuMeaning } from './saju-meaning.js';
import { recallStoryConcern } from './story-choice.js';

export interface NoteJump {
  target: string;
  label: string;
}

/** 고른 고민에 맞는 본문 장 (유료 18장 기준) */
const CONCERN_CHAPTER: Record<string, NoteJump> = {
  work: { target: 'nsec-4', label: '일 풀이 먼저 보기' },
  money: { target: 'nsec-5', label: '돈 풀이 먼저 보기' },
  people: { target: 'nsec-7', label: '사람 풀이 먼저 보기' },
};

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderPaidNote(params: {
  state: AppStateData;
  ctx: ReportMetaContext;
  userName: string;
  birthSummary: string;
  /** 같은 화면에 본문 전체가 있을 때만 바로가기를 보여 준다 */
  hasJumps: boolean;
}): string {
  const { state, ctx, userName, birthSummary, hasJumps } = params;
  const concern = recallStoryConcern(state.sessionState);
  const note = tellStory(NOTE_PACK, readSajuMeaning(state, ctx), concern ?? 'all');
  const opening = concern ? note.continued : note.first;
  const jumps: NoteJump[] = [
    { target: 'pr-almanac-2027', label: '열두 달 길 보기' },
    ...(concern && CONCERN_CHAPTER[concern] ? [CONCERN_CHAPTER[concern]] : []),
  ];

  return `
    <section class="pn-note" id="paid-note">
      <p class="ds-narration">${opening.scene}</p>
      <div class="pn-letter">
        <h2>${escapeHtml(userName)}님께</h2>
        ${opening.lines.map(line => `<p>${line}</p>`).join('')}
        <p class="pn-sign">마보살</p>
      </div>

      <div class="pn-answer">
        <p class="pn-question">${note.question}</p>
        <p class="pn-period">${note.goodPeriod}</p>
        <p class="pn-text">이때가 제일 풀리기 쉬워요. ${note.goodText}</p>

        <dl>
          <div>
            <dt>그 안에 좋은 날</dt>
            <dd><ul>${note.goodDays.map(d => `<li><b>${d.label}</b> ${d.why}</li>`).join('')}</ul></dd>
          </div>
          ${note.avoidDays.length > 0 ? `<div><dt>그 안에 피할 날</dt><dd><b>${note.avoidDays.join(', ')}</b></dd></div>` : ''}
          <div class="pn-action">
            <dt>지금 할 일 하나</dt>
            <dd><b>${note.action[0]}</b> ${note.action[1]}</dd>
          </div>
          <div><dt>왜 막혔나</dt><dd>${note.why}</dd></div>
          <div><dt>내가 가진 힘</dt><dd>${note.strength}</dd></div>
          <div><dt>조심할 때</dt><dd><b>${note.carefulPeriod}</b> ${note.carefulText}</dd></div>
        </dl>
      </div>

      ${
        hasJumps
          ? `<div class="pn-jumps no-print">${jumps
              .map(j => `<button type="button" class="pn-jump" data-y27-scroll="${j.target}">${j.label}</button>`)
              .join('')}</div>`
          : ''
      }
      <p class="pn-bridge">급하면 여기까지만 봐도 돼요. 아래부터는 왜 그런지 하나씩 풀어 둔 자세한 풀이예요. 사주 말이 조금 나와요.</p>
      <p class="pn-birth">${escapeHtml(birthSummary)}</p>
    </section>
  `;
}
