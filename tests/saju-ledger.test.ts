import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { buildIncomingLedger, buildNatalLedger, branchRelations, TEN_GODS } from '../src/modules/saju-ledger/index.js';
import { openingOf } from '../src/frontend/modules/life-story/openings.js';
import type { EarthlyBranch, HeavenlyStem } from '../src/core/types.js';

const engine = new MabosalSessionEngine();
const pillarsOf = (birthDate: string, birthTime: string | null) =>
  engine.createSession({ birthDate, birthTime, gender: 'male', region: '서울', depthMode: 'STANDARD' }).data!.fact!.four_pillars;

describe('사주 원장', () => {
  it('스카이 사주의 있는 것과 없는 것을 함께 적는다', () => {
    const rows = buildNatalLedger(pillarsOf('1975-12-04', '23:40'), '신강').flatMap(s => s.rows);
    const value = (name: string) => rows.find(r => r.name === name)?.value;
    expect(value('흙(土)')).toBe('없음');
    expect(value('역마살')).toBe('없음');
    expect(value('귀문')).toContain('묘·신');
    expect(value('충')).toBe('없음');
    TEN_GODS.forEach(god => expect(value(god), god).toBeDefined());
    expect(branchRelations('묘' as EarthlyBranch, '신' as EarthlyBranch)).toEqual(['원진', '귀문']);
  });

  it('2027년은 스카이에게 날삼재이면서 천을귀인이 들어오는 해다', () => {
    const rows = buildIncomingLedger(pillarsOf('1975-12-04', '23:40'), '정' as HeavenlyStem, '미' as EarthlyBranch, true);
    expect(rows.find(r => r.name === '삼재')?.value).toContain('날삼재');
    expect(rows.find(r => r.name === '천을귀인')?.present).toBe(true);
    expect(rows.find(r => r.name === '역마')?.value).toBe('없음');
  });

  it('태어난 시간을 몰라도 원장이 나온다', () => {
    const rows = buildNatalLedger(pillarsOf('1990-03-01', null), '중화').flatMap(s => s.rows);
    expect(rows.find(r => r.name === '태어난 시간')?.present).toBe(false);
  });

  it('열 글자와 열두 달의 모든 여는 물음에 빈칸이 없다', () => {
    for (const stem of '갑을병정무기경신임계') {
      for (const month of '인묘진사오미신유술해자축') {
        const text = Object.values(openingOf(stem as HeavenlyStem, month as EarthlyBranch)).join(" ");
        expect(text, stem + month).not.toMatch(/undefined|\{|\}[가-힣]/);
        expect(text.match(/\?/g), stem + month).toHaveLength(1);
      }
    }
  });
});
