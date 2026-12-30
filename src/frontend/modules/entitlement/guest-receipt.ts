/**
 * [guest-receipt] 비회원 주문 열람
 *
 * 브라우저에는 주문번호와 서버가 준 열람 열쇠만 남긴다.
 * 결과를 열 수 있는지는 이번 접속에서 서버가 '결제 완료'라고 답한 주문만으로 판단한다.
 */
import { requestGuestOrder, type GuestOrderResponse, type GuestServerOrder } from '../payment/guest-order-api.js';
import { ReportRouterMapper } from '../checkout/report-router-mapper.js';
import { getIdentity } from '../identity/index.js';

const GUEST_RECEIPT_KEY = 'mabosal_guest_paid_receipts_v1';
const MAX_RECEIPTS = 10;

interface GuestReceipt {
  orderId: string;
  tier: string;
  /** 묶음 상품으로 열리는 결과 전부. 예전 기록에는 없다 */
  tiers?: string[];
  grantedAt: string;
  token?: string;
  /** 3.2.67에서 남긴 기록. 열쇠가 없어 이 정보로 서버에 한 번 등록한다 */
  order?: Pick<GuestServerOrder, 'productId' | 'buyerName' | 'sajuInput'>;
}

/** 결과 화면이 서버 확인을 기다리거나 확인에 실패했을 때의 상태 */
export type GuestCheckState = 'idle' | 'checking' | 'unreachable' | 'pending' | 'refunded';

const verifiedOrders = new Map<string, GuestServerOrder>();
let checkState: GuestCheckState = 'idle';

export const getGuestCheckState = (): GuestCheckState => checkState;
export const setGuestCheckState = (state: GuestCheckState): void => { checkState = state; };

const tierOf = (order: GuestServerOrder): string => ReportRouterMapper.resolveTier(order.productId, order.reportTier);
const tiersOf = (order: GuestServerOrder): string[] => ReportRouterMapper.tiersOf(order.productId, order.reportTier);

function loadReceipts(): GuestReceipt[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const list: unknown = JSON.parse(window.localStorage.getItem(GUEST_RECEIPT_KEY) || '[]');
    return Array.isArray(list) ? list.filter((r): r is GuestReceipt => Boolean(r?.orderId)) : [];
  } catch {
    return [];
  }
}

function saveReceipts(list: GuestReceipt[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(GUEST_RECEIPT_KEY, JSON.stringify(list.slice(-MAX_RECEIPTS)));
  } catch {
    // 저장 공간이 없으면 이번 접속에서만 볼 수 있다. 주문번호와 전화번호로 다시 찾을 수 있다
  }
}

/** 서버 답을 받아들인다. 완료된 주문만 열람 목록에 넣고, 열쇠는 다음 방문을 위해 남긴다 */
export function acceptGuestOrder(response: GuestOrderResponse): GuestServerOrder | null {
  if (!response.ok) return null;
  const { order, token, saved } = response;
  if (order.status === 'completed') verifiedOrders.set(order.orderId, order);
  else verifiedOrders.delete(order.orderId);
  // 서버에 아직 저장되지 않았다면 다음 방문 때 저장을 다시 요청할 수 있게 재료를 함께 남긴다
  const { productId, buyerName, sajuInput } = order;
  saveReceipts([
    ...loadReceipts().filter(r => r.orderId !== order.orderId),
    { orderId: order.orderId, tier: tierOf(order), tiers: tiersOf(order), grantedAt: new Date().toISOString(), token, ...(saved ? {} : { order: { productId, buyerName, sajuInput } }) },
  ]);
  return order;
}

const matches = (r: { orderId: string; tier: string; tiers?: string[] }, q: { orderId?: string | null; tier?: string | null }): boolean =>
  q.orderId ? r.orderId === q.orderId : (r.tiers ?? [r.tier]).includes(q.tier ?? '');

export function hasGuestReceipt(query: { orderId?: string | null; tier?: string | null }): boolean {
  return loadReceipts().some(r => matches(r, query));
}

/** 이 브라우저에 남은 주문을 서버에 다시 확인한다. 조건을 주면 그 주문만 확인한다 */
export async function refreshGuestOrders(query?: { orderId?: string | null; tier?: string | null }): Promise<GuestCheckState> {
  if (!getIdentity().isGuest) return 'idle';
  const targets = loadReceipts().filter(r => !query || matches(r, query));
  let state: GuestCheckState = 'idle';
  for (const receipt of targets) {
    const response = await requestGuestOrder(
      receipt.order
        ? { action: 'guest_confirm', orderId: receipt.orderId, token: receipt.token, ...receipt.order }
        : { action: 'guest_lookup', orderId: receipt.orderId, token: receipt.token }
    );
    const order = acceptGuestOrder(response);
    if (order?.status === 'pending') state = 'pending';
    else if (order && order.status !== 'completed') state = 'refunded';
    else if (!response.ok && response.code === 'UNREACHABLE') return 'unreachable';
  }
  // 볼 수 있는 주문이 하나라도 있으면 막지 않는다
  return query && findGuestReceiptOrder(query) ? 'idle' : state;
}

/** 이번 접속에서 서버가 확인해 준 주문을 찾는다. 주문번호가 있으면 그 주문만, 없으면 상품에 맞는 가장 최근 주문 */
export function findGuestReceiptOrder(query: { orderId?: string | null; tier?: string | null }): GuestServerOrder | null {
  return [...verifiedOrders.values()].reverse().find(o => matches({ orderId: o.orderId, tier: tierOf(o), tiers: tiersOf(o) }, query)) ?? null;
}
