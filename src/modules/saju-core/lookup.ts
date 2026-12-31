/**
 * 화면과 풀이가 함께 쓰는 글자 조회표.
 * 오행, 상생·상극, 합·충 이름은 모두 엔진 표에서 뽑는다. 화면 파일에 따로 적지 않는다.
 */

import { BRANCH_INFO, EARTHLY_BRANCHES, HEAVENLY_STEMS, STEM_INFO } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement } from '../../core/types.js';
import { PAIR_ORDER, UNION_OF, branchRelations, type RelationKind } from '../saju-ledger/relations.js';
import { ELEMENT_CONTROLS, ELEMENT_PRODUCES } from './ten-gods.js';

export { ELEMENT_CONTROLS, ELEMENT_PRODUCES };

/** 나를 누르는 기운 */
export const ELEMENT_CONTROLLED_BY = Object.fromEntries(
  Object.entries(ELEMENT_CONTROLS).map(([from, to]) => [to, from])
) as Record<FiveElement, FiveElement>;

/** 나를 낳는 기운 */
export const ELEMENT_PRODUCED_BY = Object.fromEntries(
  Object.entries(ELEMENT_PRODUCES).map(([from, to]) => [to, from])
) as Record<FiveElement, FiveElement>;

/** 글자를 문자열로만 아는 화면을 위한 오행표. 없는 글자는 undefined */
export const STEM_ELEMENT_OF: Readonly<Record<string, FiveElement>> = Object.fromEntries(HEAVENLY_STEMS.map(s => [s, STEM_INFO[s].element]));
export const BRANCH_ELEMENT_OF: Readonly<Record<string, FiveElement>> = Object.fromEntries(EARTHLY_BRANCHES.map(b => [b, BRANCH_INFO[b].element]));

const HANJA = Object.fromEntries([
  ...HEAVENLY_STEMS.map((s, i) => [`s${s}`, '甲乙丙丁戊己庚辛壬癸'[i]]),
  ...EARTHLY_BRANCHES.map((b, i) => [`b${b}`, '子丑寅卯辰巳午未申酉戌亥'[i]]),
]) as Record<string, string>;
export const stemHanja = (stem: string): string => HANJA[`s${stem}`] ?? '';
export const branchHanja = (branch: string): string => HANJA[`b${branch}`] ?? '';

type NamedKind = '충' | '육합' | '원진' | '파' | '해' | '형';
const KIND_NAME: Record<NamedKind, [string, string]> = {
  충: ['충', '沖'], 육합: ['합', '合'], 원진: ['원진', '怨嗔'], 파: ['파', '破'], 해: ['해', '害'], 형: ['형', '刑'],
};

const isBranch = (b: string): b is EarthlyBranch => (EARTHLY_BRANCHES as string[]).includes(b);

/** 두 아랫글자의 관계 이름. 예: '자오충(子午沖)'. 그 관계가 아니면 undefined */
export function branchRelationName(kind: NamedKind, a: string, b: string): string | undefined {
  if (!isBranch(a) || !isBranch(b) || !branchRelations(a, b).includes(kind)) return undefined;
  const pair = PAIR_ORDER[kind]?.find(p => p === a + b || p === b + a) ?? a + b;
  const [name, hanja] = KIND_NAME[kind];
  return `${pair}${name}(${branchHanja(pair[0])}${branchHanja(pair[1])}${hanja})`;
}

const related = (branch: EarthlyBranch, kind: RelationKind): EarthlyBranch[] => EARTHLY_BRANCHES.filter(b => b !== branch && branchRelations(branch, b).includes(kind));

/** 그날 아랫글자와 손을 잡는 띠 둘. 형이 겹치는 합은 길일 엔진과 같이 뺀다 */
export function friendlyZodiacs(day: EarthlyBranch): Array<{ branch: EarthlyBranch; reason: string }> {
  const clean = (b: EarthlyBranch): boolean => !branchRelations(day, b).includes('형');
  const union = UNION_OF[day] as EarthlyBranch;
  const triples = related(day, '삼합(반합)').filter(clean).sort((a, b) => Number('자오묘유'.includes(b)) - Number('자오묘유'.includes(a)));
  return [
    ...(clean(union) ? [{ branch: union, reason: branchRelationName('육합', day, union) ?? '육합' }] : []),
    ...triples.map(branch => ({ branch, reason: `${day}${branch} 삼합(${branchHanja(day)}${branchHanja(branch)} 三合)` })),
  ].slice(0, 2);
}

/** 그날 아랫글자와 부딪히는 띠. 충이 먼저고, 형이 있으면 다음에 둔다 */
export function strainedZodiacs(day: EarthlyBranch): Array<{ branch: EarthlyBranch; reason: string }> {
  const clash = related(day, '충')[0];
  const self = branchRelations(day, day).includes('형') ? [day] : [];
  const penalty = [...related(day, '형'), ...self].find(b => b !== clash);
  return [
    { branch: clash, reason: branchRelationName('충', day, clash) ?? '충' },
    ...(penalty ? [{ branch: penalty, reason: branchRelationName('형', day, penalty) ?? '형' }] : []),
  ];
}
