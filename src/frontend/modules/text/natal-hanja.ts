/**
 * 글에서 내 사주의 글자를 동물로 부를 때 한자를 함께 적는다. 예: 태어난 해의 토끼(卯)
 * (docs/saju-standard.md 5장 "원국 글자에 한자를 함께 적기")
 * - 그 자리에 실제로 있는 글자일 때만 적는다. 달이나 해에 들어오는 글자에는 적지 않는다
 * - 전에 산 글은 산 날의 모습 그대로 두려고, 여섯째 기준부터 적는다
 */

import type { EarthlyBranch } from '../../../core/types.js';
import { BRANCH_ANIMAL } from '../../../modules/luck/month-kind-engine.js';
import { CURRENT_SAJU_STANDARD } from '../../../modules/saju-core/saju-standard.js';
import { BRANCH_HANJA } from '../../../modules/saju-ledger/index.js';
import type { YearSignsFact } from '../../../modules/year-signs/index.js';

export const animalHanja = (branch: EarthlyBranch): string => `${BRANCH_ANIMAL[branch]}(${BRANCH_HANJA[branch]})`;

export const writesHanja = (fact: YearSignsFact): boolean => (fact.saju_standard ?? CURRENT_SAJU_STANDARD) >= 6;

const ANIMALS = Object.values(BRANCH_ANIMAL).sort((a, b) => b.length - a.length).join('|');
/** '소중한', '말씀'처럼 다른 낱말의 앞부분인 것은 부르지 않는다 */
const AFTER = '(?=(?:입니다|이고|이며|이라|의|와는|과는|와도|과도|와|과|는|은|를|을|가|이|도|에게)?(?:[ ,.*]|$))';
const AT_SEAT = new RegExp(`(태어난 (해|달|날|시간)(?:의|에는|에도|에) )(${ANIMALS})${AFTER}`, 'g');
const OF_MINE = new RegExp(`(님의 )(${ANIMALS})${AFTER}`, 'g');
const SEAT = { 해: 'year', 달: 'month', 날: 'day', 시간: 'hour' } as const;

function annotate(fact: YearSignsFact, text: string): string {
  const pillars = fact.four_pillars;
  const own = [pillars.year, pillars.month, pillars.day, pillars.hour].flatMap(p => (p ? [p.branch] : []));
  return text
    .replace(AT_SEAT, (whole, before: string, seat: keyof typeof SEAT, animal: string) => {
      const branch = pillars[SEAT[seat]]?.branch;
      return branch && BRANCH_ANIMAL[branch] === animal ? before + animalHanja(branch) : whole;
    })
    .replace(OF_MINE, (whole, before: string, animal: string) => {
      const branch = own.find(b => BRANCH_ANIMAL[b] === animal);
      return branch ? before + animalHanja(branch) : whole;
    });
}

/** 글 한 편에 들어 있는 모든 문장에 적는다 */
export function withNatalHanja<T>(fact: YearSignsFact, story: T): T {
  if (!writesHanja(fact)) return story;
  const walk = (value: unknown): unknown => {
    if (typeof value === 'string') return annotate(fact, value);
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v)]));
    return value;
  };
  return walk(story) as T;
}
