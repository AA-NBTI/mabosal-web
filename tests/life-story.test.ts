import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { buildLifeStory, type LifeStory } from '../src/frontend/modules/life-story/index.js';
import { readDaewoonRecords } from '../src/frontend/components/tier-templates.js';
import { pickDecades } from '../src/frontend/modules/year-story/index.js';
import { buildMainStory } from '../src/frontend/modules/main-story/index.js';
import type { AppStateData } from '../src/frontend/state/app-state.js';
import type { YearSignsFact } from '../src/modules/year-signs/index.js';

const engine = new MabosalSessionEngine();
function read(name: string, birthDate: string, birthTime: string | null, gender: 'male' | 'female') {
  const session = engine.createSession({ birthDate, birthTime, gender, region: '서울', depthMode: 'STANDARD' }).data!;
  const state = { sessionState: session, birthDate, birthTime, gender, calendarType: 'solar', userName: name } as unknown as AppStateData;
  const records = readDaewoonRecords(state, birthDate);
  const fact = session.fact as unknown as YearSignsFact;
  const input = { birthYear: Number(birthDate.slice(0, 4)), ...pickDecades(records, 2027) };
  return { life: buildLifeStory(fact, name, { ...input, records, year: 2027 }), free: buildMainStory(fact, name, input) };
}
const textOf = (s: LifeStory): string => [
  ...s.chapters.flatMap(c => [`## ${c.title}(${c.hanja}) ${c.about}`, ...c.paragraphs]),
  ...s.extras.flatMap(e => [`## ${e.title}`, ...e.paragraphs]),
  '## 열 해', ...s.decades.map(d => `${d.years} ${d.ages} ${d.tag ?? ''} ${d.text}`), s.hourNote ?? '',
].join('\n\n');

describe('평생 총운', () => {
  it('스카이의 네 장은 제 사주에서 나온다', () => {
    const { life } = read('스카이', '1975-12-04', '23:40', 'male');
    expect(life.chapters.map(c => c.title)).toEqual(['낙락장송', '호사다마', '절차탁마', '대기만성']);
    const text = textOf(life);
    expect(life.question).toBe('겨울에 큰 나무가 잘 자랄 수 있을까요?');
    expect(life.chapters[0].paragraphs[0]).toContain(life.question);
    expect(life.chapters[3].paragraphs.join(' ')).toContain(life.question);
    // 원장은 있는 것과 없는 것을 함께 적는다
    const rows = life.ledger.flatMap(s => s.rows);
    expect(rows.find(r => r.name === '귀문관살' || r.name === '귀문')).toBeDefined();
    expect(rows.some(r => !r.present && r.value === '없음')).toBe(true);
    expect(life.decades.every(d => d.steps.length === 3 && d.ledger.length > 4)).toBe(true);
    const doc = readFileSync('docs/stories/chongun-sky.md', 'utf8').replace(/\r\n/g, '\n');
    [...life.chapters, ...life.extras].forEach(c => c.paragraphs.forEach(p => expect(doc).toContain(p)));
    expect(text).toContain('태어난 해의 토끼(卯)와 태어난 날의 원숭이(申)');
    expect(text).toContain('2034년');
    expect(life.decades.find(d => d.tag === '지금')?.years).toContain('2024');
  });

  it('여러 사주에서 빈칸이 없고, 무료 글과 같은 벽을 말하며, 한 해의 일과 겁주는 말이 없다', () => {
    const titles = new Set<string>();
    for (let i = 0; i < 240; i++) {
      const date = new Date(Date.UTC(1948, 0, 1) + i * 91.7 * 864e5).toISOString().slice(0, 10);
      const { life, free } = read('나래', date, i % 6 ? `${String((i * 5) % 24).padStart(2, '0')}:20` : null, i % 2 ? 'male' : 'female');
      const text = textOf(life);
      expect((text + JSON.stringify([life.ledger, life.decades])).match(/undefined|NaN/), date).toBeNull();
      expect(text.match(/undefined|NaN|\{[A-Z]+\}|상위 ?\d|건강|병에|죽음|사망|새해|올해|2027년의/), date).toBeNull();
      expect(text.length, date).toBeGreaterThan(3500);
      const wall = /\*\*([^*]+ 것)\*\*입니다/.exec(free.cuts[1].paragraphs.join(' '))![1];
      expect(text, date).toContain(wall);
      const sal = /\*\*([가-힣]+살)\*\*/.exec(free.cuts[2].paragraphs.join(' '))?.[1];
      if (sal) expect(life.chapters[1].paragraphs.join(' '), date).toContain(`**${sal}**`);
      life.chapters.forEach(c => titles.add(c.title));
    }
    expect(titles.size).toBe(20); // 열 글자 + 다섯 힘 + 호사다마 + 큰 운 넷
  });
});
