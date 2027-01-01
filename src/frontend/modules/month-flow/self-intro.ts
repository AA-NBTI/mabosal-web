/**
 * "나는 무엇이고, 무엇이 필요한가" 둘만 말한다 (기준서 5장).
 * 동물과 오행의 수는 궁금한 사람만 여는 근거 칸에 둔다
 */

import { BRANCH_INFO, STEM_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../../core/types.js';
import { BRANCH_ANIMAL } from '../../../modules/luck/month-kind-engine.js';
import { resolveYongshinFromFact, type NeedRole } from '../../../modules/saju-core/yongshin-resolver.js';
import { pickJosa } from '../text/josa.js';

/** 오행을 부르는 쉬운 말 */
export const ELEMENT_WORD: Record<FiveElement, string> = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };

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
  text: string;
  evidence: string[];
}

/** 가장 필요한 기운이 나에게 해 주는 일 */
const NEED_DOES: Record<NeedRole, string> = {
  output: '그 힘을 밖으로 꺼내 주는',
  wealth: '그 힘을 쓸 곳이 되어 주는',
  order: '그 힘을 알맞게 다스려 주는',
  support: '나를 키워 주는',
  peer: '곁에서 힘을 보태 주는',
};

const withAnimal = (branch: EarthlyBranch): string => `${BRANCH_ANIMAL[branch]}(${ELEMENT_WORD[BRANCH_INFO[branch].element]})`;

export function buildSelfIntro(fact: SelfIntroFact): SelfIntro {
  const { year, month, day, hour } = fact.four_pillars;
  const { strength, yongshin, counts, role, reason } = resolveYongshinFromFact(fact);
  const { element, yinYang } = STEM_INFO[day.stem];
  const self = ELEMENT_WORD[element];
  const need = ELEMENT_WORD[yongshin];
  const { yang, yin } = NATURE[element];
  const why = reason === 'scarce' ? `힘이 한쪽으로 치우치지 않은 편이라, 내 글자에 많지 않은 ${need}`
    : reason === 'season' ? `힘이 많고 적은 것보다 태어난 철을 먼저 보는 사주라, 그 철에 꼭 있어야 하는 ${need}`
      : `${{ strong: `${self}의 힘이 이미 넉넉한 편이라`, weak: `${self}의 힘이 모자란 편이라`, balanced: '힘이 한쪽으로 치우치지 않은 편이라' }[strength]}, ${NEED_DOES[role]} ${need}`;

  return {
    title: `나는 ${yinYang === '양' ? yang : yin}`,
    text: `${why}${pickJosa(need, '이', '가')} 지금 가장 필요해요. ${need}${pickJosa(need, '이', '가')} 들어오는 달을 눈여겨보세요.`,
    evidence: [
      `나를 뜻하는 글자: 태어난 날의 윗글자 ${day.stem}(${yinYang}의 ${self})`,
      ['해', '달', '날'].map((name, i) => `${name} ${withAnimal([year, month, day][i].branch)}`).concat(hour ? `시간 ${withAnimal(hour.branch)}` : '시간 모름').join(' · '),
      ELEMENT_ORDER.map(el => `${ELEMENT_WORD[el]} ${counts[el]}`).join(' · '),
    ],
  };
}

export function renderSelfIntro(fact: SelfIntroFact | undefined): string {
  if (!fact?.four_pillars) return '';
  const intro = buildSelfIntro(fact);
  return `
      <section class="sm-intro sm-self">
        <h3>${intro.title}</h3>
        <p>${intro.text}</p>
        <details class="sm-evidence">
          <summary>사주 근거 보기</summary>
          <ul>${intro.evidence.map(line => `<li>${line}</li>`).join('')}</ul>
        </details>
      </section>`;
}
