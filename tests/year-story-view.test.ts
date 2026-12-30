/** 신년운 화면이 실제 손님의 사주와 대운으로 채워지는지 지키는 테스트 */
import { beforeEach, describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { pickDecades } from '../src/frontend/modules/year-story/index.js';
import { createMemoryStorage, setStorageBackend } from '../src/frontend/modules/persistence/index.js';
import { appState, type AppStateData } from '../src/frontend/state/app-state.js';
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
    expect(story.chapters.map(c => c.title)).toEqual(['삼재', '귀문', '일간', '용신', '복삼재', '병정', '재물', '귀인', '대운', '개운']);
    expect(story.chapters[8].paragraphs.join()).toContain('2024년에 시작한 여름을 지나고 있고, 2034년부터는');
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
