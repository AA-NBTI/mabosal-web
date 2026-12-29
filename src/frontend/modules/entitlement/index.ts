/**
 * [entitlement] 리포트 열람 권한 모듈 (단일 창구)
 *
 * - 결과 화면 접근 가능 여부, 마이페이지 [주문내역] 열람 대상 주문은 모두 여기서 결정한다.
 * - appState.setPaidUser 같은 전역 플래그에 의존하지 않는다.
 */
import { getAllStoreOrders } from '../../extensions/commerce-store/store-service.js';
import { getIdentity } from '../identity/index.js';
import { ReportRouterMapper } from '../checkout/report-router-mapper.js';
import {
  canViewOrder as _canViewOrder,
  getViewableReportOrders as _getViewable,
  hasEntitlement as _hasEntitlement,
  resolveOrderForView as _resolve,
} from './entitlement-core.js';

import { findGuestReceiptOrder } from './guest-receipt.js';

export * from './entitlement-core.js';
export { recordGuestCompletedReceipt } from './guest-receipt.js';

type StoreOrderLike = ReturnType<typeof getAllStoreOrders>[number];

/** 현재 로그인 회원이 열람 가능한(본인 + 결제 완료) 리포트 주문 */
export function getMyViewableReportOrders(): StoreOrderLike[] {
  return _getViewable(getAllStoreOrders() as any[], getIdentity()) as StoreOrderLike[];
}

export function canIViewOrder(orderId: string): boolean {
  return _canViewOrder(getAllStoreOrders() as any[], getIdentity(), orderId);
}

/** 열람할 주문 결정 (타인 주문/미결제/비로그인은 null) */
export function resolveMyOrderForView(orderId?: string | null): StoreOrderLike | null {
  return _resolve(getAllStoreOrders() as any[], getIdentity(), orderId) as StoreOrderLike | null;
}

/** 해당 티어(PAID/PREMIUM/...)의 리포트를 내가 결제했는지 */
export function hasMyEntitlementForTier(tier: string): boolean {
  return _hasEntitlement(getAllStoreOrders() as any[], getIdentity(), (o: any) =>
    ReportRouterMapper.resolveTier(o.productId, o.reportTier) === tier
  );
}

/** 비로그인 결제 고객이 이 브라우저에서 산 리포트인지 */
function hasGuestReceiptForTier(tier: string): boolean {
  if (!getIdentity().isGuest) return false;
  const order = findGuestReceiptOrder({ tier });
  if (!order) return false;
  // 같은 주문이 목록에 있고 환불·취소되었다면 닫는다
  const listed = getAllStoreOrders().find(o => o.orderId === order.orderId);
  return !listed || listed.status === 'completed';
}

/**
 * 결과 화면 진입 단일 판정.
 * - FREE(무료 체험)는 누구나, 관리자는 미리보기 허용
 * - 로그인 회원은 본인 결제 완료 주문 확인
 * - 비로그인 원클릭 결제 완료 고객은 결제 완료 때 이 브라우저에 남긴 영수증 확인
 */
export function canViewTier(tier: string): boolean {
  if (tier === 'FREE') return true;
  if (getIdentity().role === 'admin') return true;
  if (hasMyEntitlementForTier(tier)) return true;
  return hasGuestReceiptForTier(tier);
}
