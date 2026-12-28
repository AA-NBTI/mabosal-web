import { afterEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const data = new Map<string, string>();
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
});

import { FunnelCheckoutHelper } from '../src/frontend/views/pages/FunnelCheckoutHelper.js';
import { PaymentService } from '../src/frontend/modules/payment/payment-service.js';
import {
  createStoreOrder,
  getStoreProductById,
  resolveRemotePrice,
  SIGNATURE_REPORT_PRICE,
} from '../src/frontend/extensions/commerce-store/store-service.js';
import { UserSajuStore } from '../src/frontend/state/user-saju-store.js';

const buyer = { buyerName: '가격검증', buyerPhone: '010-1234-5678', buyerEmail: 'price@test.kr' };

describe('보여 준 금액과 청구 금액이 같다', () => {
  afterEach(() => vi.restoreAllMocks());

  it('대표 상품은 34,900원이고 DB의 옛 가격도 바로잡는다', () => {
    expect(SIGNATURE_REPORT_PRICE).toBe(34900);
    expect(getStoreProductById('prod-paid-saju-premium')?.price).toBe(34900);
    expect(resolveRemotePrice('prod-paid-saju-premium', 39900)).toBe(34900);
    expect(resolveRemotePrice('prod-paid-saju-premium', 29900)).toBe(29900);
    expect(resolveRemotePrice('prod-saju-conflict', 39900)).toBe(39900);
  });

  it.each(['prod-paid-saju-premium', 'prod-saju-conflict'])('%s 원클릭 카드 결제는 구매 이력이 없으면 결제로 넘어가고 화면 금액을 청구한다', async productId => {
    vi.spyOn(UserSajuStore, 'hasSajuProfile').mockReturnValue(true);
    const checkout = vi.spyOn(PaymentService, 'checkout').mockResolvedValue({ kind: 'redirect' });
    const shown = Number(FunnelCheckoutHelper.renderCheckoutModal(productId).match(/data-price="(\d+)"/)?.[1]);
    await FunnelCheckoutHelper.executePayment({ productId, method: 'card', ...buyer });
    expect(checkout.mock.calls[0][0].quotedAmount).toBe(shown);
  });

  it('무통장 주문에도 화면 금액이 기록된다', async () => {
    const viaService = await PaymentService.checkout({
      productId: 'prod-saju-conflict', method: 'bank_transfer', quotedAmount: 44900, ...buyer,
    });
    expect(viaService.kind === 'order' && viaService.order.amount).toBe(44900);
    const direct = createStoreOrder({ productId: 'prod-saju-conflict', paymentMethod: 'bank_transfer', amount: 12345, ...buyer });
    expect(direct.amount).toBe(12345);
  });
});
