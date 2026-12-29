/**
 * [guest-receipt] 비로그인 결제 고객의 열람 영수증
 *
 * 서버는 로그인한 회원의 주문만 돌려주므로, 비로그인 고객은 새로고침하면 자기 주문을 다시 읽을 수 없다.
 * 결제가 끝난 순간의 주문을 이 브라우저에 남겨 두고, 같은 브라우저에서만 다시 열 수 있게 한다.
 */
import { getIdentity } from '../identity/index.js';
import type { UserSajuProfile } from '../../state/user-saju-store.js';

const GUEST_RECEIPT_KEY = 'mabosal_guest_paid_receipts_v1';
const MAX_RECEIPTS = 10;

/** 결과를 다시 여는 데 필요한 주문 정보만 남긴다 (연락처·이메일은 저장하지 않는다) */
export interface GuestReceiptOrder {
  orderId: string;
  productId: string;
  status: string;
  category?: string;
  deliveryType?: string;
  reportTier?: string;
  buyerName?: string;
  sajuInput?: Partial<UserSajuProfile>;
}

interface GuestReceipt {
  orderId: string;
  tier: string;
  grantedAt: string;
  order?: GuestReceiptOrder;
}

function loadReceipts(): GuestReceipt[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const list: unknown = JSON.parse(window.localStorage.getItem(GUEST_RECEIPT_KEY) || '[]');
    return Array.isArray(list) ? (list as GuestReceipt[]) : [];
  } catch {
    return [];
  }
}

/** 비로그인 결제가 완료된 주문만 기록한다. 회원 주문은 계정으로 확인하므로 남기지 않는다 */
export function recordGuestCompletedReceipt(order: GuestReceiptOrder, tier: string): void {
  if (!getIdentity().isGuest || order.status !== 'completed') return;
  if (typeof window === 'undefined' || !window.localStorage) return;
  const list = loadReceipts().filter(r => r.orderId !== order.orderId);
  const { orderId, productId, status, category, deliveryType, reportTier, buyerName, sajuInput } = order;
  list.push({
    orderId,
    tier,
    grantedAt: new Date().toISOString(),
    order: { orderId, productId, status, category, deliveryType, reportTier, buyerName, sajuInput },
  });
  try {
    window.localStorage.setItem(GUEST_RECEIPT_KEY, JSON.stringify(list.slice(-MAX_RECEIPTS)));
  } catch {
    // 저장 공간이 가득 차면 이번 화면에서만 볼 수 있다
  }
}

/** 이 브라우저에서 결제한 주문을 찾는다. 주문번호가 있으면 그 주문만, 없으면 상품에 맞는 가장 최근 주문 */
export function findGuestReceiptOrder(query: { orderId?: string | null; tier?: string | null }): GuestReceiptOrder | null {
  const hit = loadReceipts()
    .reverse()
    .find(r => r.order?.status === 'completed' && (query.orderId ? r.orderId === query.orderId : r.tier === query.tier));
  return hit?.order ?? null;
}
