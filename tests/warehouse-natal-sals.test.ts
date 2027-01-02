import { describe, expect, it } from 'vitest';
import { LifeAnalysisWarehouseBuilder } from '../src/modules/life-analysis/life-analysis-warehouse.js';

describe('창고의 타고난 살과 등급', () => {
  // 스카이: 음력 1975-11-02 23:40 남
  const wh = new LifeAnalysisWarehouseBuilder().buildWarehouse({
    birthYear: 1975, birthMonth: 11, birthDay: 2, birthTimeRaw: '23:40',
    gender: 'male', calendarType: 'lunar',
  });

  it('태어난 날 한 글자가 아니라 여덟 글자 전체에서 읽는다', () => {
    const all = wh.natalLayer.natalSinsals.join(' ');
    for (const name of ['도화', '장성', '양인', '원진', '귀문', '현침']) expect(all).toContain(name);
  });

  it('없는 살은 싣지 않는다', () => {
    expect(wh.natalLayer.natalSinsals.join(' ')).not.toContain('역마');
  });

  it('같은 해의 판정이 화면과 창고에서 같다', () => {
    const year = (y: number) => wh.sewoonLayer.records.find(r => r.year === y)!;
    expect(year(2026).level).toBe('길');
    expect(year(2027).level).toBe('길');
    expect(wh.daewoonLayer.records.map(r => r.level).slice(0, 6)).toEqual(['호운', '호운', '평운', '평운', '호운', '호운']);
  });
});
