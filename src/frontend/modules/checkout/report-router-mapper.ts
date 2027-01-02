/**
 * ReportRouterMapper - 상품 ID 및 티어 기반 전용 리포트 1:1 직결 라우팅 매퍼
 */
import { ProductTierTab } from '../../state/app-state.js';

/** 한 번 사면 여러 결과가 열리는 상품. 맨 앞이 결제 뒤 처음 열리는 결과다 */
const MY_SET: ProductTierTab[] = ['YEAR_2027', 'PAID', 'WALL_BOOK', 'SAJU_REPORT'];
const BUNDLE_TIERS: Record<string, ProductTierTab[]> = {
  // 귀문관살은 해법서가 생기기 전에 산 사람의 몫이다
  'prod-saju-all': [...MY_SET, 'GWIMUN'],
  'prod-saju-couple': ['CHEMISTRY', ...MY_SET],
};

export class ReportRouterMapper {
  /** 이 상품으로 볼 수 있는 결과 전부 */
  public static tiersOf(productId?: string, reportTier?: string): ProductTierTab[] {
    return BUNDLE_TIERS[productId || ''] ?? [this.resolveTier(productId, reportTier)];
  }

  /**
   * 상품 ID 또는 reportTier를 기반으로 정확한 결과 화면 ProductTierTab을 판별
   */
  public static resolveTier(productId?: string, reportTier?: string): ProductTierTab {
    const pId = (productId || '').toLowerCase();
    const tier = (reportTier || '').toUpperCase();

    const bundle = BUNDLE_TIERS[productId || ''];
    if (bundle) return bundle[0];

    // 0. 무료 사주 진단서 (체험 상품)
    if (tier === 'FREE' || pId === 'prod-free-experience' || pId.includes('free')) {
      return 'FREE';
    }

    // 1. 2027 신년운세 리포트
    if (tier === 'YEAR_2027' || pId.includes('year2027') || pId.includes('year-2027') || pId.includes('newyear')) {
      return 'YEAR_2027';
    }

    // 2. 직장 / 이직 특화 운세
    if (tier === 'CAREER' || pId.includes('career') || pId.includes('job')) {
      return 'CAREER';
    }

    // 3. 재물 / 사업 특화 운세
    if (tier === 'WEALTH' || pId.includes('wealth') || pId.includes('money')) {
      return 'WEALTH';
    }

    // 4. 궁합 / 상대방 심층 분석 리포트
    if (tier === 'CHEMISTRY' || pId.includes('chemistry') || pId.includes('match') || pId.includes('gunghap')) {
      return 'CHEMISTRY';
    }

    // 5. 마살 / 충형파해 심층 진단서
    if (tier === 'CONFLICT_MALSAL' || pId.includes('conflict') || pId.includes('malsal')) {
      return 'CONFLICT_MALSAL';
    }

    // 6. 애정 / 재회 특화 운세
    if (tier === 'LOVE_REUNION' || pId.includes('love') || pId.includes('reunion')) {
      return 'LOVE_REUNION';
    }

    // 6-1. 2027 정미년 귀문관살 살 풀이 단품
    if (tier === 'GWIMUN' || pId.includes('gwimun')) {
      return 'GWIMUN';
    }

    // 6-2. 내 벽의 해법서, 세트에 든 운명 감정서
    if (tier === 'WALL_BOOK' || pId === 'prod-saju-wall') return 'WALL_BOOK';
    if (tier === 'SAJU_REPORT') return 'SAJU_REPORT';

    // 전자책, 도서, 바우처, 굿즈, VOD 등 비리포트 상품은 사주 분석 리포트로 변환하지 않음
    if (pId.includes('book') || pId.includes('voucher') || pId.includes('goods') || pId.includes('vod') || pId.includes('lecture')) {
      return (tier as ProductTierTab) || 'FREE';
    }

    // 7. VIP 14.9만원 정밀 리포트 (prod-paid-saju-vip)
    if (tier === 'PREMIUM' || pId.includes('vip') || pId === 'prod-paid-saju-vip') {
      return 'PREMIUM';
    }

    // 7-1. 1.99만원 정통 입문 사주 진단서 (prod-saju-entry-promo)
    if (tier === 'ENTRY' || pId === 'prod-saju-entry-promo') {
      return 'ENTRY';
    }

    // 8. 3.9만원 대표 플래그십 정통 유료 사주 (prod-paid-saju-premium)
    if (tier === 'PAID' || tier === 'COMPREHENSIVE' || pId === 'prod-paid-saju-premium' || pId.includes('flagship') || (pId.includes('saju') && !pId.includes('book'))) {
      return 'PAID';
    }

    // 기본값: PAID
    return 'PAID';
  }

  /**
   * 해당 상품이 사주풀이 분석 리포트인지 판별 (전자책, 도서, 바우처, 실물 상품 제외)
   */
  public static isSajuReportProduct(productId?: string, category?: string, deliveryType?: string): boolean {
    if (category && category !== 'report') return false;
    if (deliveryType && deliveryType !== 'saju_report') return false;
    const pId = (productId || '').toLowerCase();
    if (pId.includes('book') || pId.includes('voucher') || pId.includes('goods') || pId.includes('vod') || pId.includes('lecture')) {
      return false;
    }
    return true;
  }

  /**
   * 주문 상품의 친화적 리포트 타이틀 반환
   */
  public static getReportTitle(tier: ProductTierTab): string {
    switch (tier) {
      case 'YEAR_2027':
        return '2027 정미년(丁未年) 신년운세 & 월별 대운 비책';
      case 'CAREER':
        return '직장·이직 특화 운세: 퇴사 vs 잔류 명리 판단 리포트';
      case 'WEALTH':
        return '평생 재물운 & 금전 대운 흐름 심층 리포트';
      case 'CHEMISTRY':
        return '마보살 정밀 인연 궁합 & 관계 처방서';
      case 'CONFLICT_MALSAL':
        return '마살(魔煞) 심층 진단 & 충·형·파·해 방어 비책';
      case 'GWIMUN':
        return '2027 정미년 귀문관살 — 내 손으로 닫는 문';
      case 'WALL_BOOK':
        return '내 벽의 해법서';
      case 'SAJU_REPORT':
        return '운명 감정서';
      case 'PREMIUM':
        return '마보살 VIP 심층 사주 리포트 (149,000원 상당)';
      case 'PAID':
      default:
        return '마보살 정통 사주풀이 (평생 대운 & 정밀 심층 리포트)';
    }
  }

  public static getReportTitleByTier(tier: ProductTierTab): string {
    return this.getReportTitle(tier);
  }
}
