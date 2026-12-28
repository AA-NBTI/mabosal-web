/**
 * 마보살 이야기들이 함께 쓰는 세계: 고민 네 가지와 악역 '마'
 * - 마는 비어 있는 자리에 앉아 속삭이는 악역이다. 미워할 대상이지 겁을 주는 대상이 아니다.
 * - 무료와 유료에 같은 마가 나오도록 두 팩이 이 파일을 같이 쓴다.
 */

import type { EnergyGroup } from '../../../modules/story-engine/index.js';

export type StoryConcern = 'work' | 'money' | 'people' | 'all';

export const STORY_CONCERNS: ReadonlyArray<{ id: StoryConcern; label: string; hint: string }> = [
  { id: 'work', label: '일', hint: '해도 해도 제자리' },
  { id: 'money', label: '돈', hint: '버는데 안 남아' },
  { id: 'people', label: '사람', hint: '나만 애쓰는 기분' },
  { id: 'all', label: '그냥 다', hint: '뭐가 문제인지도 모르겠어' },
];

/** 약한 기운이 여럿일 때, 고른 고민과 가까운 쪽을 먼저 본다 */
export const CONCERN_WEAK_ORDER: Record<StoryConcern, readonly EnergyGroup[]> = {
  work: ['position', 'express', 'reward', 'rest', 'self'],
  money: ['reward', 'express', 'position', 'self', 'rest'],
  people: ['express', 'self', 'reward', 'rest', 'position'],
  all: ['rest', 'express', 'position', 'reward', 'self'],
};

export interface MaText {
  /** 귀에 대고 하는 말 */
  whisper: string;
  /** 지금까지 저지른 짓 */
  crimes: readonly [string, string];
  /** 조심할 때 다시 나타나는 모습 */
  comeback: string;
  /** 그 말을 들었을 때 돌려줄 말 */
  answer: string;
}

export const MA: Record<EnergyGroup, MaText> = {
  position: {
    whisper: '아직 아니야.',
    crimes: [
      '다 된 걸 또 열어 보게 한 것도, 문 앞에서 돌아서게 한 것도 얘예요.',
      '남들이 먼저 들어가는 동안, 내 준비 탓만 하게 했고요.',
    ],
    comeback: '다 해 놓고도 내놓기 싫어질 수 있어요.',
    answer: '이 정도면 됐어.',
  },
  express: {
    whisper: '괜찮다고 해.',
    crimes: [
      '서운한 날에도 웃으면서 “괜찮아요”가 먼저 나오게 한 게 얘예요.',
      '그래 놓고 밤에는 혼자 다시 곱씹게 했고요.',
    ],
    comeback: '할 말이 있는데도 또 웃고 넘기기 쉬워요.',
    answer: '아니, 이건 말할래.',
  },
  reward: {
    whisper: '네 건 나중에 해.',
    crimes: [
      '남의 부탁에는 “네”가 먼저 나오게 하고, 내 차례는 뒤로 밀어 둔 게 얘예요.',
      '몫을 챙기려 하면 “욕심 같잖아” 하고 눈치까지 줬고요.',
    ],
    comeback: '또 남의 일부터 떠안기 쉬워요.',
    answer: '이번엔 내 거 먼저.',
  },
  rest: {
    whisper: '멈추면 끝이야.',
    crimes: [
      '쉬는 날에도 마음이 급하게 만든 게 얘예요.',
      '잠깐 앉으려 하면 “남들은 벌써 저만치 갔어” 하고 등을 떠밀었고요.',
    ],
    comeback: '지쳤는데도 일을 하나 더 얹기 쉬워요.',
    answer: '잠깐 쉬어도 안 무너져.',
  },
  self: {
    whisper: '폐 끼치지 마.',
    crimes: [
      '도와 달라는 말이 목까지 왔을 때, 도로 삼키게 한 게 얘예요.',
      '그러고는 “거봐, 넌 혼자잖아” 했고요.',
    ],
    comeback: '힘든 걸 또 혼자 들고 있기 쉬워요.',
    answer: '한 번만 부탁해 보자.',
  },
};

/** 가장 좋은 달에 들어오는 기운 */
export const GOOD_MONTH: Record<EnergyGroup, string> = {
  self: '내 편이 생기고, 내 목소리에 힘이 붙기 쉬운 때예요.',
  express: '말이 잘 나오고, 해 온 일이 눈에 보이기 쉬운 때예요.',
  reward: '애쓴 일이 제값으로 매겨지기 쉬운 때예요.',
  position: '이름이 불리고, 자리가 생기기 쉬운 때예요.',
  rest: '내 말을 받아 주고, 뒤를 봐주는 사람이 나타나기 쉬운 때예요.',
};

/** 가장 조심할 달에 들어오는 기운 */
export const CAREFUL_MONTH: Record<EnergyGroup, string> = {
  self: '고집이 세지고, 가까운 사람과 부딪히기 쉬워요.',
  express: '말이 앞서고, 일을 크게 벌이기 쉬워요.',
  reward: '챙길 일과 나갈 돈이 한꺼번에 몰리기 쉬워요.',
  position: '해야 할 일과 눈치 볼 일이 늘어나기 쉬워요.',
  rest: '생각이 많아져서 시작도 전에 돌아서기 쉬워요.',
};
