/**
 * 비회원 주문을 서버(Edge Function `portone-payment`)에 확인·저장하는 창구.
 * 결제 여부와 금액은 서버가 결제사에 직접 물어 판단한다.
 */
import { supabase } from '../supabase/supabase-client.js';
import type { UserSajuProfile } from '../../state/user-saju-store.js';

export interface GuestServerOrder {
  orderId: string;
  productId: string;
  productTitle?: string;
  category?: string;
  amount?: number;
  buyerName?: string;
  paymentMethod?: string;
  status: string;
  deliveryType?: string;
  reportTier?: string;
  sajuInput?: Partial<UserSajuProfile>;
  paidAt?: string;
}

export type GuestOrderRequest =
  | { action: 'guest_confirm'; orderId: string; token?: string; phone?: string; productId?: string; buyerName?: string; sajuInput?: Partial<UserSajuProfile> }
  | { action: 'guest_bank_order'; orderId: string; phone: string; productId: string; buyerName: string; sajuInput?: Partial<UserSajuProfile> }
  | { action: 'guest_lookup'; orderId: string; token?: string; phone?: string };

export type GuestOrderResponse =
  | { ok: true; order: GuestServerOrder; token: string; saved: boolean }
  /** UNREACHABLE은 서버와 통신이 안 된 경우로, 결제 실패로 단정하지 않는다 */
  | { ok: false; code: string; error: string };

const RETRY_DELAYS_MS = [0, 700, 1800];

/** 서버에 닿지 못하면 잠시 뒤 다시 물어보고, 서버가 답하면 그 답을 그대로 돌려준다 */
export async function requestGuestOrder(request: GuestOrderRequest): Promise<GuestOrderResponse> {
  for (const delay of RETRY_DELAYS_MS) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    try {
      const { data, error } = await supabase.functions.invoke('portone-payment', { body: request });
      if (error || !data) continue;
      if (data.ok && data.order && data.token) {
        const { sajuInput, reportTier, ...order } = data.order;
        return {
          ok: true,
          token: String(data.token),
          saved: data.saved !== false,
          order: { ...order, sajuInput: sajuInput ?? undefined, reportTier: reportTier ?? undefined },
        };
      }
      if (data.code) return { ok: false, code: String(data.code), error: String(data.error || '') };
    } catch {
      // 다음 차례에 다시 시도한다
    }
  }
  return { ok: false, code: 'UNREACHABLE', error: '서버와 연결되지 않았습니다. 잠시 후 다시 시도해 주세요.' };
}

/** 서버가 이 상품을 파는 가격. 팔지 않거나 서버에 닿지 못하면 null */
export async function requestGuestQuote(productId: string): Promise<number | null> {
  try {
    const { data } = await supabase.functions.invoke('portone-payment', { body: { action: 'guest_quote', productId } });
    return data?.ok === true && typeof data.price === 'number' ? data.price : null;
  } catch {
    return null;
  }
}
