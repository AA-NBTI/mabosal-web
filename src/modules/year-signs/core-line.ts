/**
 * 핵심 한 줄. 총운, 신년운, 감정서가 같은 말을 쓴다 (고르는 법: src/modules/year-signs/core-reading.ts)
 * - 막는 것과 푸는 것을 한 줄로 말한다. 막는 힘과 푸는 힘이 같은 사람은 없다
 */

import type { CoreReading } from './core-reading.js';
import type { PowerType } from './year-signs-engine.js';

/** 넘칠 때 생기는 일 */
export const CORE_OVER: Record<PowerType, string> = {
  learn: '배우는 힘이 넘치면 알면서도 내놓지 못합니다.',
  endure: '견디는 힘이 넘치면 혼자 다 떠안고, 힘들다는 말을 하지 못합니다.',
  nurture: '살리는 힘이 넘치면 남에게 다 쓰고 내 것은 비어 갑니다.',
  build: '일구는 힘이 넘치면 벌여 놓은 일에 도리어 쫓깁니다.',
  guard: '지키는 힘이 넘치면 책임에 눌려 하고 싶은 것을 뒤로 미룹니다.',
};

const CORE_LINE: Record<PowerType, Partial<Record<PowerType, string>>> = {
  learn: {
    endure: '혼자 더 알아보기를 멈추고, 곁의 사람과 함께 시작할 때 풀립니다.',
    nurture: '아는 것을 쌓아 두지 않고, 말과 솜씨로 꺼낼 때 풀립니다.',
    build: '아는 것에 값을 매기고, 손에 잡히는 결과로 바꿀 때 풀립니다.',
    guard: '배우기를 마칠 날을 정하고, 그날을 지킬 때 풀립니다.',
  },
  endure: {
    learn: '버티기만 하지 않고, 배우고 물어볼 때 풀립니다.',
    nurture: '참고 있던 것을, 말과 솜씨로 꺼낼 때 풀립니다.',
    build: '버틴 시간을, 눈에 보이는 결과로 바꿀 때 풀립니다.',
    guard: '어디까지 견딜지, 먼저 선을 그을 때 풀립니다.',
  },
  nurture: {
    learn: '나눠 주기 전에, 나부터 배우고 채울 때 풀립니다.',
    endure: '혼자 다 챙기지 않고, 여럿이 손을 나눌 때 풀립니다.',
    build: '흩어 놓은 재주를, 하나의 결과로 거둘 때 풀립니다.',
    guard: '해 줄 것과 하지 않을 것을 가를 때 풀립니다.',
  },
  build: {
    learn: '더 벌이기 전에, 배우고 쉬며 바탕을 채울 때 풀립니다.',
    endure: '혼자 다 쥐지 않고, 믿을 사람과 나눌 때 풀립니다.',
    nurture: '쫓아다니기를 멈추고, 잘하는 것을 꺼내 보일 때 풀립니다.',
    guard: '벌인 일마다 차례와 끝을 정할 때 풀립니다.',
  },
  guard: {
    learn: '맡은 짐을, 배움과 자격으로 바꿀 때 풀립니다.',
    endure: '혼자 지지 않고, 편이 되어 줄 사람을 곁에 둘 때 풀립니다.',
    nurture: '눌러 둔 말을 꺼내고, 내 솜씨를 보일 때 풀립니다.',
    build: '책임만 지지 않고, 내 몫도 챙길 때 풀립니다.',
  },
};

export function coreLine({ over, key }: CoreReading): string {
  return CORE_LINE[over][key] ?? '';
}
