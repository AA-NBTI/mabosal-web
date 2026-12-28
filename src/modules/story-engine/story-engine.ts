/**
 * 스토리 엔진: 사주의 뜻(SajuMeaning)을 판정하고 이야기 팩에 넘긴다.
 * 특정 이야기의 소재, 인물, 말투는 여기에 두지 않는다.
 */

import { ENERGY_GROUPS, type EnergyGroup, type SajuMeaning, type StoryPack, type StoryReading } from './types.js';

export function readStory(meaning: SajuMeaning, weakOrder: readonly EnergyGroup[]): StoryReading {
  const { counts, months, leading } = meaning;
  if (months.length === 0) throw new Error('월별 뜻이 없어 이야기를 만들 수 없습니다.');

  const values = ENERGY_GROUPS.map(g => counts[g]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const weak = weakOrder.find(g => counts[g] === min) ?? ENERGY_GROUPS.find(g => counts[g] === min) ?? 'self';
  const strongest = ENERGY_GROUPS.filter(g => counts[g] === max);
  const strong = leading && strongest.includes(leading) ? leading : strongest[0];

  const best = months.find(m => m.flow === 'best') ?? months[0];
  const careful = months.find(m => m.flow === 'careful') ?? months[months.length - 1];
  const isWeakFilledAtBest = best.lead.group === weak || best.base.group === weak;

  return {
    weak: { group: weak, count: min },
    strong: { group: strong, count: max, isTied: strongest.length > 1 },
    best,
    careful,
    isWeakFilledAtBest,
    bestEnergy: isWeakFilledAtBest ? weak : best.lead.group,
    months,
    letterCount: meaning.letterCount,
  };
}

export function tellStory<Choice extends string, Result>(
  pack: StoryPack<Choice, Result>,
  meaning: SajuMeaning,
  choice: Choice
): Result {
  return pack.tell(readStory(meaning, pack.weakOrder[choice]), choice);
}

/** 손님에게 보이는 글에 나오면 안 되는 말 */
const HARD_TERMS =
  /비견|겁재|식신|상관[^없]|편재|정재|편관|정관|편인|정인|십신|원국|일간|일지|월지|용신|희신|기신|신강|신약|격국|대운|세운|월운|신살|천간|지지[^ 않]|지장간|천을귀인|상충|육합|삼합|명식|[一-龥]/;
const PROMISES = /반드시|무조건|틀림없이|100%|확실히/;
const BROKEN = /undefined|null|NaN|\[object/;

/**
 * 완성된 이야기에서 잘못된 문장을 찾는다. 'evidence' 칸은 전문 용어를 적는 자리라 용어 검사만 건너뛴다.
 * 새 이야기 팩을 만들 때 테스트에서 쓴다.
 */
export function findStoryProblems(value: unknown, path = ''): string[] {
  if (value === undefined || value === null) return [`${path}: 값 없음`];
  if (typeof value === 'string') {
    if (!value.trim()) return [`${path}: 빈 문장`];
    const isEvidence = /\bevidence\b/.test(path);
    return [BROKEN, PROMISES, ...(isEvidence ? [] : [HARD_TERMS])]
      .filter(rule => rule.test(value))
      .map(rule => `${path}: "${value}" (${value.match(rule)?.[0]})`);
  }
  if (typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) => findStoryProblems(child, path ? `${path}.${key}` : key));
}

const COUNT_WORDS = ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'];
export const countWord = (n: number): string => COUNT_WORDS[n] ?? String(n);

export const spokenPeriod = (period: { from: string; to: string }): string => `${period.from}부터 ${period.to}까지`;
