/**
 * 원국 글자에 한자를 함께 적기의 잠금 (docs/saju-standard.md 5장)
 * 여기서 실패하면 없는 글자에 한자를 적었거나, 전에 산 글이 바뀌었거나, 한자 말고 다른 글이 달라졌다는 뜻이다.
 */
import { describe, expect, it } from 'vitest';
import { buildLifeStory } from '../src/frontend/modules/life-story/index.js';
import { buildMainStory } from '../src/frontend/modules/main-story/index.js';
import { withNatalHanja } from '../src/frontend/modules/text/natal-hanja.js';
import { buildYearStory } from '../src/frontend/modules/year-story/index.js';
import { BRANCH_ANIMAL } from '../src/modules/luck/month-kind-engine.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { BRANCH_HANJA } from '../src/modules/saju-ledger/index.js';
import type { YearSignsFact } from '../src/modules/year-signs/index.js';

const engine = new MabosalSessionEngine();
const factOf = (birthDate: string, birthTime: string | null) => engine.createSession({
  birthDate, birthTime, gender: 'male', region: '서울', depthMode: 'STANDARD',
} as Parameters<MabosalSessionEngine['createSession']>[0]).data!.fact as unknown as YearSignsFact;
const PEOPLE = Array.from({ length: 150 }, (_, i) =>
  factOf(new Date(Date.UTC(1957, 2, 5) + i * 118.3 * 864e5).toISOString().slice(0, 10), i % 5 ? `${String((i * 7) % 24).padStart(2, '0')}:20` : null));
const ANIMAL_HANJA = new RegExp(Object.entries(BRANCH_ANIMAL).map(([b, a]) => `${a}\\(${BRANCH_HANJA[b as keyof typeof BRANCH_HANJA]}\\)`).join('|'), 'g');
const sky = factOf('1975-12-04', '23:40');
const old = (fact: YearSignsFact): YearSignsFact => ({ ...fact, saju_standard: 5 });
const BOOKS = [(f: YearSignsFact) => buildYearStory(f, '하루'), (f: YearSignsFact) => buildLifeStory(f, '하루', { year: 2027 })];

describe('원국 글자에 한자를 함께 적기', () => {
  it('그 자리에 있는 글자에만 적고, 들어오는 글자나 다른 낱말은 건드리지 않는다', () => {
    const say = (text: string) => withNatalHanja(sky, text);
    expect(say('태어난 해의 토끼와 태어난 날에 원숭이가')).toBe('태어난 해의 토끼(卯)와 태어난 날에 원숭이(申)가');
    expect(say('스카이님의 쥐와는')).toBe('스카이님의 쥐(子)와는');
    for (const same of ['3월, 토끼의 달입니다.', '태어난 해의 원숭이와', '태어난 날에 소중한 것이', '스카이님의 말씀은', '태어난 해의 토끼(卯)와']) expect(say(same)).toBe(same);
    expect(withNatalHanja(old(sky), '태어난 해의 토끼와')).toBe('태어난 해의 토끼와');
  });

  it('신년운과 총운은 한자를 빼면 전에 산 글과 한 글자도 다르지 않다', () => {
    let written = 0;
    for (const build of BOOKS) for (const fact of PEOPLE) {
      const now = JSON.stringify(build(fact));
      const own = Object.values(fact.four_pillars).flatMap(p => (p ? [`${BRANCH_ANIMAL[p.branch]}(${BRANCH_HANJA[p.branch]})`] : []));
      for (const [found] of now.matchAll(ANIMAL_HANJA)) written += 1, expect(own).toContain(found);
      expect(now.replace(ANIMAL_HANJA, m => m.slice(0, -3))).toBe(JSON.stringify(build(old(fact))));
    }
    expect(written).toBeGreaterThan(100);
  });

  it('무료 글의 짝과 자리에도 한자가 붙고, 이중으로 붙지 않는다', () => {
    for (const fact of PEOPLE) for (const story of [buildMainStory(fact, '하루'), ...BOOKS.map(build => build(fact))]) {
      const text = JSON.stringify(story);
      expect(text).not.toMatch(/\([一-龥]\)\([一-龥]\)/);
      // 그 자리의 글자를 부르면서 한자를 빠뜨린 곳이 없다
      const p = fact.four_pillars;
      for (const [seat, at] of [['해', p.year], ['달', p.month], ['날', p.day], ['시간', p.hour]] as const) {
        if (at) expect(text).not.toMatch(new RegExp(`태어난 ${seat}(의|에|에는|에도) ${BRANCH_ANIMAL[at.branch]}(?!\\(|중|개|씀|해|로)`));
      }
    }
  });
});
