/**
 * 두 글자 사이의 관계: 원장이 타고난 글자, 대운, 한 해를 같은 규칙으로 읽는다
 */

import type { EarthlyBranch, HeavenlyStem } from '../../core/types.js';

export type RelationKind =
  | '천간합' | '천간충' | '육합' | '삼합(반합)' | '방합(반합)' | '충' | '형' | '파' | '해' | '원진' | '귀문';

export const RELATION_MEANING: Record<RelationKind, string> = {
  천간합: '마음이 서로 끌려 손을 잡는 사이입니다.',
  천간충: '생각과 뜻이 맞부딪치는 사이입니다.',
  육합: '둘이 짝이 되어 붙드는 사이입니다. 사람과 일이 엮입니다.',
  '삼합(반합)': '같은 일을 향해 힘을 모으는 사이입니다.',
  '방합(반합)': '한 계절의 기운이 뭉쳐 한쪽이 두터워지는 사이입니다.',
  충: '정면으로 부딪쳐 자리를 흔듭니다. 옮기고 바꾸는 일이 생기는 사이입니다.',
  형: '서로를 다그치는 사이입니다. 시비와 조정, 고쳐 세우는 일이 따릅니다.',
  파: '다 된 것에 금이 가는 사이입니다. 마무리를 한 번 더 살핍니다.',
  해: '까닭 없이 서로 서운해지는 사이입니다.',
  원진: '밉지도 않은데 괜히 거슬리는 사이입니다.',
  귀문: '생각이 한곳에 붙어 떨어지지 않게 하는 사이입니다. 눈치와 직감도 여기서 나옵니다.',
};

/** 막는 쪽으로 읽는 관계 */
export const HARD_KINDS: readonly RelationKind[] = ['천간충', '충', '형', '파', '해', '원진', '귀문'];

/** 여섯 충. 충을 따지는 곳은 모두 이 표를 쓴다 */
const CLASH_TEXT = '자오 축미 인신 묘유 진술 사해';
export const CLASH_OF: Readonly<Record<string, string>> = Object.fromEntries(
  CLASH_TEXT.split(' ').flatMap(([a, b]) => [[a, b], [b, a]])
);

/** 육합 짝 */
const UNION_TEXT = '자축 인해 묘술 진유 사신 오미';
export const UNION_OF: Readonly<Record<string, string>> = Object.fromEntries(
  UNION_TEXT.split(' ').flatMap(([a, b]) => [[a, b], [b, a]])
);

/** 일간별 천을귀인 글자. 귀인을 따지는 곳은 모두 이 표를 쓴다 */
export const NOBLE_BRANCHES: Record<HeavenlyStem, EarthlyBranch[]> = {
  갑: ['축', '미'], 무: ['축', '미'], 경: ['축', '미'],
  을: ['자', '신'], 기: ['자', '신'],
  병: ['해', '유'], 정: ['해', '유'],
  임: ['사', '묘'], 계: ['사', '묘'],
  신: ['오', '인'],
};

const pairs = (text: string): Set<string> => new Set(text.split(' ').flatMap(p => [p, p[1] + p[0]]));
const STEM_PAIRS: Array<[RelationKind, Set<string>]> = [
  ['천간합', pairs('갑기 을경 병신 정임 무계')],
  ['천간충', pairs('갑경 을신 병임 정계')],
];
const BRANCH_PAIRS: Array<[RelationKind, Set<string>]> = [
  ['육합', pairs(UNION_TEXT)],
  ['삼합(반합)', pairs('신자 자진 신진 해묘 묘미 해미 인오 오술 인술 사유 유축 사축')],
  ['방합(반합)', pairs('인묘 묘진 인진 사오 오미 사미 신유 유술 신술 해자 자축 해축')],
  ['충', pairs(CLASH_TEXT)],
  ['형', pairs('인사 사신 인신 축술 술미 축미 자묘')],
  ['파', pairs('자유 축진 인해 묘오 사신 술미')],
  ['해', pairs('자미 축오 인사 묘진 신해 유술')],
  ['원진', pairs('자미 축오 인유 묘신 진해 사술')],
  ['귀문', pairs('자유 축오 인미 묘신 진해 사술')],
];
/** 관계마다 두 글자를 부르는 차례. 예: 충은 '자오', '축미' */
export const PAIR_ORDER: Partial<Record<RelationKind, string[]>> = Object.fromEntries(
  BRANCH_PAIRS.map(([kind, set]) => [kind, [...set].filter((_, i) => i % 2 === 0)])
);
const SELF_PUNISH = new Set(['진', '오', '유', '해']);

export function stemRelations(a: HeavenlyStem, b: HeavenlyStem): RelationKind[] {
  return STEM_PAIRS.filter(([, set]) => set.has(a + b)).map(([kind]) => kind);
}

export function branchRelations(a: EarthlyBranch, b: EarthlyBranch): RelationKind[] {
  if (a === b) return SELF_PUNISH.has(a) ? ['형'] : [];
  return BRANCH_PAIRS.filter(([, set]) => set.has(a + b)).map(([kind]) => kind);
}
