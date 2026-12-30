/**
 * 첫 화면 무료 글. 사주에서 읽은 사실로 문단과 그림을 고른다 (대본: docs/stories/webtoon-2027.md)
 * - 차례: 타고난 나 → 막힌 까닭 → 마 → 오늘 할 일 → 2027년
 * - 신년운 엔진과 같은 설계(planYearStory)를 쓰므로 유료 결과와 말이 어긋나지 않는다
 * - 유료 첫 장면(복삼재, 천을귀인의 해, 창고에 든 기운)은 여기서 이름을 말하지 않는다
 */

import type { EarthlyBranch, FourPillars } from '../../../core/types.js';
import { BRANCH_ANIMAL, type NatalPosition } from '../../../modules/luck/month-kind-engine.js';
import { planYearStory, readNatalSals, type YearSignsFact, type YearStoryPlan } from '../../../modules/year-signs/index.js';
import { openingOf } from '../life-story/openings.js';
import type { SelfIntroFact } from '../month-flow/self-intro.js';
import { readGwimunFacts } from '../sal-story/gwimun-facts.js';
import { pickJosa } from '../text/josa.js';
import { POWER_ORDER, STEM_TEXT, type OpeningFear } from '../year-story/texts-2027.js';
import type { YearStoryInput } from '../year-story/index.js';
import { FEAR_LINE, PAIR_LINE, POWER_MA, SAL_MA, STEM_ME, type MaText } from './texts.js';

const YEAR = 2027;

export interface StoryCut {
  no: number;
  title: string;
  img: string;
  /** 굵은 글씨는 ** 로 표시한다 */
  paragraphs: string[];
}

export interface MainStory {
  /** 편을 여는 물음 */
  question: string;
  cuts: StoryCut[];
  /** 상품으로 넘어가는 마지막 물음 */
  ask: string;
  /** 귀문관살 풀이를 권할 수 있는 사주인가 */
  hasGwimun: boolean;
}

const NINES = ['아홉', '열아홉', '스물아홉', '서른아홉', '마흔아홉', '쉰아홉', '예순아홉', '일흔아홉', '여든아홉', '아흔아홉'];
const BORN_AT: Record<NatalPosition, string> = { year: '태어난 해', month: '태어난 달', day: '태어난 날', hour: '태어난 시간' };
/** 태어난 달의 철 */
export const BORN_SEASON: Record<EarthlyBranch, string> = {
  인: '초봄', 묘: '봄', 진: '늦봄', 사: '초여름', 오: '한여름', 미: '늦여름', 신: '초가을', 유: '가을', 술: '늦가을', 해: '초겨울', 자: '한겨울', 축: '늦겨울',
};
const CH = (n: number): string => `/assets/chapters/ch-${String(n).padStart(2, '0')}.jpg`;

/** 살마다 가장 가까운 그림. 새 그림이 나오면 여기만 바꾼다 */
const SAL_IMG: Record<string, string> = {
  gwi_mun: '/assets/stories/gwimun/gwimun-02.jpg', won_jin: CH(7), baek_ho: CH(13), goe_gang: CH(16), yang_in: CH(19), geob_sal: CH(24), mang_sin: CH(11), yuk_hae: CH(9),
};

/** 평생의 마: 타고난 살이 있으면 살에서, 없으면 넘치는 힘에서 온다. 총운도 같은 마를 말해야 한다 */
export function readMa(fact: YearSignsFact, input: YearStoryInput = {}): { sal: string | null; ma: MaText; plan: YearStoryPlan } {
  const { birthYear, decade, bestDecade } = input;
  const plan = planYearStory(fact, YEAR, { birthYear, daewoonBranch: decade?.branch, bestDecadeAhead: bestDecade !== undefined });
  const sal = plan.fear?.from === 'natal' ? plan.fear.sal : plan.shadow;
  return sal && SAL_MA[sal] ? { sal, ma: SAL_MA[sal], plan } : { sal: null, ma: POWER_MA[plan.signs.powers[0]], plan };
}

/** 글 속의 {PAIR}와 {AT}을 이 사주의 자리로 바꾼다 */
export function fillPlaces(fact: YearSignsFact, sal: string | null, text: string): string {
  const { hour, ...rest } = fact.four_pillars;
  const at = sal ? readNatalSals({ ...rest, hour: hour ?? null } as FourPillars).get(sal)?.find(p => p !== 'hour') : undefined;
  const pair = readGwimunFacts(fact as SelfIntroFact, { year: YEAR, stem: '정', branch: '미' })?.pair
    .map(p => ({ at: BORN_AT[p.position], animal: BRANCH_ANIMAL[p.branch] }));
  return text
    .replaceAll('{PAIR}', pair ? `${pair[0].at}의 ${pair[0].animal}${pickJosa(pair[0].animal, '과', '와')} ${pair[1].at}의 ${pair[1].animal}` : '귀문을 이루는 두 글자')
    .replaceAll('{AT}', BORN_AT[at as NatalPosition] ?? '여덟 글자 가운데');
}

/** 무엇이 오는지는 말하지 않고, 오는 것이 있다는 것까지만 말한다 */
function hookOf({ turn, signs }: YearStoryPlan): { line: string; ask: string } {
  const but = signs.opening ? '그런데 ' : '';
  const name = '그 이름, 이어서 볼까요?';
  if (turn.gift === 'bok_samjae') {
    return { line: '그런데 같은 삼재도 사람마다 다르게 지나갑니다. {N}의 삼재에는 **이름이 하나 더 있습니다.** 그 이름을 알면 2027년을 겁내기만 하며 보내지 않아도 됩니다.', ask: name };
  }
  if (turn.gift === 'hidden_need') {
    return { line: `${but}{N}의 사주에는 꼭 필요한데 겉으로 보이지 않는 기운이 하나 있습니다. **2027년의 양이 바로 그 기운을 품고 옵니다.**`, ask: '무엇을 품고 오는지, 이어서 볼까요?' };
  }
  if (turn.gift === 'innate_power') {
    return { line: `${but}2027년에 정말 중요한 것은 밖에서 오는 것이 아닙니다. **{N}이 이미 가진 것을 어디에 쓰느냐**가 이 해를 정합니다.`, ask: '어디에 써야 할지, 이어서 볼까요?' };
  }
  if (turn.gift === 'yongshin_daewoon') {
    return { line: `${but}한 해의 운보다 더 긴 운이 있습니다. **{N}의 긴 운은 이미 좋은 쪽으로 바뀌어 있습니다.**`, ask: '언제 바뀌었는지, 이어서 볼까요?' };
  }
  return {
    line: turn.reversesFear
      ? '그런데 겁난다던 바로 그 글자가 {N}에게는 **좋은 이름도 하나 달고 옵니다.** 그 이름을 알면 2027년을 겁내기만 하며 보내지 않아도 됩니다.'
      : `${but}2027년에는 {N}에게 들어오는 **좋은 이름이 하나 있습니다.** 알고 맞는 것과 모르고 지나가는 것은 다릅니다.`,
    ask: name,
  };
}

export function buildMainStory(fact: YearSignsFact, name: string, input: YearStoryInput = {}): MainStory {
  const { sal, ma, plan } = readMa(fact, input);
  const { signs } = plan;
  const { year, month, day } = fact.four_pillars;
  const { birthYear } = input;
  const me = STEM_TEXT[day.stem].self;
  const pair = PAIR_LINE[[...signs.powers].sort((a, b) => POWER_ORDER.indexOf(a) - POWER_ORDER.indexOf(b)).join('+')];
  const hook = hookOf(plan);

  const fill = (text: string): string => fillPlaces(fact, sal, text)
    .replaceAll('{Z}', BRANCH_ANIMAL[year.branch])
    .replaceAll('{B}', signs.repeatsAt.map(p => BORN_AT[p]).reduce((all, at) => (all ? `${all}${pickJosa(all, '과', '와')} ${at}` : at), ''))
    .replaceAll('{A}', birthYear === undefined ? '아홉수' : NINES[Math.floor((YEAR - birthYear + 1) / 10)] ?? '아홉수')
    .replaceAll('{N}', `${name}님`);
  const cut = (no: number, title: string, img: string, paragraphs: string[]): StoryCut => ({ no, title, img, paragraphs: paragraphs.map(fill) });

  const opening = openingOf(day.stem, month.branch);

  return {
    question: opening.question,
    ask: hook.ask,
    hasGwimun: readGwimunFacts(fact as SelfIntroFact, { year: YEAR, stem: '정', branch: '미' }) !== null,
    cuts: [
      cut(1, '태어난 이야기', CH(28), [
        `**${opening.question}**`,
        `{N}은 아주 특별한 이야기를 타고났습니다. ${opening.setting}`,
        `{N}은 ${BORN_SEASON[month.branch]}에 태어난 **${me}**입니다. ${STEM_ME[day.stem]}`,
      ]),
      cut(2, sal ? '타고난 살' : '막히는 까닭', (sal && SAL_IMG[sal]) || CH(12), [ma.what, ma.scene, `혹시 이런 말을 들어 보셨나요? “${ma.said}”`]),
      cut(3, '끼어 있는 마', '/assets/webtoon/cut-04-warning.jpg', [
        `일이 될 듯하다가 자꾸 어그러질 때 옛사람들은 “마가 끼었다”고 했습니다. {N}에게는 **${ma.ma}**가 끼기 쉽습니다.`,
        `${ma.when} ${ma.truth}`,
      ]),
      cut(4, '2027년', '/assets/webtoon/cut-03-surprise.jpg', [
        signs.opening ? FEAR_LINE[signs.opening as OpeningFear] : '2027년은 정미년, 양의 해입니다. {N}에게 겁나는 이름은 하나도 보이지 않습니다.',
        hook.line,
      ]),
      cut(5, '그래도', CH(29), [
        `처음에 물었지요. **${opening.question}**`,
        opening.answer,
        `${pair} 능력이 모자라서 막힌 사람이 아닙니다.`,
        ma.todo,
      ]),
    ],
  };
}
