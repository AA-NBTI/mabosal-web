import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  findStoryProblems, readStory, tellStory,
  type EnergyGroup, type MeaningMonth, type SajuMeaning, type StoryPack,
} from '../src/modules/story-engine/index.js';

const month = (flow: MeaningMonth['flow'], lead: EnergyGroup, base: EnergyGroup): MeaningMonth => ({
  period: { from: '2027년 6월 6일', to: '7월 6일' }, flow,
  lead: { group: lead, side: 'calm' }, base: { group: base, side: 'bold' },
  touch: 'none', goodDays: [], avoidDays: [], evidence: [],
});
const meaning = (counts: SajuMeaning['counts'], months: MeaningMonth[]): SajuMeaning => ({ counts, months, letterCount: 8 });
const COUNTS = { self: 3, express: 0, reward: 0, position: 1, rest: 4 };
const MONTHS = [month('best', 'position', 'reward'), month('careful', 'rest', 'self')];

describe('스토리 엔진', () => {
  it('약한 기운이 여럿이면 팩이 정한 순서로 고르고, 순서에 없는 경우도 가장 약한 쪽을 고른다', () => {
    const m = meaning(COUNTS, MONTHS);
    expect(readStory(m, ['reward', 'express']).weak).toEqual({ group: 'reward', count: 0 });
    expect(readStory(m, ['express', 'reward']).weak.group).toBe('express');
    expect(readStory(m, ['rest']).weak.group).toBe('express');
  });

  it('가장 강한 기운이 여럿이면 사주 엔진이 꼽은 쪽을 따른다', () => {
    const m = { ...meaning({ self: 3, express: 0, reward: 1, position: 1, rest: 3 }, MONTHS), leading: 'rest' as const };
    expect(readStory(m, ['express']).strong).toEqual({ group: 'rest', count: 3, isTied: true });
  });

  it('좋은 달에 약한 기운이 들어올 때만 채워진다고 판정한다', () => {
    const m = meaning(COUNTS, MONTHS);
    expect(readStory(m, ['reward'])).toMatchObject({ isWeakFilledAtBest: true, bestEnergy: 'reward' });
    expect(readStory(m, ['express'])).toMatchObject({ isWeakFilledAtBest: false, bestEnergy: 'position' });
  });

  it('엔진을 고치지 않고 전혀 다른 이야기를 끼울 수 있다', () => {
    const NIGHT_TAXI: StoryPack<'home' | 'work', { road: string; arrive: string }> = {
      id: 'night-taxi',
      weakOrder: { home: ['express'], work: ['reward'] },
      tell: r => ({ road: `${r.weak.group} 방면 도로가 막혔습니다`, arrive: r.best.period.from }),
    };
    expect(tellStory(NIGHT_TAXI, meaning(COUNTS, MONTHS), 'work')).toEqual({ road: 'reward 방면 도로가 막혔습니다', arrive: '2027년 6월 6일' });
  });

  it('엔진 코드에는 특정 이야기의 소재도, 화면 코드도 없다', () => {
    const dir = 'src/modules/story-engine';
    const code = readdirSync(dir).map(f => readFileSync(`${dir}/${f}`, 'utf8')).join('\n');
    expect(code).not.toMatch(/찻집|초인종|마보살|속삭|당기시오|frontend/);
  });

  it('빈 문장, 전문 용어, 단정하는 말을 찾아내고 근거 칸의 용어는 허용한다', () => {
    expect(findStoryProblems({ a: '', b: '편관이 들어와요', c: '반드시 풀려요', d: ['undefined개'] })).toHaveLength(4);
    expect(findStoryProblems({ evidence: ['천간 정(편관)'], ok: '지지 않는 마음' })).toEqual([]);
  });
});
