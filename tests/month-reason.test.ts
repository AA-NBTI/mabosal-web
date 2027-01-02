import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { findStoryProblems } from '../src/modules/story-engine/index.js';
import { classifyLuckMonths } from '../src/modules/luck/month-kind-engine.js';
import { resolveYongshinFromFact } from '../src/modules/saju-core/yongshin-resolver.js';
import { explainMonthKind } from '../src/frontend/modules/month-flow/index.js';
import { buildSelfIntro } from '../src/frontend/modules/month-flow/self-intro.js';

const factOf = (birthDate: string, birthTime: string | null) =>
  new MabosalSessionEngine().createSession({
    birthDate, birthTime, gender: 'male', region: '서울', depthMode: 'STANDARD',
  } as Parameters<MabosalSessionEngine['createSession']>[0]).data!.fact;

const reasonsOf = (fact: ReturnType<typeof factOf>, standard?: 1 | 2 | 3) => {
  const year = classifyLuckMonths({ pillars: fact.four_pillars, ...resolveYongshinFromFact({ ...fact, saju_standard: standard ?? fact.saju_standard }), year: 2027 });
  return year.months.map(m => ({ month: m, text: explainMonthKind(m) }));
};

describe('오행으로 말하는 까닭 (기준서 5장)', () => {
  it('스카이, 셋째 기준: 그달의 기운을 먼저 말하고, 부딪힘과 귀인을 덧붙인다', () => {
    const text = reasonsOf(factOf('1975-12-04', '23:40')).map(r => r.text);
    expect(text[0]).toBe('이미 넉넉한 힘에 물이 더해져 넘치기 쉬운 달이에요. 더하기보다 덜어 내면 가벼워져요. 내 사주의 쇠와 부딪히는 것이 있으니 서두르지는 마세요.');
    expect(text[4]).toBe('나에게 가장 필요한 불이 들어오는 달이에요. 다만 내 사주의 물과 부딪히는 것이 있으니 서두르지는 마세요.');
    expect(text[8]).toBe('나를 돕는 쇠 기운이 들어오는 달이에요.');
    expect(text[11]).toContain('그래도 돕는 사람을 만나기는 쉬워요.');
  });

  it('스카이, 둘째 기준(전에 산 글): 충은 쇠와 나무로 설명하고, 귀문관살에는 오행 까닭을 지어내지 않는다', () => {
    const text = reasonsOf(factOf('1975-12-04', '23:40'), 2).map(r => r.text);
    expect(text[0]).toBe('나무 기운이 강한 달이에요. 그런데 내가 선 자리는 쇠라서, 뻗으려는 힘과 잘라 내려는 힘이 부딪혀요.');
    expect(text[1]).toBe('나무 기운이 강한 달이에요. 내 사주와 만나면 생각이 많아지기 쉬운 때로 봐요.');
    expect(text[4]).toBe('나에게 가장 필요한 불이 들어오는 달이에요. 다만 내 사주의 물과는 부딪히니 서두르지는 마세요.');
  });

  it('스카이: 소개는 나는 무엇인지와 무엇이 필요한지만 말한다', () => {
    const intro = buildSelfIntro(factOf('1975-12-04', '23:40'));
    expect(intro.title).toBe('나는 곧게 자라는 큰 나무');
    expect(intro.text).toBe('나무의 힘이 이미 넉넉한 편이라, 그 힘을 밖으로 꺼내 주는 불이 지금 가장 필요해요. 불이 들어오는 달을 눈여겨보세요.');
    expect(intro.evidence[1]).toBe('해 토끼(나무) · 달 돼지(물) · 날 원숭이(쇠) · 시간 쥐(물)');
  });

  it('여러 사주에서 문장이 깨지지 않고, 본문에 동물이 나오지 않는다', () => {
    for (let i = 0; i < 150; i++) {
      const date = new Date(Date.UTC(1956, 0, 9) + i * 86400000 * 121.7).toISOString().slice(0, 10);
      const fact = factOf(date, i % 4 === 0 ? null : `${String((i * 7) % 23).padStart(2, '0')}:20`);
      const intro = buildSelfIntro(fact);
      expect(findStoryProblems(intro)).toEqual([]);
      if (i % 4 === 0) expect(intro.evidence[1]).toContain('시간 모름');
      for (const text of [intro.title + intro.text, ...reasonsOf(fact).map(r => r.text)]) {
        expect(findStoryProblems(text)).toEqual([]);
        expect(text).not.toMatch(/호랑이|토끼|원숭이|돼지|뱀|닭|undefined/);
      }
    }
  });
});
