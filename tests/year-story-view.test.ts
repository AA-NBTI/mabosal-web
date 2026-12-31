/** 신년운 화면이 실제 손님의 사주와 대운으로 채워지는지 지키는 테스트 */
import { beforeEach, describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { pickDecades } from '../src/frontend/modules/year-story/index.js';
import { createMemoryStorage, setStorageBackend } from '../src/frontend/modules/persistence/index.js';
import { appState, type AppStateData } from '../src/frontend/state/app-state.js';
import { buildDynamicMonthlyScores, extractReportContext } from '../src/frontend/components/tier-templates.js';
import { buildYear2027MonthDetails } from '../src/frontend/views/Year2027StoryEngine.js';
import { readYearStory, renderYearStoryView } from '../src/frontend/views/YearStoryView.js';

const engine = new MabosalSessionEngine();
function stateOf(userName: string, birthDate: string, birthTime: string | null, gender: 'male' | 'female'): AppStateData {
  const r = engine.createSession({ birthDate, birthTime, gender, region: '서울', depthMode: 'STANDARD' });
  if (!r.success || !r.data) throw new Error(birthDate);
  return { ...appState.getState(), userName, gender, calendarType: 'solar', sessionState: r.data };
}

beforeEach(() => setStorageBackend(createMemoryStorage()));

describe('신년운에 쓰는 대운', () => {
  const run = (scores: number[], firstYear = 2004) => pickDecades(
    scores.map((energyScore, i) => ({
      startYear: firstYear + i * 10, startAge: 30 + i * 10, branch: '오', energyScore,
      level: energyScore >= 30 ? '대길' : energyScore >= 15 ? '호운' : '평운',
    })), 2027);

  it('앞으로 올 대운이 지나온 것과 지금보다 모두 높을 때만 가장 좋은 열 해를 말한다', () => {
    expect(run([0, 0, 25, 50, 50])).toEqual({ decade: { branch: '오', startYear: 2024 }, bestDecade: { startYear: 2034 } });
    expect(run([50, 0, 25, 50]).bestDecade).toBeUndefined(); // 같은 높이가 이미 지나갔다
    expect(run([0, 0, 50, 25]).bestDecade).toBeUndefined(); // 지금이 가장 높다
    expect(run([-30, -30, -30, 0]).bestDecade).toBeUndefined(); // 덜 나쁠 뿐 좋은 대운이 아니다
    expect(run([0, 0, 0, 0, 0, 50]).bestDecade).toBeUndefined(); // 여든 살에 시작한다
  });

  it('첫 대운이 오기 전이면 대운을 말하지 않는다', () => {
    expect(run([50], 2030)).toEqual({});
  });
});

describe('신년운 화면', () => {
  it('스카이: 본보기와 같은 차례로 열리고, 대운은 엔진이 계산한 해로 말한다', () => {
    const story = readYearStory(stateOf('스카이', '1975-12-04', '23:40', 'male'))!;
    expect(story.chapters.map(c => c.title)).toEqual(['삼재', '귀문', '일간', '용신', '복삼재', '병정', '관성', '재물', '귀인', '인연', '대운', '개운']);
    expect(story.chapters.find(c => c.title === '대운')!.paragraphs.join()).toContain('스카이님의 계절은 2024년에 바뀌었습니다');
    // 지나온 열 해보다 높은 대운이 앞에 없으면 '가장 좋은 때는 아직'이라고 하지 않는다
    expect(story.chapters.flatMap(c => c.paragraphs).join()).not.toContain('가장 좋은 열 해는 아직');
  });

  it('좋은 날과 쉬어 갈 날은 유료 보고서의 길일과 같은 날이다', () => {
    for (const state of [stateOf('스카이', '1975-12-04', '23:40', 'male'), stateOf('나래', '1988-07-20', null, 'female')]) {
      const ctx = extractReportContext(state);
      const report = buildYear2027MonthDetails(state, ctx, buildDynamicMonthlyScores(state, 2027));
      const short = (days: Array<{ label: string }>) => days.map(d => d.label.replace(/^\d{4}년 /, ''));
      expect(readYearStory(state)!.calendar.map(m => [m.goodDays, m.restDays])).toEqual(report.map(m => [short(m.luckyDays), short(m.cautionDays)]));
    }
  });

  it('이름에 든 특수 문자를 그대로 글에 넣지 않는다', () => {
    const html = renderYearStoryView(stateOf('<img src=x onerror=alert(1)>', '1982-07-13', '19:30', 'female'));
    expect(html).not.toContain('<img src=x');
  });

  it('사주가 없으면 빈 화면이다', () => {
    expect(renderYearStoryView({ ...appState.getState(), sessionState: null, productOutputSet: null })).toBe('');
  });

  it('태어난 시간을 모르면 그렇게 적는다', () => {
    const html = renderYearStoryView(stateOf('나래', '1988-07-20', null, 'female'));
    expect(html).toContain('시간 미상');
    expect(html).not.toMatch(/여덟 글자를|undefined|NaN/);
  });
});

describe('신년운 상품 소개', () => {
  it('34,900원으로 팔고, 결과에 없는 그래프나 앞날 맞히기를 약속하지 않는다', async () => {
    const { INITIAL_STORE_PRODUCTS } = await import('../src/frontend/extensions/commerce-store/store-service.js');
    const { renderFortuneCategoryPage } = await import('../src/frontend/views/pages/FortuneCategoryPage.js');
    const product = INITIAL_STORE_PRODUCTS.find(p => p.id === 'prod-report-year2027');
    expect(product).toMatchObject({ price: 34900, status: 'active', reportTier: 'YEAR_2027' });
    expect(product?.originalPrice).toBe(65000);
    const text = [product?.title, product?.tagLine, product?.description, product?.detailsHtml, renderFortuneCategoryPage()].join(' ');
    expect(text).toContain('34,900원');
    const { renderStoreProductButton } = await import('../src/frontend/views/pages/CategoryCommon.js');
    expect(renderStoreProductButton({ productId: 'prod-report-year2027' })).toContain('구매하기');
    expect(renderStoreProductButton({ productId: 'prod-none' })).toContain('판매 종료');
    expect(text).not.toMatch(/그래프|차트|골든타임|수치화|액막이|상반기/);
  });
});
