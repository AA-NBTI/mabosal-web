/**
 * 《당기시오》(/story) 판정과 문장
 * - 사주에서 가장 약한 기운이 '막힌 문'을, 가장 강한 기운이 '손님의 힘'을 정한다.
 * - 문장은 모두 미리 써 두고 사주 값과 고른 고민으로 고른다 (AI 미사용).
 * - 결과를 약속하지 않고, 날짜는 양력 기간으로만 말한다.
 */

import type { MabosalSessionState } from '../../../modules/phase13/phase13-types.js';
import { getSolarPeriodLabel } from '../../../modules/daily-fortune/auspicious-day-engine.js';
import { buildDynamicMonthlyScores, extractReportContext } from '../../components/tier-templates.js';
import { appState } from '../../state/app-state.js';
import { buildYear2027MonthDetails } from '../../views/Year2027StoryEngine.js';

export type StoryConcern = 'work' | 'money' | 'people' | 'all';
/** 십신 묶음: 비겁(나·내 편) 식상(표현) 재성(대가) 관성(인정·자리) 인성(생각·쉼) */
export type EnergyGroup = 'self' | 'express' | 'reward' | 'position' | 'rest';

export const STORY_CONCERNS: ReadonlyArray<{ id: StoryConcern; label: string; hint: string }> = [
  { id: 'work', label: '일', hint: '해도 해도 제자리' },
  { id: 'money', label: '돈', hint: '버는데 안 남아' },
  { id: 'people', label: '사람', hint: '나만 애쓰는 기분' },
  { id: 'all', label: '그냥 다', hint: '뭐가 문제인지도 모르겠어' },
];

type ConcernText = Record<StoryConcern, readonly [string, string]>;

export interface DoorText {
  name: string;
  /** 비어 있는 기운을 풀어 쓴 말 */
  lack: string;
  narration: string;
  lines: readonly string[];
  punch: string;
  /** "대신 ○○ 거면 이때예요" */
  whenVerb: string;
  /** "○○ 좋은 날" */
  dayPhrase: string;
  farewell: string;
  scene: ConcernText;
  action: ConcernText;
}

export const DOORS: Record<EnergyGroup, DoorText> = {
  position: {
    name: '초인종 달린 문',
    lack: '이름이 불리는 자리, 인정받는 자리의 기운이',
    narration: '닫힌 문 하나. 그 옆에 작은 초인종이 있다.',
    lines: ['안에 사람이 있어요. 온 걸 모를 뿐이에요.', '문 앞에서 옷매무새만 다시 고쳤잖아요. 준비가 덜 된 것 같아서.'],
    punch: '못해서 안 열린 게 아니에요. 왔다고 말을 안 한 거예요.',
    whenVerb: '초인종을 누를',
    dayPhrase: '초인종 누르기',
    farewell: '이번엔 준비하는 데 말고, 문 여는 데 써요.',
    scene: {
      work: ['할 만큼 했는데 꿈쩍도 안 하죠?', '어젯밤에도 다 된 파일을 또 열었고요. 고칠 데도 없는데.'],
      money: ['신청서든 연봉 얘기든, 그 앞에서 며칠을 보내죠?', '그러다 마감 날 밤에 "다음에 하지 뭐" 하고 창을 닫고요.'],
      people: ['먼저 연락하려다 지운 메시지, 꽤 되죠?', '상대도 기다렸을지 모르는데, "바쁘겠지" 하고 말았고요.'],
      all: ['안 되는 게 많다기보다, 시작 직전에 자꾸 멈추죠?', '조금만 더 준비하면 될 것 같아서. 그 조금이 벌써 몇 달째고요.'],
    },
    action: {
      work: ['내가 한 일을 종이 한 장에 적어 두기.', '두 장은 안 돼요. 또 고칠 거니까.'],
      money: ['신청할 것 하나만 골라 마감일을 달력에 적기.', '완벽한 서류보다, 낸 서류가 먼저예요.'],
      people: ['지웠던 메시지 하나만 다시 보내기.', '길게 말고, "잘 지내?"면 돼요.'],
      all: ['미뤄 둔 것 하나를 골라 시작하는 날을 정하기.', '준비 끝나는 날 말고, 시작하는 날로요.'],
    },
  },
  express: {
    name: '안에서 잠긴 문',
    lack: '속을 꺼내 놓는 기운이',
    narration: '문틈으로 불빛이 새어 나온다. 자물쇠는 안쪽에 있다.',
    lines: ['밖에서 아무리 두드려도 소용없어요.', '다들 못 들어온 거지, 안 들어온 게 아니에요.'],
    punch: '아무도 몰라준 게 아니에요. 열쇠가 내 주머니에 있었던 거예요.',
    whenVerb: '속에 있는 말을 꺼낼',
    dayPhrase: '말 꺼내기',
    farewell: '이번엔 속에 담아 두지 말고, 꺼내는 데 써요.',
    scene: {
      work: ['회의 끝나고 자리에 앉으면, 그제야 할 말이 떠오르죠?', '다들 결과만 보고 넘어가고요. 얼마나 애썼는지는 말을 안 했으니까.'],
      money: ['이걸로 돈 좀 벌겠다 싶은 계획, 머릿속에 몇 개 있죠?', '그런데 아직 아무한테도 말 안 했고요. 괜히 비웃을까 봐.'],
      people: ['누가 서운하게 해도 "괜찮아"부터 나오죠?', '그래 놓고 집에 와서 씻다가, 그제야 할 말이 생각나고요.'],
      all: ['무슨 일 있냐고 물으면 "아니야"라고 하죠?', '실은 할 말이 너무 많아서, 어디서부터 꺼낼지 모르는 건데.'],
    },
    action: {
      work: ['끝낸 일 하나를 한 줄로 말해 보기.', '"이거 제가 했어요." 그거면 돼요.'],
      money: ['계획 하나를 믿는 사람 한 명에게 말해 보기.', '말로 꺼내야 빈틈이 보여요.'],
      people: ['"괜찮아" 대신 "나 그거 조금 서운했어"를 한 번만 말해 보기.', '제일 편한 사람한테요.'],
      all: ['하고 싶은 말을 휴대폰에 세 줄만 적기.', '안 보내도 돼요. 꺼내는 게 먼저예요.'],
    },
  },
  reward: {
    name: '남만 들여보낸 문',
    lack: '일한 값, 내 몫을 챙기는 기운이',
    narration: '활짝 열린 문. 안으로 들어간 발자국만 가득하다.',
    lines: ['뒤에 오는 사람 문 잡아 주느라, 정작 본인은 비 맞고 서 있었네요.', '다들 고맙다고는 했을 거예요. 들어가면서.'],
    punch: '착해서 손해 본 게 아니에요. 들어갈 차례라고 말을 안 한 거예요.',
    whenVerb: '내 몫을 말할',
    dayPhrase: '내 몫 말하기',
    farewell: '이번엔 나를 들여보내는 데 써요.',
    scene: {
      work: ['급한 일은 이상하게 다 나한테 오죠?', '잘 끝내 주면, 고맙다는 말 대신 다음 일이 오고요.'],
      money: ['버는데 안 남죠?', '밥값도 선물값도, 먼저 내는 사람이 정해져 있는 것 같고요.'],
      people: ['필요할 때만 찾는 사람, 몇 명 떠오르죠?', '그 부탁 다 들어줬는데, 정작 내가 힘들 땐 조용했고요.'],
      all: ['남의 일은 다 풀어 줬는데, 내 일만 그대로죠?', '"내 건 나중에 하지 뭐." 그 나중이 한 번도 안 왔고요.'],
    },
    action: {
      work: ['다음 부탁이 오면 "언제까지예요?"부터 묻기.', '"네" 하기 전에요.'],
      money: ['이번 달에 남 대신 낸 돈을 전부 적어 보기.', '돌려받으란 게 아니에요. 한번 보라는 거예요.'],
      people: ['부탁 하나만 정중하게 거절해 보기.', '그걸로 멀어질 사이인지도 알게 돼요.'],
      all: ['하루 30분, 내 일부터 먼저 하기.', '남의 일은 그다음에요.'],
    },
  },
  rest: {
    name: '회전문',
    lack: '멈춰서 생각하고 쉬는 기운이',
    narration: '쉬지 않고 도는 회전문. 바닥에 둥근 발자국이 겹겹이 찍혀 있다.',
    lines: ['진짜 열심히 걸었는데, 돌아보면 같은 자리였죠?', '회전문은 계속 걷는다고 나가지는 문이 아니에요.'],
    punch: '느려서 그런 게 아니에요. 한 번도 안 멈춰서, 나갈 틈을 못 본 거예요.',
    whenVerb: '밖으로 나설',
    dayPhrase: '밖으로 나서기',
    farewell: '이번엔 잠깐 멈췄다가, 나갈 곳을 보고 써요.',
    scene: {
      work: ['하나 끝내면 바로 다음 거. 쉬지 않고 달렸죠?', '그런데 돌아보면 작년이랑 비슷한 자리고요.'],
      money: ['벌면서도 또 벌 궁리, 하루도 안 쉬었죠?', '통장을 차분히 들여다본 게 언제인지 기억도 안 나고요.'],
      people: ['사람 만나고 온 날, 더 지쳐서 눕죠?', '그러고도 또 약속을 잡고요. 혼자 있으면 뒤처지는 것 같아서.'],
      all: ['바쁜데, 뭐 때문에 바쁜지 모르겠죠?', '멈추면 무너질 것 같아서, 피곤한 채로 계속 걸었고요.'],
    },
    action: {
      work: ['일주일에 한 번, 두 시간은 아무 일도 잡지 않기.', '그때 나갈 틈이 보여요.'],
      money: ['한 달에 하루, 통장만 차분히 들여다보기.', '돈이 어디서 도는지 보여요.'],
      people: ['한 달에 한 번, 약속 없는 주말 만들기.', '심심해야 진짜 보고 싶은 사람이 떠올라요.'],
      all: ['하던 일 세 가지를 적고, 하나는 잠깐 내려놓기.', '그만두는 게 아니라 멈추는 거예요.'],
    },
  },
  self: {
    name: '둘이 미는 문',
    lack: '내 편이 되어 주는 기운이',
    narration: '크고 무거운 두 짝 문. 손잡이가 양쪽에 하나씩 달려 있다.',
    lines: ['이 문을 혼자 밀었어요? 원래 둘이 여는 문인데.', '그러니 온몸으로 밀어도 한쪽만 들썩였죠.'],
    punch: '약해서 못 연 게 아니에요. 부탁을 안 해 본 거예요.',
    whenVerb: '같이 하자고 말할',
    dayPhrase: '같이 하자고 말하기',
    farewell: '이번엔 혼자 말고, 옆 사람이랑 같이 밀어요.',
    scene: {
      work: ['"제가 할게요"가 입에 붙었죠?', '설명하느니 내가 하는 게 빠르니까, 결국 혼자 다 하고요.'],
      money: ['돈 걱정은 아무한테도 말 안 했죠?', '물어보면 금방 알 일을, 혼자 찾아보다 새벽이 됐고요.'],
      people: ['힘들 때 전화할 사람을 찾다가, 그냥 화면을 껐죠?', '폐 끼치는 것 같아서. 남의 전화는 다 받아 줬으면서.'],
      all: ['여기까지 거의 혼자 왔죠?', '도와 달라는 말이 목까지 왔다가, 다시 내려갔고요.'],
    },
    action: {
      work: ['한 사람에게 "이것 좀 같이 봐 줄래요?" 말해 보기.', '작은 일일수록 좋아요.'],
      money: ['돈 얘기를 할 수 있는 사람 한 명을 정하기.', '은행 창구 직원이어도 괜찮아요.'],
      people: ['힘들다는 말을 한 사람에게만 해 보기.', '해결해 달라는 게 아니라, 알아 달라고요.'],
      all: ['혼자 하던 것 하나를 골라, 같이 할 사람 찾기.', '잘하는 사람 말고, 편한 사람으로요.'],
    },
  },
};

const STRENGTHS: Record<EnergyGroup, { label: string; lines: readonly [string, string]; praise: string }> = {
  self: {
    label: '버티고 지키는 기운',
    lines: ['다들 그만둘 때도 마지막까지 남아 있던 사람이에요.', '한번 정하면 잘 안 흔들려요. 그거 아무나 못 해요.'],
    praise: '끝까지 버티는 그 힘, 틀린 적 없어요.',
  },
  express: {
    label: '만들어 내는 기운',
    lines: ['맡기면 뭐라도 만들어 내는 사람이에요.', '빈손으로 끝나는 걸 못 견디죠. 손도 빠르고, 감도 좋고.'],
    praise: '뭐든 만들어 내는 그 힘, 틀린 적 없어요.',
  },
  reward: {
    label: '현실을 챙기는 기운',
    lines: ['누가 뭐가 필요한지 제일 먼저 알아채는 사람이에요.', '계산도 빠르고, 한 약속은 지키고.'],
    praise: '알뜰하게 챙기는 그 마음, 틀린 적 없어요.',
  },
  position: {
    label: '책임지는 기운',
    lines: ['맡은 일은 아파도 끝내는 사람이에요.', '남들이 대충 넘어가도, 혼자 기준을 지키고요.'],
    praise: '끝까지 책임지는 그 힘, 틀린 적 없어요.',
  },
  rest: {
    label: '생각하고 준비하는 기운',
    lines: ['남들이 "이 정도면 됐지" 할 때, 혼자 틀린 글자를 찾아내는 사람이에요.', '한 번 볼 걸 세 번 보고요. 그래서 실수가 적어요.'],
    praise: '꼼꼼하게 준비하는 그 힘, 틀린 적 없어요.',
  },
};

/** 가장 좋은 달에 들어오는 기운 */
const GOOD_MONTH: Record<EnergyGroup, string> = {
  self: '내 편이 생기고, 내 목소리에 힘이 붙기 쉬운 때예요.',
  express: '말이 잘 나오고, 해 온 일이 눈에 보이기 쉬운 때예요.',
  reward: '애쓴 일이 제값으로 매겨지기 쉬운 때예요.',
  position: '이름이 불리고, 자리가 생기기 쉬운 때예요.',
  rest: '내 말을 받아 주고, 뒤를 봐주는 사람이 나타나기 쉬운 때예요.',
};

/** 가장 조심할 달에 들어오는 기운 */
const CAREFUL_MONTH: Record<EnergyGroup, string> = {
  self: '고집이 세지고, 가까운 사람과 부딪히기 쉬워요.',
  express: '말이 앞서고, 일을 크게 벌이기 쉬워요.',
  reward: '챙길 일과 나갈 돈이 한꺼번에 몰리기 쉬워요.',
  position: '해야 할 일과 눈치 볼 일이 늘어나기 쉬워요.',
  rest: '생각이 많아져서 "역시 아직 아니야" 하고 돌아서기 쉬워요.',
};

const ELEMENTS = ['목', '화', '토', '금', '수'] as const;
type ElementKor = (typeof ELEMENTS)[number];
/** 일간 오행에서 상생 순서로 몇 칸 떨어졌는지에 따른 십신 묶음 */
const GROUP_BY_DISTANCE: readonly EnergyGroup[] = ['self', 'express', 'reward', 'position', 'rest'];

const STEM_ELEMENT: Record<string, ElementKor> = {
  갑: '목', 을: '목', 병: '화', 정: '화', 무: '토', 기: '토', 경: '금', 신: '금', 임: '수', 계: '수',
};

const TEN_GOD_GROUP: Record<string, EnergyGroup> = {
  비견: 'self', 겁재: 'self', 식신: 'express', 상관: 'express', 편재: 'reward', 정재: 'reward',
  편관: 'position', 정관: 'position', 편인: 'rest', 정인: 'rest',
};

/** 약한 기운이 여럿일 때, 고른 고민과 가까운 문을 먼저 고른다 */
const CONCERN_PRIORITY: Record<StoryConcern, readonly EnergyGroup[]> = {
  work: ['position', 'express', 'reward', 'rest', 'self'],
  money: ['reward', 'express', 'position', 'self', 'rest'],
  people: ['express', 'self', 'reward', 'rest', 'position'],
  all: ['rest', 'express', 'position', 'reward', 'self'],
};

const COUNT_KOR = ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'];

export type EnergyCounts = Record<EnergyGroup, number>;

export function pickDoor(counts: EnergyCounts, concern: StoryConcern): EnergyGroup {
  const min = Math.min(...Object.values(counts));
  return CONCERN_PRIORITY[concern].find(group => counts[group] === min) ?? 'position';
}

/** '양력 6월 6일~7월 6일' → '2027년 6월 6일부터 7월 6일까지' */
export function toSpokenPeriod(year: number, month: number): string {
  const [from, to] = getSolarPeriodLabel(year, month).replace(/^양력\s*/, '').split('~').map(part => part.trim());
  return `${/^\d{4}년/.test(from) ? from : `${year}년 ${from}`}부터 ${to}까지`;
}

export interface DoorStory {
  door: EnergyGroup;
  strength: EnergyGroup;
  doorName: string;
  punch: string;
  doorNarration: string;
  dayPhrase: string;
  goodDays: number;
  avoidDays: number;
  goodPeriod: string;
  carefulPeriod: string;
  timeUnknown: boolean;
  chapters: { door: string[]; hands: string[]; lock: string[]; when: string[]; action: [string, string]; careful: string; exit: string[] };
}

export function buildDoorStory(session: MabosalSessionState, concern: StoryConcern): DoorStory {
  const state = { ...appState.getState(), sessionState: session, productOutputSet: null };
  const ctx = extractReportContext(state);
  const byElement: Record<ElementKor, number> = {
    목: ctx.woodCount, 화: ctx.fireCount, 토: ctx.earthCount, 금: ctx.metalCount, 수: ctx.waterCount,
  };
  const pillars = session.fact.four_pillars;
  const dayIdx = ELEMENTS.indexOf(STEM_ELEMENT[pillars.day.stem] ?? '토');
  const counts = Object.fromEntries(
    GROUP_BY_DISTANCE.map((group, i) => [group, byElement[ELEMENTS[(dayIdx + i) % 5]]])
  ) as EnergyCounts;

  const max = Math.max(...Object.values(counts));
  const engineTop = GROUP_BY_DISTANCE[(ELEMENTS.indexOf(ctx.dominantElement.charAt(0) as ElementKor) - dayIdx + 5) % 5];
  const strength = engineTop && counts[engineTop] === max ? engineTop : GROUP_BY_DISTANCE.find(g => counts[g] === max) ?? 'self';
  const strengthTied = GROUP_BY_DISTANCE.filter(g => counts[g] === max).length > 1;
  const door = pickDoor(counts, concern);

  const months = buildYear2027MonthDetails(state, ctx, buildDynamicMonthlyScores(state, 2027));
  const good = months.find(m => m.isPeak) ?? months[0];
  const careful = months.find(m => m.isDip) ?? months[months.length - 1];
  const goodStem = TEN_GOD_GROUP[good.stemTenGod] ?? 'self';
  const goodBranch = TEN_GOD_GROUP[good.branchTenGod] ?? goodStem;
  // 막힌 문의 기운이 마침 들어오는 달이면 그 이야기를 먼저 한다
  const doorOpens = goodStem === door || goodBranch === door;
  const goodGroup = doorOpens ? door : goodStem;

  const doorText = DOORS[door];
  const strengthText = STRENGTHS[strength];
  const timeUnknown = !pillars.hour;
  const letters = timeUnknown ? '여섯 글자' : '여덟 글자';
  const lackCount = counts[door];
  // 비겁은 '나' 자신(일간)도 한 글자로 세므로, 하나뿐이면 나 말고는 없다는 뜻이다
  const lackLine =
    lackCount === 0
      ? `${doorText.lack} 겉으로는 <strong>하나도 없어요.</strong>`
      : door === 'self' && lackCount === 1
        ? `${doorText.lack} 겉으로는 <strong>나 하나뿐이에요.</strong>`
        : `${doorText.lack} 겉으로는 <strong>${COUNT_KOR[lackCount]} 개</strong>. 제일 적은 쪽이에요.`;
  const goodPeriod = toSpokenPeriod(2027, good.month);
  const carefulPeriod = toSpokenPeriod(2027, careful.month);

  return {
    door,
    strength,
    doorName: doorText.name,
    punch: doorText.punch,
    doorNarration: doorText.narration,
    dayPhrase: doorText.dayPhrase,
    goodDays: good.luckyDays.length,
    avoidDays: good.cautionDays.length,
    goodPeriod,
    carefulPeriod,
    timeUnknown,
    chapters: {
      door: [...doorText.scene[concern]],
      hands: [
        '손부터 봅시다. 힘이 없어서 못 연 건지, 아닌지.',
        `여기, ${strengthText.label}이 <strong>${COUNT_KOR[max]} 개</strong>. ${letters} 중에 제일 많${strengthTied ? '은 쪽이에요' : '아요'}.`,
        ...strengthText.lines,
        '힘은 넘쳐요. 그러니까 이렇게 오래 밀었지.',
      ],
      lock: ['이제 문을 볼까요.', lackLine, ...doorText.lines],
      when: [
        `누르고 당기는 데도 때가 있어요. <strong>${goodPeriod}.</strong>`,
        `${doorOpens ? `${lackCount === 0 ? '비어 있던' : '모자라던'} 그 기운이 마침 들어와요. ` : ''}${GOOD_MONTH[goodGroup]}`,
        `다 풀린다는 말은 안 해요. 대신 ${doorText.whenVerb} 거면, 이때예요.`,
      ],
      action: [...doorText.action[concern]] as [string, string],
      careful: `${CAREFUL_MONTH[TEN_GOD_GROUP[careful.branchTenGod] ?? 'self']} 큰 결정은 이 한 달만 미뤄요.`,
      exit: ['제일 잘하는 거잖아요. 미는 거.', `${strengthText.praise} <strong>쓸 데가 여기였던 거지.</strong>`, doorText.farewell],
    },
  };
}
