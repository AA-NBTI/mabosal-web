import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { resolveYongshinFromFact } from '../src/modules/saju-core/yongshin-resolver.js';
import { DAY_TREASURES, TREASURE_SHARES, planYearStory, readTreasures } from '../src/modules/year-signs/index.js';

const session = new MabosalSessionEngine();
const factOf = (birthDate: string, birthTime: string | null) =>
  session.createSession({
    birthDate, birthTime, gender: 'male', region: '서울', depthMode: 'STANDARD',
  } as Parameters<MabosalSessionEngine['createSession']>[0]).data!.fact;

const people = Array.from({ length: 900 }, (_, i) => {
  // 날과 시간이 서로 맞물리지 않게 띄엄띄엄 고른다
  const date = new Date(Date.UTC(1955, 1, 9) + ((i * 7919) % 18250) * 86400000).toISOString().slice(0, 10);
  return factOf(date, `${String((i * 5 + Math.floor(i / 24)) % 24).padStart(2, '0')}:20`);
});
const YEARS = Array.from({ length: 12 }, (_, i) => 2025 + i);

describe('신년운 이야기 설계', () => {
  it('스카이 2027: 겁나던 양이 곧 귀한 글자다', () => {
    const plan = planYearStory(factOf('1975-12-04', '23:40'), 2027, { birthYear: 1975, daewoonBranch: '오', bestDecadeAhead: true });
    expect(plan.fear).toEqual({ from: 'year', type: 'samjae' });
    expect(plan.shadow).toBe('gwi_mun');
    expect(plan.lack).toBe('pressed');
    expect(plan.turn).toEqual({ gift: 'bok_samjae', reversesFear: true, answersLack: true });
    expect(plan.bursts).toEqual(['cheoneul', 'wealth', 'new_element']);
    expect(plan.later).toEqual(['yongshin_daewoon']);
    expect(plan.treasure).toMatchObject({ type: 'sun_and_lamp', oneIn: 11 });
    // 을·병·정이 다 있지만 차례가 섞여 삼기라고 부르지 않는다
    expect(readTreasures(factOf('1975-12-04', '23:40').four_pillars).map(t => t.type)).not.toContain('three_wonders');
    expect(plan.peak).toBe('turn');
    expect([plan.season, plan.pull]).toEqual(['best_ahead', 'full']);
    expect(plan.chapters.map(c => c.role)).toEqual(['fear', 'shadow', 'power', 'lack', 'turn', 'treasure', 'money', 'people', 'season', 'open']);
  });

  it('하루 2027: 되풀이되는 글자 속에 숨은 땔감이 있고, 보물은 일귀다', () => {
    const plan = planYearStory(factOf('1982-07-13', '19:30'), 2027, { birthYear: 1982, daewoonBranch: '인' });
    expect(plan.fear).toEqual({ from: 'year', type: 'bokeum' });
    // 백호도 타고났지만 이 벽(남에게 다 쓰고 내 것은 비는 것)의 짝이 아니다. 술년생이 유일에 나 육해가 날에 있다
    expect(plan.shadow).toBe('yuk_hae');
    expect(plan.wall).toEqual({ wall: 'nurture', sal: 'yuk_hae', at: 'day' });
    expect(plan.lack).toBe('hidden');
    expect(plan.signs.need.hiddenAt).toEqual(['month']);
    expect(plan.turn).toEqual({ gift: 'hidden_need', reversesFear: true, answersLack: true });
    expect(plan.bursts).toEqual(['amnok']);
    expect(plan.treasure).toMatchObject({ type: 'il_gwi', oneIn: 15 });
    expect(plan.treasureAlso.map(t => t.type)).toEqual(['il_munchang']);
  });

  it('일귀는 정해·정유·계사·계묘일에만 나온다', () => {
    for (const fact of people) {
      const { stem, branch } = fact.four_pillars.day;
      const has = readTreasures(fact.four_pillars).some(t => t.type === 'il_gwi');
      expect(has).toBe(['정해', '정유', '계사', '계묘'].includes(`${stem}${branch}`));
    }
  });

  it('적어 둔 비율이 실제로 잰 것과 크게 다르지 않다', () => {
    const found = people.flatMap(f => readTreasures(f.four_pillars, undefined, resolveYongshinFromFact(f).strength).map(t => t.type));
    for (const { type, share } of TREASURE_SHARES) {
      expect(Math.abs(found.filter(t => t === type).length / people.length - share), type).toBeLessThan(0.04);
    }
  });

  it('뒤집을 살은 앞에서 먼저 부르고, 같은 날의 두 글자이거나 보물의 재료일 때만 뒤집는다', () => {
    let flips = 0;
    for (const [i, fact] of people.entries()) {
      const plan = planYearStory(fact, YEARS[i % 12]);
      const called = [plan.fear?.from === 'natal' ? plan.fear.sal : null, plan.shadow];
      if (plan.flip) {
        expect([plan.treasure, plan.pull]).toEqual([null, 'light']);
        expect(called).toContain(plan.flip);
      }
      if (!plan.treasureFlips) continue;
      flips += 1;
      expect(called).toContain(plan.treasureFlips);
      if (!plan.treasure!.from.includes(plan.treasureFlips)) {
        expect(DAY_TREASURES).toContain(plan.treasure!.type);
        const day = `${fact.four_pillars.day.stem}${fact.four_pillars.day.branch}`;
        expect(['갑진', '정축', '무진', '임술', '경진', '경술']).toContain(day);
      }
    }
    expect(flips).toBeGreaterThan(0);
  });

  it('누구에게나 꼭대기가 하나 있고, 같은 것을 두 번 쓰지 않는다', () => {
    for (const [i, fact] of people.entries()) {
      const plan = planYearStory(fact, YEARS[i % 12]);
      const { roles, longs } = { roles: plan.chapters.map(c => c.role), longs: plan.chapters.filter(c => c.volume === 'long') };
      expect(longs).toEqual([{ role: plan.peak, volume: 'long' }]);
      expect(new Set(roles).size).toBe(roles.length);
      expect(roles.at(-1)).toBe('open');
      const used = [plan.turn.gift, ...plan.bursts, ...plan.later].filter(g => g !== 'innate_power');
      expect([...used].sort()).toEqual([...plan.signs.gifts].sort());
      if (plan.fear?.from === 'natal') expect(plan.shadow).not.toBe(plan.fear.sal);
      if (plan.pull === 'full') expect(plan.fear?.from).toBe('year');
    }
  });
});
