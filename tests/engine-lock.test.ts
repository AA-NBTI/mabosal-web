/**
 * 결과 잠금: 같은 사주에는 언제나 같은 값이 나와야 한다.
 * 여기서 실패하면 손님이 보는 결과가 바뀐다는 뜻이다. 값을 고쳐 통과시키지 말고,
 * 무엇이 왜 바뀌는지 대표에게 먼저 확인받은 뒤 docs/saju-standard.md 와 함께 고친다.
 */

import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { appState, type AppStateData } from '../src/frontend/state/app-state.js';
import { buildDynamicDaewunProps, buildDynamicMonthlyScores, extractReportContext } from '../src/frontend/components/tier-templates.js';

const LOCKED = [
  {
    name: '스카이', date: '1975-12-04', time: '23:40', day: '갑신', yongshin: '화(火)',
    daewun: '29~38:60 39~48:60 49~58:72* 59~68:78', scores: [59, 70, 70, 81, 87, 84, 80, 74, 84, 80, 75, 79], kinds: '마마마행행행마마행평평행',
  },
  {
    name: '1990년생', date: '1990-05-12', time: '09:20', day: '정축', yongshin: '토(土)',
    daewun: '8~17:60 18~27:78 28~37:78* 38~47:66', scores: [78, 78, 82, 68, 63, 66, 86, 82, 82, 72, 85, 87], kinds: '평평행평마행평행행행마행',
  },
  {
    name: '1984년생', date: '1984-03-02', time: '15:10', day: '을미', yongshin: '화(火)',
    daewun: '21~30:85 31~40:85 41~50:66* 51~60:60', scores: [64, 70, 70, 83, 95, 84, 74, 80, 80, 84, 75, 64], kinds: '마마행행행마행마평평행마',
  },
] as const;

const KIND_CHAR = { lucky: '행', magi: '마', plain: '평' } as const;

describe('엔진 결과 잠금', () => {
  it.each(LOCKED)('$name: 일주, 용신, 대운, 달 점수, 달 구분이 그대로다', person => {
    const session = new MabosalSessionEngine().createSession({
      birthDate: person.date, birthTime: person.time, gender: 'male', region: '서울', depthMode: 'STANDARD',
    } as Parameters<MabosalSessionEngine['createSession']>[0]).data!;
    const state = { ...appState.getState(), sessionState: session, productOutputSet: null, gender: 'male' } as AppStateData;
    const day = session.fact.four_pillars.day;
    const months = buildDynamicMonthlyScores(state, 2027);

    expect(`${day.stem}${day.branch}`).toBe(person.day);
    expect(extractReportContext(state).yongshin).toBe(person.yongshin);
    expect(months.map(m => m.score)).toEqual(person.scores);
    expect(months.map(m => (m.kind ? KIND_CHAR[m.kind] : '?')).join('')).toBe(person.kinds);
    // '지금 대운' 표시는 해가 가면 옮겨 가므로 나이와 점수만 잠근다
    const nodes = buildDynamicDaewunProps(state).nodes ?? [];
    const locked = person.daewun.replace('*', '').split(' ');
    const shown = nodes.map(n => `${n.ageLabel}:${n.score}`);
    expect(shown.some(n => locked.includes(n))).toBe(true);
    for (const node of shown) {
      const same = locked.find(l => l.split(':')[0] === node.split(':')[0]);
      if (same) expect(node).toBe(same);
    }
  });
});
