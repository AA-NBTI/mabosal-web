/**
 * 이야기 팩 3: 접힌 쪽지 (유료 보고서의 첫 화면)
 * - 무료 이야기의 마지막 장면을 잇고, 손님이 제일 궁금한 답부터 한 장에 적는다.
 */

import { spokenPeriod, type EnergyGroup, type StoryPack } from '../../../modules/story-engine/index.js';
import { DOORS, STRENGTHS } from './door-pack.js';
import { CAREFUL_MONTH, CONCERN_WEAK_ORDER, GOOD_MONTH, MA, type StoryConcern } from './ma-world.js';
import { explainGoodDays } from './months-pack.js';

const SEAT: Record<EnergyGroup, string> = {
  position: '이름이 불리는 자리',
  express: '속을 꺼내 놓는 자리',
  reward: '내 몫을 챙기는 자리',
  rest: '멈춰서 쉬는 자리',
  self: '내 편이 있는 자리',
};

const QUESTION: Record<StoryConcern, string> = {
  work: '일, 언제 풀려요?',
  money: '돈, 언제 모여요?',
  people: '사람, 언제 편해져요?',
  all: '나, 언제 풀려요?',
};

export interface PaidNoteStory {
  /** 무료 이야기를 읽고 온 손님에게 */
  continued: { scene: string; lines: string[] };
  /** 바로 구매한 손님에게 */
  first: { scene: string; lines: string[] };
  question: string;
  goodPeriod: string;
  goodText: string;
  goodDays: Array<{ label: string; why: string }>;
  avoidDays: string[];
  why: string;
  strength: string;
  carefulPeriod: string;
  carefulText: string;
  action: [string, string];
}

export const NOTE_PACK: StoryPack<StoryConcern, PaidNoteStory> = {
  id: 'folded-note',
  weakOrder: CONCERN_WEAK_ORDER,
  tell(reading, concern) {
    const { weak, strong, best, careful } = reading;
    const ma = MA[weak.group];
    const strength = STRENGTHS[strong.group];
    const isEmpty = weak.count === 0 || (weak.group === 'self' && weak.count === 1);

    return {
      continued: {
        scene: '세 번째 등불 아래. 접힌 쪽지를 펼친다.',
        lines: [
          '잘 왔어요. 문 앞에서 돌아서지 않고, 여기까지 걸어왔네요.',
          `“${ma.whisper}” 그 말, 이제 누가 한 말인지 알죠?`,
          '그럼 제일 궁금한 것부터 적을게요.',
        ],
      },
      first: {
        scene: '비 오는 밤의 찻집. 찻잔 아래 접힌 쪽지가 있다.',
        lines: [
          '어서 와요. 사주부터 펼쳐 봤어요. 못나서 막힌 게 아니더라고요.',
          `“${ma.whisper}” 혹시 이런 생각, 자주 들었어요? 약한 자리에 앉아 그렇게 속삭이는 게 있어요. 여기서는 그걸 마라고 불러요.`,
          '그럼 제일 궁금한 것부터 적을게요.',
        ],
      },
      question: QUESTION[concern],
      goodPeriod: spokenPeriod(best.period),
      goodText: GOOD_MONTH[reading.bestEnergy],
      goodDays: explainGoodDays(best.goodDays),
      avoidDays: best.avoidDays.map(d => d.label),
      why: `${SEAT[weak.group]}가 ${isEmpty ? '비어' : '약해'} 있어서, 거기 앉은 마가 “${ma.whisper}” 하고 붙잡았어요.`,
      strength: `${strength.label}이 제일 세요. ${strength.lines[0]}`,
      carefulPeriod: spokenPeriod(careful.period),
      carefulText: `${CAREFUL_MONTH[careful.base.group]} 큰 결정은 이 한 달만 미뤄요.`,
      action: [...DOORS[weak.group].action[concern]] as [string, string],
    };
  },
};
