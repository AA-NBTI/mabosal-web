/**
 * 타고난 보물: 해마다 오는 것과 별개로 평생 가진 드문 것 (docs/saju-standard.md 4장)
 * - share는 가상의 사주로 잰 비율이며 인구 통계가 아니다. 손님에게 %로 보여 주지 않는다.
 */

import { STEM_INFO } from '../../core/constants.js';
import type { EarthlyBranch, FourPillars, HeavenlyStem } from '../../core/types.js';
import { ELEMENT_CONTROLS } from '../saju-core/ten-gods.js';
import type { YongshinResult } from '../saju-core/yongshin-resolver.js';
import { SinsalCoreEngine } from '../sinsal/sinsal-core-engine.js';
import { GEUMYEO, MUNCHANG, STORE_OF } from './year-signs-engine.js';

export type TreasureType =
  | 'blade_and_chief' | 'il_gwi' | 'charm_pair' | 'sun_and_lamp' | 'general_and_blade'
  | 'road_and_noble' | 'eye_and_hand' | 'art_and_letters' | 'twin_virtue'
  | 'three_wonders' | 'il_jaego' | 'il_geumyeo' | 'il_rok' | 'il_deok' | 'wol_rok' | 'il_munchang';

export interface Treasure {
  type: TreasureType;
  share: number;
  /** "몇 명에 한 명"으로 말할 때 쓰는 수 */
  oneIn: number;
  /** 이 보물을 이루는 살. 겁나는 살을 보물로 뒤집을 때 쓴다 */
  from: string[];
}

/** 드문 것부터 */
export const TREASURE_SHARES: Array<{ type: TreasureType; share: number; from: string[] }> = [
  { type: 'three_wonders', share: 0.005, from: [] },
  { type: 'il_jaego', share: 0.032, from: [] },
  { type: 'blade_and_chief', share: 0.039, from: ['yang_in', 'goe_gang'] },
  { type: 'il_gwi', share: 0.067, from: ['cheoneul_guiin'] },
  { type: 'il_geumyeo', share: 0.067, from: [] },
  { type: 'il_rok', share: 0.067, from: [] },
  { type: 'charm_pair', share: 0.076, from: ['dohwa_major', 'hong_yeom'] },
  { type: 'il_deok', share: 0.083, from: [] },
  { type: 'wol_rok', share: 0.084, from: [] },
  { type: 'sun_and_lamp', share: 0.089, from: [] },
  { type: 'il_munchang', share: 0.1, from: [] },
  { type: 'general_and_blade', share: 0.105, from: ['jang_seong', 'yang_in'] },
  { type: 'road_and_noble', share: 0.106, from: ['yeok_ma', 'cheoneul_guiin'] },
  { type: 'eye_and_hand', share: 0.109, from: ['gwi_mun', 'hyeon_chim'] },
  { type: 'art_and_letters', share: 0.126, from: ['hwa_gae', 'munchang_guiin'] },
  { type: 'twin_virtue', share: 0.139, from: ['cheondeok_guiin', 'woldeok_guiin'] },
];

/** 태어난 날의 두 글자만으로 정해지는 보물 */
export const DAY_TREASURES: TreasureType[] = ['il_gwi', 'il_jaego', 'il_geumyeo', 'il_rok', 'il_deok', 'il_munchang'];

/** 건록: 나의 윗글자가 제 힘을 온전히 얻는 아랫글자 */
const ROK: Record<HeavenlyStem, EarthlyBranch> = {
  갑: '인', 을: '묘', 병: '사', 정: '오', 무: '사', 기: '오', 경: '신', 신: '유', 임: '해', 계: '자',
};
const IL_DEOK = ['갑인', '병진', '무진', '경진', '임술'];
/** 삼기는 차례대로 잇따를 때만 친다 */
const THREE_WONDERS = ['갑무경', '을병정', '임계신'];

const sinsal = new SinsalCoreEngine();

/** 타고난 살과 그 자리 */
export function readNatalSals(pillars: FourPillars): Map<string, string[]> {
  return new Map(sinsal.calculateNatalSinsals(pillars)
    .filter(s => s.presentInNatal)
    .map(s => [s.sinsalId, [...s.natalLocations]]));
}

/** 드문 것부터 돌려준다. 없으면 빈 배열 */
export function readTreasures(pillars: FourPillars, sals: Map<string, string[]> = readNatalSals(pillars), strength?: YongshinResult['strength']): Treasure[] {
  const stems = [pillars.year, pillars.month, pillars.day, pillars.hour].map(p => p?.stem);
  const { stem: me, branch: seat } = pillars.day;
  const special: Partial<Record<TreasureType, boolean>> = {
    three_wonders: THREE_WONDERS.some(set => stems.map(s => s ?? '').join('').includes(set)),
    sun_and_lamp: stems.includes('병') && stems.includes('정'),
    il_gwi: sals.get('cheoneul_guiin')?.includes('day') ?? false,
    // 약한 사주에는 창고가 감당할 짐이 될 수 있다
    il_jaego: STORE_OF[ELEMENT_CONTROLS[STEM_INFO[me].element]] === seat && strength !== 'weak',
    il_geumyeo: GEUMYEO[me] === seat,
    il_rok: ROK[me] === seat,
    il_deok: IL_DEOK.includes(`${me}${seat}`),
    wol_rok: ROK[me] === pillars.month.branch,
    il_munchang: MUNCHANG[me] === seat,
  };
  const has = ({ type, from }: (typeof TREASURE_SHARES)[number]): boolean => special[type] ?? from.every(id => sals.has(id));
  return TREASURE_SHARES.filter(has).map(t => ({ ...t, oneIn: Math.round(1 / t.share) }));
}
