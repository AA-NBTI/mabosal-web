/**
 * 서버가 지금 이 값에 파는 상품인지 미리 물어, 살 수 있는 카드만 보여 준다
 * 결제창을 열기 직전에도 한 번 더 묻는다 (FunnelCheckoutHelper)
 */
import { requestGuestQuote } from './guest-order-api.js';

const prices = new Map<string, number | null>();

export const isOnSale = (productId: string, price: number): boolean => prices.get(productId) === price;

/** data-ask-price가 붙은 카드의 값을 서버에 묻고, 같은 값에 파는 것만 드러낸다 */
export async function showCardsOnSale(container: ParentNode): Promise<void> {
  await Promise.all([...container.querySelectorAll<HTMLElement>('[data-ask-price][data-product-id]')].map(async card => {
    const id = card.dataset.productId ?? '';
    if (prices.get(id) == null) prices.set(id, await requestGuestQuote(id));
    card.hidden = !isOnSale(id, Number(card.dataset.askPrice));
  }));
}
