import { describe, expect, it } from 'vitest';
import type { EarthlyBranch } from '../src/core/types.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { SinsalCoreEngine } from '../src/modules/sinsal/sinsal-core-engine.js';
import { resolveYongshinFromFact } from '../src/modules/saju-core/yongshin-resolver.js';
import { GIFT_ORDER, getSamjae, getSamjaeBranches, getYearGanji, readYearSigns } from '../src/modules/year-signs/index.js';

const session = new MabosalSessionEngine();
const factOf = (birthDate: string, birthTime: string | null) =>
  session.createSession({
    birthDate, birthTime, gender: 'male', region: '서울', depthMode: 'STANDARD',
  } as Parameters<MabosalSessionEngine['createSession']>[0]).data!.fact;

const people = Array.from({ length: 600 }, (_, i) => {
  const date = new Date(Date.UTC(1955, 1, 9) + i * 86400000 * 30.7).toISOString().slice(0, 10);
  return factOf(date, i % 4 === 0 ? null : `${String((i * 7) % 23).padStart(2, '0')}:20`);
});
const YEARS = Array.from({ length: 12 }, (_, i) => 2025 + i);
const sky = factOf('1975-12-04', '23:40');

describe('삼재', () => {
  it('띠마다 드는 세 해가 전통 표와 같다', () => {
    const table: Array<[string, string]> = [['해묘미', '사오미'], ['인오술', '신유술'], ['사유축', '해자축'], ['신자진', '인묘진']];
    for (const [zodiacs, years] of table) {
      for (const z of zodiacs) expect(getSamjaeBranches(z as EarthlyBranch).join('')).toBe(years);
    }
  });

  it('열두 해에 세 해만, 들·눌·날의 차례로 이어서 든다', () => {
    for (const z of '자축인묘진사오미신유술해') {
      const hit = Array.from({ length: 24 }, (_, i) => getSamjae(z as EarthlyBranch, 2020 + i)).filter(s => s !== null);
      expect(hit).toHaveLength(6);
      for (const s of hit) expect(s.years.map(y => y.year)).toEqual([0, 1, 2].map(i => s.years[0].year + i));
    }
    expect(getYearGanji(2027)).toEqual({ year: 2027, stem: '정', branch: '미' });
  });
});

describe('그해에 드는 것', () => {
  it('스카이 2027: 날삼재로 시작하고 복삼재가 자리 잡는다', () => {
    const s = readYearSigns(sky, 2027, { birthYear: 1975, daewoonBranch: '오' });
    expect(s.samjae).toMatchObject({ phase: 'leaving', element: '화', isBok: true, settles: true });
    expect(s.samjae?.calmYears.map(y => y.year)).toEqual([2027]);
    expect(s.opening).toBe('samjae');
    expect(s.gifts).toEqual(['bok_samjae', 'cheoneul', 'wealth', 'new_element', 'yongshin_daewoon']);
    expect(s.dropped).toEqual([{ gift: 'yongshin', reason: 'same_cause' }]);
    expect(s.cautions).toEqual([
      { type: 'wonjin', branch: '자', positions: ['hour'] },
      { type: 'crowd', branches: ['해', '묘'], element: '목' },
      { type: 'gongmang', branch: '미', released: true },
    ]);
    expect(s.need).toEqual({ element: '화', reason: 'strength', count: 2, hiddenAt: [], pressedAt: ['month', 'hour'], relievedByYear: true });
    expect(s.powers).toEqual(['learn', 'endure']);
  });

  it('스카이 2025·2026: 복삼재이지만 충이 있어 아직 자리 잡지 못한다', () => {
    for (const [year, branch] of [[2025, '해'], [2026, '자']] as const) {
      const s = readYearSigns(sky, year);
      expect(s.samjae).toMatchObject({ isBok: true, settles: false });
      expect(s.cautions).toContainEqual(expect.objectContaining({ type: 'clash', branch }));
    }
    expect(readYearSigns(sky, 2028).samjae).toBeNull();
  });

  it('태어난 달과 똑같은 해가 오면 복음으로 시작한다', () => {
    const s = readYearSigns(factOf('1982-07-13', '19:30'), 2027, { birthYear: 1982, daewoonBranch: '인' });
    expect(s).toMatchObject({ opening: 'bokeum', repeatsAt: ['month'], gifts: ['hidden_need', 'amnok', 'yongshin_daewoon'], powers: ['nurture', 'build'] });
    expect(readYearSigns(sky, 2027).repeatsAt).toEqual([]);
    // 태어난 해와 똑같은 해는 환갑에 온다
    expect(readYearSigns(sky, 2035).repeatsAt).toEqual(['year']);
  });

  it('귀인과 공망 표가 기존 살 엔진과 같다', () => {
    const engine = new SinsalCoreEngine();
    const ids = [['cheoneul', 'cheoneul_guiin'], ['munchang', 'munchang_guiin'], ['cheondeok', 'cheondeok_guiin'], ['woldeok', 'woldeok_guiin']] as const;
    for (const [i, fact] of people.entries()) {
      const year = YEARS[i % 12];
      const signs = readYearSigns(fact, year);
      const { stem, branch } = getYearGanji(year);
      // 태어난 해 자리에 그해의 글자를 놓고, 기존 엔진이 그 자리를 짚는지 본다
      const found = engine.calculateNatalSinsals({ ...fact.four_pillars, year: { stem, branch } } as Parameters<SinsalCoreEngine['calculateNatalSinsals']>[0]);
      const atYear = (id: string): boolean => found.some(x => x.sinsalId === id && x.presentInNatal && (x.natalLocations as string[]).includes('year'));
      for (const [gift, id] of ids) expect(`${gift} ${signs.gifts.includes(gift)}`).toBe(`${gift} ${atYear(id)}`);
      expect(signs.cautions.some(c => c.type === 'gongmang')).toBe(atYear('gong_mang'));
    }
  });

  it('두 번 세지 않고, 앞뒤가 어긋나는 것을 귀하다고 하지 않는다', () => {
    let bok = 0;
    for (const fact of people) {
      const y = resolveYongshinFromFact(fact);
      for (const year of YEARS) {
        const s = readYearSigns(fact, year);
        expect(new Set(s.gifts).size).toBe(s.gifts.length);
        expect(s.gifts).toEqual(GIFT_ORDER.filter(g => s.gifts.includes(g)));
        if (s.gifts.includes('bok_samjae')) {
          bok += 1;
          expect(s.samjae?.element).toBe(y.yongshin);
          expect(s.gifts).not.toContain('yongshin');
        }
        if (y.strength === 'weak') expect(s.gifts).not.toContain('wealth');
        if (s.samjae?.settles) expect(s.cautions.some(c => c.type === 'clash')).toBe(false);
        for (const d of s.dropped) expect(s.gifts).not.toContain(d.gift);
        expect(s.powers[0]).not.toBe(s.powers[1]);
      }
    }
    expect(bok).toBeGreaterThan(100);
  });

  it('대부분은 해마다 귀한 것이 하나는 들고, 없는 사람도 타고난 힘이 나온다', () => {
    const all = people.flatMap(f => YEARS.map(y => readYearSigns(f, y)));
    const share = all.filter(s => s.gifts.length > 0).length / all.length;
    expect(share).toBeGreaterThan(0.7);
  });
});
