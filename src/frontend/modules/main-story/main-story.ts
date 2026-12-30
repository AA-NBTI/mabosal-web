/**
 * 첫 화면 웹툰 4~16컷. 사주에서 읽은 사실로 대사와 그림을 고른다 (대본: docs/stories/webtoon-2027.md)
 * - 신년운 엔진과 같은 설계(planYearStory)를 쓰므로 유료 결과와 말이 어긋나지 않는다
 * - 유료 첫 장면(복삼재, 천을귀인의 해, 창고에 든 기운)은 여기서 이름을 말하지 않는다
 */

import { STEM_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FourPillars } from '../../../core/types.js';
import { BRANCH_ANIMAL, type NatalPosition } from '../../../modules/luck/month-kind-engine.js';
import { planYearStory, readNatalSals, type YearSignsFact, type YearStoryPlan } from '../../../modules/year-signs/index.js';
import { ELEMENT_WORD } from '../month-flow/self-intro.js';
import type { SelfIntroFact } from '../month-flow/self-intro.js';
import { readGwimunFacts } from '../sal-story/gwimun-facts.js';
import { pickJosa } from '../text/josa.js';
import { POWER_ORDER, POWER_VERB, STEM_TEXT, type OpeningFear } from '../year-story/texts-2027.js';
import type { YearStoryInput } from '../year-story/index.js';
import { FEAR_LINE, HAND_LINE, NEED_LINE, PAIR_LINE, POWER_MA, PRESSED_LINE, SAL_MA, TREASURE_LINE } from './texts.js';

const YEAR = 2027;

/** 2컷에서 고른 것 */
export type StoryTopic = 'work' | 'money' | 'people' | 'all';
export const TOPIC_LABEL: Record<StoryTopic, string> = { work: '일', money: '돈', people: '사람', all: '그냥 다' };
const TOPIC_ASK: Record<StoryTopic, string> = {
  work: '이런 손을 가지고, 왜 일만 잡으면 다 와서 멈췄을까요.',
  money: '이런 손을 가지고, 왜 돈 앞에서는 다 와서 멈췄을까요.',
  people: '이런 손을 가지고, 왜 사람 앞에서는 다 와서 멈췄을까요.',
  all: '이런 손을 가지고, 왜 다 와서 멈췄을까요.',
};

export interface StoryCut {
  /** 대본의 컷 번호 */
  no: number;
  img: string;
  /** 굵은 글씨는 ** 로 표시한다 */
  lines: string[];
  /** 크게 띄우는 마지막 한 줄 */
  punch?: string;
}

export interface MainStory {
  acts: Array<{ title: string; cuts: StoryCut[] }>;
  /** 귀문관살 풀이를 권할 수 있는 사주인가 */
  hasGwimun: boolean;
}

const COUNT = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱'];
const NINES = ['아홉', '열아홉', '스물아홉', '서른아홉', '마흔아홉', '쉰아홉', '예순아홉', '일흔아홉', '여든아홉', '아흔아홉'];
const BORN_AT: Record<NatalPosition, string> = { year: '태어난 해', month: '태어난 달', day: '태어난 날', hour: '태어난 시간' };
const CH = (n: number): string => `/assets/chapters/ch-${String(n).padStart(2, '0')}.jpg`;
const GATE = (n: number): string => `/assets/stories/gwimun/gwimun-0${n}.jpg`;

/** 살마다 가장 가까운 그림. 새 그림이 나오면 여기만 바꾼다 */
const SAL_IMG: Record<string, string> = {
  gwi_mun: GATE(2), won_jin: CH(7), baek_ho: CH(13), goe_gang: CH(16), yang_in: CH(19), geob_sal: CH(24), mang_sin: CH(11), yuk_hae: CH(9),
};
const NEED_IMG = { 목: CH(9), 화: GATE(5), 토: CH(23), 금: CH(6), 수: CH(25) } as const;

/** 드문 정도를 사람 수로 말한다 */
function peopleOf(oneIn: number): string {
  if (oneIn >= 100) return '이백 명을 모아도 한 명 있을까 말까 해요.';
  if (oneIn >= 20) return '스무 명을 모아도 한 명 찾기 어려워요.';
  if (oneIn >= 9) return '열 명을 모아도 한 명 있을까 말까 해요.';
  return '일곱 명을 모아야 한 명쯤 있어요.';
}
const DAYS: Record<string, string> = { il_deok: '닷새', il_munchang: '엿새', il_jaego: '나흘', il_gwi: '나흘', il_geumyeo: '나흘', il_rok: '나흘' };

/** 16컷의 마지막 말. 무엇이 오는지는 말하지 않고, 오는 것이 있다는 것까지만 말한다 */
function hookOf(plan: YearStoryPlan, branches: EarthlyBranch[], waiting: string): string[] {
  const { turn, signs } = plan;
  if (turn.gift === 'bok_samjae') {
    return ['그런데 {N} 삼재에는 **이름이 하나 더 있어요.**', ...(turn.answersLack ? [`${waiting} 언제 오는지도, 그 이름 안에 있고요.`] : [])];
  }
  if (turn.gift === 'hidden_need') {
    return [
      signs.opening === 'bokeum' ? '그런데 돌아오는 그 글자, **속에 뭐가 들어 있어요.**' : '그런데 그 양이 딛고 선 땅, **속에 뭐가 들어 있어요.**',
      branches.includes('미') ? '{N}이 태어날 때 받고, 아직 열어 보지 못한 거예요.' : '{N}의 글자에서는 끝내 안 보이던 거예요.',
    ];
  }
  if (turn.gift === 'innate_power') return ['그런데 해가 바뀌어도 **안 나가는 게 하나 있어요.**', '밖에서 오는 게 아니에요. {N} 안에 있어요.'];
  if (turn.gift === 'yongshin_daewoon') return ['그런데 한 해보다 **긴 흐름이 하나 있어요.**', '그건 벌써 바뀌어 있어요.'];
  return [
    turn.reversesFear ? '그런데 겁나던 그 글자가, **뭘 하나 들고 와요.**' : '그런데 2027년이 **들고 오는 게 하나 있어요.**',
    turn.answersLack ? '{N}에게 필요하다던 그것과 이어져 있어요.' : '{N}의 글자와 만나야만 생기는 이름이에요.',
  ];
}

export function buildMainStory(fact: YearSignsFact, name: string, topic: StoryTopic = 'all', input: YearStoryInput = {}): MainStory {
  const N = `${name}님`;
  const { birthYear, decade, bestDecade } = input;
  const plan = planYearStory(fact, YEAR, { birthYear, daewoonBranch: decade?.branch, bestDecadeAhead: bestDecade !== undefined });
  const { signs, treasure } = plan;
  const { need } = signs;
  const pillars = fact.four_pillars;
  const own = [pillars.year, pillars.month, pillars.day, ...(pillars.hour ? [pillars.hour] : [])];
  const branches = own.map(p => p.branch);
  const self = STEM_INFO[pillars.day.stem].element;
  const noSoil = !own.some(p => STEM_INFO[p.stem].element === '토') && !branches.some(b => '진술축미'.includes(b));

  const gwimun = readGwimunFacts(fact as SelfIntroFact, { year: YEAR, stem: '정', branch: '미' });
  const sal = plan.fear?.from === 'natal' ? plan.fear.sal : plan.shadow;
  const salAt = sal ? readNatalSals({ ...pillars, hour: pillars.hour ?? null } as FourPillars).get(sal)?.find(at => at !== 'hour') : undefined;
  const ma = (sal && SAL_MA[sal]) || POWER_MA[signs.powers[0]];
  const pair = gwimun ? `${gwimun.pair.map(p => `${BORN_AT[p.position]}의 ${BRANCH_ANIMAL[p.branch]}`).join(', ')}.` : '글자 둘이 서로를 보고 있어요.';

  const fill = (text: string): string => text
    .replaceAll('{PAIR}', pair)
    .replaceAll('{AT}', BORN_AT[salAt as NatalPosition] ?? '여덟 글자')
    .replaceAll('{Z}', BRANCH_ANIMAL[pillars.year.branch])
    .replaceAll('{B}', signs.repeatsAt.map(p => BORN_AT[p]).join('도 '))
    .replaceAll('{A}', birthYear === undefined ? '아홉수' : NINES[Math.floor((YEAR - birthYear + 1) / 10)] ?? '아홉수')
    .replaceAll('여덟 글자', own.length === 4 ? '여덟 글자' : '여섯 글자')
    .replaceAll('{N}', N);
  const cut = (no: number, img: string, lines: string[], punch?: string): StoryCut =>
    ({ no, img, lines: lines.map(fill), ...(punch ? { punch: fill(punch) } : {}) });

  // 5컷: 넘치는 힘
  const others = own.length * 2 - 1;
  const [first, second] = signs.powers;
  const power = `${POWER_VERB[first]}고 ${POWER_VERB[second]}는 힘.`;
  const pairLine = PAIR_LINE[[...signs.powers].sort((a, b) => POWER_ORDER.indexOf(a) - POWER_ORDER.indexOf(b)).join('+')];
  const me = STEM_TEXT[pillars.day.stem].self;
  const crowded = signs.powerCount * 2 > others;

  // 14컷: 귀한 것. 없으면 그 자리에 있던 힘을 말한다
  const jewel = treasure
    ? [...TREASURE_LINE[treasure.type], `**${DAYS[treasure.type] ? `예순 날 가운데 ${DAYS[treasure.type]}만 그런 날이에요.` : peopleOf(treasure.oneIn)}**`]
    : [`마가 노리던 것도 그거였어요. **${power}**`, '빌릴 데도 없고, 남이 가져갈 수도 없는 거예요.'];

  // 15컷: 모자란 것
  const word = ELEMENT_WORD[need.element];
  const needed = NEED_LINE[self][need.element];
  const lamps = treasure?.type === 'sun_and_lamp' && need.element === '화' && need.count === 2;
  const pressed = PRESSED_LINE[need.element];
  const seat = need.element === '화' && !noSoil ? '불이 젖지 않을 자리' : pressed.seat;
  const lack: Record<YearStoryPlan['lack'], { lines: string[]; punch: string }> = {
    pressed: {
      lines: ['그런데 왜 아무도 몰랐을까요.', lamps ? `둘 다 ${pressed.on}` : `{N}에게는 ${word}${pickJosa(word, '이', '가')} 꼭 필요한데, ${pressed.on}`, `필요한 건 하나, **${seat}.**`],
      punch: '여덟 글자를 다 봐도, 그게 안 보여요.',
    },
    absent: {
      lines: ['그런데 왜 그렇게 지쳤을까요.', `꼭 있어야 할 하나가 없었어요. 없는 채로 여기까지 온 거예요.`, `필요한 건 하나, **${needed}.**`],
      punch: '여덟 글자를 다 봐도, 그게 안 보여요.',
    },
    hidden: {
      lines: ['그런데 왜 그렇게 지쳤을까요.', `꼭 있어야 할 하나가 안 보여요. 없는 줄 알고 여기까지 온 거예요.`, `필요한 건 하나, **${needed}.**`],
      punch: '겉만 봐서는, 여덟 글자 어디에도 안 보여요.',
    },
    present: {
      lines: ['그런데 왜 아무도 몰랐을까요.', `{N}에게 필요한 건 하나, **${needed}.** 그건 벌써 가지고 있어요.`],
      punch: '가지고는 있는데, 크게 쓸 때를 못 만난 거예요.',
    },
  };
  const waiting = plan.lack === 'pressed' ? (seat.endsWith('땅') ? '그 땅이' : seat.endsWith('길') ? '그 길이' : '그 자리가') : `그 ${word}${pickJosa(word, '이', '가')}`;

  const fear = signs.opening ? FEAR_LINE[signs.opening as OpeningFear] : '2027년은 정미년, 양의 해예요. 겁나는 이름은 하나도 안 보여요.';

  return {
    hasGwimun: gwimun !== null,
    acts: [
      {
        title: '내가 타고난 손',
        cuts: [
          cut(4, CH(3), [
            '{N}, 글자가 나왔어요.',
            '거의 다 가서 멈췄다는 건, 문 앞까지는 갔다는 거예요.',
            '문은 손으로 열죠. 여기서 **손은, {N}이 타고난 힘**이에요.',
          ], '손에 힘이 모자랐던 걸까요? 그것부터 볼게요.'),
          cut(5, CH(2), [
            `{N}은 **${me}**${pickJosa(me, '이에요', '예요')}.`,
            `${signs.powerCount === others ? `나머지 ${COUNT[others]} 글자가 모두 한 가지를 말해요.` : crowded ? `${COUNT[others]} 글자 가운데 ${COUNT[signs.powerCount]}${pickJosa(COUNT[signs.powerCount], '이', '가')} 한 가지를 말해요.` : '둘레 글자에서 제일 두터운 둘을 골라 부르면 이래요.'} **${power}**`,
            pairLine,
          ], '이게 {N}이 타고난 손이에요.'),
          cut(6, CH(15), [HAND_LINE[first], HAND_LINE[second], '이 손으로 못 열 문은 별로 없어요.'], '손은, 모자란 적이 없었어요.'),
          cut(7, CH(20), ['그런데 이상하죠.'], TOPIC_ASK[topic]),
        ],
      },
      {
        title: '손을 붙잡은 마',
        cuts: [
          cut(8, CH(10), [...ma.scene], '그거, {N} 마음이 아니에요.'),
          cut(9, '/assets/webtoon/cut-04-warning.jpg', [
            '찾았어요.',
            '잘되던 일에 까닭 없이 훼방이 들면, 옛사람들은 **마가 끼었다**고 했어요.',
            '{N}의 손을 붙잡고 있던 건, 이 마예요.',
          ], ma.ma),
          cut(10, (sal && SAL_IMG[sal]) || CH(12), ma.origin),
          cut(11, CH(26), ['겁먹을 거 없어요.', ma.why], ma.truth),
        ],
      },
      {
        title: '밀어도 안 열리던 문',
        cuts: [
          cut(12, GATE(4), [ma.push, '그 좋은 손으로, 계속 밀기만 한 거예요. 힘이 모자란 게 아니라, **당기는 문이었던 거예요.**'], '당기시오'),
          cut(13, GATE(8), ['당기는 건, 이렇게 해요.', ma.todo, ma.reason], '지금 떠오른 거, 하나 있죠?'),
        ],
      },
      {
        title: '가려져 있던 것',
        cuts: [
          cut(14, treasure?.type === 'sun_and_lamp' ? CH(27) : CH(13), ['잠깐만요. 마가 가리고 있던 게 있네요.', ...jewel], '여기, 귀한 게 있었어요.'),
          cut(15, NEED_IMG[need.element], lack[plan.lack].lines, lack[plan.lack].punch),
          cut(16, '/assets/webtoon/cut-03-surprise.jpg', [
            fear,
            signs.opening ? '여기까지만 보면, 엎드려 지나가라고 했을 거예요.' : '여기까지만 보면, 조용히 지나가는 해라고 했을 거예요.',
            ...hookOf(plan, branches, waiting),
          ]),
        ],
      },
    ],
  };
}
