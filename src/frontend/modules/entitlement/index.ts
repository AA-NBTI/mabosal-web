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
    ReportRouterMapper.resolveTier(o.productId, o.reportTier) === tier
  );
}

const GUEST_RECEIPT_KEY = 'mabosal_guest_paid_receipts_v1';

interface GuestReceipt {
  orderId: string;
  tier: string;
  grantedAt: string;
}

/** 비로그인 원클릭 결제로 완료된 정식 주문의 열람 영수증을 현재 브라우저에 기록 */
export function recordGuestCompletedReceipt(orderId: string, tier: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(GUEST_RECEIPT_KEY);
    const list: GuestReceipt[] = raw ? JSON.parse(raw) : [];
    if (!list.some(r => r.orderId === orderId)) {
      list.push({ orderId, tier, grantedAt: new Date().toISOString() });
      window.localStorage.setItem(GUEST_RECEIPT_KEY, JSON.stringify(list.slice(-10)));
    }
  } catch {
    // ignore storage quota errors
  }
}

function hasVerifiedGuestReceiptForTier(tier: string): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    const raw = window.localStorage.getItem(GUEST_RECEIPT_KEY);
    if (!raw) return false;
    const list: GuestReceipt[] = JSON.parse(raw);
    if (!Array.isArray(list) || list.length === 0) return false;
    const orders = getAllStoreOrders();
    return list.some(r => {
      if (r.tier !== tier) return false;
      const matched = orders.find(o => o.orderId === r.orderId && o.status === 'completed');
      return Boolean(matched);
    });
  } catch {
    return false;
  }
}

/**
 * 결과 화면 진입 단일 판정.
 * - FREE(무료 체험)는 누구나, 관리자는 미리보기 허용
 * - 로그인 회원은 본인 결제 완료 주문 확인
 * - 비로그인 원클릭 결제 완료 고객은 실제 completed 주문과 대조되는 영수증 확인
 */
export function canViewTier(tier: string): boolean {
  if (tier === 'FREE') return true;
  if (getIdentity().role === 'admin') return true;
  if (hasMyEntitlementForTier(tier)) return true;
  return hasVerifiedGuestReceiptForTier(tier);
}
