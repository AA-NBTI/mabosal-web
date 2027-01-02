import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { GWIMUN_PAIRS } from '../src/modules/relationship/branch-harm-destruction.js';
import { readGwimunFacts } from '../src/frontend/modules/sal-story/gwimun-facts.js';
import { buildGwimunStory, toMarkdown } from '../src/frontend/modules/sal-story/gwimun-story.js';

const YEAR = { year: 2027, stem: '정', branch: '미' } as const;
const factOf = (birthDate: string, birthTime: string | null) =>
  new MabosalSessionEngine().createSession({
    birthDate, birthTime, gender: 'male', region: '서울', depthMode: 'STANDARD',
  } as Parameters<MabosalSessionEngine['createSession']>[0]).data!.fact;

const people = Array.from({ length: 600 }, (_, i) => {
  const date = new Date(Date.UTC(1955, 1, 9) + i * 86400000 * 30.7).toISOString().slice(0, 10);
  return factOf(date, i % 4 === 0 ? null : `${String((i * 7) % 23).padStart(2, '0')}:20`);
});

describe('귀문관살 이야기 엔진', () => {
  it('스카이: 본보기 글과 한 글자도 다르지 않다', () => {
    const doc = readFileSync('docs/stories/gwimun-2027-sky.md', 'utf-8').replace(/\r\n/g, '\n');
    expect(toMarkdown(buildGwimunStory(factOf('1975-12-04', '23:40'), '스카이')!)).toBe(doc);
  });

  it('다섯째 기준까지 산 글은 산 날의 글 그대로 열린다', () => {
    const before = readFileSync('tests/locked/gwimun-2027-sky-before-6.txt', 'utf-8').replace(/\r\n/g, '\n');
    for (const saju_standard of [1, 2, 3, 4, 5] as const) {
      expect(toMarkdown(buildGwimunStory({ ...factOf('1975-12-04', '23:40'), saju_standard } as never, '스카이')!)).toBe(before);
    }
  });

  it('문이 난 두 자리를 그 사람의 자리로 말한다', () => {
    const between = { 'year-day': '집안과 나 사이', 'year-month': '집안과 일터 사이', 'month-day': '일터와 나 사이' };
    const seen = new Set<string>();
    for (const fact of people) {
      const f = readGwimunFacts(fact, YEAR);
      if (!f) continue;
      const key = (['year', 'month', 'day'] as const).filter(p => f.pair.some(x => x.position === p)).join('-') as keyof typeof between;
      seen.add(key);
      expect(buildGwimunStory(fact, '손님')!.chapters[1].paragraphs.join()).toContain(between[key]);
    }
    expect(seen.size).toBe(3);
  });

  it('해, 달, 날에 귀문관 짝이 있을 때만 나온다. 태어난 시간에서만 생기면 내지 않는다', () => {
    let made = 0;
    for (const fact of people) {
      const { year, month, day } = fact.four_pillars;
      const own = [year.branch, month.branch, day.branch];
      const expected = GWIMUN_PAIRS.some(([a, b]) => own.includes(a) && own.includes(b));
      const story = buildGwimunStory(fact, '손님');
      expect(story !== null).toBe(expected);
      if (story) made += 1;
    }
    expect(made).toBeGreaterThan(100);
  });

  it('글자, 자리, 때가 그 사람의 사주와 맞는다', () => {
    for (const fact of people) {
      const f = readGwimunFacts(fact, YEAR);
      if (!f) continue;
      const p = fact.four_pillars;
      for (const side of f.pair) expect(p[side.position].branch).toBe(side.branch);
      for (const d of f.doors) {
        expect(p[d.position].branch).toBe(d.meets);
        expect(GWIMUN_PAIRS.some(x => x.includes(d.branch) && x.includes(d.meets))).toBe(true);
      }
      expect(f.doors[0].index).toBeLessThan(f.doors[1].index);
    }
  });

  it('여러 사주에서 문장이 깨지지 않고, 맡기는 물음은 맨 끝에 하나다', () => {
    for (const fact of people) {
      const story = buildGwimunStory(fact, '손님');
      if (!story) continue;
      const text = toMarkdown(story);
      expect(text).not.toMatch(/undefined|null|NaN|스카이/);
      expect(text).not.toMatch(/용신|희신|기신|신강|신약|일간|십신/);
      expect(text).not.toMatch(/ {2}|\.\.|, \./);
      expect(text).not.toMatch(/(나무|쇠)(이었|은|을|과)|(불|흙|물)(였|는 |를|와 )/);
      expect(story.chapters.map(c => c.title).join('')).toBe('장문살마해법지미');
      expect(text.match(/어떨까요\?/g)).toHaveLength(1);
      expect(story.chapters[7].paragraphs.at(-1)).toContain('어떨까요?');
      if (!fact.four_pillars.hour) expect(text).not.toContain('태어난 시간에');
    }
  });

  it('2027년 글이라 다른 해에는 내지 않는다', () => {
    expect(buildGwimunStory(factOf('1975-12-04', '23:40'), '스카이', 2028)).toBeNull();
  });
});
