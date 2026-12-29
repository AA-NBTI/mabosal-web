/**
 * "나는 어떤 기운으로 태어났나": 달 풀이에 나오는 오행과 동물을 먼저 소개한다.
 * 기준서 5장: 내 동물 넷을 보여 주기 전에는 다른 동물을 꺼내지 않는다
 */

import { BRANCH_INFO, STEM_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../../core/types.js';
import { BRANCH_ANIMAL } from '../../../modules/luck/month-kind-engine.js';
import { resolveYongshinFromFact } from '../../../modules/saju-core/yongshin-resolver.js';
import { pickJosa } from '../text/josa.js';

/** 오행을 부르는 쉬운 말 */
export const ELEMENT_WORD: Record<FiveElement, string> = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };

const ELEMENT_COLOR: Record<FiveElement, string> = { 목: '푸른', 화: '붉은', 토: '노란', 금: '흰', 수: '검은' };

/** 같은 오행도 양과 음으로 모습이 갈린다 */
const NATURE: Record<FiveElement, { yang: string; yin: string }> = {
  목: { yang: '곧게 자라는 큰 나무', yin: '부드럽게 뻗는 덩굴' },
  화: { yang: '한낮의 해', yin: '어둠을 밝히는 등불' },
  토: { yang: '우뚝 선 산', yin: '곡식을 기르는 밭' },
  금: { yang: '단단한 무쇠', yin: '잘 다듬은 보석' },
  수: { yang: '넓은 바다', yin: '땅을 적시는 비' },
};

const ELEMENT_ORDER: FiveElement[] = ['목', '화', '토', '금', '수'];

interface Pillar {
  stem: HeavenlyStem;
  branch: EarthlyBranch;
}

export type SelfIntroFact = Parameters<typeof resolveYongshinFromFact>[0] & {
  four_pillars: { year: Pillar; month: Pillar; day: Pillar; hour?: Pillar | null };
};

export interface SelfIntro {
  title: string;
  paragraphs: string[];
  rows: Array<{ label: string; text: string }>;
}

const isWord = (word: string): string => word + pickJosa(word, '이에요', '예요');
const withAnimal = (branch: EarthlyBranch): string => `${BRANCH_ANIMAL[branch]}(${ELEMENT_WORD[BRANCH_INFO[branch].element]})`;

export function buildSelfIntro(fact: SelfIntroFact): SelfIntro {
  const { year, month, day, hour } = fact.four_pillars;
  const { strength, yongshin, counts } = resolveYongshinFromFact(fact);
  const { element, yinYang } = STEM_INFO[day.stem];
  const self = ELEMENT_WORD[element];
  const need = ELEMENT_WORD[yongshin];
  const isYang = yinYang === '양';
  const { yang, yin } = NATURE[element];
  const [mine, other] = isYang ? [yang, yin] : [yin, yang];
  const [polarity, otherPolarity] = isYang ? ['양', '음'] : ['음', '양'];
  const seat = BRANCH_INFO[day.branch].element;
  const dayAnimal = `${ELEMENT_COLOR[element]} ${BRANCH_ANIMAL[day.branch]}`;

  const why = strength === 'strong' ? `${self}의 힘이 이미 넉넉한 편이라, 그 힘을 밖으로 꺼내 주는 ${need}`
    : strength === 'weak' ? `${self}의 힘이 모자란 편이라, 나를 키워 주는 ${need}`
      : `힘이 한쪽으로 치우치지 않은 편이라, 내 글자에 많지 않은 ${need}`;

  return {
    title: `나는 ${mine}, 그리고 ${dayAnimal}`,
    paragraphs: [
      `사주에서는 태어난 날의 윗글자를 나로 봐요. 내 글자는 ‘${day.stem}’, ${isWord(mine)}. ${self}에도 음과 양이 있어요. ${other}${pickJosa(other, '은', '는')} ${otherPolarity}의 ${self}${pickJosa(self, '이고', '고')}, 나는 ${polarity}의 ${isWord(self)}.`,
      `그 ${pickJosa(self, `${self}이`, `${self}가`)} ${BRANCH_ANIMAL[day.branch]}, 곧 ${ELEMENT_WORD[seat]}의 자리에 놓여 있어요. 그래서 태어난 날을 ‘${dayAnimal}’${pickJosa(dayAnimal, '이라고', '라고')} 불러요. 띠는 태어난 해의 동물이라, 태어난 날의 동물과는 다를 수 있어요.`,
      `${why}${pickJosa(need, '이', '가')} 가장 필요해요. 아래 열두 달에서 ${need} 기운이 들어오는 달을 먼저 찾아보세요.`,
    ],
    rows: [
      {
        label: '내 사주의 동물',
        text: [`해 ${withAnimal(year.branch)}`, `달 ${withAnimal(month.branch)}`, `날 ${withAnimal(day.branch)}`, hour ? `시간 ${withAnimal(hour.branch)}` : '시간 모름'].join(' · '),
      },
      { label: '내 글자의 다섯 기운', text: ELEMENT_ORDER.map(el => `${ELEMENT_WORD[el]} ${counts[el]}`).join(' · ') },
    ],
  };
}

export function renderSelfIntro(fact: SelfIntroFact | undefined): string {
  if (!fact?.four_pillars) return '';
  const intro = buildSelfIntro(fact);
  return `
      <section class="sm-intro sm-self">
        <h3>${intro.title}</h3>
        ${intro.paragraphs.map(text => `<p>${text}</p>`).join('')}
        <dl>${intro.rows.map(row => `<div><dt>${row.label}</dt><dd>${row.text}</dd></div>`).join('')}</dl>
      </section>`;
}
