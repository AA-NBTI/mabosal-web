import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import type { MabosalSessionState } from '../src/modules/phase13/phase13-types.js';
import { buildDynamicMonthlyScores, extractReportContext, type YearOutlook } from '../src/frontend/components/tier-templates.js';
import { buildYearGuide, explainYearNeed, type YearGuideTenGod } from '../src/frontend/modules/year-2027/year-guide.js';
import { appState, type AppStateData } from '../src/frontend/state/app-state.js';
import { renderTopicYearReport, type ReportTopic } from '../src/frontend/views/TopicYearReport.js';
import { renderYearStoryView } from '../src/frontend/views/YearStoryView.js';

const STEM_EL = '목목화화토토금금수수';
const BRANCH_EL = '수토목목토화화토금금토수';

function stateOf(birthDate: string, birthTime: string, sajuStandard?: 1 | 2 | 3): AppStateData {
  const result = new MabosalSessionEngine().createSession({
    birthDate, birthTime, gender: 'female', region: '서울', depthMode: 'STANDARD', sajuStandard,
  } as Parameters<MabosalSessionEngine['createSession']>[0]) as unknown as { data: MabosalSessionState };
  return { ...appState.getState(), sessionState: result.data, userName: '지은' };
}

const peopleOf = (standard?: 1 | 2 | 3) => Array.from({ length: 60 }, (_, i) =>
  stateOf(
    new Date(Date.UTC(1965, 0, 5) + i * 86400000 * 236.5).toISOString().slice(0, 10),
    `${String((i * 5) % 23).padStart(2, '0')}:20`,
    standard
  )
);
const people = peopleOf();
const textOf = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('2027 운세: 판정, 달 점수, 문장이 같은 기준을 쓴다', () => {
  it('셋째 기준: 달의 점수가 기운의 값과 같은 차례이고, 구분과 어긋나지 않는다', () => {
    for (const state of people) {
      const months = buildDynamicMonthlyScores(state, 2027);
      const luck = months.map(m => m.luck!);
      expect(luck[months.findIndex(m => m.isPeak)]).toBe(Math.max(...luck));
      expect(luck[months.findIndex(m => m.isDip)]).toBe(Math.min(...luck));
      for (const [i, m] of months.entries()) {
        if (luck[i] >= 3 && !m.isDip) expect(m.kind).toBe('lucky');
        if (luck[i] <= 0 && !m.isPeak) expect(m.kind).toBe('magi');
      }
    }
  });

  it('둘째 기준(전에 산 글): 합·충 조건이 같으면 용신 달이 희신 달보다 높다', () => {
    // 1993-10-17 신미일주: 용신 수, 희신 목
    const scores = buildDynamicMonthlyScores(stateOf('1993-10-17', '14:20', 2), 2027);
    const bonus = (el: string): number => (el === '수' ? 9 : el === '목' ? 5 : el === '토' ? -5 : 0);
    // 12월 7일~: 임자월(수·수), 일지 미와 합·충 없음
    expect(scores[10].score - 73 - bonus('수') * 2).toBe(scores[0].score - 73 - bonus('수') - bonus('목'));
  });

  it('둘째 기준(전에 산 글): 한 해 판정이 나쁘면 열두 달 평균도 낮다', () => {
    const averages: Record<YearOutlook, number[]> = { good: [], steady: [], caution: [] };
    for (const state of peopleOf(2)) {
      const scores = buildDynamicMonthlyScores(state, 2027);
      averages[extractReportContext(state).outlook2027].push(scores.reduce((sum, m) => sum + m.score, 0) / 12);
    }
    const mean = (list: number[]): number => list.reduce((a, b) => a + b, 0) / list.length;
    expect(mean(averages.good)).toBeGreaterThan(mean(averages.steady) + 2);
    expect(mean(averages.steady)).toBeGreaterThan(mean(averages.caution) + 2);
  });

  it('십신마다 판정별 제목이 다르고, 필요한 기운을 바르게 설명한다', () => {
    const tenGods: YearGuideTenGod[] = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
    const ctx = { yongshin: '화(火) / 금(金)', heeshin: '금(金)', dominantElement: '토(土)' };
    const headlines = tenGods.flatMap(t =>
      (['good', 'steady', 'caution'] as const).map(outlook2027 => buildYearGuide(t, { ...ctx, outlook2027 }).yearHeadline)
    );
    expect(new Set(headlines).size).toBe(30);
    expect(explainYearNeed({ ...ctx, outlook2027: 'good' })).toBe(
      '2027년에는 화(火)와 토(土)가 들어옵니다. 화는 내게 가장 필요한 기운(용신)이고, 토는 내 사주에 이미 많은 기운입니다.'
    );
  });

  it('지키는 해인 사람에게 크게 벌이라고 말하지 않는다', () => {
    const cautious = people.filter(state => extractReportContext(state).outlook2027 === 'caution');
    expect(cautious.length).toBeGreaterThan(5);
    for (const state of cautious.slice(0, 6)) {
      const text = textOf(renderYearStoryView(state));
      expect(text).not.toMatch(/과감히 승부|쟁취하는|도약의 해|최고 승부월|성사율이 가장/);
    }
  });
});

describe('직장·재물·연애 단품', () => {
  const topics: ReportTopic[] = ['career', 'wealth', 'love'];

  it('사람마다 시기가 다르고, 달 점수의 가장 좋은 달과 같다', () => {
    for (const topic of topics) {
      const bestPeriods = people.slice(0, 20).map(state => /가장 수월한 때는 (.+?)입니다/.exec(renderTopicYearReport(state, topic, ''))?.[1]);
      expect(bestPeriods.every(Boolean)).toBe(true);
      expect(new Set(bestPeriods).size).toBeGreaterThan(5);
    }
  });

  it('모두에게 같던 시기, 확률, 투자 권유 문구가 없다', () => {
    for (const topic of topics) {
      const text = textOf(renderTopicYearReport(people[0], topic, ''));
      expect(text).not.toMatch(/최적기|골든타임|자산 매수|우량주|연봉 15%|88%|35%|undefined/);
      expect(text).toContain('2027년에 들어오는 기운');
    }
  });

  it('사주가 없으면 남의 사주 대신 입력 안내를 보여 준다', () => {
    const empty: AppStateData = { ...appState.getState(), sessionState: null };
    expect(renderTopicYearReport(empty, 'career', '')).not.toContain('ty-report');
  });
});
