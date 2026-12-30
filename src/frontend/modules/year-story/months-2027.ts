/**
 * 2027년 열두 달 (docs/saju-standard.md 4장 "열두 달을 쓰는 법")
 * - 행운달·마기달·평달은 month-kind-engine의 판정을 그대로 쓴다
 * - 철의 모습 → 내 글자와 만나 생기는 일 → 종이의 꿈으로 가는 한 걸음
 */

import { BRANCH_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FiveElement } from '../../../core/types.js';
import { BRANCH_ANIMAL, type HitType, type MonthHit, type MonthKindResult, type NatalPosition, type YearMonthKinds } from '../../../modules/luck/month-kind-engine.js';
import { ELEMENT_CONTROLS, ELEMENT_PRODUCES } from '../../../modules/saju-core/ten-gods.js';
import type { PowerType } from '../../../modules/year-signs/index.js';
import { ELEMENT_WORD } from '../month-flow/self-intro.js';
import { pickJosa } from '../text/josa.js';

const iGa = (w: string): string => w + pickJosa(w, '이', '가');
const eunNeun = (w: string): string => w + pickJosa(w, '은', '는');
const gwaWa = (w: string): string => w + pickJosa(w, '과', '와');

const SCENE: Record<EarthlyBranch, string> = {
  인: '땅은 아직 얼어 있는데 나무는 벌써 물을 올립니다. 아무도 봄이라고 말하지 않을 때 먼저 움직이는 달입니다.',
  묘: '하룻밤 사이에 담장 밑이 파래집니다. 작은 것들이 한꺼번에 고개를 드는 달입니다.',
  진: '비가 잦고 땅이 질척합니다. 걷기는 불편해도 씨앗은 이 진흙에서 뿌리를 잡습니다.',
  사: '볕이 하루가 다르게 길어집니다. 속에 감추어 둔 것이 겉으로 배어 나오는 달입니다.',
  오: '해가 가장 높이 오르는 달입니다. 그림자가 짧아서 숨길 것도, 숨을 데도 없습니다.',
  미: '한낮의 열기가 땅에 고입니다. 양의 해에 양의 달이 겹쳐, 올해의 이야기가 가장 짙어지는 달입니다.',
  신: '더위가 남아 있는데 바람 끝이 먼저 서늘해집니다. 열매가 단단해지기 시작하는 달입니다.',
  유: '벼가 고개를 숙이고 이슬이 하얗게 맺힙니다. 거둘 것과 버릴 것이 또렷이 갈리는 달입니다.',
  술: '들이 비고 곳간이 찹니다. 밖으로 향하던 발길이 집으로 돌아오는 달입니다.',
  해: '첫 얼음이 얼고 물소리가 낮아집니다. 모든 것이 속으로 들어가 숨을 고르는 달입니다.',
  자: '밤이 가장 긴 달입니다. 그러나 가장 긴 밤이 지나면 낮은 하루에 조금씩 돌아옵니다.',
  축: '땅이 가장 단단하게 어는 달입니다. 얼어붙은 그 밑에서 다음 봄이 자리를 잡습니다.',
};

/** 종이에 적은 꿈으로 가는 열두 걸음. 어느 사주에서나 이어진다 */
const STEP: Record<EarthlyBranch, string> = {
  인: '꿈을 적은 종이를 날마다 눈이 가는 자리에 붙이세요.',
  묘: '그 꿈을 한 사람에게만 소리 내어 말해 보세요.',
  진: '하다 만 일 하나를 골라 끝을 내거나, 놓아주세요.',
  사: '지금까지 한 것을 한 사람에게 보여 주세요. 칠 할만 되었어도 괜찮습니다.',
  오: '봄부터 한 일을 세 줄로 적어 보세요. 생각보다 멀리 와 있습니다.',
  미: '종이에 적은 꿈 옆에 날짜 하나를 적으세요.',
  신: '꿈으로 가는 데 필요하지 않은 일 하나를 줄이세요.',
  유: '여기까지 도와준 사람에게 고맙다는 말을 한 번 하세요.',
  술: '꿈에 쓰는 시간을 하루 십오 분, 늘 같은 때로 정하세요.',
  해: '하루를 통째로 쉬세요. 쉬는 날도 꿈으로 가는 날입니다.',
  자: '종이를 다시 펴고, 해낸 것마다 동그라미를 치세요.',
  축: '새 종이를 꺼내 다음 꿈을 한 줄로 옮겨 적으세요.',
};

const AREA: Record<NatalPosition, string> = {
  year: '집안과 오래된 인연', month: '일터와 형제', day: '나와 배우자', hour: '자식과 아랫사람',
};

/** 충은 오행으로 말한다 (기준서 5장) */
const CLASH: Record<EarthlyBranch, string> = {
  인: '쇠와 나무가 맞부딪칩니다.', 신: '쇠와 나무가 맞부딪칩니다.', 묘: '쇠가 나무를 치는 소리가 납니다.', 유: '쇠가 나무를 치는 소리가 납니다.',
  자: '물과 불이 정면으로 마주 섭니다.', 오: '물과 불이 정면으로 마주 섭니다.', 사: '불이 물을 만나 김이 오릅니다.', 해: '불이 물을 만나 김이 오릅니다.',
  진: '땅과 땅이 서로를 밀어냅니다.', 술: '땅과 땅이 서로를 밀어냅니다.', 축: '언 땅과 더운 땅이 맞닿습니다.', 미: '언 땅과 더운 땅이 맞닿습니다.',
};

interface Ctx {
  N: string;
  /** 이달의 동물, 만나는 내 동물, 그 자리 */
  M: string;
  A: string;
  P: string;
  W: string;
  power: string;
  clash: string;
}
type Line = (c: Ctx) => string;

const YONGSHIN: Line[] = [
  c => `바로 이때 ${c.N}에게 꼭 필요하던 ${iGa(c.W)} 들어옵니다. 같은 말을 해도 더 멀리 가고, 미루던 일도 첫발이 가벼워지기 쉽습니다. 오래 다듬기만 한 것이 있다면 이제 꺼내 보이세요.`,
  c => `${iGa(c.W)} 한 번 더 ${c.N}의 편에 섭니다. 지난번에 꺼낸 것이 있다면 이번에는 키울 차례입니다. 아직 꺼내지 못했더라도 늦지 않았습니다. 문은 두 번째 두드릴 때 더 잘 열립니다.`,
  c => `애써 찾지 않아도 ${iGa(c.W)} 곁에 와 있습니다. 일이 유난히 순하게 풀리는 날이 있거든, 그날 가장 어려운 일부터 손대세요. 쉬운 일은 다른 달에도 할 수 있습니다.`,
  c => `한 해의 끝자락에 ${iGa(c.W)} 다시 들릅니다. 새로 벌이기보다 이미 벌인 것에 힘을 보태세요. 마지막에 보탠 한 삽이 다음 해의 터가 됩니다.`,
];
const NOBLE: Line[] = [
  c => `${eunNeun(c.M)} ${c.N}에게 으뜸 귀인의 글자입니다. 그러나 귀인은 이름표를 달고 오지 않습니다. 오래 연락하지 못한 사람, 문득 떠오르는 얼굴이 있거든 안부 한 줄을 먼저 보내세요. 도움은 대개 물어본 사람에게 갑니다.`,
  c => `${c.N}의 귀인 글자가 다시 듭니다. 이번에는 받은 도움을 헤아려 볼 때입니다. 고맙다는 말을 들은 사람은 다음에도 먼저 손을 내밉니다. 부탁할 것이 남았다면 그 말 뒤에 붙여도 좋습니다.`,
];
const HARMONY: Line[] = [
  c => `${iGa(c.M)} ${c.N}의 ${gwaWa(c.A)} 한편이 됩니다. ${c.P}의 자리에 사람이 모이고, 끊겼던 이야기가 이어지기 쉽습니다. 미루어 둔 약속이 있다면 날짜부터 잡으세요.`,
  c => `${c.N}의 ${iGa(c.A)} 반가운 짝을 만납니다. 혼자 하면 열흘 걸릴 일이 둘이 하면 사흘에 끝나기도 하는 때입니다. ${c.P}의 자리에서 함께할 사람을 찾아보세요.`,
  c => `${gwaWa(c.M)} ${iGa(c.A)} 손을 잡습니다. ${c.P} 쪽에서 들리는 말에 귀를 열어 두세요. 지나가는 말처럼 건넨 제안 속에 쓸 만한 것이 들어 있을 수 있습니다.`,
  c => `글자끼리 뜻이 맞아 ${c.P}의 자리가 부드러워집니다. 어렵던 말도 이런 달에는 덜 어렵습니다. 부탁이든 사과든, 가장 미뤄 둔 말을 먼저 꺼내세요.`,
  c => `${c.N}의 ${c.A} 곁에 편이 하나 늘어납니다. 여럿이 있는 자리에 한 번 더 나가 보세요. ${c.P}의 일은 책상 앞보다 사람 사이에서 풀리기 쉽습니다.`,
];
const CLASH_LINES: Line[] = [
  c => `${gwaWa(c.M)} ${c.N}의 ${iGa(c.A)} 만나니 ${c.clash} ${c.P}의 자리가 흔들려, 가만히 있으려 해도 움직일 일이 생기기 쉽습니다. 흔들린다고 무너지는 것은 아닙니다. 자리를 고쳐 앉는 것입니다. 보증과 큰돈만 이달을 넘기고, 옮길 것은 작은 것부터 옮기세요.`,
  c => `이번에는 ${gwaWa(c.M)} ${c.A}입니다. ${c.clash} ${c.P}의 자리에서 계획이 한 번 바뀔 수 있습니다. 바뀐 것을 되돌리느라 힘을 빼지 말고, 바뀐 자리에서 할 수 있는 것부터 찾으세요. **${c.power}**은 이런 달에 제값을 합니다.`,
  c => `${iGa(c.M)} ${c.N}의 ${gwaWa(c.A)} 마주칩니다. ${c.clash} 급한 말과 급한 결정이 ${c.P}의 자리로 들이닥치기 쉽습니다. 답을 오늘 주지 않아도 되는 일이 생각보다 많습니다. 하룻밤을 묵히고, 아침에도 같은 마음이면 그때 답하세요.`,
];
const GWIMUN: Line[] = [
  c => `${gwaWa(c.M)} ${c.N}의 ${iGa(c.A)} 만나면 밤이 길어집니다. ${c.P}의 일에서 다 정한 것을 다시 의심하고, 하지 않아도 될 말을 곱씹게 하는 마가 이 틈으로 듭니다. 귀문이 열리는 달입니다. 밤에는 아무것도 거두지 마세요. 거둘지 말지는 아침의 ${c.N}이 정하면 됩니다.`,
  c => `귀문이 다시 열립니다. ${c.P}의 자리에서 작은 흠이 크게 보이기 쉬운 때입니다. 그 눈을 나에게 겨누지 말고 일에 겨누세요. 남이 지나친 잘못을 찾아내고, 엉킨 것을 푸는 데는 이만한 달이 없습니다.`,
  c => `생각이 생각을 부르는 귀문의 달입니다. ${c.P}의 일로 잠이 오지 않거든 머릿속에 두지 말고 종이에 옮기세요. 적힌 걱정은 더 자라지 못합니다.`,
];
const WONJIN: Line[] = [
  c => `${gwaWa(c.M)} ${c.N}의 ${eunNeun(c.A)} 까닭 없이 서로를 서운하게 하는 사이입니다. ${c.P}의 자리에서 말 한마디가 오래 남기 쉽습니다. 관계를 끊는 말만은 이달을 넘기세요. 지나고 나면 하지 않기를 잘했다 싶은 말이 있습니다.`,
  c => `${c.P}의 자리에 원진이 스칩니다. 잘해 주고도 서운한 소리를 듣기 쉬운 때이니, 고마움을 기대한 일은 잠시 쉬어 가도 됩니다. 기대를 줄이면 서운함도 줄어듭니다.`,
  c => `가까운 사이일수록 말이 엇나가기 쉬운 달입니다. ${c.P}의 자리에서 무언가 걸리거든, 짐작하지 말고 한 번 물어보세요. 원진은 묻지 않은 마음에서 자랍니다.`,
];
/** 평달: 이달의 기운이 나에게 무슨 힘인가로 말한다 */
const PLAIN: Record<PowerType, Line[]> = {
  learn: [
    () => '밖으로는 조용하고 안으로는 차오르는 때입니다. 배우는 힘이 들어오니, 책이든 사람이든 하나를 정해 깊이 들여다보세요. 이달에 채운 것은 다음에 꺼낼 때 드러납니다.',
    () => '누가 알려 주는 말이 귀에 잘 들어옵니다. 아는 것도 한 번 더 물어보세요. 물어본 사람만 듣게 되는 이야기가 있습니다.',
    () => '서두를 일이 없으니 다시 볼 것이 보입니다. 예전에 배우다 만 것을 펴 보세요. 그때는 어렵던 것이 지금은 읽히기도 합니다.',
  ],
  endure: [
    () => '크게 밀어 주는 바람도, 막아서는 벽도 없습니다. 이런 달에는 늘 하던 것을 늘 하던 만큼 하는 사람이 앞서갑니다. 새로 벌이지 않아도 됩니다.',
    () => '나와 닮은 사람이 가까이 오는 때입니다. 견주면 지치고, 나란히 걸으면 멀리 갑니다. 비슷한 길을 가는 사람과 한 번 만나 보세요.',
    () => '힘이 나에게로 모입니다. 남의 부탁을 잠시 미루고 내 일을 먼저 해도 되는 달입니다. 내 몫을 채운 다음에 돕는 것은 이기적인 일이 아닙니다.',
  ],
  nurture: [
    () => '속에 있던 것이 밖으로 나오려 합니다. 말이든 글이든 솜씨든, 잘하려 하지 말고 많이 꺼내 보세요. 고르는 일은 나중에 해도 됩니다.',
    () => '돌볼 것이 눈에 띄는 때입니다. 그렇다고 모두를 살리려 하면 내가 먼저 지칩니다. 이달에는 하나만 정해 끝까지 돌보세요.',
    () => '손을 움직일수록 마음이 가벼워집니다. 머리로만 굴리던 일이 있다면 서툰 대로 한 번 만들어 보세요. 만들고 나면 무엇을 고칠지 보입니다.',
  ],
  build: [
    () => '숫자가 또렷해지는 때입니다. 들어온 것과 나간 것을 한 번 적어 보세요. 새는 곳을 하나만 막아도 이달은 번 달입니다.',
    () => '손에 잡히는 일이 마음을 편하게 합니다. 큰 그림은 잠시 덮고, 이번 주에 끝낼 수 있는 일을 하나 끝내세요.',
    () => '거둘 것이 있는지 둘러보는 때입니다. 받을 것이 있다면 미안해하지 말고 말하세요. 제 몫을 묻는 것은 흠이 아닙니다.',
  ],
  guard: [
    () => '맡은 일이 조금 무겁게 느껴질 수 있습니다. 다 짊어지지 말고 기한부터 정하세요. 끝나는 날이 보이면 같은 짐도 가벼워집니다.',
    () => '정해진 것을 지키는 일에 힘이 실립니다. 미루어 둔 서류나 약속을 이때 정리하세요. 조용히 치운 일이 나중에 나를 지킵니다.',
    () => '바깥의 눈이 조금 가까워지는 때입니다. 겁낼 것은 없습니다. 하던 대로 하는 모습을 보여 주는 것으로 충분합니다.',
  ],
};

/** 행운달에도 남아 있는 부딪힘은 숨기지 않는다 (기준서 4장) */
const BUT_CLASH: Line[] = [
  c => `다만 좋은 것과 흔들리는 것이 함께 옵니다. ${c.P}의 자리는 부딪히니, 반가운 마음에 서둘러 도장부터 찍지는 마세요.`,
  c => `다만 ${gwaWa(c.M)} ${c.N}의 ${eunNeun(c.A)} 마주 서는 사이입니다. 밀 것은 밀고, ${c.P}의 일만 며칠 늦추세요.`,
  c => `다만 ${c.P}의 자리는 조용하지 않습니다. 그쪽에서 온 급한 부탁은 하루를 두고 답하세요.`,
];
const BUT_HEART: Line[] = [
  c => `다만 ${c.P}의 자리에서는 말이 엇나갈 수 있습니다. 좋은 소식일수록 그쪽에 먼저 알리세요.`,
  c => `다만 ${c.P}의 자리에 서운함이 끼기 쉽습니다. 일이 잘 풀리는 날에 안부 한 번을 보태세요.`,
  c => `다만 ${c.P}의 일은 밤에 생각하면 커 보입니다. 낮에 이야기하세요.`,
];
const SMALL_HIT: Partial<Record<HitType, string>> = {
  harm: '다 된 약속에 누가 끼어들기 쉬운 때이기도 하니, 중요한 것은 말로 두지 말고 글로 남기세요.',
  punishment: '옳고 그름을 따지다 마음이 상하기 쉬운 때이기도 하니, 이길 수 있는 말다툼도 한 번은 져 주세요.',
};

export interface StoryMonth {
  title: string;
  period: string;
  kind: string;
  text: string;
  /** 종이의 꿈으로 가는 한 걸음 */
  step: string;
}

export interface MonthStoryInput {
  N: string;
  self: FiveElement;
  need: FiveElement;
  power: string;
  kinds: YearMonthKinds;
  /** 달 이름과 날짜. 행운달·마기달의 이름은 부르는 쪽과 같은 말을 쓴다 */
  label: (m: MonthKindResult) => { title: string; period: string; kind: string };
}

function powerOf(self: FiveElement, el: FiveElement): PowerType {
  if (el === self) return 'endure';
  if (ELEMENT_PRODUCES[el] === self) return 'learn';
  if (ELEMENT_PRODUCES[self] === el) return 'nurture';
  return ELEMENT_CONTROLS[self] === el ? 'build' : 'guard';
}

export function buildMonths({ N, self, need, power, kinds, label }: MonthStoryInput, positionsOf: (b: EarthlyBranch) => NatalPosition[]): { intro: string[]; months: StoryMonth[] } {
  // 같은 일이 여러 번 들면 그때마다 다른 대목을 쓴다
  const used = new Map<Line[], number>();
  const pick = (lines: Line[], c: Ctx): string => {
    const n = used.get(lines) ?? 0;
    used.set(lines, n + 1);
    return lines[n % lines.length](c);
  };
  const told = new Set<HitType>();

  const months = kinds.months.map((m): StoryMonth => {
    const ctx = (branch: EarthlyBranch, positions: NatalPosition[]): Ctx => ({
      N, power, W: ELEMENT_WORD[need], M: BRANCH_ANIMAL[m.branch], A: BRANCH_ANIMAL[branch],
      P: positions.map(p => AREA[p]).join(', '), clash: CLASH[m.branch],
    });
    const of = (h: MonthHit): Ctx => ctx(h.branch, h.positions);
    const hard = m.hits.find(h => ['clash', 'gwimun', 'wonjin'].includes(h.type));
    const has = (type: string): boolean => m.helps.some(h => h.type === type);
    const parts: string[] = [SCENE[m.branch]];

    if (m.kind === 'lucky') {
      const friend = m.helps.find(h => h.type === 'harmony')?.branch;
      const base = ctx(m.branch, []);
      if (has('yongshin')) parts.push(pick(YONGSHIN, base));
      if (has('noble')) parts.push(pick(NOBLE, base));
      if (!has('yongshin') && !has('noble') && friend) parts.push(pick(HARMONY, ctx(friend, positionsOf(friend))));
      if (hard) parts.push(pick(hard.type === 'clash' ? BUT_CLASH : BUT_HEART, of(hard)));
    } else if (m.kind === 'magi' && hard) {
      parts.push(pick(hard.type === 'clash' ? CLASH_LINES : hard.type === 'gwimun' ? GWIMUN : WONJIN, of(hard)));
    } else {
      parts.push(pick(PLAIN[powerOf(self, BRANCH_INFO[m.branch].element)], ctx(m.branch, [])));
      const small = m.hits.find(h => SMALL_HIT[h.type] && !told.has(h.type));
      if (small) {
        told.add(small.type);
        parts.push(SMALL_HIT[small.type]!);
      }
    }
    return { ...label(m), text: parts.join(' '), step: STEP[m.branch] };
  });

  const { lucky, magi } = kinds.counts;
  const NUM = ['없고', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열하나', '열둘'];
  const balance = lucky === 0
    ? '크게 밀어 주는 행운달은 따로 없습니다. 그러니 어느 달을 기다릴 것도 없습니다. 오늘 시작한 사람이 가장 빠릅니다.'
    : magi === 0
      ? `힘을 받는 행운달이 ${NUM[lucky]}이고, 부딪히는 마기달은 없습니다. 막아서는 것이 없는 해에는 시작하지 않은 것만이 아쉬움으로 남습니다.`
      : `힘을 받는 행운달이 ${NUM[lucky]}, 부딪히는 마기달이 ${NUM[magi]}입니다. ${lucky > magi ? '밀어 주는 달이 더 많으니, 마기달만 알고 지나가면 됩니다.' : lucky < magi ? '행운달이 귀한 만큼, 그달에 쓸 것을 오늘부터 만들어 두세요.' : '밀어 주는 달과 막아서는 달이 꼭 같으니, 언제 밀고 언제 쉴지 아는 사람이 앞서갑니다.'}`;
  return {
    intro: [
      '달력은 기다리라고 보는 것이 아닙니다. 오늘 시작한 일이 어디에서 힘을 받고 어디에서 숨을 고르는지 미리 보는 지도입니다.',
      `${N}의 새해에는 ${balance}`,
    ],
    months,
  };
}
