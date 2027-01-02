/**
 * 귀문관살 한 편 (장문살마 해법지미). 본보기는 docs/stories/gwimun-2027-sky.md 이고,
 * 스카이의 사주를 넣으면 본보기와 한 글자도 다르지 않게 나온다 (tests/gwimun-story.test.ts).
 * - 문장을 조립하지 않는다. 써 둔 대목을 그 사람의 글자, 자리, 때에 맞게 고를 뿐이다
 * - 마지막 장은 2027년 양(미)의 해를 풀이한 글이라 다른 해에는 내지 않는다
 */

import { ELEMENT_CONTROLLED_BY } from '../../../modules/saju-core/lookup.js';
import { STEM_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../../core/types.js';
import { BRANCH_ANIMAL } from '../../../modules/luck/month-kind-engine.js';
import { ELEMENT_WORD, type SelfIntroFact } from '../month-flow/self-intro.js';
import { pickJosa } from '../text/josa.js';
import { withNatalHanja, writesHanja } from '../text/natal-hanja.js';
import { readGwimunFacts, type DoorMonth, type DoorPosition, type GwimunFacts, type NeedRelation } from './gwimun-facts.js';

export const GWIMUN_STORY_YEAR = 2027;

export interface SalStoryChapter {
  title: string;
  hanja: string;
  /** 굵은 글씨는 ** 로 표시한다 */
  paragraphs: string[];
}

export interface SalStory {
  title: string;
  /** 여덟 장의 글자를 이은 제목. 예: 주책묘조 연양십항(舟責錨潮 年揚十航). 여섯째 기준부터 있다 */
  letters?: string;
  subtitle: string;
  chapters: SalStoryChapter[];
  calendar: Array<{ period: string; text: string }>;
}

/** 여덟 장의 글자를 넷씩 이어 편의 제목으로 삼는다 */
export function eightLetters(chapters: ReadonlyArray<Pick<SalStoryChapter, 'title' | 'hanja'>>): string {
  const join = (pick: 'title' | 'hanja'): string => [chapters.slice(0, 4), chapters.slice(4)].map(four => four.map(c => c[pick]).join('')).join(' ');
  return `${join('title')}(${join('hanja')})`;
}

const iGa = (w: string): string => w + pickJosa(w, '이', '가');
const eunNeun = (w: string): string => w + pickJosa(w, '은', '는');
const gwaWa = (w: string): string => w + pickJosa(w, '과', '와');
const eulReul = (w: string): string => w + pickJosa(w, '을', '를');

/** 태어난 날의 윗글자를 부르는 짧은 말 */
export const SELF: Record<HeavenlyStem, string> = {
  갑: '큰 나무', 을: '덩굴', 병: '한낮의 해', 정: '등불', 무: '큰 산',
  기: '너른 밭', 경: '무쇠', 신: '보석', 임: '바다', 계: '봄비',
};

const SEASON: Record<EarthlyBranch, string> = {
  인: '초봄', 묘: '완연한 봄', 진: '늦봄', 사: '초여름', 오: '한여름', 미: '늦여름',
  신: '초가을', 유: '한가을', 술: '늦가을', 해: '초겨울', 자: '한겨울', 축: '늦겨울',
};

const BORN_AT: Record<'year' | 'month' | 'day' | 'hour', string> = {
  year: '태어난 해', month: '태어난 달', day: '태어난 날', hour: '태어난 시간',
};
const PLACE: Record<DoorPosition, string> = { year: '집안의 자리', month: '일터와 형제의 자리', day: '나의 자리' };

/** 필요한 기운이 들어오는 철과, 그때를 부르는 말 */
const HELP_TIME: Record<FiveElement, { season: string; short: string; peak: string }> = {
  목: { season: '이른 봄', short: '봄', peak: '나무가 가장 힘차게 자라는 때' },
  화: { season: '초여름', short: '여름', peak: '불이 가장 밝은 때' },
  토: { season: '철이 바뀔 무렵', short: '그사이', peak: '' },
  금: { season: '초가을', short: '가을', peak: '쇠가 가장 단단해지는 때' },
  수: { season: '초겨울', short: '겨울', peak: '물이 가장 깊어지는 때' },
};

const USE_VERB: Record<FiveElement, string> = { 목: '심을', 화: '켤', 토: '다질', 금: '벼릴', 수: '길어 올릴' };

/**
 * 왜 그 기운이 필요한지 눈에 보이는 그림 한 줄. [나][필요한 기운]
 * 나무와 불은 본보기 글이 바로 불씨 이야기로 들어가므로 비워 둔다
 */
const PICTURE: Record<FiveElement, Record<FiveElement, string>> = {
  목: {
    목: '나무는 숲을 이루면 바람을 덜 탑니다.', 화: '', 토: '나무는 흙을 움켜쥐어야 바로 섭니다.',
    금: '나무는 가지를 쳐 주어야 곧게 자랍니다.', 수: '나무는 물이 있어야 뿌리를 깊이 내립니다.',
  },
  화: {
    목: '불은 장작이 있어야 오래 탑니다.', 화: '불은 모이면 쉽게 꺼지지 않습니다.', 토: '불은 타고 나면 흙을 남깁니다.',
    금: '불은 쇠를 녹여 쓸 것을 만듭니다.', 수: '불은 물이 곁에 있어야 함부로 번지지 않습니다.',
  },
  토: {
    목: '흙은 나무뿌리가 잡아 주어야 무너지지 않습니다.', 화: '흙은 볕을 받아야 무언가를 길러 냅니다.', 토: '흙은 모이면 산이 됩니다.',
    금: '흙은 품고 있던 쇠를 캐내야 빛을 봅니다.', 수: '흙은 물을 가두어야 논이 됩니다.',
  },
  금: {
    목: '쇠는 나무를 깎을 때 쓸모가 드러납니다.', 화: '쇠는 불을 거쳐야 모양이 잡힙니다.', 토: '쇠는 흙이 품어 주어야 단단해집니다.',
    금: '쇠는 겹치면 쉽게 휘지 않습니다.', 수: '쇠는 물에 씻겨야 빛이 납니다.',
  },
  수: {
    목: '물은 나무를 키울 때 제 할 일을 합니다.', 화: '물은 불을 만나야 밥을 짓습니다.', 토: '물은 둑이 있어야 제 길로 흐릅니다.',
    금: '맑은 물은 단단한 바위틈에서 솟고, 사주에서는 그 단단함을 쇠로 봅니다.', 수: '물은 모이면 마르지 않습니다.',
  },
};

/** 필요한 기운이 나에게 하는 일마다 푸는 법이 다르다 */
interface NeedText {
  power: string;
  /** 그 기운이 들어온 달에 생기는 일 */
  arrives: (afterSpringDoor: boolean) => string;
  /** 두 번째 문이 열릴 때 이미 손에 쥔 것 */
  kept: (short: string) => string;
  second: (when: string, need: string) => string;
  closing: string;
  /** 겨울에 종이를 폈을 때: 끝난 말, 이어지는 말 */
  proof: { link: string; end: string };
  helper: (season: string) => string;
}

const NEED_TEXT: Record<NeedRelation, NeedText> = {
  output: {
    power: '생각을 밖으로 꺼내는 힘',
    arrives: spring => `미루던 말이 입 밖으로 나오고, 보여 준 것에 대답이 돌아오기 쉽습니다. ${spring ? '봄에 그토록 무겁던 일이' : '그토록 무겁던 일이'} 막상 꺼내 보면 생각보다 가벼울 수 있습니다.`,
    kept: short => `${short === '그사이' ? '그사이' : `${short}에`} 꺼내 둔 것이 있습니다. **이미 세상에 나간 일은 밤 생각만으로 되돌아오지 않습니다.**`,
    second: when => `**둘째, 보여 줍니다.** ${when} 그 하나를 한 사람에게 꺼내세요. 칠 할만 되었어도 괜찮습니다. 나머지 삼 할은 혼자 채우는 것이 아니라 보여 준 뒤에 채워지는 것입니다. 헤어지기 전에 다음에 만날 날을 잡으세요. 날짜가 빗장이 됩니다.`,
    closing: '적는 것은 마음에서 꺼내는 일이고, 보여 주는 것은 세상에 꺼내는 일입니다.',
    proof: { link: '누군가 보았고', end: '누군가 보았습니다' },
    helper: season => `${season}에 종이를 보여 준 그 한 사람`,
  },
  support: {
    power: '흔들릴 때 뒤를 받쳐 주는 힘',
    arrives: () => '도와주겠다는 말이 들리고, 배울 것이 눈에 들어오기 쉽습니다. 혼자 붙들고 있던 일도 먼저 해 본 사람에게 물으면 생각보다 쉽게 풀릴 수 있습니다.',
    kept: () => '그사이 물어볼 사람이 생겼습니다. **혼자 지키는 문과 뒤에 누가 있는 문은 다릅니다.**',
    second: when => `**둘째, 기댑니다.** ${when} 그 하나를 먼저 해 본 사람에게 물으세요. 묻는 것은 빚이 아닙니다. 혼자가 아니라는 것을 확인하는 일입니다. 들은 말을 다 따르지 않아도 됩니다. 하나만 골라 종이에 보태세요. 등 뒤가 든든해야 문을 닫을 힘이 납니다.`,
    closing: '적는 것은 마음을 내려놓는 일이고, 묻는 것은 등을 기대는 일입니다.',
    proof: { link: '누군가에게 물었고', end: '누군가에게 물었습니다' },
    helper: () => '물어보려고 찾아간 그 한 사람',
  },
  peer: {
    power: '곁에서 같은 편이 되어 주는 힘',
    arrives: () => '같은 고민을 하는 사람이 가까이 오기 쉽습니다. 나만 이런 줄 알았는데 아니었다는 것을 아는 것만으로도, 밤이 한결 짧아질 수 있습니다.',
    kept: () => '이제 함께하는 사람이 있습니다. **둘이 정한 일은 혼자 하는 밤 생각만으로 뒤집히지 않습니다.**',
    second: when => `**둘째, 함께합니다.** ${when} 비슷한 일을 하려는 사람 하나와 날짜를 맞추세요. 나보다 잘하는 사람이 아니어도 됩니다. 서로 어디까지 했는지 묻기만 해도 충분합니다. 혼자 한 다짐은 밤에 뒤집히지만, 둘이 한 약속은 아침까지 남습니다. 약속이 빗장이 됩니다.`,
    closing: '적는 것은 내 마음을 아는 일이고, 함께하는 것은 그 마음을 지키는 일입니다.',
    proof: { link: '함께할 사람을 만났고', end: '함께할 사람을 만났습니다' },
    helper: () => '함께하기로 한 그 한 사람',
  },
  result: {
    power: '생각을 손에 잡히는 결과로 바꾸는 힘',
    arrives: () => '머릿속에만 있던 일이 손에 잡히기 시작합니다. 오래 따져 본 일보다 작게라도 해 본 일에서 먼저 답이 나오기 쉽습니다.',
    kept: () => '작게라도 해 본 것이 있습니다. **한 번 해 본 일은 밤 생각보다 힘이 셉니다.**',
    second: when => `**둘째, 작게 해 봅니다.** ${when} 그 하나에서 되돌릴 수 있을 만큼만 떼어 해 보세요. 열흘이면 끝나는 크기가 좋습니다. 생각은 맞는지 틀리는지 끝까지 알려 주지 않지만, 해 본 일은 바로 알려 줍니다. 잘되지 않아도 괜찮습니다. 무엇을 고칠지 알게 된 것이니까요. 해 본 것이 빗장이 됩니다.`,
    closing: '적는 것은 생각을 붙잡는 일이고, 해 보는 것은 생각을 끝내는 일입니다.',
    proof: { link: '작게 해 보았고', end: '작게 해 보았습니다' },
    helper: () => '작게 해 본 일을 지켜본 그 한 사람',
  },
  order: {
    power: '할 일과 그만할 일을 갈라 주는 힘',
    arrives: () => '맡을 일과 내려놓을 일이 또렷해집니다. 정해진 자리나 기한이 생기기 쉬운데, 그것이 답답하기보다 오히려 마음을 편하게 할 수 있습니다.',
    kept: () => '이미 정해 둔 날짜가 있습니다. **정해 둔 일은 밤마다 다시 정하지 않아도 됩니다.**',
    second: when => `**둘째, 날을 정합니다.** ${when} 그 하나를 언제까지 할지, 언제까지 안 되면 그만둘지를 함께 정하세요. 고민하는 시간도 정합니다. 하루 십오 분, 늘 같은 자리에서만 고민하고 시간이 되면 답이 없어도 일어나세요. 그 날짜를 한 사람에게 알려 두세요. 날짜가 빗장이 됩니다.`,
    closing: '적는 것은 생각을 모으는 일이고, 날을 정하는 것은 생각을 끊어 주는 일입니다.',
    proof: { link: '끝낼 날을 정했고', end: '끝낼 날을 정했습니다' },
    helper: () => '약속한 날짜를 알고 있는 그 한 사람',
  },
};

const monthName = (index: number): string => (index === 11 ? '이듬해 1월' : `${index + 2}월`);

function wallText(name: string, f: GwimunFacts): string {
  const season = SEASON[f.monthBranch];
  const kind = '인묘진'.includes(f.monthBranch) ? 'spring' : '사오미'.includes(f.monthBranch) ? 'summer'
    : '신유술'.includes(f.monthBranch) ? 'autumn' : 'winter';
  const hourWater = f.hourBranch === '해' || f.hourBranch === '자';
  const text = {
    spring: '태어난 달에 새순이 올라옵니다. 봄에 지은 집은 여린 것을 지키려고 담을 쌓습니다. 하고 싶은 것이 많아도 함부로 말하지 않고, 누가 밟을까 봐 먼저 감추고, 다 자랄 때까지 혼자 돌봐 온 것이 그 담입니다.',
    summer: '태어난 달에 뜨거운 볕이 내립니다. 더운 철에 지은 집은 볕을 가리려고 담을 높입니다. 보는 눈이 많아 늘 괜찮은 얼굴을 하고, 속이 타도 웃고, 지친 모습은 안에서만 보여 온 것이 그 담입니다.',
    autumn: '태어난 달에 거둔 것이 쌓입니다. 가을에 지은 집은 거둔 것을 지키려고 담을 두릅니다. 허투루 말하지 않고, 틀리지 않으려 여러 번 살피고, 모자란 것은 남이 알기 전에 혼자 채워 온 것이 그 담입니다.',
    winter: `${f.monthBranch === '축' ? '태어난 달에 땅이 얼어 있습니다.' : hourWater ? '태어난 달에도, 태어난 시간에도 찬물이 흐릅니다.' : '태어난 달에 찬물이 흐릅니다.'} 추운 철에 지은 집은 담부터 단단히 쌓습니다. 쉽게 속을 보이지 않고, 힘들어도 티 내지 않고, 웬만한 일은 안에서 혼자 해결해 온 것이 그 담입니다.`,
  }[kind];
  return `${name}님의 집은 ${season}에 지어졌습니다. ${text} 덕분에 여기까지 무너지지 않고 왔습니다.`;
}

/** 왜 생각이 닫히지 않았나: 필요한 기운을 어떤 모습으로 타고났는지로 말한다 */
function lackText(name: string, f: GwimunFacts): string {
  const need = ELEMENT_WORD[f.need];
  const seed = f.need === '화' ? '불씨' : need;
  const press = ELEMENT_WORD[ELEMENT_CONTROLLED_BY[f.need]];
  const { power } = NEED_TEXT[f.needRelation];
  const picture = PICTURE[STEM_INFO[f.dayStem].element][f.need];
  const why = picture ? `${f.dayStem === '신' ? '사주에서는 보석도 쇠로 봅니다. ' : ''}${picture} 그래서 ` : '';
  const lead = `사주는 다르게 말합니다. ${name}님은 ${SEASON[f.monthBranch]}에 태어난 ${SELF[f.dayStem]}입니다. ${why}${eunNeun(power)} ${need}인데,`;
  switch (f.needState) {
    case 'pressed': {
      const which = f.needCount === 1 ? `하나뿐인 ${iGa(seed)} **${press} 위에 놓여 있습니다.**`
        : `타고난 ${seed} ${f.needCount === 2 ? '두' : '세'} 개가 **모두 ${press} 위에 놓여 있습니다.**`;
      return f.need === '화'
        ? `${lead} ${which} 꺼내려 하면 꺼지고, 다시 붙이면 또 꺼집니다. 의지가 약했던 것이 아니라, 불씨가 젖어 있었습니다.`
        : `${lead} ${which} 쓰려고 하면 눌리고, 다시 일으키면 또 눌립니다. 의지가 약했던 것이 아니라, ${iGa(need)} 눌려 있었습니다.`;
    }
    case 'none':
      return `${lead} 겉으로 드러난 글자에는 그 ${iGa(need)} **하나도 없습니다.** 남들은 저절로 되는 일이 ${name}님에게는 번번이 애를 써야 되는 일이었습니다. 의지가 약했던 것이 아니라, 꺼내 쓸 ${iGa(need)} 없었습니다.`;
    case 'few':
      return `${lead} 타고난 글자 가운데 ${eunNeun(need)} **${f.needCount === 1 ? '하나' : '둘'}뿐입니다.** 그 힘으로 많은 생각을 다 감당하자니 금세 지칩니다. 의지가 약했던 것이 아니라, ${iGa(need)} 모자랐습니다.`;
    default:
      return `${lead} ${eulReul(need)} 타고났는데도 **감당할 것이 그보다 많았습니다.** 한 가지를 닫으면 다른 하나가 열립니다. 의지가 약했던 것이 아니라, 짐이 무거웠습니다.`;
  }
}

function yearText(name: string, f: GwimunFacts): string {
  const need = ELEMENT_WORD[f.need];
  if (f.need === '화') {
    const same = f.sameStemAt
      ? `${name}님이 ${BORN_AT[f.sameStemAt]}에 품고 나온 불씨와 똑같은 글자입니다. ${f.needState === 'pressed' ? '젖어 있던 불씨에' : '타고난 불씨에'} 같은 불이 찾아오는 해입니다.`
      : `${name}님에게 가장 필요한 그 불이 한 해의 이름으로 찾아옵니다.`;
    return `2027년은 정미년입니다. **정(丁)은 불입니다.** ${same}`;
  }
  if (f.need === '토') return `2027년은 정미년입니다. **미(未)는 흙입니다.** ${name}님에게 가장 필요한 그 흙이 한 해의 이름으로 찾아옵니다.`;
  return `2027년은 정미년입니다. 정(丁)은 불이고 미(未)는 흙입니다. ${name}님에게 필요한 ${eunNeun(need)} 한 해의 이름에 없습니다. **대신 달을 따라 들어옵니다.** 그러니 올해는 그 달을 미리 알고 맞이하면 됩니다.`;
}

/** 문이 난 두 자리. 마음이 어디와 어디를 오가는가 */
const DOOR_BETWEEN: Record<'year-month' | 'year-day' | 'month-day', string> = {
  'year-day': '태어난 해는 집안의 자리이고, 태어난 날은 나의 자리입니다. **집안과 나 사이에 문이 난 셈입니다.** 그래서 내 일을 정하면서도 식구들 얼굴이 먼저 떠오르기 쉽습니다. 내가 하고 싶은 일인지, 식구들이 바라는 일인지 헷갈립니다. 이쪽으로 정하면 저쪽이 걸리고, 저쪽으로 정하면 내가 섭섭합니다.',
  'year-month': '태어난 해는 집안의 자리이고, 태어난 달은 일터와 형제의 자리입니다. **집안과 일터 사이에 문이 난 셈입니다.** 그래서 일을 하다가도 집안일이 떠오르고, 집에 와서도 일터의 말이 따라 들어오기 쉽습니다. 한쪽에 잘하면 다른 쪽에 미안해지니, 어디에 있어도 마음 한쪽은 저쪽에 가 있습니다.',
  'month-day': '태어난 달은 일터와 형제의 자리이고, 태어난 날은 나의 자리입니다. **일터와 나 사이에 문이 난 셈입니다.** 그래서 일터에서 들은 말이 집까지 따라 들어오기 쉽습니다. 내 생각인지, 그 사람들이 바라는 것인지 헷갈립니다. 맞추어 주면 내가 섭섭하고, 내 뜻대로 하면 그 얼굴이 걸립니다.',
};

const DOOR_SCENE: Record<DoorPosition, string> = {
  day: '분명히 정했던 일이 낯설어 보입니다. 이 길이 맞나 싶고, 남들은 다 잘 가는 것 같습니다.',
  month: '일터에서 들은 한마디, 스치듯 본 표정이 집까지 따라옵니다. 별 뜻 없는 말이었을 텐데 자리에 누우면 다시 들립니다.',
  year: '"그게 되겠니." 가까운 사람의 한마디가 며칠을 따라다닐 수 있습니다.',
};
const CALMS: Partial<Record<EarthlyBranch, string>> = { 묘: '봄이 깊어지면', 진: '봄이 가면', 사: '여름이 깊어지면' };

function doorText(door: DoorMonth, order: 0 | 1, f: GwimunFacts): string {
  const need = ELEMENT_WORD[f.need];
  const head = `**${monthName(door.index)}, ${BRANCH_ANIMAL[door.branch]}의 달입니다.**`;
  const together = f.helps.some(h => h.first.index <= door.index && door.index <= h.last.index);
  const beside = together ? ` 다행히 이달에는 필요한 ${iGa(need)} 곁에 있습니다.` : '';
  if (order === 0) {
    const press = door.pressing ? `, ${ELEMENT_WORD[ELEMENT_CONTROLLED_BY[f.need]]} 기운까지 함께 들어옵니다.` : '.';
    const opens = door.pressing ? '문이 열리고' : '문이 열립니다';
    const place = door.position === 'day' ? '' : ` ${PLACE[door.position]}입니다.`;
    return `${head} ${BORN_AT[door.position]}의 ${gwaWa(BRANCH_ANIMAL[door.meets])} 만나 ${opens}${press}${place} ${DOOR_SCENE[door.position]} 이 마음은 답이 아니라 날씨입니다. ${CALMS[door.branch] ?? '달이 바뀌면'} 서서히 잦아듭니다.${beside}`;
  }
  const helped = f.helps.some(h => h.first.index > f.doors[0].index && h.first.index < door.index);
  const after = helped
    ? `그런데 ${gwaWa(monthName(f.doors[0].index))} 다른 점이 있습니다. ${NEED_TEXT[f.needRelation].kept(HELP_TIME[f.need].short)}`
    : '그런데 이번에는 처음이 아닙니다. **한 번 지나가 본 사람은 문이 열리는 소리를 먼저 알아듣습니다.**';
  return `${head} 문이 다시 열립니다. 이번에는 ${PLACE[door.position]}입니다. ${DOOR_SCENE[door.position]}${beside} ${after}`;
}

function helpText(f: GwimunFacts): string {
  const need = ELEMENT_WORD[f.need];
  const { season, peak } = HELP_TIME[f.need];
  const start = f.helps[0].first.index;
  const afterSpringDoor = f.doors[0].index <= 2 && start > f.doors[0].index;
  const arrives = NEED_TEXT[f.needRelation].arrives(afterSpringDoor);
  if (f.need === '토') return `**4월과 7월, 10월, 그리고 이듬해 1월에 흙이 들어옵니다.** 철이 바뀌는 길목마다 한 번씩, 발밑이 단단해지는 때입니다. ${arrives}`;
  return `**${monthName(start)}, ${iGa(need)} 들어옵니다.** ${season} 두 달은 한 해 가운데 ${peak}입니다. ${arrives}`;
}

function orderText(f: GwimunFacts): string {
  const need = ELEMENT_WORD[f.need];
  const help = f.helps[0].first.index;
  const door = f.doors[0].index;
  if (help === door) return `문과 ${iGa(need)} 함께 옵니다.`;
  return help > door ? `${need}보다 문이 먼저 열립니다.` : `문보다 ${iGa(need)} 먼저 들어옵니다.`;
}

export function buildGwimunStory(fact: SelfIntroFact, name: string, year: number = GWIMUN_STORY_YEAR): SalStory | null {
  if (year !== GWIMUN_STORY_YEAR) return null;
  const f = readGwimunFacts(fact, { year, stem: '정', branch: '미' });
  if (!f) return null;

  const need = ELEMENT_WORD[f.need];
  const text = NEED_TEXT[f.needRelation];
  const time = HELP_TIME[f.need];
  const [a, b] = f.pair;
  const [animalA, animalB] = [BRANCH_ANIMAL[a.branch], BRANCH_ANIMAL[b.branch]];
  const [door1, door2] = f.doors;
  const helpStart = f.helps[0].first.index;
  // 겨울에 종이를 펴 볼 때 이미 지나간 문만 이야기한다
  const pastDoor = door2.index <= 8 ? door2 : door1;

  const watch = pastDoor === door2 ? monthName(door2.index) : `${gwaWa(monthName(door1.index))} ${monthName(door2.index)}`;

  const flow: Array<{ at: number; text: string }> = [
    { at: helpStart - 0.5, text: helpText(f) },
    { at: door1.index, text: doorText(door1, 0, f) },
    { at: door2.index, text: doorText(door2, 1, f) },
  ].sort((x, y) => x.at - y.at);

  const when = f.need === '토' ? `${monthName(helpStart)}에 흙이 들어오면` : `${monthName(helpStart)}에 ${iGa(need)} 들어오면`;
  const fixed = f.needRelation === 'output' && f.need === '화' && pastDoor.index > 4 ? ' 여름에 고쳤고,' : '';
  const proof = helpStart < pastDoor.index
    ? `${monthName(helpStart)}에 ${text.proof.link},${fixed} ${monthName(pastDoor.index)}에 흔들렸지만 거두지 않았습니다.`
    : `${monthName(pastDoor.index)}에 흔들렸지만 거두지 않았고, ${monthName(helpStart)}에 ${text.proof.end}.`;
  const between = (a.branch === '묘' && b.branch === '신') || (a.branch === '신' && b.branch === '묘')
    ? '둘은 서로 끌리면서도 맞지 않는 사이입니다. 놓지도 못하고 편하지도 않으니, 마음이 그 사이를 자꾸 오갑니다.'
    : '둘은 만나면 서로 신경을 건드리는 사이로 봅니다. 모른 척하지도 못하고 편하지도 않으니, 마음이 그 사이를 자꾸 오갑니다.';
  const lacked = f.needState === 'enough' ? '필요했던 것은 재주가 아니라 더 많은' : '모자랐던 것은 재주가 아니라 이';

  // 다섯째 기준까지 산 글은 문과 살이 짧은 그때의 글 그대로 연다
  const full = writesHanja(fact);
  const sides = (['year', 'month', 'day'] as const).filter(p => p === a.position || p === b.position);
  const doorway = DOOR_BETWEEN[sides.join('-') as keyof typeof DOOR_BETWEEN];

  const chapters: SalStoryChapter[] = [
    {
      title: '장', hanja: '墻',
      paragraphs: [
        '사주(四柱)는 네 개의 기둥이라는 뜻입니다. 태어난 해와 달과 날과 시간이 기둥 하나씩을 세웁니다. 기둥이 서면 집이 됩니다. 그러니 사람은 저마다 집 한 채를 가지고 태어나는 셈입니다.',
        '집에는 담이 있습니다. 담은 본래 고마운 것입니다. 바람을 막고, 함부로 들어오는 것을 막고, 안에 있는 귀한 것을 지킵니다.',
        wallText(name, f),
        '그런데 담은 바깥만 막지 않습니다. **안에 있는 것도 나가지 못하게 합니다.**',
        '분명히 애쓰고 있는데 아무도 모르는 것 같습니다. 나보다 덜 준비한 사람이 먼저 나가는 것을 봅니다. 좋은 생각이 있었는데 말할 때를 놓치고, 나중에 다른 사람 입에서 같은 말을 듣습니다. 무언가에 막힌 것 같은데, 무엇이 막고 있는지는 보이지 않습니다.',
        '그럴 때 사람은 담을 더 세게 밉니다. 더 열심히 하고, 더 오래 하고, 더 참습니다. 담은 밀어서 열리는 것이 아니니, 지치는 것은 늘 미는 쪽입니다.',
        '힘이 모자랐던 것이 아닙니다. **미는 곳이 틀렸을 뿐입니다.**',
        `담을 따라 천천히 걷다 보면 반드시 나오는 것이 있습니다. ${name}님의 담에도 하나 있습니다. 조금 특별한 문입니다.`,
      ],
    },
    {
      title: '문', hanja: '門',
      paragraphs: [
        '옛사람들은 귀신이 드나드는 문이 있다고 믿었습니다. 그 문을 **귀문관**이라 불렀습니다.',
        `사주에서는 두 글자가 만나 이 문이 생깁니다. ${name}님은 ${BORN_AT[a.position]}에 ${animalA}, ${BORN_AT[b.position]}에 ${iGa(animalB)} 있습니다. ${between}`,
        ...(full ? [
          doorway,
          '문 자체는 나쁜 것이 아닙니다. 늘 오가는 사람은 많은 것을 봅니다. 다들 좋다고 하는 자리에서 한 사람의 웃음이 늦은 것을 봅니다. 숫자는 맞는데 어딘가 이상해서 다시 펴 보면, 정말 어긋난 데가 나옵니다. 까닭을 대기는 어려운데 지나고 보면 그 느낌이 맞았던 일, 그것이 이 문으로 들어온 것입니다.',
          `이 문은 ${name}님을 여러 번 도왔을 것입니다. 다만 도운 날에는 운이 좋았다고 넘기고, 힘든 날에만 내가 예민해서라고 했을지 모릅니다.`,
          '그러니 이 문(門)은 잘못 난 구멍이 아닙니다. **담으로 둘러싸인 집에서, 바깥을 가장 먼저 알아보는 자리입니다.**',
        ] : [`문 자체는 나쁜 것이 아닙니다. 남이 못 보고 지나친 것이 ${name}님 눈에는 보입니다. 말하지 않은 기분을 먼저 알아채고, 일이 틀어질 낌새도 먼저 느낍니다.`]),
      ],
    },
    {
      title: '살', hanja: '煞',
      paragraphs: [
        '문은 열리고 닫혀야 합니다. **닫히지 않을 때, 귀문관은 살이 됩니다.**',
        ...(full ? [
          '낮에는 괜찮습니다. 할 일이 있고 사람이 있으니, 무엇이 들어와도 금세 지나갑니다. 밤이 되어 둘레가 조용해지면 낮에 들어온 것들이 하나씩 말을 겁니다. 정한 일이 다시 열립니다. 상대의 짧은 답장에서 없는 뜻까지 읽습니다. 다 준비해 놓고도 하나만 더 확인하려다 때를 넘깁니다.',
          '닫으면 될 일인데 닫지 못합니다. 이 문 덕을 본 적이 있기 때문입니다. 한 번 더 살펴서 실수를 막은 날이 있었고, 미리 걱정해 두어 덜 다친 날이 있었습니다. 그러니 닫으려고 하면 불안합니다. **나를 지켜 주던 문이라 닫지 못하는 것입니다.**',
          '그런데 밤에는 살필 사람이 없습니다. 그러면 그 눈이 나를 향합니다. 남의 낌새를 읽던 눈으로 내가 한 말, 내가 정한 일을 읽습니다. 흠을 찾으려고 보면 흠은 나옵니다. **남을 살피던 재주가 나를 다치게 하는 것, 그것이 귀문관살(鬼門關煞)입니다.**',
        ] : ['낮에 정한 일이 밤에 다시 열립니다. 상대의 짧은 답장에서 없는 뜻까지 읽습니다. 다 준비해 놓고도 하나만 더 확인하려다 때를 넘깁니다.']),
        '혹시 이런 말을 들어 보셨나요? "뭘 그렇게까지 생각해."',
        `게을러서도, 겁이 많아서도 아닙니다. 남들은 닫고 자는 문을 ${name}님은 밤새 지키고 있었던 것입니다. 그리고 오래 열린 문으로는, 무언가 들어오기 마련입니다.`,
      ],
    },
    {
      title: '마', hanja: '魔',
      paragraphs: [
        '옛사람들은 그것을 **마**라고 불렀습니다. 본래 수행하는 사람의 길을 가로막는 것을 이르던 말입니다. 일이 될 듯하다가 자꾸 어그러질 때 "마가 끼었다"고 하는 것도 그래서입니다.',
        '마는 아무 때나 끼지 않습니다. **거의 다 되었을 때** 낍니다.',
        '떠올려 보세요. 시작도 안 한 일로 밤을 새운 적은 드물 것입니다. 보내기만 하면 되는 글, 대답만 하면 되는 제안, 날짜만 잡으면 되는 약속. 늘 마지막 한 걸음 앞이었습니다.',
        '하루만 더 보자고 합니다. 하루가 지나니 고칠 곳이 보입니다. 고치고 나니 처음 것이 나았나 싶습니다. 그러는 사이 연락이 뜸해지고, 비슷한 일을 다른 사람이 먼저 해냅니다. 그 소식을 듣던 날의 기분을 기억하시나요?',
        `그때마다 ${name}님은 자신을 탓했을지 모릅니다. 나는 왜 이렇게 결단력이 없을까.`,
        lackText(name, f),
        `그래서 이 마는 싸워서 쫓는 것이 아닙니다. **${iGa(need)} 살아나면 저절로 물러납니다.** 그 ${iGa(need)} 들어오는 때가 있습니다.`,
      ],
    },
    {
      title: '해', hanja: '年',
      paragraphs: [
        yearText(name, f),
        '기운은 하루아침에 바뀌지 않습니다. 물때처럼 서서히 차오르고 서서히 물러납니다. 그 흐름을 알면 거스르지 않고 탈 수 있습니다. 올해의 흐름은 이렇습니다.',
        ...(f.yearHoldsDoor ? [`먼저 알아 둘 것이 있습니다. ${name}님의 문을 만든 두 글자 가운데 하나가 양입니다. 양의 해인 올해는 문이 한 해 내내 조금 열려 있습니다. 그 가운데 두 번 더 크게 열립니다.`] : []),
        orderText(f),
        ...flow.map(p => p.text),
        '그러니 2027년은 문이 두 번 열리는 해이면서, **처음으로 내 손으로 닫아 볼 수 있는 해**입니다. 손잡이를 어떻게 잡느냐가 남았습니다.',
      ],
    },
    {
      title: '법', hanja: '法',
      paragraphs: [
        '생각을 그만하려고 애써 보셨을 것입니다. 잘 안 되었을 것입니다. 문을 등으로 막고 서 있는 것과 같아서, 지치면 다시 열립니다.',
        '문은 막는 것이 아니라 **내보내고 닫는 것**입니다.',
        '**첫째, 적습니다.** 머릿속의 일은 밤마다 모양이 바뀌지만, 종이 위의 일은 그대로 있습니다. 열 가지인 줄 알았던 걱정이 적어 보면 서너 가지인 때가 많습니다. 그중 올해 꼭 이룰 하나에 동그라미를 치고, 왜 그것인지 한 줄을 붙입니다.',
        text.second(when, need),
        `**셋째, 견줍니다.** ${watch}에 흔들리면 종이를 펴고 한 가지만 물으세요. **사정이 바뀌었나, 내 마음만 바뀌었나?** 사정이 바뀌었다면 고치면 됩니다. 마음만 바뀌었다면 문이 열린 것이니, 닫고 주무시면 됩니다.`,
        `${text.closing} 둘 다 ${iGa(need)} 하는 일입니다. ${name}님에게 ${lacked} ${need}${pickJosa(need, '이었', '였')}습니다. 그리고 이 ${eunNeun(need)} ${monthName(Math.min(door1.index, helpStart))}까지 기다리지 않아도 ${USE_VERB[f.need]} 수 있습니다.`,
      ],
    },
    {
      title: '지', hanja: '紙',
      paragraphs: [
        '**지금 종이 한 장을 꺼내 주세요.**',
        '머릿속에 있는 것을 모두 적으세요. 못 한 말, 미룬 일, 걸리는 사람, 돈 걱정, 부끄러워서 아무에게도 말하지 않은 꿈까지. 순서도 맞춤법도 필요 없습니다. 더 나올 것이 없을 때까지 적고, 하나에만 동그라미를 치세요.',
        '방금 문을 한 번 닫으셨습니다.',
        '그 종이를 접어 두고 2027년 겨울에 다시 펴 보세요. 걱정했지만 일어나지 않은 일에 줄을 긋습니다. 생각보다 많을 것입니다. 저절로 지나간 일에도 줄을 긋습니다. 그러다 동그라미 친 곳에 닿습니다.',
        `그 일은 더 이상 머릿속에 있지 않습니다. ${proof} 아직 작을 수는 있어도 **${name}님의 이름으로 세상에 서 있습니다.**`,
        '적지 않은 겨울도 있습니다. 같은 일을 같은 자리에서 고민하며, 내년에는 꼭 하겠다고 말하는 겨울입니다. 이미 여러 번 살아 본 겨울일지 모릅니다.',
        '2027년이 달라지는 날은 새해 첫날이 아닙니다. **종이를 꺼낸 오늘입니다.** 그 종이에 적힌 것은 아직 오지 않은 날들입니다.',
      ],
    },
    {
      title: '미', hanja: '未',
      paragraphs: [
        '미(未)는 양의 해를 가리키는 글자입니다. "아직"이라는 뜻도 있습니다.',
        `${name}님이 밤마다 되뇌던 말도 그것이었을 것입니다. 아직 부족하다. 아직 때가 아니다. 종이에 적은 일들도 그렇게 오래 "아직"으로 남아 있었습니다.`,
        '그런데 미래(未來)라는 말도 이 글자로 시작합니다. 아직 오지 않았다는 것은, 오고 있다는 말이기도 합니다.',
        `${f.yearIsNoble ? `양은 ${name}님에게 귀인의 글자입니다. 올해의 귀인은` : '올해 돕는 사람은'} 갑자기 나타나기보다, ${text.helper(time.season)}에게서 시작되기 쉽습니다. 그 사람이 고칠 곳을 일러 줍니다. 고마워서 밥을 한 끼 삽니다. 그 자리에서 다른 사람 이야기가 나오고, 얼마 뒤 셋이 마주 앉습니다. 인연은 대개 그렇게 자랍니다. 혼자 지키던 문 앞에 사람이 하나둘 늘어납니다.`,
        '그래도 어느 밤, 문은 또 열릴 것입니다. 타고난 문이니 없어지지는 않습니다.',
        `예전 같으면 뜬눈으로 지켰을 밤입니다. 그날 ${name}님은 문밖을 가만히 내다봅니다. 남들이 보지 못한 것이 보입니다. 그 사람이 오늘 왜 말이 없었는지, 일이 어디서 어긋나고 있는지. 볼 것을 보고, 종이에 한 줄 적고, 문을 닫습니다.`,
        '그리고 잠이 듭니다.',
        `그 밤부터 문은 ${name}님의 것입니다. 꿈은 그런 사람이 이룹니다. 잘 자고 일어나, 어제 하던 일을 오늘 또 하는 사람이.`,
        '오늘 밤에도 문은 열릴지 모릅니다. **오늘 당신의 꿈을 적어 보면 어떨까요?**',
      ],
    },
  ];

  const calendar = [
    ...f.doors.map((d, i) => ({ at: d.index, period: `${d.from} ~ ${d.to}`, text: `문이 ${i ? '다시 ' : ''}열린다 (${PLACE[d.position]})` })),
    ...f.helps.map(h => ({ at: h.first.index - 0.5, period: `${h.first.from} ~ ${h.last.to}`, text: `${iGa(need)} 들어온다` })),
  ].sort((x, y) => x.at - y.at).map(({ period, text: label }) => ({ period, text: label }));

  return withNatalHanja(fact, { title: '정미년 귀문관살', ...(full ? { letters: eightLetters(chapters) } : {}), subtitle: `${name}님의 2027년 이야기`, chapters, calendar });
}

/** 본보기 문서와 견주거나 원고로 읽을 때 쓴다 */
export function toMarkdown(story: SalStory): string {
  return [
    `# ${story.title}`,
    ...(story.letters ? [`**${story.letters}**`] : []),
    story.subtitle,
    ...story.chapters.flatMap(c => [`## ${c.title}(${c.hanja})`, ...c.paragraphs]),
    '---',
    '### 붙임: 2027년 흐름의 달력',
    ['| 때 | 흐름 |', '|---|---|', ...story.calendar.map(r => `| ${r.period} | ${r.text} |`)].join('\n'),
  ].join('\n\n') + '\n';
}
