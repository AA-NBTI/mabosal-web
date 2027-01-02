/**
 * 핵심 하나와 넷째 기준의 희신·기신 잠금 (docs/saju-standard.md 3장)
 * 여기서 실패하면 기준서와 다른 풀이가 나가거나, 전에 산 글이 달라진다는 뜻이다.
 */
import { describe, expect, it } from 'vitest';
import { readDaewoonRecords } from '../src/frontend/components/tier-templates.js';
import { buildLifeStory } from '../src/frontend/modules/life-story/index.js';
import { coreLine } from '../src/modules/year-signs/core-line.js';
import { buildYearStory, pickDecades } from '../src/frontend/modules/year-story/index.js';
import type { AppStateData } from '../src/frontend/state/app-state.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { CURRENT_SAJU_STANDARD, type SajuStandard } from '../src/modules/saju-core/saju-standard.js';
import { resolveYongshinFromFact } from '../src/modules/saju-core/yongshin-resolver.js';
import { readCore, readCoreTurn, readYearSigns, type YearSignsFact } from '../src/modules/year-signs/index.js';

const engine = new MabosalSessionEngine();
function read(birthDate: string, birthTime: string | null, gender: 'male' | 'female', sajuStandard: SajuStandard = CURRENT_SAJU_STANDARD) {
  const session = engine.createSession({ birthDate, birthTime, gender, region: '서울', depthMode: 'STANDARD', sajuStandard } as Parameters<MabosalSessionEngine['createSession']>[0]).data!;
  const fact = session.fact as unknown as YearSignsFact;
  const state = { sessionState: session, birthDate, birthTime, gender, calendarType: 'solar', userName: '나래' } as unknown as AppStateData;
  const records = readDaewoonRecords(state, birthDate);
  const input = { birthYear: Number(birthDate.slice(0, 4)), ...pickDecades(records, 2027) };
  return {
    fact, core: readCore(fact, readYearSigns(fact, 2027).powers[0]),
    life: () => buildLifeStory(fact, '나래', { ...input, records, year: 2027 }),
    year: () => buildYearStory(fact, '나래', input),
  };
}
const PEOPLE = Array.from({ length: 160 }, (_, i) => [
  new Date(Date.UTC(1950, 2, 3) + i * 137.3 * 864e5).toISOString().slice(0, 10), i % 8 ? `${String((i * 5) % 24).padStart(2, '0')}:20` : null, i % 2 ? 'male' : 'female',
] as [string, string | null, 'male' | 'female']);

describe('핵심 하나', () => {
  it('스카이: 배우는 힘이 막고, 꺼내 보이는 일이 푼다. 대운도 그 둘로 읽는다', () => {
    const { core } = read('1975-12-04', '23:40', 'male');
    expect(core).toEqual({ over: 'learn', key: 'nurture', overElement: '수', keyElement: '화' });
    expect(readCoreTurn(core!, '임', '오')).toBe('key');
    expect(readCoreTurn(core!, '계', '미')).toBe('over');
    expect(readCoreTurn(core!, '경', '진')).toBe('plain');
  });

  it('막는 힘과 푸는 힘은 늘 다르고, 총운과 신년운이 같은 한 줄로 돌아온다', () => {
    for (const person of PEOPLE) {
      const { core, life, year } = read(...person);
      expect(core!.over, person[0]).not.toBe(core!.key);
      const line = coreLine(core!);
      expect(line, person[0]).toMatch(/풀립니다\.$/);
      const story = life();
      expect(story.chapters[2].paragraphs.join(' ')).toContain(line);
      expect(story.chapters[3].paragraphs.at(-1)).toContain(line);
      expect(year().chapters.flatMap(c => c.paragraphs).join(' ')).toContain(line);
    }
  });

  it('한 사람의 열 해들에서 남는 것을 같은 말로 되풀이하지 않는다', () => {
    const again = PEOPLE.filter(person => {
      const left = read(...person).life().decades.map(d => d.steps[2].text);
      return new Set(left).size < left.length - 1;
    });
    expect(again).toEqual([]);
  });

  it('열 해에 충이 있으면 다른 것보다 충을 먼저 말한다', () => {
    for (const person of PEOPLE) {
      for (const d of read(...person).life().decades) {
        const clash = d.ledger.some(row => row.present && /(^|[^간])충/.test(`${row.name} ${row.value}`.replace(/천간충/g, '')));
        if (clash) expect(d.steps[0].text, `${person[0]} ${d.ganji}`).toMatch(/글자와 충을/);
      }
    }
  });

  it('전에 산 글에는 핵심이 없다', () => {
    for (const standard of [1, 2, 3] as const) {
      const old = read('1975-12-04', '23:40', 'male', standard);
      expect(old.core).toBeNull();
      expect(JSON.stringify([old.life().chapters, old.year().chapters])).not.toContain('풀립니다.**');
    }
  });
});

describe('넷째 기준의 희신과 기신', () => {
  it('희신은 반가운 기운이고 기신은 반갑지 않은 기운이다. 용신은 그대로다', () => {
    for (const [date, time, gender] of PEOPLE) {
      const now = resolveYongshinFromFact(read(date, time, gender).fact);
      const before = resolveYongshinFromFact(read(date, time, gender, 3).fact);
      expect(now.yongshin, date).toBe(before.yongshin);
      expect(now.worth![now.heeshin], date).toBeGreaterThan(0);
      expect(now.worth![now.gishin], date).toBeLessThanOrEqual(0);
      expect(new Set([now.yongshin, now.heeshin, now.gishin]).size, date).toBe(3);
    }
  });
});
