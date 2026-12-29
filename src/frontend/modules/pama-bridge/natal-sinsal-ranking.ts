/**
 * 타고난 살을 찾아 말할 순서대로 세운다.
 * 무료 마 진단과 유료 보고서가 이 함수 하나를 함께 써야 같은 마를 말한다.
 */
import { SinsalCoreEngine } from '../../../modules/sinsal/sinsal-core-engine.js';
import type { SinsalCalculationResult } from '../../../modules/sinsal/sinsal-types.js';

/** 흉신/주의 살 우선순위 (길신인 천을·문창·천덕·월덕·반안 등은 제외하고 문제성 살을 우선 적출) */
export const BENEVOLENT_SINSAL_IDS = new Set([
  'cheoneul_guiin',
  'munchang_guiin',
  'cheondeok_guiin',
  'woldeok_guiin',
  'ban_an',
  'jang_seong',
]);

const CAUTION_PRIORITY_ORDER = [
  'mang_sin',
  'geob_sal',
  'won_jin',
  'gwi_mun',
  'baek_ho',
  'jae_sal',
  'yuk_hae',
  'yang_in',
  'wol_sal',
  'cheon_sal',
  'yeok_ma',
  'gong_mang',
  'dohwa_major',
  'nyeon_sal',
  'goe_gang',
  'hong_yeom',
  'hyeon_chim',
  'hwa_gae',
  'ji_sal',
];

export interface RankedNatalSinsals {
  /** 살펴야 할 살. 맨 앞이 대표로 말하는 살이다 */
  caution: SinsalCalculationResult[];
  /** 도와주는 별 */
  helpful: SinsalCalculationResult[];
}

export function rankNatalSinsals(
  pillars: Parameters<SinsalCoreEngine['calculateNatalSinsals']>[0]
): RankedNatalSinsals {
  const found = new SinsalCoreEngine().calculateNatalSinsals(pillars).filter(s => s.presentInNatal);
  const rank = (id: string): number => {
    const idx = CAUTION_PRIORITY_ORDER.indexOf(id);
    return idx === -1 ? 99 : idx;
  };
  return {
    caution: found
      .filter(s => !BENEVOLENT_SINSAL_IDS.has(s.sinsalId))
      .sort((a, b) => rank(a.sinsalId) - rank(b.sinsalId) || (b.riskScore || 0) - (a.riskScore || 0)),
    helpful: found.filter(s => BENEVOLENT_SINSAL_IDS.has(s.sinsalId)),
  };
}
