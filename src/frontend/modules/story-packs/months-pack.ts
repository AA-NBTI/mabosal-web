/**
 * 이야기 팩 2: 열두 달 길 안내 (유료 보고서)
 * - 무료 이야기에서 만난 마가 언제 다시 말을 거는지, 그 달에 무엇을 하면 되는지 알려 준다.
 * - 전문 용어는 evidence에만 두고, 화면에서는 '사주 근거 보기' 안에 접는다.
 */

import {
  spokenPeriod,
  type DayReason,
  type Energy,
  type EnergyGroup,
  type MeaningDay,
  type MonthFlow,
  type MonthTouch,
  type StoryPack,
} from '../../../modules/story-engine/index.js';
import { CAREFUL_MONTH, CONCERN_WEAK_ORDER, GOOD_MONTH, MA, type StoryConcern } from './ma-world.js';

interface EnergyMonthText {
  headline: string;
  work: string;
  money: string;
  people: string;
  act: string;
}

const MONTH_TEXT: Record<EnergyGroup, Record<Energy['side'], EnergyMonthText>> = {
  self: {
    calm: {
      headline: '내 자리를 또렷하게 하는 달',
      work: '내가 맡을 일과 아닐 일을 나누기 좋아요. 선을 그어도 미움받지 않아요.',
      money: '같이 내는 돈보다 내 이름으로 모으는 돈을 먼저 챙겨요.',
      people: '친구처럼 편한 사이가 잘 맞아요. 서로 다른 건 다른 대로 두고요.',
      act: '내가 할 일과 안 할 일을 한 줄씩 적어 보기.',
    },
    bold: {
      headline: '사람도 말도 많아지는 달',
      work: '경쟁할 일이 생기기 쉬워요. 맞서기보다 “같이 할래요?”를 먼저 꺼내 봐요.',
      money: '모임이나 갑작스러운 부탁으로 돈이 나가기 쉬워요. 월초에 쓸 만큼만 따로 빼 둬요.',
      people: '작은 말이 자존심 싸움으로 번지기 쉬워요. 먼저 웃는 쪽이 편해요.',
      act: '이번 달에 쓸 돈의 끝을 미리 정해 두기.',
    },
  },
  express: {
    calm: {
      headline: '손이 술술 풀리는 달',
      work: '만들고 정리하는 일이 잘 붙기 쉬워요. 미뤄 둔 결과물을 여기서 끝내요.',
      money: '꾸준히 한 일이 돈으로 이어지기 쉬워요. 오래 쓸 도구라면 하나쯤 바꿔도 좋아요.',
      people: '같이 먹고 걷는 시간이 약이에요. 거창한 말보다 밥 한 끼가 나아요.',
      act: '끝내지 못한 것 하나를 골라 이번 달에 마무리하기.',
    },
    bold: {
      headline: '할 말이 많아지는 달',
      work: '바꾸고 싶은 게 눈에 띄어요. 말하되, 상대의 체면은 남겨 둬요.',
      money: '돈 될 생각이 자주 떠올라요. 계약서의 작은 글씨까지 읽고 움직여요.',
      people: '매력이 잘 보이는 때예요. 다만 농담 섞인 직설은 한 번 삼켜요.',
      act: '보내기 전에 한 번 더 읽기. 메시지도, 계약서도요.',
    },
  },
  reward: {
    calm: {
      headline: '차곡차곡 쌓이는 달',
      work: '마감과 숫자를 잘 맞추면 믿음이 쌓여요. 화려하지 않아도 돼요.',
      money: '들어오고 나가는 돈이 차분해지기 쉬워요. 안 쓰는 구독부터 정리해요.',
      people: '지킬 수 있는 작은 약속이 큰 말보다 나아요.',
      act: '매달 나가는 돈을 한 번에 적어 보고, 하나만 끊기.',
    },
    bold: {
      headline: '돈도 사람도 크게 도는 달',
      work: '밖으로 나가야 일이 이어지기 쉬워요. 새로운 사람을 만나 봐요.',
      money: '들어오는 만큼 나가는 것도 커져요. 받자마자 남길 몫부터 떼어 둬요.',
      people: '새로운 자리에서 반가운 사람을 만나기 쉬워요. 오래된 사이라면 안 가 본 곳에 같이 가 봐요.',
      act: '돈이 들어온 날, 남길 몫부터 따로 옮기기.',
    },
  },
  position: {
    calm: {
      headline: '이름이 불리기 쉬운 달',
      work: '평가, 면접, 공식적인 자리에 힘을 써 볼 만해요. 해 온 일을 짧게 정리해 두고요.',
      money: '연봉이나 단가 이야기를 꺼내기 좋은 때예요. 말로 말고 글로 남겨요.',
      people: '예의를 지키는 만남이 편안해요. 소개받는 자리도 괜찮아요.',
      act: '해 온 일을 다섯 줄로 정리해서, 보여 줄 사람 정하기.',
    },
    bold: {
      headline: '어깨가 무거워지는 달',
      work: '급하고 어려운 일이 오기 쉬워요. 다 받지 말고, 순서를 정해 달라고 해요.',
      money: '세금이나 꼭 내야 할 돈을 먼저 떼어 둬요. 무리해서 빌리는 건 미뤄요.',
      people: '바빠서 연락이 뜸해지기 쉬워요. 짧게라도 먼저 안부를 물어요.',
      act: '맡은 일을 다 적고, 하나는 미뤄 달라고 말하기.',
    },
  },
  rest: {
    calm: {
      headline: '기댈 곳이 생기는 달',
      work: '윗사람이나 먼저 가 본 사람에게 물어보기 좋아요. 물어보면 길이 짧아져요.',
      money: '계약, 보증금, 오래 가져갈 것을 차분히 살펴보기 좋아요.',
      people: '따뜻한 말이 오가기 쉬워요. 힘들다고 말해도 괜찮은 달이에요.',
      act: '물어보고 싶던 것 하나를, 잘 아는 사람에게 물어보기.',
    },
    bold: {
      headline: '혼자 생각이 깊어지는 달',
      work: '공부하고 파고들기 좋아요. 남들이 안 보는 걸 찾아낼 수 있어요.',
      money: '남들이 다 한다는 데는 한 번 더 의심해요. 직접 확인한 것만 믿고요.',
      people: '여럿보다 한 사람과 길게 이야기해요. 말이 없다고 넘겨짚지는 말고요.',
      act: '배우고 싶던 것 하나를 하루 20분만 해 보기.',
    },
  },
};

const FLOW_LABEL: Record<MonthFlow, string> = {
  best: '행운달 · 가장 열리기 쉬운 달',
  careful: '마기달 · 가장 조심할 달',
  push: '행운달 · 밀고 나가기 좋은 달',
  slow: '마기달 · 천천히 갈 달',
  steady: '평달 · 차분히 다지는 달',
};

const TOUCH_TEXT: Record<Exclude<MonthTouch, 'none'>, string> = {
  'self-shake': '내 자리가 흔들리기 쉬워요. 이사나 이동, 일정 변경은 하루 더 보고 정해요.',
  'self-bond': '손잡아 주는 사람이 나타나기 쉬워요. 같이 하자는 말을 흘려듣지 마세요.',
  shake: '묵혀 둔 일이 다시 올라오기 쉬워요. 먼저 꺼내서 정리해요.',
  bond: '주변과 손발이 잘 맞기 쉬운 달이에요.',
};

const GOOD_DAY_TEXT: Record<Exclude<DayReason, 'shake'>, string> = {
  helper: '도와주는 사람을 만나기 쉬운 날',
  bond: '손발이 잘 맞기 쉬운 날',
  match: '마음이 통하기 쉬운 날',
  needed: '나에게 필요한 힘이 들어오는 날',
  support: '뒤에서 힘을 보태 주는 날',
};

const SEASONS = ['봄', '여름', '가을', '겨울'];

const LINE_LABEL: Record<Exclude<StoryConcern, 'all'>, string> = { work: '일', money: '돈', people: '사람' };

export interface MonthStory {
  flow: MonthFlow;
  flowLabel: string;
  periodText: string;
  headline: string;
  /** 마가 끼어드는 달에만 있다 */
  ma?: string;
  notes: string[];
  lines: Array<{ label: string; text: string }>;
  act: string;
  goodDays: Array<{ label: string; why: string }>;
  avoidDays: string[];
  evidence: string[];
}

export interface TwelveMonthsStory {
  whisper: string;
  answer: string;
  bestPeriod: string;
  carefulPeriod: string;
  seasons: Array<{ name: string; from: string; months: MonthStory[] }>;
}

/** 좋은 날마다 이유를 붙인다. 같은 달에는 되도록 서로 다른 이유를 고른다 */
export function explainGoodDays(days: MeaningDay[]): Array<{ label: string; why: string }> {
  const used = new Set<DayReason>();
  return days.map(day => {
    const reasons = day.reasons.filter((r): r is Exclude<DayReason, 'shake'> => r !== 'shake');
    const reason = reasons.find(r => !used.has(r)) ?? reasons[0];
    if (!reason) return { label: day.label, why: '무난하게 움직이기 좋은 날' };
    used.add(reason);
    return { label: day.label, why: GOOD_DAY_TEXT[reason] };
  });
}

export const MONTHS_PACK: StoryPack<StoryConcern, TwelveMonthsStory> = {
  id: 'twelve-months',
  weakOrder: CONCERN_WEAK_ORDER,
  tell(reading, concern) {
    const { weak, best, careful } = reading;
    const ma = MA[weak.group];
    const order = (['work', 'money', 'people'] as const).slice().sort((a, b) => Number(b === concern) - Number(a === concern));

    const months = reading.months.map((m): MonthStory => {
      const lead = MONTH_TEXT[m.lead.group][m.lead.side];
      const base = MONTH_TEXT[m.base.group][m.base.side];
      const text = { work: lead.work, money: base.money, people: base.people };
      const isFilled = m.lead.group === weak.group || m.base.group === weak.group;
      const maLine: Partial<Record<MonthFlow, string>> = {
        best: '마 목소리가 작아지기 쉬워요. 미뤄 둔 일은 여기서 꺼내요.',
        careful: `“${ma.whisper}” 마가 다시 말을 걸기 쉬워요. ${ma.comeback} 그럴 땐 “${ma.answer}” 한마디면 돼요.`,
        slow: `“${ma.whisper}” 이 말이 들리면 “또 너구나” 하고 넘겨요.`,
      };
      const maText = maLine[m.flow];
      return {
        flow: m.flow,
        flowLabel: FLOW_LABEL[m.flow],
        periodText: spokenPeriod(m.period),
        headline: m.flow === 'careful' ? '하나만 붙들고 쉬어 가는 달' : lead.headline,
        ...(maText ? { ma: maText } : {}),
        notes: [
          ...(m.why ? [m.why] : []),
          ...(m.flow === 'best' ? [GOOD_MONTH[reading.bestEnergy]] : []),
          ...(m.flow === 'careful' ? [CAREFUL_MONTH[m.base.group]] : []),
          ...(isFilled && m.flow !== 'careful' && m.flow !== 'slow' ? ['약하던 자리에 힘이 들어오는 달이에요.'] : []),
          ...(m.touch === 'none' ? [] : [TOUCH_TEXT[m.touch]]),
        ],
        lines: order.map(key => ({ label: LINE_LABEL[key], text: text[key] })),
        act: m.flow === 'careful' ? '새로 벌이지 말고, 하던 일 하나만 끝까지 하기. 큰 결정은 다음 달로 미뤄요.' : lead.act,
        goodDays: explainGoodDays(m.goodDays),
        avoidDays: m.avoidDays.map(d => d.label),
        evidence: [...m.evidence, ...m.goodDays.map(d => d.evidence), ...m.avoidDays.map(d => d.evidence)],
      };
    });

    const size = Math.ceil(months.length / SEASONS.length);
    return {
      whisper: ma.whisper,
      answer: ma.answer,
      bestPeriod: spokenPeriod(best.period),
      carefulPeriod: spokenPeriod(careful.period),
      seasons: SEASONS.map((name, i) => ({
        name,
        from: reading.months[i * size]?.period.from ?? '',
        months: months.slice(i * size, (i + 1) * size),
      })).filter(s => s.months.length > 0),
    };
  },
};
