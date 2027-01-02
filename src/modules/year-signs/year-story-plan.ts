/**
 * 신년운 이야기의 설계도 (docs/saju-standard.md 4장 "신년운 이야기를 세우는 법")
 * 겁나던 바로 그 글자가, 나에게 없던 것을 채워 주는 귀한 글자였다.
 * - 무엇을 어떤 차례와 세기로 말할지만 정한다. 문장은 만들지 않는다.
 */

import type { EarthlyBranch, FourPillars } from '../../core/types.js';
import { BRANCH_INFO } from '../../core/constants.js';
import { readWall, type WallReading } from './wall-reading.js';
import { DAY_TREASURES, readNatalSals, readTreasures, type Treasure } from './natal-treasures.js';
import {
  GIFT_ORDER, readYearSigns,
  type FearType, type GiftType, type YearSigns, type YearSignsFact, type YearSignsOptions,
} from './year-signs-engine.js';

/** 용신을 어떤 모습으로 타고났나: 없음, 속에 숨음, 눌림, 있음 */
export type LackState = 'absent' | 'hidden' | 'pressed' | 'present';
/** 그해의 어느 글자에서 나온 것인가 */
type Source = 'branch' | 'stem' | 'pillar' | 'none';

export type ChapterRole = 'fear' | 'shadow' | 'wall' | 'power' | 'lack' | 'turn' | 'treasure' | 'flip' | 'money' | 'people' | 'season' | 'open';
export type Volume = 'short' | 'middle' | 'long';

export interface YearStoryPlan {
  signs: YearSigns;
  /** 이야기를 여는 겁나는 이름. 그해의 것이 없으면 타고난 살, 그것도 없으면 null */
  fear: { from: 'year'; type: FearType } | { from: 'natal'; sal: string } | null;
  /** 바닥을 한 번 더 내리는 타고난 살. 첫 이름으로 쓴 살은 다시 쓰지 않는다 */
  shadow: string | null;
  /** 나를 막는 벽. 벽과 뜻이 맞는 마가 없으면 벽이 한 장의 주인공이 된다. 넷째 기준까지는 null */
  wall: WallReading | null;
  lack: LackState;
  turn: {
    gift: GiftType | 'innate_power';
    /** 겁나는 이름을 만든 바로 그 글자에서 나왔는가 */
    reversesFear: boolean;
    /** 용신의 모자람을 채우는가 */
    answersLack: boolean;
  };
  /** 꼭대기에서 이어 터뜨릴 것. 셋까지 */
  bursts: GiftType[];
  /** 뒤로 돌린 귀한 것 */
  later: GiftType[];
  treasure: Treasure | null;
  /** 이 보물이 뒤집는 겁나는 살. 앞에서 fear나 shadow로 먼저 부른 이름이다 */
  treasureFlips: string | null;
  /** 태어난 날의 같은 두 글자에 함께 든 보물 */
  treasureAlso: Treasure[];
  /** 반전도 보물도 없을 때, 다른 얼굴을 보여 줄 살 */
  flip: string | null;
  /** 가장 높은 봉우리. chapters에서 하나뿐인 long이다 */
  peak: 'turn' | 'treasure' | 'flip';
  /** 가장 좋은 열 해가 남음 / 용신의 대운을 지나는 중 / 말하지 않음 */
  season: 'best_ahead' | 'need_now' | null;
  /** 꼭대기가 얼마나 이어지는가. full이면 뒤집힘과 답이 한 글자에서 나온다 */
  pull: 'full' | 'half' | 'light';
  chapters: Array<{ role: ChapterRole; volume: Volume }>;
}

export interface YearStoryOptions extends YearSignsOptions {
  /** 지금보다 높은 대운이 뒤에 남아 있는가 */
  bestDecadeAhead?: boolean;
}

const FEAR_SOURCE: Record<FearType, Source> = {
  samjae: 'branch', zodiac_clash: 'branch', zodiac_wonjin: 'branch', bokeum: 'pillar',
  day_clash: 'branch', nines: 'none', own_zodiac: 'branch', gongmang: 'branch',
};

/** 이야기를 열 만큼 널리 알려진 살. 앞에 있을수록 먼저 쓴다 */
const OPENING_SALS = ['gwi_mun', 'won_jin', 'baek_ho', 'goe_gang', 'yang_in', 'geob_sal', 'mang_sin', 'yuk_hae'];

/** 두 글자가 통째로 정해진 살. 같은 날의 보물과 한 몸이다 */
const PILLAR_SALS = ['baek_ho', 'goe_gang'];

function giftSource(gift: GiftType, signs: YearSigns, branchIsNeed: boolean): Source {
  if (gift === 'yongshin_daewoon') return 'none';
  if (gift === 'stem_union' || gift === 'woldeok') return 'stem';
  if (gift === 'yongshin') return branchIsNeed ? 'branch' : 'stem';
  if (gift === 'cheondeok') return CHEONDEOK_BRANCHES.includes(signs.target.branch) ? 'branch' : 'stem';
  return 'branch';
}
/** 천덕귀인이 아랫글자로 오는 네 글자. 나머지는 윗글자로 온다 */
const CHEONDEOK_BRANCHES: EarthlyBranch[] = ['사', '신', '해', '인'];

export function planYearStory(fact: YearSignsFact, year: number, options: YearStoryOptions = {}): YearStoryPlan {
  const signs = readYearSigns(fact, year, options);
  const { need, gifts } = signs;
  const pillars = { ...fact.four_pillars, hour: fact.four_pillars.hour ?? null } as FourPillars;
  const branchIsNeed = BRANCH_INFO[signs.target.branch].element === need.element;

  const sals = readNatalSals(pillars);
  // 태어난 시간에서만 나온 살은 주인공으로 세우지 않는다 (기준서 1장 ⑤)
  // 짝을 이루는 살은 한쪽만 시간에 있어도 자리에 두 곳이 적히므로, 시간을 뺀 사주에 남는지로 가린다
  const withoutHour = readNatalSals({ ...pillars, hour: null } as unknown as FourPillars);
  const natal = OPENING_SALS.filter(id => withoutHour.has(id));
  // 귀문관과 원진은 네 쌍이 같아 하나만 부르고, 그해의 원진과도 겹쳐 부르지 않는다
  const wall = readWall(fact, signs.powers[0]);
  const wallSal = wall?.sal === 'won_jin' && signs.opening === 'zodiac_wonjin' ? null : wall?.sal;
  // 다섯째 기준부터는 벽과 뜻이 맞는 마만 부른다 (기준서 3장 "벽과 마")
  const natalFears: string[] = wall ? (wallSal ? [wallSal] : [])
    : natal.filter(id => id !== 'won_jin' || !(natal.includes('gwi_mun') || signs.opening === 'zodiac_wonjin'));

  let lack: LackState = 'present';
  if (need.count === 0) lack = need.hiddenAt.length > 0 ? 'hidden' : 'absent';
  else if (need.pressedAt.length === need.count) lack = 'pressed';

  const fearSource = signs.opening ? FEAR_SOURCE[signs.opening] : 'none';
  const judge = (gift: GiftType): { gift: GiftType; reversesFear: boolean; answersLack: boolean } => {
    const source = giftSource(gift, signs, branchIsNeed);
    return {
      gift,
      reversesFear: fearSource !== 'none' && source !== 'none' && (fearSource === 'pillar' || fearSource === source),
      answersLack: ['bok_samjae', 'yongshin', 'hidden_need', 'yongshin_daewoon'].includes(gift)
        || (gift === 'new_element' && need.relievedByYear),
    };
  };
  const strength = (j: { reversesFear: boolean; answersLack: boolean }): number => Number(j.reversesFear) + Number(j.answersLack);
  const ranked = gifts.map(judge).sort((a, b) =>
    strength(b) - strength(a) || GIFT_ORDER.indexOf(a.gift) - GIFT_ORDER.indexOf(b.gift));
  const turn: YearStoryPlan['turn'] = ranked[0] ?? { gift: 'innate_power', reversesFear: false, answersLack: false };

  const turnSource = turn.gift === 'innate_power' ? 'none' : giftSource(turn.gift, signs, branchIsNeed);
  const rest = gifts.filter(g => g !== turn.gift);
  const bursts = rest.filter(g => turnSource !== 'none' && giftSource(g, signs, branchIsNeed) === turnSource).slice(0, 3);

  const season = options.bestDecadeAhead ? 'best_ahead' : gifts.includes('yongshin_daewoon') ? 'need_now' : null;
  const pull = strength(turn) === 2 ? 'full' : strength(turn) === 1 ? 'half' : 'light';

  // 그해의 반전이 약하면, 겁나는 살을 뒤집는 보물을 드문 보물보다 먼저 세운다
  const treasures = readTreasures(pillars, sals, signs.strength);
  const flippedBy = (t: Treasure): string | null => natalFears.find(sal => t.from.includes(sal)
    || (DAY_TREASURES.includes(t.type) && PILLAR_SALS.includes(sal) && sals.get(sal)?.includes('day'))) ?? null;
  const treasure = (pull === 'light' ? treasures.find(flippedBy) : undefined) ?? treasures[0] ?? null;
  const treasureAlso = treasure && DAY_TREASURES.includes(treasure.type)
    ? treasures.filter(t => t !== treasure && DAY_TREASURES.includes(t.type)) : [];

  // 뒤에서 뒤집을 살은 앞에서 먼저 불러 둔다
  const promised = pull === 'light' && treasure ? flippedBy(treasure) : null;
  const names = promised ? [promised, ...natalFears.filter(sal => sal !== promised)] : natalFears;
  const fear: YearStoryPlan['fear'] = signs.opening
    ? { from: 'year', type: signs.opening }
    : names[0] ? { from: 'natal', sal: names[0] } : null;
  const shadow = (fear?.from === 'natal' ? names[1] : names[0]) ?? null;
  const called = [fear?.from === 'natal' ? fear.sal : null, shadow];
  const flipped = treasure && flippedBy(treasure);
  const treasureFlips = flipped && called.includes(flipped) ? flipped : null;
  const flip = pull === 'light' && !treasure ? names[0] ?? null : null;
  const peak = pull !== 'light' ? 'turn' : treasure ? 'treasure' : flip ? 'flip' : 'turn';

  const chapters: YearStoryPlan['chapters'] = [];
  const add = (role: ChapterRole, volume: Volume): void => { chapters.push({ role, volume }); };
  if (fear) add('fear', 'middle');
  if (shadow) add('shadow', 'short');
  if (wall && !wallSal) add('wall', 'short');
  // 그해에 귀한 것이 없으면 타고난 힘이 곧 turn이라 앞에서 미리 말하지 않는다
  if (turn.gift !== 'innate_power') add('power', 'middle');
  add('lack', 'middle');
  add('turn', peak === 'turn' ? 'long' : 'middle');
  if (treasure) add('treasure', peak === 'treasure' ? 'long' : 'middle');
  if (flip) add('flip', 'long');
  add('money', 'short');
  add('people', 'short');
  if (season) add('season', 'short');
  add('open', 'middle');

  return {
    signs, wall, fear, shadow, lack, turn, bursts, later: rest.filter(g => !bursts.includes(g)),
    treasure, treasureFlips, treasureAlso, flip, peak, season, pull, chapters,
  };
}
