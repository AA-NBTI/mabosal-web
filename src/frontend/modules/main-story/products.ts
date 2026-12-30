/**
 * 첫 화면 이야기에서 이어지는 상품. 화면, 결제창, 서버(guest-order.ts)의 가격이 모두 같아야 한다 (시험으로 확인)
 */

export interface StoryProduct {
  id: string;
  title: string;
  price: number;
  /** 정가. 판매가는 신년특가다 */
  originalPrice: number;
  /** 열면 무엇이 나오는가. 실제로 들어 있는 것만 적는다 */
  line: string;
}

export const STORY_PRODUCTS = {
  gwimun: { id: 'prod-saju-gwimun', title: '귀문관살', price: 14900, originalPrice: 25000, line: '귀문관살이 무엇인지, 언제 심해지고 어떻게 다스리는지 여덟 장' },
  year: { id: 'prod-report-year2027', title: '2027 신년운세', price: 34900, originalPrice: 65000, line: '삼재와 귀인, 일·돈·인연, 열두 달과 좋은 날, 2027 원장' },
  life: { id: 'prod-saju-chongun', title: '평생 총운', price: 39900, originalPrice: 85000, line: '타고난 물음과 답, 열 해마다의 운, 일·돈·인연·몸, 사주 원장' },
} satisfies Record<string, StoryProduct>;

export const STORY_BUNDLE = { id: 'prod-saju-all', price: 44900 } as const;

/** 할인율(%). 모든 상품이 정가 대비로 같은 셈을 쓴다 */
export const discountOf = (price: number, originalPrice: number): number => Math.round((1 - price / originalPrice) * 100);

/**
 * 이 사주에 맞는 구성. 하나씩은 비싼 것부터 보여 주고 묶음은 맨 아래에 둔다. 묶음의 정가는 하나씩의 정가를 더한 값이다
 * 귀문관살이 없는 사주에는 팔지도, 합계에 넣지도 않는다
 */
export function storyOffer(hasGwimun: boolean): { items: StoryProduct[]; originalSum: number } {
  const items: StoryProduct[] = [STORY_PRODUCTS.life, STORY_PRODUCTS.year, ...(hasGwimun ? [STORY_PRODUCTS.gwimun] : [])]
    .sort((a, b) => b.price - a.price);
  return { items, originalSum: items.reduce((total, p) => total + p.originalPrice, 0) };
}
