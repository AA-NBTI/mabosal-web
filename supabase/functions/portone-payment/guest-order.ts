/**
 * 비회원 주문 처리 (서버 전용)
 *
 * - guest_confirm    : 결제사에 직접 물어 결제 여부와 금액을 확인한 뒤 주문을 저장한다
 * - guest_bank_order : 무통장 입금 신청을 '입금 대기'로 저장한다
 * - guest_lookup     : 저장된 주문을 다시 찾는다
 * - guest_quote      : 이 상품을 파는지, 얼마인지 답한다 (결제창을 열기 전에 묻는다)
 *
 * 이미 저장된 주문은 열람 열쇠(token)나 결제할 때 적은 전화번호가 맞아야 돌려준다.
 * Deno·DB에 직접 기대지 않도록 필요한 기능은 deps로 받는다 (테스트에서 그대로 실행하기 위해서다).
 */

export type GuestAction = 'guest_confirm' | 'guest_bank_order' | 'guest_lookup' | 'guest_quote';

export interface GuestOrderBody {
  action: GuestAction;
  orderId?: unknown;
  token?: unknown;
  phone?: unknown;
  productId?: unknown;
  buyerName?: unknown;
  sajuInput?: unknown;
}

export interface GuestOrderRow {
  id: string;
  user_id: string | null;
  product_id: string;
  product_title: string;
  category: string;
  amount: number;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  payment_method: string;
  payment_key: string | null;
  status: string;
  delivery_type: string;
  report_tier: string | null;
  saju_input: Record<string, unknown> | null;
  paid_at: string | null;
}

export interface PortOnePayment {
  status?: string;
  currency?: string;
  amount?: { total?: number };
  paidAt?: string;
  channel?: { type?: string };
  /** 결제할 때 함께 보낸 상품 번호. JSON 글자로 돌아온다 */
  customData?: unknown;
  method?: { provider?: string };
  customer?: { phoneNumber?: string; email?: string };
}

export interface GuestOrderDeps {
  findOrder(orderId: string): Promise<GuestOrderRow | null>;
  /** 저장에 성공하면 true. 같은 주문번호가 이미 있으면 덮어쓰지 않는다 */
  insertOrder(row: GuestOrderRow): Promise<boolean>;
  insertBankTransfer(row: GuestOrderRow): Promise<boolean>;
  countRecentPending(phone: string): Promise<number>;
  /** 결제사에 결제 건이 없으면 null, 통신이 안 되면 예외 */
  fetchPayment(paymentId: string): Promise<PortOnePayment | null>;
  sign(orderId: string): Promise<string>;
  now(): string;
}

/** 비회원이 살 수 있는 상품. 화면의 판매가와 같아야 하며 테스트로 확인한다 */
export const GUEST_PRODUCTS: Record<string, { title: string; price: number; tier: string }> = {
  'prod-paid-saju-premium': { title: '마보살 운명 설계서', price: 34900, tier: 'PAID' },
  'prod-saju-conflict': { title: '마보살 파마(破魔) 완전 해법서', price: 44900, tier: 'CONFLICT_MALSAL' },
  // 첫 화면 이야기에서 파는 상품. 값이 같으면 앞에 있는 것이 예전 상품이다
  'prod-report-year2027': { title: '2027 신년운세', price: 34900, tier: 'YEAR_2027' },
  'prod-saju-chongun': { title: '평생 총운', price: 39900, tier: 'PAID' },
  'prod-saju-gwimun': { title: '귀문관살', price: 14900, tier: 'GWIMUN' },
  'prod-saju-wall': { title: '내 벽의 해법서', price: 14900, tier: 'WALL_BOOK' },
  'prod-saju-all': { title: '운명 감정서 세트', price: 44900, tier: 'YEAR_2027' },
  'prod-saju-couple': { title: '궁합 세트', price: 99000, tier: 'CHEMISTRY' },
};

const GUEST_ACTIONS: readonly string[] = ['guest_confirm', 'guest_bank_order', 'guest_lookup', 'guest_quote'];
const ORDER_ID_PATTERN = /^(MBS|ORD)-[A-Z0-9-]{6,40}$/;
export const MAX_SAJU_INPUT_BYTES = 6000;
const MAX_PENDING_PER_PHONE = 5;

export function isGuestAction(action: unknown): action is GuestAction {
  return typeof action === 'string' && GUEST_ACTIONS.includes(action);
}

/** 숫자만 남긴 휴대폰 번호. 형식이 아니거나 임시 번호(010-0000-0000)면 빈 값 */
export function normalizePhone(value: unknown): string {
  const digits = String(value ?? '').replace(/^\+82\s?-?0?/, '0').replace(/\D/g, '');
  return /^01\d{8,9}$/.test(digits) && !/^0100+$/.test(digits) ? digits : '';
}

function cleanSajuInput(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return JSON.stringify(value).length <= MAX_SAJU_INPUT_BYTES ? (value as Record<string, unknown>) : null;
}

/** 글자를 끝까지 비교해, 걸린 시간으로 열쇠를 짐작할 수 없게 한다 */
function sameText(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function resolveMethod(payment: PortOnePayment): string {
  const provider = String(payment.method?.provider || '').toUpperCase();
  if (provider.includes('KAKAO')) return 'kakaopay';
  if (provider.includes('TOSS')) return 'tosspay';
  return 'portone_card';
}

/** 결제할 때 함께 보낸 상품 번호 */
function productInPayment(payment: PortOnePayment): string {
  try {
    const data = typeof payment.customData === 'string' ? JSON.parse(payment.customData) : payment.customData;
    return String((data as { productId?: unknown } | null)?.productId ?? '');
  } catch {
    return '';
  }
}

/** 고객에게 돌려주는 주문. 전화번호와 이메일은 넣지 않는다 */
function toPublicOrder(row: GuestOrderRow): Record<string, unknown> {
  return {
    orderId: row.id,
    productId: row.product_id,
    productTitle: row.product_title,
    category: row.category,
    amount: row.amount,
    buyerName: row.buyer_name,
    paymentMethod: row.payment_method,
    status: row.status,
    deliveryType: row.delivery_type,
    reportTier: row.report_tier || GUEST_PRODUCTS[row.product_id]?.tier || null,
    sajuInput: row.saju_input,
    paidAt: row.paid_at,
  };
}

const fail = (code: string, error: string): Record<string, unknown> => ({ ok: false, code, error });
const NOT_FOUND = () => fail('NOT_FOUND', '주문번호와 전화번호가 맞는 주문을 찾지 못했습니다.');

export async function handleGuestOrder(body: GuestOrderBody, deps: GuestOrderDeps): Promise<Record<string, unknown>> {
  if (body.action === 'guest_quote') {
    const id = String(body.productId ?? '');
    return Object.hasOwn(GUEST_PRODUCTS, id) ? { ok: true, price: GUEST_PRODUCTS[id].price } : fail('BAD_PRODUCT', '비회원으로 살 수 없는 상품입니다.');
  }
  const orderId = String(body.orderId ?? '').trim().toUpperCase();
  if (!ORDER_ID_PATTERN.test(orderId)) return fail('BAD_ORDER_ID', '주문번호 형식이 올바르지 않습니다.');

  const phone = normalizePhone(body.phone);
  const token = await deps.sign(orderId);

  const openSaved = (row: GuestOrderRow): Record<string, unknown> => {
    // 회원 주문은 로그인해서 봐야 한다
    if (row.user_id) return NOT_FOUND();
    const tokenOk = typeof body.token === 'string' && sameText(token, body.token);
    const phoneOk = phone !== '' && phone === normalizePhone(row.buyer_phone);
    return tokenOk || phoneOk ? { ok: true, saved: true, token, order: toPublicOrder(row) } : NOT_FOUND();
  };

  const saved = await deps.findOrder(orderId);
  if (saved) return openSaved(saved);

  const baseRow = (productId: string): GuestOrderRow => ({
    id: orderId,
    user_id: null,
    product_id: productId,
    product_title: GUEST_PRODUCTS[productId].title,
    category: 'report',
    amount: GUEST_PRODUCTS[productId].price,
    buyer_name: String(body.buyerName ?? '').trim().slice(0, 40) || '구매자',
    buyer_email: 'guest@mabosal.com',
    buyer_phone: phone,
    payment_method: 'portone_card',
    payment_key: null,
    status: 'pending',
    delivery_type: 'saju_report',
    report_tier: GUEST_PRODUCTS[productId].tier,
    saju_input: cleanSajuInput(body.sajuInput),
    paid_at: null,
  });

  if (body.action === 'guest_bank_order') {
    const productId = String(body.productId ?? '');
    if (!Object.hasOwn(GUEST_PRODUCTS, productId)) return fail('BAD_PRODUCT', '비회원으로 살 수 없는 상품입니다.');
    if (!phone) return fail('BAD_PHONE', '휴대폰 번호를 확인해 주세요.');
    if ((await deps.countRecentPending(phone)) >= MAX_PENDING_PER_PHONE) {
      return fail('TOO_MANY', '입금 대기 중인 신청이 많습니다. 먼저 신청하신 주문을 확인해 주세요.');
    }
    const row: GuestOrderRow = { ...baseRow(productId), payment_method: 'bank_transfer' };
    if (!(await deps.insertOrder(row))) return fail('SAVE_FAILED', '신청을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    await deps.insertBankTransfer(row);
    return { ok: true, saved: true, token, order: toPublicOrder(row) };
  }

  // 저장된 주문이 없으면 결제사에 직접 확인한다 (결제 직후이거나, 결제 뒤 창이 닫힌 경우)
  const payment = await deps.fetchPayment(orderId);
  if (!payment || payment.status !== 'PAID') {
    return body.action === 'guest_lookup' ? NOT_FOUND() : fail('NOT_PAID', '결제가 완료되지 않았습니다.');
  }
  const payerPhone = normalizePhone(payment.customer?.phoneNumber);
  if (body.action === 'guest_lookup' && (!phone || phone !== payerPhone)) return NOT_FOUND();
  if (payment.channel?.type === 'TEST') return fail('TEST_PAYMENT', '시험용 결제로는 결과를 열 수 없습니다.');

  // 무엇을 샀는지는 고객이 보낸 값이 아니라 실제로 낸 금액으로 정한다
  const total = Number(payment.amount?.total ?? 0);
  const requested = String(body.productId ?? '');
  const affordable = payment.currency === 'KRW' ? Object.keys(GUEST_PRODUCTS).filter(id => GUEST_PRODUCTS[id].price === total) : [];
  // 값이 같은 상품이 여럿이면 결제 기록, 고객의 요청 차례로 가린다. 낸 금액을 벗어나는 상품은 고를 수 없다
  const paidProduct = affordable.find(id => id === productInPayment(payment)) ?? affordable.find(id => id === requested) ?? affordable[0];
  const fallback = Object.hasOwn(GUEST_PRODUCTS, requested) ? requested : Object.keys(GUEST_PRODUCTS)[0];
  const row: GuestOrderRow = {
    ...baseRow(paidProduct ?? fallback),
    amount: total,
    buyer_phone: payerPhone || phone,
    buyer_email: payment.customer?.email || 'guest@mabosal.com',
    payment_method: resolveMethod(payment),
    payment_key: orderId,
    // 금액이 판매가와 다르면 열지 않고, 관리자가 볼 수 있게 대기 상태로만 남긴다
    status: paidProduct ? 'completed' : 'pending',
    paid_at: payment.paidAt || deps.now(),
  };

  const inserted = await deps.insertOrder(row);
  if (!inserted) {
    // 같은 결제를 두 번 확인한 경우에는 먼저 저장된 주문을 따른다
    const raced = await deps.findOrder(orderId);
    if (raced) return openSaved(raced);
  }
  if (!paidProduct) return fail('AMOUNT_MISMATCH', '결제 금액이 상품 가격과 달라 확인이 필요합니다. 고객센터로 연락해 주세요.');
  // 돈을 낸 고객은 저장이 늦어도 볼 수 있게 하고, 화면이 나중에 다시 저장을 요청한다
  return { ok: true, saved: inserted, token, order: toPublicOrder(row) };
}
