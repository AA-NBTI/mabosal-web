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

const reasonsOf = (fact: ReturnType<typeof factOf>) => {
  const year = classifyLuckMonths({ pillars: fact.four_pillars, ...resolveYongshinFromFact(fact) });
  return year.months.map(m => ({ month: m, text: explainMonthKind(m) }));
};

describe('오행으로 말하는 까닭 (기준서 5장)', () => {
  it('스카이: 충은 쇠와 나무로 설명하고, 귀문관살에는 오행 까닭을 지어내지 않는다', () => {
    const text = reasonsOf(factOf('1975-12-04', '23:40')).map(r => r.text);
    expect(text[0]).toBe('호랑이의 달은 나무 기운이 강해요. 태어난 날의 원숭이는 쇠예요. 쇠는 나무를 베는 기운이라 둘이 정면으로 부딪혀요. 뻗으려는 마음과 잘라 내려는 마음이 함께 오기 쉬워요.');
    expect(text[1]).toBe('토끼의 달은 나무 기운이 강해요. 태어난 날의 원숭이와 만나면 생각이 많아지는 짝으로 봐요.');
    expect(text[4]).toContain('불은 지금 나에게 가장 필요한 기운이에요. 다만 태어난 시간의 쥐(물)와는 부딪히니');
  });

  it('스카이: 달을 풀기 전에 나와 내 동물 넷을 먼저 소개한다', () => {
    const intro = buildSelfIntro(factOf('1975-12-04', '23:40'));
    expect(intro.title).toBe('나는 곧게 자라는 큰 나무, 그리고 푸른 원숭이');
    expect(intro.rows[0].text).toBe('해 토끼(나무) · 달 돼지(물) · 날 원숭이(쇠) · 시간 쥐(물)');
    expect(intro.rows[1].text).toBe('나무 3 · 불 2 · 흙 0 · 쇠 1 · 물 2');
    expect(intro.paragraphs[2]).toContain('그 힘을 밖으로 꺼내 주는 불이 가장 필요해요');
  });

  it('여러 사주에서 문장이 깨지지 않고, 태어난 시간을 모르면 셋만 보여 준다', () => {
    for (let i = 0; i < 150; i++) {
      const date = new Date(Date.UTC(1956, 0, 9) + i * 86400000 * 121.7).toISOString().slice(0, 10);
      const fact = factOf(date, i % 4 === 0 ? null : `${String((i * 7) % 23).padStart(2, '0')}:20`);
      const intro = buildSelfIntro(fact);
      expect(findStoryProblems(intro)).toEqual([]);
      if (i % 4 === 0) expect(intro.rows[0].text).toContain('시간 모름');
      for (const { text } of reasonsOf(fact)) expect(findStoryProblems(text)).toEqual([]);
    }
  });
});
