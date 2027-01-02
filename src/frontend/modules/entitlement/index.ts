/**
 * [entitlement] 리포트 열람 권한 모듈 (단일 창구)
 *
 * - 결과 화면 접근 가능 여부, 마이페이지 [주문내역] 열람 대상 주문은 모두 여기서 결정한다.
 * - appState.setPaidUser 같은 전역 플래그에 의존하지 않는다.
 */
import { getAllStoreOrders } from '../../extensions/commerce-store/store-service.js';
import { getIdentity } from '../identity/index.js';
import { getStorage } from '../persistence/index.js';
import { ReportRouterMapper } from '../checkout/report-router-mapper.js';
import {
  canViewOrder as _canViewOrder,
  getViewableReportOrders as _getViewable,
  hasEntitlement as _hasEntitlement,
  resolveOrderForView as _resolve,
} from './entitlement-core.js';

import { findGuestReceiptOrder } from './guest-receipt.js';

export * from './entitlement-core.js';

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
    (ReportRouterMapper.tiersOf(o.productId, o.reportTier) as string[]).includes(tier)
  );
}

export interface BoughtBundle {
  orderId: string;
  tiers: string[];
  /** 두 사람의 글이 든 주문인지 */
  couple: boolean;
}

/** 지금 보는 결과가 든 묶음 주문. 묶음이 여럿이면 지금 열어 둔 주문을 앞세운다. 묶음이 아니면 null */
export function bundleBoughtWith(tier: string): BoughtBundle | null {
  const opened = getStorage().getItem('mm_last_active_order_id');
  const isGuest = getIdentity().isGuest;
  const orders = isGuest
    ? [findGuestReceiptOrder({ orderId: opened }), findGuestReceiptOrder({ tier })].filter(o => o !== null)
    : [...getMyViewableReportOrders()].sort((a, b) => Number(b.orderId === opened) - Number(a.orderId === opened));
  return orders
    .map(o => ({ orderId: o.orderId, tiers: ReportRouterMapper.tiersOf(o.productId, o.reportTier) as string[] }))
    .map(o => ({ ...o, couple: o.tiers.includes('CHEMISTRY') }))
    .find(o => o.tiers.length > 1 && o.tiers.includes(tier)) ?? null;
}

/** 지금 보는 결과와 함께 산 결과들. 묶음 상품이 아니면 빈 목록이다 */
export const tiersBoughtWith = (tier: string): string[] => bundleBoughtWith(tier)?.tiers ?? [];

/** 비회원이 산 리포트인지. 이번 접속에서 서버가 결제 완료를 확인한 주문만 인정한다 */
function hasGuestReceiptForTier(tier: string): boolean {
  if (!getIdentity().isGuest) return false;
  return findGuestReceiptOrder({ tier }) !== null;
}

/**
 * 결과 화면 진입 단일 판정.
 * - FREE(무료 체험)는 누구나, 관리자는 미리보기 허용
 * - 로그인 회원은 본인 결제 완료 주문 확인
 * - 비회원은 서버가 결제 완료라고 답한 주문 확인
 */
export function canViewTier(tier: string): boolean {
  if (tier === 'FREE') return true;
  if (getIdentity().role === 'admin') return true;
  if (hasMyEntitlementForTier(tier)) return true;
  return hasGuestReceiptForTier(tier);
}
