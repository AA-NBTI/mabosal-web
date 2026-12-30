import { SupabaseStoreService } from '../supabase/supabase-store-service.js';
/**
 * [Payment Module] 결제 서비스 (무통장 입금 + 포트원 PortOne V2 통합 오케스트레이터)
 *
 * 흐름:
 *  - bank_transfer : 주문(pending) 생성 → 입금 신청 등록 → 관리자 입금 확인 → 주문 completed
 *  - portone_card  : 주문 초안 저장 → 포트원 V2 모달/팝업 결제창 호출 → 성공 콜백/사후검증 → 주문 completed
 */
import { PaymentConfigStore } from './payment-config.js';
import { verifyPortOnePayment } from './portone-server-api.js';
import { VoucherStore } from '../voucher/voucher-store.js';
import {
  createStoreOrder,
  getAllStoreOrders,
  getStoreProductById,
  updateStoreOrder,
} from '../../extensions/commerce-store/store-service.js';
import type { StoreOrder } from '../../extensions/commerce-store/types.js';
import { getIdentity } from '../identity/index.js';
import { acceptGuestOrder } from '../entitlement/guest-receipt.js';
import { requestGuestOrder } from './guest-order-api.js';
import { UserSajuStore, type UserSajuProfile } from '../../state/user-saju-store.js';

export interface CheckoutInput {
  userId?: string;
  productId: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  method: string;
  /** 결제 화면에 보여 준 금액. 있으면 상품 DB 가격 대신 이 금액을 청구한다 */
  quotedAmount?: number;
}

export type CheckoutResult =
  | { kind: 'order'; order: StoreOrder }
  | { kind: 'redirect' }
  | { kind: 'error'; message: string }
  | { kind: 'none' };

interface PaymentDraft {
  orderId: string;
  productId: string;
  amount: number;
  orderName: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  createdAt: string;
  /** 비회원 주문이면 결제 뒤 창이 닫혀도 다음 방문 때 이어서 확인한다 */
  guest?: boolean;
  sajuInput?: Partial<UserSajuProfile>;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const DRAFT_KEY = 'mabosal_payment_drafts_v2';

function loadDrafts(): Record<string, PaymentDraft> {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}');
  } catch {
    return {};
  }
}
function saveDraft(d: PaymentDraft): void {
  const all = loadDrafts();
  all[d.orderId] = d;
  localStorage.setItem(DRAFT_KEY, JSON.stringify(all));
}
function removeDraft(orderId: string): void {
  const all = loadDrafts();
  delete all[orderId];
  localStorage.setItem(DRAFT_KEY, JSON.stringify(all));
}

/** 남이 짐작할 수 없는 주문번호. 받아 적기 쉽도록 헷갈리는 글자(0·O·1·I)는 뺀다 */
export function generateOrderId(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const random = crypto.getRandomValues(new Uint8Array(8));
  return 'MBS-' + Date.now().toString(36).toUpperCase() + Array.from(random, n => letters[n % letters.length]).join('');
}

/** 포트원(PortOne V2) SDK 브라우저 어댑터 */
export class PortOneGateway {
  static loadSdk(): Promise<any> {
    const w = window as any;
    if (w.PortOne) return Promise.resolve(w.PortOne);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.portone.io/v2/browser-sdk.js';
      s.async = true;
      s.onload = () => {
        if (w.PortOne) resolve(w.PortOne);
        else reject(new Error('포트원(PortOne) SDK 초기화에 실패했습니다.'));
      };
      s.onerror = () => reject(new Error('포트원(PortOne) SDK를 불러오지 못했습니다. 네트워크 상태를 확인해 주세요.'));
      document.head.appendChild(s);
    });
  }

  static async requestPayment(
    cfg: { storeId: string; channelKey: string },
    d: {
      orderId: string;
      productId?: string;
      orderName: string;
      amount: number;
      buyerName: string;
      buyerPhone: string;
      buyerEmail: string;
      payMethod?: string;
    }
  ): Promise<any> {
    const PortOne = await PortOneGateway.loadSdk();
    const base = window.location.origin + window.location.pathname;

    const res = await PortOne.requestPayment({
      storeId: cfg.storeId,
      channelKey: cfg.channelKey,
      paymentId: d.orderId,
      orderName: d.orderName.slice(0, 100),
      // 값이 같은 상품이 있어, 나중에 주문을 다시 찾을 때 서버가 이것으로 가린다
      ...(d.productId ? { customData: { productId: d.productId } } : {}),
      totalAmount: d.amount,
      currency: 'CURRENCY_KRW',
      payMethod: (d.payMethod === 'EASY_PAY' ? 'EASY_PAY' : 'CARD'),
      customer: {
        fullName: d.buyerName || '구매자',
        phoneNumber: (d.buyerPhone || '010-0000-0000').replace(/[^0-9]/g, '') || '01000000000',
        email: d.buyerEmail || 'customer@mabosal.com',
      },
      redirectUrl: `${base}?view=store&payment=success&orderId=${d.orderId}`,
    });

    return res;
  }
}

export class PaymentService {
  static async checkout(input: CheckoutInput): Promise<CheckoutResult> {
    const prod = getStoreProductById(input.productId);
    if (!prod) return { kind: 'error', message: '상품 정보를 찾을 수 없습니다.' };
    const orderId = generateOrderId();
    const amount = input.quotedAmount ?? prod.price;

    // 1) 무통장 입금: 입금 확인 전까지는 'pending'
    if (input.method === 'bank_transfer') {
      const order = createStoreOrder({
        productId: prod.id,
        buyerName: input.buyerName,
        buyerPhone: input.buyerPhone,
        buyerEmail: input.buyerEmail,
        paymentMethod: 'bank_transfer',
        orderId,
        userId: input.userId,
        status: 'pending',
        amount,
      });
      // [Supabase DB 실시간 동기화]
      SupabaseStoreService.createOrder({
        productId: prod.id,
        buyerName: input.buyerName,
        buyerPhone: input.buyerPhone,
        buyerEmail: input.buyerEmail,
        paymentMethod: 'bank_transfer',
        orderId,
        amount,
      }).catch(err => console.warn('[PaymentService] Supabase sync deferred:', err));
      VoucherStore.createBankTransferRequest(input.buyerName, order.amount, prod.title, input.buyerEmail, order.orderId);
      return { kind: 'order', order };
    }

    // 2) 카드 · 간편결제 (포트원 PortOne)
    if (
      input.method === 'card' ||
      input.method === 'easy_pay' ||
      input.method === 'portone_card' ||
      input.method === 'toss_card'
    ) {
      const cfg = PaymentConfigStore.get();
      if (cfg.mode === 'bank_only') {
        return { kind: 'error', message: '현재 온라인 전자결제는 준비 중입니다. [무통장 입금]을 이용해 주세요.' };
      }
      const invalid = PaymentConfigStore.validate(cfg);
      if (invalid) return { kind: 'error', message: `결제 연동 설정 오류: ${invalid}` };

      const draft: PaymentDraft = {
        orderId,
        productId: prod.id,
        amount,
        orderName: prod.title,
        buyerName: input.buyerName,
        buyerPhone: input.buyerPhone,
        buyerEmail: input.buyerEmail,
        createdAt: new Date().toISOString(),
        ...(getIdentity().isGuest ? { guest: true, sajuInput: UserSajuStore.getProfile() || undefined } : {}),
      };
      saveDraft(draft);

      try {
        const response = await PortOneGateway.requestPayment(
          { storeId: cfg.storeId, channelKey: cfg.channelKey },
          {
            ...draft,
            payMethod: input.method === 'easy_pay' ? 'EASY_PAY' : 'CARD',
          }
        );

        // 포트원 응답 처리: code가 있으면 오류 또는 사용자 취소
        if (response && response.code != null) {
          removeDraft(orderId);
          if (response.code === 'FAILURE_TYPE_PG' && response.message?.includes('취소')) {
            return { kind: 'error', message: '고객님께서 결제를 취소하셨습니다.' };
          }
          return { kind: 'error', message: response.message || `결제 실패 (${response.code})` };
        }

        if (draft.guest) return await PaymentService.confirmGuestDraft(draft);

        const paymentKey = response?.paymentId || orderId;
        // 결제 성공 처리
        const order = createStoreOrder({
          productId: draft.productId,
          buyerName: draft.buyerName,
          buyerPhone: draft.buyerPhone,
          buyerEmail: draft.buyerEmail,
          paymentMethod: 'portone_card',
          orderId,
          status: 'completed',
          paymentKey,
          amount: draft.amount,
        });

        PaymentService.syncVerifiedPortOneOrder(paymentKey, orderId, draft, order);

        removeDraft(orderId);
        return { kind: 'order', order };
      } catch (e: any) {
        removeDraft(orderId);
        return { kind: 'error', message: e?.message || '포트원 결제창을 여는 중 오류가 발생했습니다.' };
      }
    }

    return { kind: 'error', message: '지원하지 않는 결제수단입니다.' };
  }

  /** 포트원 모바일 리다이렉트 복귀 처리 (필요시) */
  static async handleReturn(params: URLSearchParams): Promise<CheckoutResult> {
    const status = params.get('payment');
    if (!status) return { kind: 'none' };

    const orderId = params.get('orderId') || '';
    if (status === 'fail') {
      if (orderId) removeDraft(orderId);
      const reason = params.get('message') || '사유 미상';
      return { kind: 'error', message: `결제가 완료되지 않았습니다. (${reason})` };
    }
    if (status !== 'success') return { kind: 'none' };
    // 결제창에서 취소하거나 실패하면 같은 주소에 오류 코드가 붙어 돌아온다
    if (params.get('code')) {
      if (orderId) removeDraft(orderId);
      return { kind: 'error', message: params.get('message') || '결제가 완료되지 않았습니다.' };
    }

    const existing = getAllStoreOrders().find(o => o.orderId === orderId);
    if (existing) return { kind: 'order', order: existing };

    // 다시 들어온 비회원 주문은 결과 화면이 서버에 확인한다
    const draft = loadDrafts()[orderId];
    if (!draft) return { kind: 'error', message: '주문 정보를 찾을 수 없어 결제 처리를 중단했습니다.' };
    if (draft.guest) return PaymentService.confirmGuestDraft(draft);

    const order = createStoreOrder({
      productId: draft.productId,
      buyerName: draft.buyerName,
      buyerPhone: draft.buyerPhone,
      buyerEmail: draft.buyerEmail,
      paymentMethod: 'portone_card',
      orderId,
      status: 'completed',
      paymentKey: orderId,
      amount: draft.amount,
    });

    PaymentService.syncVerifiedPortOneOrder(orderId, orderId, draft, order);

    removeDraft(orderId);
    return { kind: 'order', order };
  }

  /** 비회원 결제는 서버가 결제사에 확인하고 저장한 뒤에만 완료로 본다 */
  private static async confirmGuestDraft(draft: PaymentDraft): Promise<CheckoutResult> {
    const response = await requestGuestOrder({
      action: 'guest_confirm',
      orderId: draft.orderId,
      phone: draft.buyerPhone,
      productId: draft.productId,
      buyerName: draft.buyerName,
      sajuInput: draft.sajuInput,
    });
    if (!response.ok) {
      if (response.code === 'UNREACHABLE') {
        // 결제는 됐을 수 있으므로 기록을 지우지 않는다
        return {
          kind: 'error',
          message: `결제 확인이 늦어지고 있습니다. 두 번 결제되지 않도록 다시 결제하지 마시고, 잠시 뒤 화면 아래 [비회원 주문 찾기]에서 확인해 주세요.\n주문번호: ${draft.orderId}`,
        };
      }
      removeDraft(draft.orderId);
      return { kind: 'error', message: response.code === 'NOT_PAID' ? response.error : `${response.error}\n주문번호: ${draft.orderId}` };
    }
    acceptGuestOrder(response);
    removeDraft(draft.orderId);
    if (response.order.status !== 'completed') {
      return { kind: 'error', message: `아직 볼 수 없는 주문입니다. 고객센터로 연락해 주세요.\n주문번호: ${draft.orderId}` };
    }
    const order = createStoreOrder({
      productId: draft.productId,
      buyerName: draft.buyerName,
      buyerPhone: draft.buyerPhone,
      buyerEmail: draft.buyerEmail,
      paymentMethod: 'portone_card',
      orderId: draft.orderId,
      status: 'completed',
      paymentKey: draft.orderId,
      amount: draft.amount,
    });
    return { kind: 'order', order };
  }

  static hasGuestDrafts(): boolean {
    return Object.values(loadDrafts()).some(d => d.guest);
  }

  /** 결제 뒤 창이 닫혀 확인하지 못한 비회원 결제를 다음 방문 때 이어서 저장한다 */
  static async resumeGuestDrafts(): Promise<void> {
    if (!getIdentity().isGuest) return;
    for (const draft of Object.values(loadDrafts()).filter(d => d.guest)) {
      const age = Date.now() - new Date(draft.createdAt).getTime();
      const response = await requestGuestOrder({
        action: 'guest_confirm',
        orderId: draft.orderId,
        phone: draft.buyerPhone,
        productId: draft.productId,
        buyerName: draft.buyerName,
        sajuInput: draft.sajuInput,
      });
      if (response.ok) acceptGuestOrder(response);
      // 다른 창에서 결제 중일 수 있어 하루가 지난 미결제 기록만 지운다
      if (response.ok || (response.code !== 'UNREACHABLE' && age > DAY_MS)) removeDraft(draft.orderId);
    }
  }

  /** 포트원 서버 사후 검증 Edge Function 및 Supabase 주문 동기화 */
  private static syncVerifiedPortOneOrder(
    paymentKey: string,
    orderId: string,
    draft: PaymentDraft,
    order: StoreOrder
  ): void {
    void verifyPortOnePayment(paymentKey, {
      orderId,
      orderSnapshot: {
        productId: draft.productId,
        productTitle: draft.orderName,
        category: order.category,
        amount: draft.amount,
        buyerName: draft.buyerName,
        buyerEmail: draft.buyerEmail,
        buyerPhone: draft.buyerPhone,
        deliveryType: order.deliveryType,
        paymentMethod: order.paymentMethod || 'portone_card',
      },
    }).catch(err => console.warn('[PaymentService] PortOne server verify deferred:', err));
  }
}

// 관리자가 무통장 입금을 승인/반려하면 연결된 주문 상태를 자동 갱신
VoucherStore.onTransferApproved(t => {
  if (t.orderId) updateStoreOrder(t.orderId, { status: 'completed' });
});
VoucherStore.onTransferRejected(t => {
  if (t.orderId) updateStoreOrder(t.orderId, { status: 'cancelled' });
});
