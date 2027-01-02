/**
 * 첫 화면 이야기에서 이어지는 상품. 화면, 결제창, 서버(guest-order.ts)의 가격이 모두 같아야 한다 (시험으로 확인)
 * - 카드는 셋이다. 비싼 것부터 궁합 세트, 운명 감정서 세트(주력), 2027 신년운세
 * - 평생 총운과 내 벽의 해법서는 "한 편씩 고르기" 안에 둔다
 * - 운명 감정서는 세트에만 들어 있다. 따로 팔지 않으므로 정가를 적지 않는다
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
  wall: { id: 'prod-saju-wall', title: '내 벽의 해법서', price: 14900, originalPrice: 25000, line: '나를 막는 벽이 어디서 왔고 어떻게 넘는지, 내 벽에 맞는 여덟 장' },
  year: { id: 'prod-report-year2027', title: '2027 신년운세', price: 34900, originalPrice: 65000, line: '삼재와 귀인, 일·돈·인연, 열두 달과 좋은 날, 2027 원장' },
  life: { id: 'prod-saju-chongun', title: '평생 총운', price: 39900, originalPrice: 85000, line: '타고난 물음과 답, 열 해마다의 운, 일·돈·인연·몸, 사주 원장' },
} satisfies Record<string, StoryProduct>;

/** 세트에 든 낱개. 이야기를 읽는 차례대로 적는다 */
export const SET_ITEMS: StoryProduct[] = [STORY_PRODUCTS.wall, STORY_PRODUCTS.year, STORY_PRODUCTS.life];
const SET_ORIGINAL = SET_ITEMS.reduce((total, p) => total + p.originalPrice, 0);

/** 운명 감정서 세트. 정가는 낱개 세 편의 정가를 더한 값이고, 감정서는 셈에 넣지 않는다 */
export const STORY_BUNDLE: StoryProduct = {
  id: 'prod-saju-all', title: '운명 감정서 세트', price: 44900, originalPrice: SET_ORIGINAL,
  line: '이야기 세 편에, 내 사주를 처음부터 끝까지 적은 감정서를 함께 드립니다',
};

/** 궁합 세트. 정가는 두 사람 몫을 더한 값이고, 궁합과 감정서는 셈에 넣지 않는다 */
export const COUPLE_BUNDLE: StoryProduct = {
  id: 'prod-saju-couple', title: '궁합 세트', price: 99000, originalPrice: SET_ORIGINAL * 2,
  line: '나와 상대방의 운명 감정서 세트 두 벌, 그리고 두 사람의 궁합 열다섯 장',
};

/** 할인율(%). 모든 상품이 정가 대비로 같은 셈을 쓴다 */
export const discountOf = (price: number, originalPrice: number): number => Math.round((1 - price / originalPrice) * 100);
