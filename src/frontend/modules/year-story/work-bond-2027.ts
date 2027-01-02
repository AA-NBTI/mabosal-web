/**
 * 2027년 신년운의 일(관성)과 인연 두 장 (docs/saju-standard.md 4장 "일과 인연을 쓰는 법")
 * - 일은 새해의 하늘 글자와 태어난 달(일터의 자리), 인연은 태어난 날의 아랫글자(곁에 앉는 사람의 자리)로 본다
 * - 이직, 만남, 이별을 맞히지 않는다. 그 자리가 어떤지와 할 일만 말한다
 */

import { BRANCH_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FiveElement, FourPillars } from '../../../core/types.js';
import { BRANCH_ANIMAL, type MonthKindResult } from '../../../modules/luck/month-kind-engine.js';
import { SIX_CLASHES } from '../../../modules/relationship/branch-clash.js';
import { SIX_HARMONIES } from '../../../modules/relationship/branch-harmony.js';
import { ELEMENT_CONTROLS, ELEMENT_PRODUCES } from '../../../modules/saju-core/ten-gods.js';
import type { PowerType } from '../../../modules/year-signs/index.js';
import { ELEMENT_WORD } from '../month-flow/self-intro.js';
import { pickJosa } from '../text/josa.js';
import { YEAR_BOND_KEY, YEAR_WORK_KEY } from './core-2027.js';

/** 새해의 양이 그 자리의 글자와 맺는 사이 */
type YearTie = 'union' | 'trine' | 'same' | 'clash' | 'wonjin' | 'gwimun' | 'punishment' | 'none';

const TIE_WITH_SHEEP: Partial<Record<EarthlyBranch, YearTie>> = {
  오: 'union', 해: 'trine', 묘: 'trine', 미: 'same', 축: 'clash', 자: 'wonjin', 인: 'gwimun', 술: 'punishment',
};
const tieOf = (branch: EarthlyBranch): YearTie => TIE_WITH_SHEEP[branch] ?? 'none';

/** 새해의 등불(정)이 나에게 하는 일. [나의 오행] */
const WORK_SKY: Record<FiveElement, string> = {
  목: '나무는 제 몸을 태워 등불을 켭니다. 2027년 하늘에 걸린 등불은 {N} 속에 있던 것이 밖으로 나온 모습입니다. 말하지 않으면 아무도 몰랐을 재주가 일터에서 보이기 시작하는 해입니다. 다만 등불은 윗사람의 눈도 부시게 하니, 옳은 말일수록 둘이 있을 때 하세요.',
  화: '{N}이 이미 불인데, 2027년 하늘에 등불이 하나 더 켜집니다. 나와 같은 일을 하는 사람이 곁에 늘어난다는 뜻입니다. 견주기 시작하면 서로 눈이 부시고, 나란히 걸면 방이 두 배로 밝아집니다. 새해의 일은 혼자 이기는 일보다 함께 밝히는 일에서 커집니다.',
  토: '흙은 불을 쬐어야 단단해집니다. 2027년 하늘의 등불은 {N}을 단단하게 구워 주는 불입니다. 배운 것과 자격과 글로 남긴 약속이 힘이 되는 해라는 뜻입니다. 말로만 맡았던 일이 있다면, 새해에는 종이에 적어 두세요.',
  금: '쇠는 불을 만나야 연장이 됩니다. 2027년 하늘의 등불은 {N}을 벼리는 불입니다. 맡는 일이 무거워지고 지켜보는 눈이 늘어날 수 있지만, 불을 지난 쇠라야 이름 있는 연장이 됩니다. 어디까지가 내 몫인지 처음에 정해 두면, 그 무게가 자리로 바뀝니다.',
  수: '물은 불을 다스립니다. 2027년 하늘의 등불은 {N}의 손에 쥐어진 불입니다. 애쓴 과정보다 눈에 보이는 결과로 말하게 되는 해라는 뜻입니다. 여러 군데에 벌이면 불이 흩어지니, 끝까지 볼 일 하나를 먼저 고르세요.',
};

const WORK_TIE: Record<YearTie, string> = {
  union: '새해의 양과 짝을 이룹니다. 지금 있는 자리에서 손을 잡자는 말이 나오기 쉽습니다. 옮길 생각이 있더라도 지금 자리의 조건부터 다시 이야기해 보세요.',
  trine: '새해의 양과 한편이 됩니다. 혼자 하던 일에 사람이 붙기 쉬운 자리입니다. 누가 무엇을 맡는지만 처음에 나누면 일이 빨라집니다.',
  same: '새해와 똑같은 글자입니다. 해 오던 일이 한 번 더 돌아오기 쉽습니다. 새 일을 찾기 전에, 하다가 둔 일부터 다시 펴 보세요.',
  clash: '새해의 양과 정면으로 마주 섭니다. 하는 일이나 있는 곳이 움직이기 쉬운 자리입니다. 떠밀려 움직이면 잃고, 먼저 정하고 움직이면 얻습니다. 갈 곳을 정한 다음에 그만둔다는 말을 하세요.',
  wonjin: '새해의 양과 까닭 없이 서운해지는 사이입니다. 일보다 사람 때문에 그만두고 싶어지기 쉽습니다. 떠나고 싶은 까닭이 일에 있는지 사람에 있는지, 종이에 나누어 적어 보면 답이 달라집니다.',
  gwimun: '새해의 양과 만나면 귀문이 열립니다. 낮에 다 정한 일을 밤에 뒤집고 싶어지기 쉬운 자리입니다. 일에 관한 결정은 아침에 하고, 아침에 한 결정은 그날 알리세요.',
  punishment: '새해의 양과 옳고 그름을 따지기 쉬운 사이입니다. 이겨도 남는 것이 적은 다툼이 생길 수 있으니, 중요한 이야기는 말로만 하지 말고 글로 남기세요.',
  none: '새해의 양과 부딪히지도 묶이지도 않습니다. 등을 떠미는 사람도 붙잡는 사람도 없다는 말입니다. 옮기든 머물든, **{N}이 정한 때가 곧 때입니다.**',
};

const WORK_POWER: Record<PowerType, string> = {
  learn: '일터에서 **배우는 힘**을 쓰는 법은 어렵지 않습니다. 아는 것을 한 장으로 적어 곁의 사람에게 건네세요. 배운 사람은 많아도 적어서 나누는 사람은 드뭅니다.',
  endure: '일터에서 **견디는 힘**을 쓰는 법은 어렵지 않습니다. 이것저것 버티지 말고 하나를 정해 끝까지 맡으세요. 그 일이라면 {N}이라는 말이 나올 때, 견딘 시간이 이름이 됩니다.',
  nurture: '일터에서 **살리는 힘**을 쓰는 법은 어렵지 않습니다. 다 다듬을 때까지 숨겨 두지 말고 한 번 먼저 보여 주세요. 이 힘은 보는 사람이 있을 때 커집니다.',
  build: '일터에서 **일구는 힘**을 쓰는 법은 어렵지 않습니다. 한 일을 숫자로 적어 두세요. 얼마를 아꼈고 몇 사람이 썼는지 적힌 한 줄이, 열 마디 자랑보다 멀리 갑니다.',
  guard: '일터에서 **지키는 힘**을 쓰는 법은 어렵지 않습니다. 맡은 일이 끝나는 날을 먼저 말하고, 그날을 지키세요. 믿고 맡길 수 있다는 말은 그렇게 하나씩 쌓입니다.',
};

/** 태어난 날의 아랫글자가 나에게 하는 일 */
const BOND_SEAT: Record<PowerType, string> = {
  endure: '나와 같은 기운입니다. 한쪽이 기대는 사이보다 나란히 걷는 사이가 오래갑니다. 서로 지지 않으려 하면 둘 다 지치니, 져 주는 날을 번갈아 가지세요.',
  nurture: '내가 기운을 내주는 자리입니다. 챙기고 달래는 일을 늘 먼저 하는 사람이라, 고맙다는 말을 듣지 못하면 속이 빕니다. 바라는 것이 있으면 짐작하게 두지 말고 말로 하세요.',
  build: '내가 이끌고 돌보는 자리입니다. 말보다 해 주는 것으로 마음을 보이는데, 해 주고도 몰라줄까 서운할 수 있습니다. 무엇을 해 준 날에는 그 뒤에 마음을 한마디 붙이세요.',
  guard: '나를 붙들어 바로 세우는 자리입니다. 곁에 오는 사람에게 바라는 것이 높고, 그 앞에서 나도 흐트러지지 않으려 애씁니다. 잘 보이려는 마음을 하루쯤 내려놓아 보세요. 사람은 그런 날에 가까워지기 쉽습니다.',
  learn: '나를 받아 주고 채워 주는 자리입니다. 말이 통하고 마음이 놓이는 사람 곁에서 힘이 납니다. 받는 데 익숙해지면 고마움이 말없이 지나가니, 새해에는 먼저 챙기는 쪽이 되어 보세요.',
};

const BOND_TIE: Record<YearTie, string> = {
  union: '새해의 양이 그 자리와 짝을 이룹니다. 사이를 맺어 주는 해입니다. 혼자라면 만나자는 말을 미루지 말고, 함께라면 미루어 둔 약속 하나를 올해 안에 맺으세요.',
  trine: '새해의 양이 그 자리와 한편이 됩니다. 사람이 모이는 곳에서 인연이 이어지기 쉽습니다. 혼자라면 소개를 마다하지 말고, 함께라면 둘이 같이 할 일을 하나 정하세요.',
  same: '그 자리에 새해와 똑같은 양이 앉아 있습니다. 지나간 이야기가 다시 나오기 쉬운 해입니다. 혼자라면 끊긴 인연을 떠올리기 전에 그때와 달라진 것이 있는지 살피고, 함께라면 덮어 둔 이야기를 하나씩 끝맺으세요.',
  clash: '새해의 양이 그 자리와 정면으로 마주 봅니다. 사이가 깨진다는 말이 아니라 **자리가 움직인다**는 말입니다. 함께라면 사는 곳과 하는 일을 의논 없이 정하지 말고, 혼자라면 서두른 약속을 한 계절 더 지켜보세요.',
  wonjin: '새해의 양은 그 자리와 까닭 없이 서운해지는 사이입니다. 서운함은 말하지 않아도 알겠지 하는 마음에서 자랍니다. 함께라면 서운한 것을 하룻밤 묵혀 이튿날 아침에 말하고, 혼자라면 첫인상 하나로 사람을 지우지 마세요.',
  gwimun: '새해의 양이 그 자리와 만나면 생각이 깊어집니다. 답장 하나가 늦어도 까닭을 여럿 떠올리기 쉬운 해입니다. 함께라면 짐작하지 말고 물어보고, 혼자라면 밤에 쓴 긴 글은 아침에 다시 읽고 보내세요.',
  punishment: '새해의 양은 그 자리와 옳고 그름을 따지기 쉬운 사이입니다. 함께라면 누가 맞는지보다 무엇이 속상한지를 먼저 말하고, 혼자라면 마음에 둔 조건을 셋만 남기고 지워 보세요.',
  none: '새해의 양은 그 자리를 흔들지도 붙들지도 않습니다. 큰 물결이 없는 해에는 작은 버릇이 사이를 정합니다. 함께라면 날마다 묻는 안부를 하나 정하고, 혼자라면 사람을 만나는 자리를 한 달에 하나씩 만드세요.',
};

const BOND_POWER: Record<PowerType, string> = {
  learn: '배우는 힘이 있는 사람은 곁의 사람을 다 안다고 여기지 않습니다. 오래 만난 사람에게도 새로 물을 것이 남아 있습니다. **그것이 {N}이 사람을 아끼는 방식입니다.**',
  endure: '견디는 힘이 있는 사람은 좋을 때만 곁에 있지 않습니다. 힘든 날에 남아 주는 사람은 드물고, **{N}은 남아 주는 사람입니다.** 다만 참는 것과 괜찮은 것은 다르니, 참고 있을 때는 참고 있다고 말하세요.',
  nurture: '살리는 힘이 있는 사람 곁에서는 풀 죽은 사람도 다시 말이 많아집니다. **{N}이 가진 것이 그것입니다.** 다만 {N}의 기운이 빠진 날에는 누구에게 기댈지도 하나 정해 두세요.',
  build: '일구는 힘이 있는 사람은 마음을 손에 잡히는 것으로 보여 줍니다. 같이 갈 곳, 함께 모을 것, 다음 계절의 약속. **{N}과 있으면 앞날이 그려진다**는 말을 들을 수 있는 힘입니다.',
  guard: '지키는 힘이 있는 사람은 뱉은 말을 지킵니다. 사람 사이에서 그보다 귀한 것은 드물고, **{N}은 그것을 가지고 있습니다.** 다만 지키라고만 하면 곁의 사람이 숨차니, 어겨도 웃고 넘길 약속도 하나쯤 두세요.',
};

/** 상대 글자가 나에게 하는 일. 이름은 타고난 힘과 같은 다섯 갈래다 */
function roleOf(self: FiveElement, other: FiveElement): PowerType {
  if (self === other) return 'endure';
  if (ELEMENT_PRODUCES[self] === other) return 'nurture';
  if (ELEMENT_CONTROLS[self] === other) return 'build';
  return ELEMENT_CONTROLS[other] === self ? 'guard' : 'learn';
}

export interface WorkBondInput {
  pillars: Pick<FourPillars, 'month' | 'day'>;
  self: FiveElement;
  counts: Record<FiveElement, number>;
  powers: [PowerType, PowerType];
  /** 핵심을 푸는 힘. 셋째 기준까지의 글에는 없다 */
  coreKey?: PowerType;
  months: MonthKindResult[];
  monthName: (month: number) => string;
}

const COUNT = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱'];

/** 그 자리가 짝을 이루는 달과 부딪히는 달 */
function seatMonths({ months, monthName }: WorkBondInput, seat: EarthlyBranch) {
  const find = (branch: EarthlyBranch): MonthKindResult => months.find(m => m.branch === branch)!;
  const good = find(SIX_HARMONIES[seat].partner);
  const hard = find(SIX_CLASHES[seat].partner);
  const partner = BRANCH_ANIMAL[good.branch];
  return { good: monthName(good.month), goodIsMagi: good.kind === 'magi', magiWhy: good.byWorth ? '힘이 부치기 쉬운 달' : '다른 자리가 부딪히는 달', partner: `${partner}${pickJosa(partner, '과', '와')}`, hard: monthName(hard.month), hardIsLucky: hard.kind === 'lucky' };
}

export function workParagraphs(input: WorkBondInput): string[] {
  const { pillars, self, counts, powers } = input;
  const seat = pillars.month.branch;
  const office = (Object.keys(ELEMENT_CONTROLS) as FiveElement[]).find(e => ELEMENT_CONTROLS[e] === self)!;
  const n = counts[office];
  const m = seatMonths(input, seat);
  const animal = BRANCH_ANIMAL[seat];
  return [
    WORK_SKY[self],
    `자리를 맡기는 글자를 옛사람들은 **관성**이라고 불렀습니다. ${n === 0
      ? '{N}의 여덟 글자에는 드러나 있지 않습니다. 자리가 없다는 말이 아니라, **남이 정해 준 일보다 스스로 정한 일에서 힘이 난다**는 말입니다. 누구 밑에서 일하더라도 내 손으로 정하는 몫을 하나 만들어 두세요.'
      : n < 3
        ? `{N}은 ${n === 1 ? '하나를' : '둘을'} 타고났습니다. 맡으면 끝을 보려는 사람이라, 일은 믿을 만한 쪽으로 모입니다. 그래서 **맡을 것을 고르는 일**이 잘하는 일만큼 중요합니다.`
        : `{N}은 ${COUNT[n]}이나 타고났습니다. 어디에 있든 책임이 먼저 찾아오는 사람입니다. 새로 맡을 것을 고르기 전에, **내려놓을 것 하나**부터 고르세요.`}`,
    `일터의 자리는 태어난 달에 있습니다. {N}의 그 자리에는 ${animal}${pickJosa(animal, '이', '가')} 있고, ${WORK_TIE[tieOf(seat)]}`,
    WORK_POWER[powers[0]],
    ...(input.coreKey ? [YEAR_WORK_KEY[input.coreKey]] : []),
    `${m.good}에는 일터의 자리가 ${m.partner} 짝을 이룹니다. 하고 싶은 일과 받고 싶은 대우를 말로 꺼내기 좋은 때입니다.${m.goodIsMagi ? ` 다만 ${m.magiWhy}이니, 대답은 재촉하지 마세요.` : ''} ${m.hard}에는 ${m.hardIsLucky ? '힘을 받으면서도 이 자리만은 부딪힙니다. 일은 벌여도 ' : '이 자리가 정면으로 부딪힙니다. '}그만둔다는 말만은 그달을 넘기세요.`,
  ];
}

export function bondParagraphs(input: WorkBondInput): string[] {
  const { pillars, self, powers } = input;
  const seat = pillars.day.branch;
  const element = BRANCH_INFO[seat].element;
  const word = ELEMENT_WORD[element];
  const m = seatMonths(input, seat);
  return [
    `가장 가까운 사람 앞에서만 나오는 얼굴이 있습니다. 태어난 날의 윗글자가 나라면, 바로 아래 글자는 **내 곁에 앉는 사람의 자리**입니다. {N}의 그 자리에 놓인 것은 ${word}입니다. ${BOND_SEAT[roleOf(self, element)]}`,
    BOND_TIE[tieOf(seat)],
    BOND_POWER[powers[1]],
    ...(input.coreKey ? [YEAR_BOND_KEY[input.coreKey]] : []),
    `${m.good}에는 곁의 자리가 ${m.partner} 짝을 이룹니다. 보고 싶던 사람을 만나고 마음을 말하기 좋은 때입니다.${m.goodIsMagi ? ` 다만 ${m.magiWhy}이니, 큰 약속까지 서두르지는 마세요.` : ''} ${m.hard}에는 ${m.hardIsLucky ? '좋은 일이 있어도 이 자리는 흔들리기 쉽습니다. ' : '이 자리가 부딪힙니다. '}끝내자는 말은 그달을 넘기고 하세요. 그렇다고 달력을 기다릴 일은 아닙니다. **안부 한 줄은 오늘 보내도 됩니다.**`,
  ];
}
