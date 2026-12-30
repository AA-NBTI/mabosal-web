import { describe, expect, it } from 'vitest';
import type { EarthlyBranch } from '../src/core/types.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { classifyLuckMonths } from '../src/modules/luck/month-kind-engine.js';
import { resolveYongshinFromFact } from '../src/modules/saju-core/yongshin-resolver.js';
import { planYearStory } from '../src/modules/year-signs/index.js';
import { buildYearStory, toMarkdown, type YearStoryInput } from '../src/frontend/modules/year-story/index.js';

const session = new MabosalSessionEngine();
const factOf = (birthDate: string, birthTime: string | null) =>
  session.createSession({
    birthDate, birthTime, gender: 'male', region: '서울', depthMode: 'STANDARD',
  } as Parameters<MabosalSessionEngine['createSession']>[0]).data!.fact;

const BRANCHES = [...'자축인묘진사오미신유술해'] as EarthlyBranch[];
const people = Array.from({ length: 900 }, (_, i) => {
  const date = new Date(Date.UTC(1955, 1, 9) + ((i * 7919) % 18250) * 86400000).toISOString().slice(0, 10);
  const time = i % 6 === 0 ? null : `${String((i * 5 + Math.floor(i / 24)) % 24).padStart(2, '0')}:20`;
  const input: YearStoryInput = {
    birthYear: Number(date.slice(0, 4)),
    ...(i % 3 ? { decade: { branch: BRANCHES[i % 12], startYear: 2024 } } : {}),
    ...(i % 3 === 1 ? { bestDecade: { startYear: 2034 } } : {}),
  };
  const fact = factOf(date, time);
  const story = buildYearStory(fact, '하늘', input);
  return { fact, time, input, story, body: story.chapters.flatMap(c => c.paragraphs), text: toMarkdown(story) };
});

const sky = buildYearStory(factOf('1975-12-04', '23:40'), '스카이', {
  birthYear: 1975, decade: { branch: '오', startYear: 2024 }, bestDecade: { startYear: 2034 },
});

describe('신년운 문장 엔진 (2027)', () => {
  it('스카이: 장의 차례와 한마디', () => {
    expect(sky.chapters.map(c => c.title)).toEqual(['삼재', '귀문', '일간', '용신', '복삼재', '병정', '재물', '귀인', '대운', '개운']);
    expect(sky.keepsakes.motto).toBe('나는 복삼재야.');
    expect(sky.chapters[8].paragraphs.join()).toContain('삼재는 나가고, 여름은 남습니다.');
  });

  it('반전은 가운데 장에서 처음 말한다', () => {
    const turnAt = sky.chapters.findIndex(c => c.title === '복삼재');
    expect(sky.chapters.slice(0, turnAt).flatMap(c => c.paragraphs).join()).not.toMatch(/복삼재|천을귀인|재물/);
  });

  it('겁나는 이름은 설명보다 뒤에, 끝에 떨어진다', () => {
    for (const { story } of people) {
      // 첫 장의 첫 문단이 "이름은 ~입니다"로 시작하지 않는다
      expect(story.chapters[0].paragraphs[0].startsWith(story.chapters[0].title)).toBe(false);
    }
    expect(people.map(p => p.text).join()).not.toMatch(/사주에서는? |사주에는 /);
  });

  it('문장이 깨지지 않고, 장 이름과 문단이 겹치지 않으며, 물음은 맨 끝에 하나다', () => {
    for (const { story, body, text } of people) {
      expect(text).not.toMatch(/undefined|null|NaN|[{}]|스카이/);
      expect(text).not.toMatch(/ {2}|\.\.|, \.|\*{4}/);
      expect(text).not.toMatch(/(나무|쇠)(은|을|과) |(불|흙|물)(는|를|와) /);
      for (const p of body) expect((p.match(/\*\*/g) ?? []).length % 2).toBe(0);
      const titles = story.chapters.map(c => c.title);
      expect(new Set(titles).size, titles.join()).toBe(titles.length);
      expect(new Set(body).size).toBe(body.length);
      expect(text.match(/\?/g)).toHaveLength(1);
      expect(body.at(-1)).toBe('오늘 당신의 꿈을 적어 보면 어떨까요?');
    }
  });

  it('사실과 어긋나는 말을 하지 않는다', () => {
    for (const { fact, time, input, body, text } of people) {
      const { year, month, day, hour } = fact.four_pillars;
      const stems = [year, month, day, hour].map(p => p?.stem);
      const plan = planYearStory(fact, 2027, { birthYear: input.birthYear, daewoonBranch: input.decade?.branch, bestDecadeAhead: !!input.bestDecade });
      const all = body.join('\n');
      expect(all.includes('복삼재')).toBe(plan.signs.samjae?.isBok ?? false);
      if (time === null) expect(text).not.toContain('여덟 글자');
      if (input.birthYear! <= 1967) expect(all).not.toContain('이번이 처음입니다');
      if (all.includes('하늘의 해는 많은 사람을')) expect(stems).toEqual(expect.arrayContaining(['병', '정']));
      if (!plan.signs.gifts.includes('cheoneul')) expect(all).not.toMatch(/새해에는 그 (얼굴이|집에) 으뜸/);
      if (plan.signs.strength === 'weak') expect(all).not.toContain('그것을 쥘 힘도 있습니다');
      if (plan.signs.need.count > 0) expect(all).not.toContain('없는 채로도 해낸');
    }
  });

  it('겁나는 이름을 풀지 않은 채 두지 않는다', () => {
    for (const { fact, input, body } of people) {
      const plan = planYearStory(fact, 2027, { birthYear: input.birthYear, daewoonBranch: input.decade?.branch, bestDecadeAhead: !!input.bestDecade });
      if (plan.fear?.from !== 'year' || plan.turn.reversesFear) continue;
      expect(body.join('\n')).toMatch(/멈추라는 이름이 아닙니다|열을 앞둔 수/);
    }
  });

  it('열두 달: 판정이 달력과 같고, 같은 대목을 되풀이하지 않으며, 부딪힘을 숨기지 않는다', () => {
    for (const { fact, story } of people) {
      const { months } = story.year;
      expect(months.map(m => m.kind)).toEqual(story.calendar.map(m => m.kind));
      // 철의 모습(두 문장)을 뺀 나머지가 달마다 다르다
      const events = months.map(m => m.text.split('. ').slice(2).join('. '));
      expect(new Set(events).size, events.join('\n')).toBe(12);
      const { yongshin, gishin } = resolveYongshinFromFact(fact);
      classifyLuckMonths({ pillars: fact.four_pillars, yongshin, gishin }).months.forEach((m, i) => {
        if (m.kind === 'lucky') {
          expect(/ 다만 /.test(months[i].text)).toBe(m.hits.some(h => ['clash', 'gwimun', 'wonjin'].includes(h.type)));
        }
      });
    }
  });

  it('사람마다 다른 글이 나온다', () => {
    expect(new Set(people.map(p => p.body.join())).size).toBeGreaterThan(890);
  });
});
