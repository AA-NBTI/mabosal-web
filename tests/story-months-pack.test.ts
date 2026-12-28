import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { findStoryProblems, tellStory } from '../src/modules/story-engine/index.js';
import { STORY_CONCERNS } from '../src/frontend/modules/story-packs/ma-world.js';
import { buildDoorStory } from '../src/frontend/modules/story-packs/door-pack.js';
import { MONTHS_PACK } from '../src/frontend/modules/story-packs/months-pack.js';
import { renderTwelveMonthsSection } from '../src/frontend/modules/story-packs/months-view.js';
import { readSajuMeaning } from '../src/frontend/modules/story-packs/saju-meaning.js';
import { appState } from '../src/frontend/state/app-state.js';

function sessionOf(birthDate: string, birthTime: string | null) {
  const res = new MabosalSessionEngine().createSession({ birthDate, birthTime, gender: 'female', region: '서울', depthMode: 'STANDARD' });
  if (!res.data) throw new Error(`세션 생성 실패: ${birthDate}`);
  return res.data;
}
const meaningOf = (session: ReturnType<typeof sessionOf>) =>
  readSajuMeaning({ ...appState.getState(), sessionState: session, productOutputSet: null });

describe('유료 열두 달 팩', () => {
  it('무료 이야기와 같은 마, 같은 좋은 때, 같은 조심할 때를 말한다', () => {
    for (const [date, time] of [['1993-10-17', '14:20'], ['1995-12-03', '22:20'], ['1990-05-14', '12:20'], ['1984-02-20', null]] as const) {
      const session = sessionOf(date, time);
      for (const { id } of STORY_CONCERNS) {
        const free = buildDoorStory(session, id);
        const paid = tellStory(MONTHS_PACK, meaningOf(session), id);
        expect([paid.whisper, paid.bestPeriod, paid.carefulPeriod]).toEqual([free.whisper, free.goodPeriod, free.carefulPeriod]);
        const best = paid.seasons.flatMap(s => s.months).find(m => m.flow === 'best');
        expect([best?.goodDays.length, best?.avoidDays.length]).toEqual([free.goodDays, free.avoidDays]);
      }
    }
  });

  it('고른 고민을 맨 앞에 보여 준다', () => {
    const meaning = meaningOf(sessionOf('1993-10-17', '14:20'));
    const first = (id: 'work' | 'money' | 'people') => tellStory(MONTHS_PACK, meaning, id).seasons[0].months[0].lines[0].label;
    expect([first('work'), first('money'), first('people')]).toEqual(['일', '돈', '사람']);
  });

  it('여러 사주에서 열두 달이 모두 채워지고, 본문에 전문 용어와 단정하는 말이 없다', () => {
    for (let i = 0; i < 80; i++) {
      const date = new Date(Date.UTC(1965, 3, 2) + i * 86400000 * 171.7).toISOString().slice(0, 10);
      const story = tellStory(MONTHS_PACK, meaningOf(sessionOf(date, i % 5 ? `${String((i * 5) % 23).padStart(2, '0')}:20` : null)), STORY_CONCERNS[i % 4].id);
      const months = story.seasons.flatMap(s => s.months);
      expect(months).toHaveLength(12);
      expect(months.filter(m => m.flow === 'best')).toHaveLength(1);
      expect(months.filter(m => m.flow === 'careful')).toHaveLength(1);
      expect(findStoryProblems(story)).toEqual([]);
      for (const m of months) expect(m.goodDays.some(d => d.why.startsWith('무난'))).toBe(false);
    }
  });

  it('전문 용어는 접어 둔 사주 근거 안에만 있다', () => {
    const html = renderTwelveMonthsSection(tellStory(MONTHS_PACK, meaningOf(sessionOf('1993-10-17', '14:20')), 'work'));
    expect(html.match(/<details/g)).toHaveLength(12);
    const visible = html.replace(/<details[\s\S]*?<\/details>/g, '').replace(/<[^>]+>/g, ' ');
    expect(findStoryProblems(visible)).toEqual([]);
    expect(html).toContain('천간');
  });
});
