import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import type { SajuStandard } from '../src/modules/saju-core/saju-standard.js';
import type { MabosalSessionState } from '../src/modules/phase13/phase13-types.js';
import { findStoryProblems } from '../src/modules/story-engine/index.js';
import { buildDoorStory, DOORS } from '../src/frontend/modules/story-packs/door-pack.js';
import { STORY_CONCERNS } from '../src/frontend/modules/story-packs/ma-world.js';

const session = (birthDate: string, birthTime: string | null, sajuStandard?: SajuStandard): MabosalSessionState => {
  const res = new MabosalSessionEngine().createSession({ birthDate, birthTime, gender: 'female', region: '서울', depthMode: 'STANDARD', sajuStandard });
  if (!res.data) throw new Error(`세션 생성 실패: ${birthDate}`);
  return res.data;
};

describe('《당기시오》 문 판정', () => {
  it('지은: 둘째 기준에서는 물의 달이 가장 좋고, 채워지지 않는 자리를 채워진다고 말하지 않는다', () => {
    const s = buildDoorStory(session('1993-10-17', '14:20'), 'work');
    expect([s.door, s.strength]).toEqual(['position', 'rest']);
    expect(s.goodPeriod).toBe('2027년 12월 7일부터 2028년 1월 5일까지');
    expect(s.chapters.when.join()).not.toContain('마침');
  });

  it('지은, 첫째 기준: 인정 기운이 비어 초인종 달린 문이 나오고, 좋은 달에 그 기운이 들어온다', () => {
    const s = buildDoorStory(session('1993-10-17', '14:20', 1), 'work');
    expect([s.door, s.strength]).toEqual(['position', 'rest']);
    expect(s.goodPeriod).toBe('2027년 6월 6일부터 7월 6일까지');
    expect(s.carefulPeriod).toBe('2027년 4월 5일부터 5월 5일까지');
    expect(s.chapters.lock.join()).toContain('하나도 없어요');
    expect(s.chapters.when.join()).toContain('비어 있던 그 자리가 마침 채워져요');
  });

  it('민서: 안에서 잠긴 문이 나오고, 들어오지 않는 기운을 들어온다고 말하지 않는다', () => {
    const s = buildDoorStory(session('1995-12-03', '22:20'), 'people');
    expect([s.door, s.strength]).toEqual(['express', 'reward']);
    // 용신이 화(火)라 두 글자가 모두 화인 병오월이 가장 좋다
    expect(s.goodPeriod).toBe('2027년 6월 6일부터 7월 6일까지');
    // 무진일이라 개의 달(술월)이 태어난 날과 정면으로 부딪힌다. 점수가 더 낮은 자월은 부딪히는 글자가 없어 마기달이 아니다
    expect(s.carefulPeriod).toBe('2027년 10월 8일부터 11월 7일까지');
    expect(s.chapters.when.join()).not.toContain('마침');
  });

  it('탓은 손님이 아니라 마에게 가고, 따라 걸을 세 걸음이 있다', () => {
    const s = buildDoorStory(session('1993-10-17', '14:20'), 'work');
    expect(s.whisper).toBe('아직 아니야.');
    expect(s.punch).toContain('누가');
    expect(s.steps.map(x => x.when)).toEqual(['오늘', '그때까지', s.goodPeriod]);
  });

  it('태어난 시간을 모르면 여섯 글자로 말한다', () => {
    const s = buildDoorStory(session('1993-10-17', null), 'all');
    expect(s.timeUnknown).toBe(true);
    expect(s.chapters.hands.join()).toContain('여섯 글자');
  });

  it('여러 사주에서 문장이 비지 않고, 강한 기운과 막힌 문이 겹치지 않으며, 다섯 문이 모두 나온다', () => {
    const doors: Record<string, number> = {};
    const concerns = STORY_CONCERNS.map(c => c.id);
    for (let i = 0; i < 160; i++) {
      const d = new Date(Date.UTC(1970, 0, 1) + i * 86400000 * 83.3);
      const time = i % 6 === 0 ? null : `${String((i * 7) % 23).padStart(2, '0')}:20`;
      const s = buildDoorStory(session(d.toISOString().slice(0, 10), time), concerns[i % 4]);
      doors[s.door] = (doors[s.door] ?? 0) + 1;
      expect(s.strength).not.toBe(s.door);
      expect(s.goodPeriod).not.toBe(s.carefulPeriod);
      expect(s.goodDays).toBeGreaterThan(0);
      expect(s.avoidDays).toBeGreaterThan(0);
      expect(findStoryProblems(s)).toEqual([]);
      expect(s.goodPeriod).toMatch(/^202[78]년 \d+월 \d+일부터 (2028년 )?\d+월 \d+일까지$/);
    }
    expect(Object.keys(doors).sort()).toEqual(Object.keys(DOORS).sort());
  });
});
