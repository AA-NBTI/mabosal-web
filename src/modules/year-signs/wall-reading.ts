/**
 * 벽과 마 (docs/saju-standard.md 3장 "벽과 마")
 * - 벽: 여덟 글자에서 가장 넘쳐서 나를 막는 힘. 누구에게나 하나 있다
 * - 마: 그 벽과 뜻이 맞는 타고난 살. 없으면 부르지 않고 벽으로만 푼다
 * - 무료 글, 총운, 신년운, 감정서가 모두 여기에서 같은 것을 받는다
 */

import type { FourPillars } from '../../core/types.js';
import type { NatalPosition } from '../luck/month-kind-engine.js';
import { CURRENT_SAJU_STANDARD } from '../saju-core/saju-standard.js';
import { readNatalSals } from './natal-treasures.js';
import type { PowerType, YearSignsFact } from './year-signs-engine.js';

export type WallSal =
  | 'gwi_mun' | 'mang_sin' | 'hwa_gae' | 'goe_gang' | 'baek_ho' | 'yang_in' | 'geob_sal'
  | 'yuk_hae' | 'won_jin' | 'yeok_ma' | 'ji_sal' | 'wol_sal' | 'jae_sal' | 'cheon_sal';

/** 벽마다 뜻이 맞는 살. 같은 자리에 둘이 있으면 앞에 있는 것을 쓴다 */
export const WALL_SALS: Record<PowerType, readonly WallSal[]> = {
  learn: ['gwi_mun', 'mang_sin', 'hwa_gae'],
  endure: ['goe_gang', 'baek_ho', 'yang_in'],
  nurture: ['geob_sal', 'yuk_hae', 'won_jin'],
  build: ['yeok_ma', 'ji_sal', 'wol_sal'],
  guard: ['gwi_mun', 'jae_sal', 'cheon_sal'],
};

export const WALL_SAL_NAME: Record<WallSal, string> = {
  gwi_mun: '귀문관살', mang_sin: '망신살', hwa_gae: '화개살', goe_gang: '괴강살', baek_ho: '백호살', yang_in: '양인살', geob_sal: '겁살',
  yuk_hae: '육해살', won_jin: '원진살', yeok_ma: '역마살', ji_sal: '지살', wol_sal: '월살', jae_sal: '재살', cheon_sal: '천살',
};

/** 좋은 쪽도 있는 살. 마라고 부르지 않는다 */
export const TWO_FACED: readonly WallSal[] = ['hwa_gae', 'goe_gang', 'baek_ho', 'yang_in', 'yeok_ma', 'ji_sal'];

/** 태어난 날, 달, 해의 차례. 태어난 시간에서만 나온 살은 주인공으로 세우지 않는다 */
const SEATS: readonly NatalPosition[] = ['day', 'month', 'year'];
/** 태어난 해의 띠로 찾는 살이라, 해 자리에서는 띠마다 늘 나온다. 타고난 것으로 치지 않는다 */
const NOT_ON_YEAR: readonly WallSal[] = ['ji_sal', 'hwa_gae'];

export interface WallReading {
  /** 나를 막는 벽 */
  wall: PowerType;
  /** 벽과 뜻이 맞는 타고난 살과 그 자리. 없으면 null */
  sal: WallSal | null;
  at: NatalPosition | null;
}

/** 넷째 기준까지의 글에는 없던 규칙이라서, 전에 산 글에서는 null이다 */
export function readWall(fact: YearSignsFact, over: PowerType): WallReading | null {
  if ((fact.saju_standard ?? CURRENT_SAJU_STANDARD) < 5) return null;
  // 짝을 이루는 살은 한쪽만 시간에 있어도 두 자리가 적히므로, 시간을 뺀 사주에서 찾는다
  const natal = readNatalSals({ ...fact.four_pillars, hour: null } as unknown as FourPillars);
  const seatOf = (sal: WallSal): NatalPosition | undefined =>
    SEATS.find(at => natal.get(sal)?.includes(at) && !(at === 'year' && NOT_ON_YEAR.includes(sal)));
  for (const at of SEATS) {
    const sal = WALL_SALS[over].find(s => seatOf(s) === at);
    if (sal) return { wall: over, sal, at };
  }
  return { wall: over, sal: null, at: null };
}
