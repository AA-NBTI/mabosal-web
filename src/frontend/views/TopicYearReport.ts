/**
 * 직장·재물·연애 단품 본문
 * 순서: 내 사주 → 2027년에 들어오는 기운 → 그래서 생기는 일 → 좋은 때와 할 일
 * 모든 시기는 그 사람의 달 점수에서 나온다. 누구에게나 같은 시기나 확률을 적지 않는다.
 */

import { TenGodsEngine } from '../../modules/saju-core/ten-gods.js';
import type { HeavenlyStem } from '../../core/types.js';
import { renderMiniSajuPillarsCard, renderEmptySajuGuideView } from '../components/common-components.js';
import { YEAR_OUTLOOK_TEXT, buildDynamicMonthlyScores, extractReportContext, renderReportTocBox } from '../components/tier-templates.js';
import type { MonthStory } from '../modules/story-packs/months-pack.js';
import { buildTwelveMonthsStory } from '../modules/story-packs/months-view.js';
import { buildYearGuide, type YearGuide } from '../modules/year-2027/year-guide.js';
import type { AppStateData } from '../state/app-state.js';
import { buildYear2027MonthDetails } from './Year2027StoryEngine.js';

export type ReportTopic = 'career' | 'wealth' | 'love';

const TOPICS: Record<ReportTopic, {
  badge: string;
  title: string;
  guideKey: 'careerDeep' | 'wealthDeep' | 'loveDeep';
  /** 열두 달 이야기에서 읽을 줄 */
  lineLabel: string;
  happensTitle: string;
  moveLabel: string;
  waitLabel: string;
  notice: string;
}> = {
  career: {
    badge: '직장운세',
    title: '직장·이직, 머무를 때와 움직일 때',
    guideKey: 'careerDeep',
    lineLabel: '일',
    happensTitle: '그래서 일에서 생기기 쉬운 일',
    moveLabel: '움직여 보기 좋은 때',
    waitLabel: '자리를 지킬 때',
    notice: '사주는 때를 고르는 데 참고하는 자료입니다. 옮길 회사의 조건과 생활비는 따로 꼭 확인하십시오.',
  },
  wealth: {
    badge: '재물운세',
    title: '돈이 들어오는 때와 지킬 때',
    guideKey: 'wealthDeep',
    lineLabel: '돈',
    happensTitle: '그래서 돈에서 생기기 쉬운 일',
    moveLabel: '벌이에 힘을 실을 때',
    waitLabel: '지출을 줄이고 지킬 때',
    notice: '이 풀이는 투자 권유가 아닙니다. 주식, 부동산, 코인을 사고파는 때를 정하는 근거로 쓰지 마십시오.',
  },
  love: {
    badge: '연애·재회운세',
    title: '다가가기 좋은 때와 쉬어 갈 때',
    guideKey: 'loveDeep',
    lineLabel: '사람',
    happensTitle: '그래서 관계에서 생기기 쉬운 일',
    moveLabel: '먼저 다가가기 좋은 때',
    waitLabel: '한 걸음 쉬어 갈 때',
    notice: '상대의 마음이나 연락이 올지는 내 사주만으로 알 수 없습니다. 여기 적은 때는 내가 움직이기 편한 때입니다.',
  },
};

const box = (id: string, title: string, body: string): string => `
  <section id="${id}" class="result-section-box ty-box">
    <h3>${title}</h3>
    ${body}
  </section>`;

function renderMonthRow(m: MonthStory, lineLabel: string): string {
  return `<li class="is-${m.flow}"><b>${m.periodText}</b><span>${m.flowLabel}</span><p>${monthLine(m, lineLabel)}</p></li>`;
}

function readTopicYear(state: AppStateData, topic: ReportTopic) {
  const meta = TOPICS[topic];
  const pillars = state.sessionState?.fact?.four_pillars;
  if (!pillars) return null;

  const ctx = extractReportContext(state);
  const guide: YearGuide = buildYearGuide(new TenGodsEngine().getTenGodForStem(pillars.day.stem as HeavenlyStem, '정'), ctx);
  const outlook = YEAR_OUTLOOK_TEXT[ctx.outlook2027];
  const story = buildTwelveMonthsStory(state, ctx, buildYear2027MonthDetails(state, ctx, buildDynamicMonthlyScores(state, 2027)));
  const months = story.seasons.flatMap(season => season.months);
  return {
    meta, pillars, ctx, guide, outlook, months,
    best: months.find(m => m.flow === 'best'),
    careful: months.find(m => m.flow === 'careful'),
    periodsOf: (flows: MonthStory['flow'][]): string[] => months.filter(m => flows.includes(m.flow)).map(m => m.periodText),
  };
}

const monthLine = (m: MonthStory, lineLabel: string): string => m.lines.find(l => l.label === lineLabel)?.text ?? m.headline;

/** 받아 두는 글 */
export function getTopicYearMarkdown(state: AppStateData, topic: ReportTopic): string {
  const read = readTopicYear(state, topic);
  if (!read) return '';
  const { meta, guide, outlook, months, best, careful, periodsOf } = read;
  return [
    `## ${meta.title}`, guide.yearHeadline,
    `## 2027년은 ${outlook.badge}`, guide.overviewDeep,
    `## ${meta.happensTitle}`, guide[meta.guideKey],
    '## 좋은 때와 할 일',
    `### ${meta.moveLabel}`, periodsOf(['best', 'push']).map(p => `- ${p}`).join('\n'),
    `### ${meta.waitLabel}`, periodsOf(['careful', 'slow']).map(p => `- ${p}`).join('\n'),
    ...(best ? [`그중 가장 수월한 때는 ${best.periodText}입니다. 좋은 날: ${best.goodDays.map(d => d.label).join(', ')}`] : []),
    ...(careful ? [`가장 조심할 때는 ${careful.periodText}입니다.${careful.avoidDays.length > 0 ? ` 피할 날: ${careful.avoidDays.join(', ')}` : ''}`] : []),
    '## 열두 달 흐름',
    months.map(m => `- ${m.periodText} (${m.flowLabel}) ${monthLine(m, meta.lineLabel)}`).join('\n'),
    meta.notice,
  ].join('\n\n').replace(/<[^>]+>/g, '');
}

export function renderTopicYearReport(state: AppStateData, topic: ReportTopic, footer: string): string {
  const read = readTopicYear(state, topic);
  if (!read) return renderEmptySajuGuideView(TOPICS[topic].title);
  const { meta, pillars, ctx, guide, outlook, months, best, careful } = read;
  const periodsOf = (flows: MonthStory['flow'][]): string => read.periodsOf(flows).map(p => `<li>${p}</li>`).join('');

  return `
  <div class="result-view-container single-product-view ty-report">
    <header class="ty-head">
      <span class="card-badge gold-badge">2027년 ${meta.badge}</span>
      <h1>${meta.title}</h1>
      <p>${guide.yearHeadline}</p>
    </header>

    ${renderReportTocBox([
      { no: 1, title: '내 사주', targetId: 'ty-saju' },
      { no: 2, title: '2027년에 들어오는 기운', targetId: 'ty-year' },
      { no: 3, title: meta.happensTitle, targetId: 'ty-happens' },
      { no: 4, title: '좋은 때와 할 일', targetId: 'ty-when' },
      { no: 5, title: '열두 달 흐름', targetId: 'ty-months' },
    ], `${meta.badge} 목차`)}

    <div id="ty-saju" class="ty-anchor">
      ${renderMiniSajuPillarsCard({
        year: pillars.year, month: pillars.month, day: pillars.day, hour: pillars.hour,
        dayMasterDesc: `${ctx.shingangStatus} · 용신 ${ctx.yongshin.split('/')[0].trim()} · 가장 많은 기운 ${ctx.dominantElement}`,
      })}
    </div>

    ${box('ty-year', `2027년은 ${outlook.badge}`, `<p>${guide.overviewDeep}</p>`)}
    ${box('ty-happens', meta.happensTitle, `<p>${guide[meta.guideKey]}</p>`)}
    ${box('ty-when', '좋은 때와 할 일', `
      <div class="ty-pair">
        <div class="is-move"><h4>${meta.moveLabel}</h4><ul>${periodsOf(['best', 'push'])}</ul></div>
        <div class="is-wait"><h4>${meta.waitLabel}</h4><ul>${periodsOf(['careful', 'slow'])}</ul></div>
      </div>
      ${best ? `<p><strong>그중 가장 수월한 때는 ${best.periodText}입니다.</strong> 좋은 날: ${best.goodDays.map(d => d.label).join(', ')}</p>` : ''}
      ${careful ? `<p><strong>가장 조심할 때는 ${careful.periodText}입니다.</strong>${careful.avoidDays.length > 0 ? ` 피할 날: ${careful.avoidDays.join(', ')}` : ''}</p>` : ''}
    `)}
    ${box('ty-months', '열두 달 흐름', `<ol class="ty-months">${months.map(m => renderMonthRow(m, meta.lineLabel)).join('')}</ol>`)}

    <p class="ty-notice">${meta.notice}</p>
    ${footer}
  </div>`;
}
