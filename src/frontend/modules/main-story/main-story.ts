/**
 * 첫 화면 무료 글. 사주에서 읽은 사실로 문단과 그림을 고른다 (대본: docs/stories/webtoon-2027.md)
 * - 차례: 타고난 나 → 나를 막는 벽 → 벽의 옛 이름 → 2027년 → 넘는 길과 오늘 할 일
 * - 신년운 엔진과 같은 설계(planYearStory)를 쓰므로 유료 결과와 말이 어긋나지 않는다
 * - 유료 첫 장면(복삼재, 천을귀인의 해, 창고에 든 기운)은 여기서 말하지 않는다
 * - 무료 글은 언제나 지금 기준으로 읽는다
 */

import type { EarthlyBranch, FourPillars } from '../../../core/types.js';
import { BRANCH_ANIMAL, type NatalPosition } from '../../../modules/luck/month-kind-engine.js';
import { CURRENT_SAJU_STANDARD } from '../../../modules/saju-core/saju-standard.js';
import {
  coreLine, planYearStory, readCore, readNatalSals, readWall, readYearSigns, TWO_FACED, type YearSignsFact,
} from '../../../modules/year-signs/index.js';
import { openingOf } from '../life-story/openings.js';
import type { SelfIntroFact } from '../month-flow/self-intro.js';
import { readGwimunFacts } from '../sal-story/gwimun-facts.js';
import { pickJosa } from '../text/josa.js';
import { withNatalHanja } from '../text/natal-hanja.js';
import { POWER_ORDER, STEM_TEXT, type OpeningFear } from '../year-story/texts-2027.js';
import type { YearStoryInput } from '../year-story/index.js';
import { FEAR_LINE, PAIR_LINE, POWER_MA, SAL_MA, STEM_ME, type MaText } from './texts.js';
import { WALL_SAL_TEXT, WALL_TEXT, wallShows } from './walls.js';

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
  /** 귀문관이 이 사람의 마로 뽑혔는가. 그때만 귀문관살 풀이를 권한다 */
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

/** 넷째 기준까지 산 총운의 마. 지금은 readWall이 고른다 */
export function readMa(fact: YearSignsFact, input: YearStoryInput = {}): { sal: string | null; ma: MaText } {
  const { birthYear, decade, bestDecade } = input;
  const plan = planYearStory(fact, YEAR, { birthYear, daewoonBranch: decade?.branch, bestDecadeAhead: bestDecade !== undefined });
  const sal = plan.fear?.from === 'natal' ? plan.fear.sal : plan.shadow;
  return sal && SAL_MA[sal] ? { sal, ma: SAL_MA[sal] } : { sal: null, ma: POWER_MA[plan.signs.powers[0]] };
}

/** 글 속의 {PAIR}와 {AT}을 이 사주의 자리로 바꾼다 */
export function fillPlaces(fact: YearSignsFact, sal: string | null, text: string, seat?: NatalPosition | null): string {
  const { hour, ...rest } = fact.four_pillars;
  const at = seat ?? (sal ? readNatalSals({ ...rest, hour: hour ?? null } as FourPillars).get(sal)?.find(p => p !== 'hour') : undefined);
  const pair = readGwimunFacts(fact as SelfIntroFact, { year: YEAR, stem: '정', branch: '미' })?.pair
    .map(p => ({ at: BORN_AT[p.position], animal: BRANCH_ANIMAL[p.branch] }));
  return text
    .replaceAll('{PAIR}', pair ? `${pair[0].at}의 ${pair[0].animal}${pickJosa(pair[0].animal, '과', '와')} ${pair[1].at}의 ${pair[1].animal}` : '귀문을 이루는 두 글자')
    .replaceAll('{AT}', BORN_AT[at as NatalPosition] ?? '여덟 글자 가운데');
}

/**
 * 귀문관살 풀이를 권할 사주인가. 귀문관이 이 사람의 마로 뽑혔을 때만 권한다
 * 넷째 기준까지 산 묶음은 살 때의 약속대로, 귀문관을 타고났으면 모두 연다
 */
export function offersGwimun(fact: YearSignsFact): boolean {
  const wall = readWall(fact, readYearSigns(fact, YEAR).powers[0]);
  return wall ? wall.sal === 'gwi_mun' : readGwimunFacts(fact as SelfIntroFact, { year: YEAR, stem: '정', branch: '미' }) !== null;
}

export function buildMainStory(saved: YearSignsFact, name: string, input: YearStoryInput = {}): MainStory {
  const fact: YearSignsFact = { ...saved, saju_standard: CURRENT_SAJU_STANDARD };
  const { birthYear, decade, bestDecade } = input;
  const { signs } = planYearStory(fact, YEAR, { birthYear, daewoonBranch: decade?.branch, bestDecadeAhead: bestDecade !== undefined });
  const [over] = signs.powers;
  const wall = readWall(fact, over)!;
  const core = readCore(fact, over)!;
  const { year, month, day } = fact.four_pillars;
  const me = STEM_TEXT[day.stem].self;
  const pair = PAIR_LINE[[...signs.powers].sort((a, b) => POWER_ORDER.indexOf(a) - POWER_ORDER.indexOf(b)).join('+')];
  const block = WALL_TEXT[over];
  const sal = wall.sal && WALL_SAL_TEXT[wall.sal];

  const fill = (text: string): string => fillPlaces(fact, wall.sal, text, wall.at)
    .replaceAll('{Z}', BRANCH_ANIMAL[year.branch])
    .replaceAll('{B}', signs.repeatsAt.map(p => BORN_AT[p]).reduce((all, at) => (all ? `${all}${pickJosa(all, '과', '와')} ${at}` : at), ''))
    .replaceAll('{A}', birthYear === undefined ? '아홉수' : NINES[Math.floor((YEAR - birthYear + 1) / 10)] ?? '아홉수')
    .replaceAll('{N}', `${name}님`);
  const cut = (no: number, title: string, img: string, paragraphs: string[]): StoryCut => ({ no, title, img, paragraphs: paragraphs.map(fill) });

  const opening = openingOf(day.stem, month.branch, true);

  return withNatalHanja(fact, {
    question: opening.question,
    ask: '그 벽이 2027년에 언제 낮아지는지, 이어서 볼까요?',
    hasGwimun: offersGwimun(fact),
    cuts: [
      cut(1, '태어난 이야기', CH(28), [
        `**${opening.question}**`,
        `{N}은 아주 특별한 이야기를 타고났습니다. ${opening.setting}`,
        `{N}은 **${me}**의 기운을 품고 ${BORN_SEASON[month.branch]}에 태어났습니다. ${STEM_ME[day.stem]}`,
      ]),
      cut(2, '나를 막는 벽', CH(12), [
        block.ask,
        `모자라서가 아닙니다. {N}의 앞을 가로막는 벽이 하나 있습니다. **${block.name}**입니다.`,
        block.why,
        `혹시 이런 말을 들어 보셨나요? “${block.said}”`,
      ]),
      sal && wall.sal
        ? cut(3, '벽의 옛 이름', SAL_IMG[wall.sal] ?? '/assets/webtoon/cut-04-warning.jpg', [
          `타고난 글자에도 이 벽을 닮은 것이 있습니다. ${sal.what}`,
          wallShows(wall),
          `${TWO_FACED.includes(wall.sal) ? '나쁘기만 한 이름은 아닙니다.' : '일이 될 듯하다가 자꾸 어그러질 때 옛사람들이 “마가 끼었다”고 하던 것도 이런 벽입니다.'} ${sal.truth}`,
        ])
        : cut(3, '벽 앞에 선 사람', '/assets/webtoon/cut-04-warning.jpg', [block.shows, `${block.stands} ${POWER_MA[over].truth}`]),
      cut(4, '2027년', '/assets/webtoon/cut-03-surprise.jpg', [
        signs.opening ? FEAR_LINE[signs.opening as OpeningFear] : '2027년은 정미년, 양의 해입니다. {N}에게 겁나는 이름은 하나도 보이지 않습니다.',
        `그런데 {N}에게 더 중요한 것은 따로 있습니다. 앞을 막던 그 벽이 **2027년에는 낮아질까요, 높아질까요?** 낮아지는 때를 알면 그때 넘을 일을 미리 정해 둘 수 있습니다.`,
      ]),
      cut(5, '벽을 넘는 길', CH(29), [
        `처음에 물었지요. **${opening.question}**`,
        opening.answer,
        `${pair} 능력이 모자라서 막힌 사람이 아닙니다.`,
        `이 벽을 넘는 길도 사주에 있습니다. 막힌 것은 **${coreLine(core)}**`,
        (sal ?? POWER_MA[over]).todo,
      ]),
    ],
  });
}
