/**
 * 평생 총운: 네 글자 네 장과 붙임 넷 (대본: docs/stories/chongun-sky.md)
 * - 1장 타고난 나 → 2장 타고난 힘 → 3장 막히는 까닭 → 4장 큰 운, 붙임은 일·돈·가까운 사람·열 해마다 바뀌는 운
 * - 마는 무료 글과 같은 것(readMa)을 말한다. 신년운과 달리 특정한 해의 일은 말하지 않는다
 * - 힘이 떨어지는 대운은 떨어진다고 말하지 않고, 그때 할 일을 말한다 (docs/saju-standard.md)
 */

import { BRANCH_INFO, STEM_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FiveElement, FourPillars, HeavenlyStem } from '../../../core/types.js';
import type { DaewoonWarehouseRecord } from '../../../modules/life-analysis/life-analysis-warehouse.js';
import { ELEMENT_CONTROLS, ELEMENT_PRODUCES } from '../../../modules/saju-core/ten-gods.js';
import { readTreasures, type PowerType, type YearSignsFact } from '../../../modules/year-signs/index.js';
import { ELEMENT_WORD } from '../month-flow/self-intro.js';
import { BORN_SEASON, fillPlaces, readMa } from '../main-story/index.js';
import { pickJosa } from '../text/josa.js';
import type { YearStoryInput } from '../year-story/index.js';
import { NEED_WHY, POWER_ORDER, POWER_PAIR, PRESSED_BY, STEM_TEXT, TREASURE_TEXT } from '../year-story/texts-2027.js';
import {
  DECADE_BEST, DECADE_GROUND, DECADE_NOW, DECADE_SKY, JOB_LIFE, LOVE_POWER, MA_FACE, MONEY_COUNT, MONEY_HABIT, NEED_LIFE, OFFICE_LIFE, POWER_FLIP,
  POWER_LIFE, SAL_LIFE, SEASON_LIFE, SEAT_LIFE, STEM_LIFE, STRENGTH_LIFE, TURN_LIFE, type LifeTurn, type Season,
} from './texts.js';

export interface LifeChapter {
  title: string;
  hanja: string;
  /** 무엇을 말하는 장인가 */
  about: string;
  /** 굵은 글씨는 ** 로 표시한다 */
  paragraphs: string[];
}

export interface LifeDecade {
  years: string;
  ages: string;
  text: string;
  tag: '지금' | '가장 힘이 실리는 때' | null;
}

export interface LifeStory {
  chapters: LifeChapter[];
  extras: Array<{ title: string; paragraphs: string[] }>;
  decades: LifeDecade[];
  hourNote: string | null;
}

export type LifeDecadeRecord = Pick<DaewoonWarehouseRecord, 'startYear' | 'startAge' | 'stem' | 'branch' | 'level'>;

export interface LifeStoryInput extends YearStoryInput {
  records?: LifeDecadeRecord[];
  /** 읽는 해 */
  year: number;
}

const LAST_START_AGE = 80;
const LATE_AGE = 45;
const SEASON_OF: Record<EarthlyBranch, Season> = {
  인: '봄', 묘: '봄', 진: '봄', 사: '여름', 오: '여름', 미: '여름', 신: '가을', 유: '가을', 술: '가을', 해: '겨울', 자: '겨울', 축: '겨울',
};
const STEM_NAME: Record<HeavenlyStem, string> = {
  갑: '갑목(甲木)', 을: '을목(乙木)', 병: '병화(丙火)', 정: '정화(丁火)', 무: '무토(戊土)', 기: '기토(己土)', 경: '경금(庚金)', 신: '신금(辛金)', 임: '임수(壬水)', 계: '계수(癸水)',
};
const countIndex = (n: number): 0 | 1 | 2 => (n === 0 ? 0 : n < 3 ? 1 : 2);

/** 상대 글자가 나에게 하는 일 */
function powerFor(self: FiveElement, other: FiveElement): PowerType {
  if (self === other) return 'endure';
  if (ELEMENT_PRODUCES[self] === other) return 'nurture';
  if (ELEMENT_CONTROLS[self] === other) return 'build';
  return ELEMENT_CONTROLS[other] === self ? 'guard' : 'learn';
}

export function buildLifeStory(fact: YearSignsFact, name: string, input: LifeStoryInput): LifeStory {
  const { four_pillars: pillars } = fact;
  const { sal, ma, plan } = readMa(fact, input);
  const { powers: [main, second], need, strength } = plan.signs;
  const me = pillars.day.stem;
  const self = STEM_INFO[me].element;
  const birth = STEM_LIFE[me];
  const power = POWER_LIFE[main];
  const others = [pillars.year.stem, pillars.month.stem, pillars.hour?.stem].filter((s): s is HeavenlyStem => !!s).map(s => STEM_INFO[s].element)
    .concat([pillars.year.branch, pillars.month.branch, pillars.day.branch, pillars.hour?.branch].filter((b): b is EarthlyBranch => !!b).map(b => BRANCH_INFO[b].element));
  const countOf = (kind: PowerType): number => others.filter(el => powerFor(self, el) === kind).length;
  const treasures = readTreasures({ ...pillars, hour: pillars.hour ?? null } as FourPillars, undefined, strength);
  const treasure = treasures[0];
  const pairText = POWER_PAIR[[main, second].sort((a, b) => POWER_ORDER.indexOf(a) - POWER_ORDER.indexOf(b)).join('+')];

  const records = (input.records ?? []).filter(r => r.startAge < LAST_START_AGE);
  const now = records.filter(r => r.startYear <= input.year).at(-1);
  const before = now && records[records.indexOf(now) - 1];
  const best = records.find(r => r.startYear === input.bestDecade?.startYear);
  const skyOf = (r: LifeDecadeRecord): PowerType => powerFor(self, STEM_INFO[r.stem as HeavenlyStem].element);
  const groundOf = (r: LifeDecadeRecord): PowerType => powerFor(self, BRANCH_INFO[r.branch as EarthlyBranch].element);
  const turn: LifeTurn = best ? (best.startAge >= LATE_AGE ? 'late' : 'ahead') : now && (now.level === '대길' || now.level === '호운') ? 'now' : 'steady';

  const fill = (text: string): string => (pillars.hour ? fillPlaces(fact, sal, text) : fillPlaces(fact, sal, text).replaceAll('여덟 글자', '여섯 글자')).replaceAll('{N}', `${name}님`);
  /** 지난 열 해를 부르는 말 */
  const pastOf = (r: LifeDecadeRecord): string => `${DECADE_SKY[skyOf(r)].replace(/됩니다$/, '되는').replace(/나옵니다$/, '나오는').replace(/늘어납니다$/, '늘어나는')} 때`;
  const chapter = ([title, hanja]: [string, string], about: string, paragraphs: Array<string | undefined | false>): LifeChapter =>
    ({ title, hanja, about, paragraphs: paragraphs.filter((p): p is string => !!p).map(fill) });

  const needWord = ELEMENT_WORD[need.element];
  const flip = sal ? SAL_LIFE[sal] : POWER_FLIP[main];
  const needState = need.count === 0
    ? `그런데 {N}의 여덟 글자에는 ${needWord}${pickJosa(needWord, '이', '가')} 겉으로 드러나 있지 않습니다. 없다고 나쁜 사주는 아닙니다. 저절로 되지 않으니 일부러 챙겨야 한다는 뜻입니다.`
    : need.pressedAt.length
      ? `{N}은 이 글자를 타고났지만, 그 글자가 ${PRESSED_BY[need.element]} 그래서 가지고 있으면서도 마음껏 쓰지 못한 때가 많았을 것입니다.`
      : `다행히 {N}은 이 글자를 이미 타고났습니다. 새로 구할 것이 아니라 더 자주 꺼내 쓰면 됩니다.`;

  const chapters = [
    chapter(birth.word, '타고난 나', [
      `사주는 태어난 해, 달, 날, 시간을 글자로 옮긴 것입니다. 그 가운데 태어난 날의 윗글자가 나를 뜻합니다. {N}의 그 글자는 **${STEM_NAME[me]}**입니다. ${birth.self}`,
      birth.seen,
      `같은 ${STEM_TEXT[me].self}${pickJosa(STEM_TEXT[me].self, '이라도', '라도')} 어느 철에 태어났느냐에 따라 사는 모습이 다릅니다. {N}은 ${BORN_SEASON[pillars.month.branch]}에 태어났습니다. ${SEASON_LIFE[self][SEASON_OF[pillars.month.branch]]}`,
      STRENGTH_LIFE[strength],
      birth.meaning,
    ]),
    chapter(power.word, '타고난 힘', [
      power.meaning,
      `${power.shown} ${power.use}`,
      `여기에 **${{ learn: '배우는', endure: '견디는', nurture: '살리는', build: '일구는', guard: '지키는' }[second]} 힘**이 하나 더 있습니다. ${pairText.why} 그런데 {N}은 둘을 함께 가지고 있어, **${pairText.both}**`,
      treasure && `흔하지 않은 것도 하나 가지고 태어났습니다. ${TREASURE_TEXT[treasure.type].body}`,
    ]),
    chapter(['호사다마', '好事多魔'], '막히는 까닭', [
      '좋은 일에는 마가 많이 낀다는 말이 **호사다마**입니다. 일이 될 듯하다가 까닭 없이 어그러질 때 옛사람들은 “마가 끼었다”고 했습니다. 마는 처음부터 안 될 일에는 끼지 않습니다. 될 만한 일에 낍니다.',
      `{N}의 일생에 자주 끼는 마는 **${ma.ma}**입니다.`,
      sal ? SAL_LIFE[sal].what : '{N}의 사주에 이름난 살은 없습니다. 그러니 이 마는 어떤 살이 불러온 것이 아닙니다. 가장 많이 타고난 힘이 넘칠 때 생깁니다.',
      sal ? SAL_LIFE[sal].life : undefined,
      ...(sal ? [flip.flip, MA_FACE[main]] : [MA_FACE[main].replace('이 마를 키우는 것이 하나 더 있습니다. 앞에서 말한', '그 힘이 바로 앞에서 말한'), flip.flip]),
      `그러면 무엇이 도움이 될까요. ${NEED_WHY[self][need.element]} 이렇게 한쪽으로 기운 것을 바로잡아 주는 기운을 **용신**이라고 합니다. ${NEED_LIFE[need.element].what} ${needState}`,
      `평생 써먹을 방법은 두 가지입니다. 첫째, ${NEED_LIFE[need.element].how} 둘째, ${flip.handle}`,
    ]),
    chapter(TURN_LIFE[turn].word, '큰 운의 흐름', [
      '운은 열 해마다 크게 바뀝니다. 이것을 **대운**이라고 합니다. 한 해의 운이 그날의 날씨라면 대운은 계절에 가깝습니다. 계절을 알면 언제 심고 언제 거둘지 정할 수 있습니다.',
      TURN_LIFE[turn].meaning,
      before && `{N}이 지나온 ${before.startYear}년부터의 열 해는 ${pastOf(before)}로 봅니다. 그때 애쓴 일이 바로 결과로 돌아오지 않았더라도, 그 열 해에 익힌 것은 지금의 바탕이 되어 있습니다.`,
      now && `지금 지나고 있는 대운은 ${now.startYear}년에 시작했습니다. ${DECADE_NOW[groundOf(now)]}`,
      best
        ? `앞으로 가장 힘이 실리는 때는 **${best.startYear}년, ${best.startAge}세 무렵부터의 열 해**입니다. ${DECADE_SKY[skyOf(best)]}. ${DECADE_BEST[groundOf(best)]}. 그렇다고 그때까지 기다리라는 말은 아닙니다. 그때 거둘 것은 지금 심은 것입니다. 준비 없이 맞은 좋은 때는 바쁘기만 하다가 지나갑니다.`
        : turn === 'now' && now
          ? `${DECADE_BEST[groundOf(now)]}. 다만 좋은 때라고 해서 가만히 있어도 이루어지지는 않습니다. 하고 싶던 일 가운데 하나를 골라, ${now.startYear + 9 - input.year > 1 ? `이 열 해가 끝나는 ${now.startYear + 9}년까지` : '이 열 해가 끝나기 전에'} 무엇을 남길지 정해 보세요.`
          : '{N}의 대운은 어느 한 때에 몰려 있지 않습니다. 크게 한 번 터지는 것보다, 해 온 일을 이어 가면서 조금씩 넓히는 쪽이 잘 맞습니다. 그러니 언제가 좋은지를 묻기보다 무엇을 이어 갈지를 정하는 것이 먼저입니다.',
      `오늘 할 일은 하나입니다. ${ma.todo}`,
      `${birth.closing} **${ma.truth.replace(/^그러니 /, '').replaceAll('**', '')}** 이제 그 까닭을 알았으니, 같은 자리에서 다시 멈추더라도 전과는 다르게 지나갈 수 있습니다.`,
    ]),
  ];

  const extra = (title: string, paragraphs: Array<string | false | undefined>) => ({ title, paragraphs: paragraphs.filter((p): p is string => !!p).map(fill) });
  return {
    chapters,
    extras: [
      extra('나의 일', [JOB_LIFE[main], OFFICE_LIFE[countIndex(countOf('guard'))]]),
      extra('나의 돈', [MONEY_COUNT[countIndex(countOf('build'))], MONEY_HABIT[main]]),
      extra('가까운 사람', [
        `사주에서 태어난 날의 윗글자가 나라면, 바로 아래 글자는 가장 가까운 사람의 자리입니다. 짝이 있으면 짝의 자리이고, 없으면 앞으로 곁에 올 사람의 자리입니다. ${SEAT_LIFE[powerFor(self, BRANCH_INFO[pillars.day.branch].element)]}`,
        LOVE_POWER[second],
      ]),
    ],
    decades: records.map(r => ({
      years: `${r.startYear}~${r.startYear + 9}년`, ages: `${r.startAge}~${r.startAge + 9}세`,
      text: now && r.startYear < now.startYear ? `${pastOf(r)}였습니다.` : `${DECADE_SKY[skyOf(r)]}. ${DECADE_GROUND[groundOf(r)]}`,
      tag: r === now ? '지금' : r === best ? '가장 힘이 실리는 때' : null,
    })),
    hourNote: pillars.hour ? null : '태어난 시간을 몰라 여섯 글자로 풀었습니다. 시간을 알게 되면 힘과 돈, 일에 관한 풀이가 조금 달라질 수 있습니다.',
  };
}
