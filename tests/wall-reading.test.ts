/**
 * 벽과 마의 잠금 (docs/saju-standard.md 3장 "벽과 마")
 * 여기서 실패하면 벽과 맞지 않는 마를 부르거나, 글마다 다른 마를 말하거나, 전에 산 글이 달라진다는 뜻이다.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildLifeStory } from '../src/frontend/modules/life-story/index.js';
import { SAL_LIFE } from '../src/frontend/modules/life-story/texts.js';
import { WALL_SAL_TEXT, WALL_SHOWS, WALL_TEXT, buildMainStory, offersGwimun } from '../src/frontend/modules/main-story/index.js';
import { buildYearStory } from '../src/frontend/modules/year-story/index.js';
import { SAL_TEXT } from '../src/frontend/modules/year-story/texts-2027.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import type { SajuStandard } from '../src/modules/saju-core/saju-standard.js';
import {
  WALL_SALS, WALL_SAL_NAME, planYearStory, readCore, readCoreTurn, readNatalSals, readWall, readYearSigns, type PowerType, type YearSignsFact,
} from '../src/modules/year-signs/index.js';

const engine = new MabosalSessionEngine();
const factOf = (birthDate: string, birthTime: string | null, sajuStandard?: SajuStandard) => engine.createSession({
  birthDate, birthTime, gender: 'male', region: '서울', depthMode: 'STANDARD', sajuStandard,
} as Parameters<MabosalSessionEngine['createSession']>[0]).data!.fact as unknown as YearSignsFact;
const overOf = (fact: YearSignsFact) => readYearSigns(fact, 2027).powers[0];
const wallOf = (fact: YearSignsFact) => readWall(fact, overOf(fact))!;

const PEOPLE = Array.from({ length: 600 }, (_, i) => {
  const date = new Date(Date.UTC(1957, 0, 1) + i * 29.7 * 864e5).toISOString().slice(0, 10);
  return { date, fact: factOf(date, i % 7 ? `${String((i * 5) % 24).padStart(2, '0')}:20` : null) };
});

describe('벽과 마', () => {
  it('짝 표가 기준서와 같다', () => {
    const doc = readFileSync('docs/saju-standard.md', 'utf8');
    const WORD: Record<PowerType, string> = { learn: '배우는', endure: '견디는', nurture: '살리는', build: '일구는', guard: '지키는' };
    const short = (name: string): string => (name === '겁살' || name === '지살' || name === '월살' || name === '재살' || name === '천살' ? name : name.replace(/살$/, ''));
    for (const [wall, sals] of Object.entries(WALL_SALS) as Array<[PowerType, readonly (keyof typeof WALL_SAL_NAME)[]]>) {
      expect(doc).toContain(`| ${WORD[wall]} 힘: ${WALL_TEXT[wall].name} | ${sals.map(s => short(WALL_SAL_NAME[s])).join(', ')} |`);
      expect(Object.keys(WALL_SHOWS[wall])).toEqual([...sals]);
    }
  });

  it('살마다 세 편의 글이 모두 있고, 같은 이름으로 부른다', () => {
    for (const [sal, name] of Object.entries(WALL_SAL_NAME)) {
      expect(WALL_SAL_TEXT[sal as keyof typeof WALL_SAL_TEXT].what, sal).toContain(`**${name}**`);
      expect(SAL_LIFE[sal].what, sal).toContain(`**${name}**`);
      expect(SAL_TEXT[sal].scene, sal).toContain(`**${name}**`);
    }
  });

  it.each([
    ['1975-12-04', '23:40', 'learn', 'gwi_mun', 'day'], // 스카이
    ['1982-07-13', '19:30', 'nurture', 'yuk_hae', 'day'], // 하루: 백호도 타고났지만 이 벽의 짝이 아니다
    ['1957-02-11', '05:20', 'endure', null, null],
    ['1957-09-05', '06:20', 'learn', 'mang_sin', 'month'],
    ['1960-04-12', '01:20', 'learn', 'hwa_gae', 'month'],
    ['1958-06-21', '17:20', 'endure', 'goe_gang', 'year'],
    ['1959-04-07', '04:20', 'endure', 'baek_ho', 'month'],
    ['1960-05-24', '06:20', 'endure', 'yang_in', 'day'],
    ['1960-01-21', '15:20', 'nurture', 'geob_sal', 'day'],
    ['1962-10-08', '15:20', 'nurture', 'yuk_hae', 'month'],
    ['1966-12-14', '08:20', 'nurture', 'won_jin', 'day'],
    ['1960-12-16', null, 'build', 'yeok_ma', 'day'],
    ['1961-07-11', '08:20', 'build', 'ji_sal', 'day'],
    ['1960-11-05', '02:20', 'build', 'wol_sal', 'month'],
    ['1960-09-24', '21:20', 'guard', 'gwi_mun', 'month'],
    ['1968-12-26', '02:20', 'guard', 'jae_sal', 'day'],
    ['1959-08-08', '19:20', 'guard', 'cheon_sal', 'day'],
  ] as const)('%s %s → %s, %s', (date, time, wall, sal, at) => {
    expect(wallOf(factOf(date, time))).toEqual({ wall, sal, at });
  });

  it('벽의 짝만 부르고, 시간에서만 나온 살은 부르지 않으며, 태어난 날에 가까운 것을 먼저 고른다', () => {
    for (const { date, fact } of PEOPLE) {
      const { wall, sal, at } = wallOf(fact);
      const natal = readNatalSals({ ...fact.four_pillars, hour: null } as unknown as Parameters<typeof readNatalSals>[0]);
      const seats = (s: string) => (natal.get(s) ?? []).filter(p => !(p === 'year' && (s === 'ji_sal' || s === 'hwa_gae')));
      const mine = WALL_SALS[wall].filter(s => seats(s).length > 0);
      if (!sal) { expect(mine, date).toEqual([]); continue; }
      expect(mine, date).toContain(sal);
      expect(at, date).toBe((['day', 'month', 'year'] as const).find(p => mine.some(s => seats(s).includes(p))));
    }
  });

  it('무료 글, 총운, 신년운이 같은 벽과 같은 마를 말한다', () => {
    for (const { date, fact } of PEOPLE) {
      const { wall, sal } = wallOf(fact);
      const birthYear = Number(date.slice(0, 4));
      const free = buildMainStory(fact, '나래', { birthYear });
      const life = buildLifeStory(fact, '나래', { birthYear, year: 2027 });
      const year = buildYearStory(fact, '나래', { birthYear });
      const texts = [free.cuts.slice(1, 3).flatMap(c => c.paragraphs).join(' '), life.chapters[1].paragraphs.join(' '), year.chapters.flatMap(c => c.paragraphs).join(' ')];
      for (const text of texts) {
        expect(text, date).toContain(`**${WALL_TEXT[wall].name}**`);
        expect(text, date).not.toMatch(/이름난 살(은|도) 없/); // 짝이 아닌 살은 있을 수 있다
      }
      const plan = planYearStory(fact, 2027, { birthYear });
      const told = plan.fear?.from === 'natal' ? plan.fear.sal : plan.shadow;
      const twice = sal === 'won_jin' && plan.signs.opening === 'zodiac_wonjin'; // 그해의 원진을 이미 말했다
      expect(told, date).toBe(twice ? null : sal);
      for (const [other, name] of Object.entries(WALL_SAL_NAME)) {
        const expected = other === sal;
        expect(texts[0].includes(`**${name}**`), `${date} ${name}`).toBe(expected);
        expect(texts[1].includes(`**${name}**`), `${date} ${name}`).toBe(expected);
      }
      expect(free.hasGwimun, date).toBe(sal === 'gwi_mun');
    }
  });

  it('무료 글이 물은 "낮아질까요, 높아질까요"에 신년운이 핵심과 같은 답을 한다', () => {
    const ANSWER = { key: '**낮아집니다.**', over: '**높아지기 쉽습니다.**', plain: '**크게 달라지지 않습니다.**' };
    const seen = new Set<string>();
    for (const { date, fact } of PEOPLE) {
      const turn = readCoreTurn(readCore(fact, overOf(fact))!, '정', '미');
      const last = buildYearStory(fact, '나래', { birthYear: Number(date.slice(0, 4)) }).chapters.at(-1)!.paragraphs.join(' ');
      expect(last, date).toContain(`나래님의 벽은 2027년에 ${ANSWER[turn]}`);
      seen.add(turn);
    }
    expect(seen.size).toBe(3);
  });

  it('전에 산 글에는 벽이 없고, 묶음으로 산 귀문관살은 그대로 열린다', () => {
    for (const standard of [1, 2, 3, 4] as const) {
      const old = factOf('1975-12-04', '23:40', standard);
      expect(readWall(old, overOf(old))).toBeNull();
      const life = buildLifeStory(old, '스카이', { birthYear: 1975, year: 2027 });
      expect(life.chapters[1].paragraphs.join(' ')).toContain('다 된 일을 스스로 그만두게 하는 마');
      expect(JSON.stringify([life.chapters, buildYearStory(old, '스카이', { birthYear: 1975 }).chapters])).not.toContain('가로막는 벽');
      expect(offersGwimun(old)).toBe(true);
    }
    // 귀문관을 타고났지만 벽의 짝이 아니면 이제 권하지 않는다. 전에 산 사람에게는 그대로 둔다
    const other = PEOPLE.find(({ fact }) => !offersGwimun(fact) && offersGwimun({ ...fact, saju_standard: 4 }));
    expect(other).toBeDefined();
  });
});
