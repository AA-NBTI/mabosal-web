import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GUEST_PRODUCTS,
  handleGuestOrder,
  normalizePhone,
  type GuestOrderBody,
  type GuestOrderDeps,
  type GuestOrderRow,
  type PortOnePayment,
} from '../supabase/functions/portone-payment/guest-order.js';
import { FunnelCheckoutHelper } from '../src/frontend/views/pages/FunnelCheckoutHelper.js';
import { generateOrderId, PaymentService } from '../src/frontend/modules/payment/payment-service.js';
import { supabase } from '../src/frontend/modules/supabase/supabase-client.js';
import { acceptGuestOrder, findGuestReceiptOrder, hasGuestReceipt, refreshGuestOrders } from '../src/frontend/modules/entitlement/guest-receipt.js';
import { canViewTier, tiersBoughtWith } from '../src/frontend/modules/entitlement/index.js';
import { UserSajuStore } from '../src/frontend/state/user-saju-store.js';
import { renderGuestOrderNumber } from '../src/frontend/views/GuestOrderViews.js';

const PHONE = '010-1234-5678';
const PAID: PortOnePayment = {
  status: 'PAID', currency: 'KRW', amount: { total: 34900 }, paidAt: '2026-12-29T00:00:00Z',
  channel: { type: 'LIVE' }, customer: { phoneNumber: '01012345678' },
};

/** 메모리로 흉내 낸 서버 */
function server(payments: Record<string, PortOnePayment> = {}) {
  const rows = new Map<string, GuestOrderRow>();
  const transfers: string[] = [];
  const flags = { insertFails: false, portoneDown: false };
  const deps: GuestOrderDeps = {
    findOrder: async id => rows.get(id) ?? null,
    insertOrder: async row => {
      if (flags.insertFails || rows.has(row.id)) return false;
      rows.set(row.id, row);
      return true;
    },
    insertBankTransfer: async row => { transfers.push(row.id); return true; },
    countRecentPending: async phone => [...rows.values()].filter(r => r.buyer_phone === phone && r.status === 'pending').length,
    fetchPayment: async id => {
      if (flags.portoneDown) throw new Error('down');
      return payments[id] ?? null;
    },
    sign: async id => `sig-${id}`,
    now: () => '2026-12-29T00:00:00Z',
  };
  return { rows, transfers, flags, call: (body: GuestOrderBody) => handleGuestOrder(body, deps) };
}

const ID = 'MBS-TEST000001';
const confirm = (extra: Partial<GuestOrderBody> = {}): GuestOrderBody => ({
  action: 'guest_confirm', orderId: ID, phone: PHONE, productId: 'prod-paid-saju-premium', buyerName: '스카이',
  sajuInput: { solarBirthDate: '1975-11-02' }, ...extra,
});

describe('서버: 비회원 카드 결제', () => {
  it('결제사가 확인한 결제만 저장하고 연락처는 돌려주지 않는다', async () => {
    const s = server({ [ID]: PAID });
    const res = await s.call(confirm());
    expect(res).toMatchObject({ ok: true, saved: true, token: `sig-${ID}`, order: { status: 'completed', reportTier: 'PAID', amount: 34900 } });
    expect(JSON.stringify(res)).not.toMatch(/12345678|1234-5678|@/);
    expect(s.rows.get(ID)).toMatchObject({ user_id: null, buyer_phone: '01012345678', payment_key: ID, status: 'completed' });
  });

  it.each([
    ['결제 기록이 없음', undefined],
    ['결제 대기', { ...PAID, status: 'READY' }],
    ['취소된 결제', { ...PAID, status: 'CANCELLED' }],
  ])('%s: 저장하지 않는다', async (_label, payment) => {
    const s = server(payment ? { [ID]: payment } : {});
    expect(await s.call(confirm())).toMatchObject({ ok: false, code: 'NOT_PAID' });
    expect(s.rows.size).toBe(0);
  });

  it('싼 금액을 내고 비싼 상품을 요청해도 열리지 않는다', async () => {
    const cheap = server({ [ID]: { ...PAID, amount: { total: 1000 } } });
    expect(await cheap.call(confirm())).toMatchObject({ ok: false, code: 'AMOUNT_MISMATCH' });
    expect(cheap.rows.get(ID)?.status).toBe('pending');
    // 다시 요청해도 대기 상태 그대로다
    expect(await cheap.call(confirm())).toMatchObject({ ok: true, order: { status: 'pending' } });

    const swapped = server({ [ID]: PAID });
    expect(await swapped.call(confirm({ productId: 'prod-saju-conflict' }))).toMatchObject({ order: { reportTier: 'PAID' } });

    const otherCurrency = server({ [ID]: { ...PAID, currency: 'JPY' } });
    expect(await otherCurrency.call(confirm())).toMatchObject({ ok: false, code: 'AMOUNT_MISMATCH' });
  });

  it('시험용 결제는 거절하고, 결제사와 연결이 안 되면 미결제로 단정하지 않는다', async () => {
    expect(await server({ [ID]: { ...PAID, channel: { type: 'TEST' } } }).call(confirm())).toMatchObject({ ok: false, code: 'TEST_PAYMENT' });
    const s = server({ [ID]: PAID });
    s.flags.portoneDown = true;
    await expect(s.call(confirm())).rejects.toThrow();
  });

  it('저장에 실패해도 돈을 낸 고객은 보고, 다음 요청에서 저장된다', async () => {
    const s = server({ [ID]: PAID });
    s.flags.insertFails = true;
    expect(await s.call(confirm())).toMatchObject({ ok: true, saved: false });
    s.flags.insertFails = false;
    expect(await s.call(confirm())).toMatchObject({ ok: true, saved: true });
  });
});

describe('서버: 주문 다시 찾기', () => {
  const lookup = (extra: Partial<GuestOrderBody>): GuestOrderBody => ({ action: 'guest_lookup', orderId: ID, ...extra });

  it('열쇠나 전화번호가 맞아야 돌려준다', async () => {
    const s = server({ [ID]: PAID });
    await s.call(confirm());
    expect(await s.call(lookup({ phone: '01012345678' }))).toMatchObject({ ok: true });
    expect(await s.call(lookup({ token: `sig-${ID}` }))).toMatchObject({ ok: true });
    for (const wrong of [{}, { phone: '010-9999-9999' }, { token: 'sig-x' }, { token: '' }]) {
      expect(await s.call(lookup(wrong))).toMatchObject({ ok: false, code: 'NOT_FOUND' });
    }
    // 이미 저장된 주문은 결제 확인 요청으로도 열쇠를 얻을 수 없다
    expect(await s.call(confirm({ phone: undefined }))).toMatchObject({ ok: false, code: 'NOT_FOUND' });
  });

  it('회원 주문은 전화번호가 맞아도 돌려주지 않는다', async () => {
    const s = server({ [ID]: PAID });
    await s.call(confirm());
    s.rows.set(ID, { ...s.rows.get(ID)!, user_id: 'member' });
    expect(await s.call(lookup({ phone: PHONE }))).toMatchObject({ ok: false, code: 'NOT_FOUND' });
  });

  it('결제 뒤 창이 닫혀 저장되지 않은 주문도 전화번호가 맞으면 찾는다', async () => {
    const s = server({ [ID]: PAID });
    expect(await s.call(lookup({ phone: '010-9999-9999' }))).toMatchObject({ ok: false, code: 'NOT_FOUND' });
    expect(await s.call(lookup({ phone: PHONE }))).toMatchObject({ ok: true, order: { status: 'completed' } });
  });

  it('임시 번호로는 찾을 수 없다', () => {
    expect(normalizePhone('010-0000-0000')).toBe('');
    expect(normalizePhone('+82 10-1234-5678')).toBe('01012345678');
    expect(normalizePhone('02-123-4567')).toBe('');
  });
});

describe('서버: 비회원 무통장 입금', () => {
  const bank = (extra: Partial<GuestOrderBody> = {}): GuestOrderBody => ({ ...confirm(), action: 'guest_bank_order', ...extra });

  it('서버 가격으로 입금 대기 주문과 입금 신청을 남긴다', async () => {
    const s = server();
    expect(await s.call(bank())).toMatchObject({ ok: true, order: { status: 'pending', amount: 34900, paymentMethod: 'bank_transfer' } });
    expect(s.transfers).toEqual([ID]);
  });

  it('모르는 상품, 잘못된 번호, 지나친 반복 신청은 받지 않는다', async () => {
    const s = server();
    expect(await s.call(bank({ productId: 'prod-paid-saju-vip' }))).toMatchObject({ code: 'BAD_PRODUCT' });
    expect(await s.call(bank({ productId: 'constructor' }))).toMatchObject({ code: 'BAD_PRODUCT' });
    expect(await s.call(bank({ phone: '1234' }))).toMatchObject({ code: 'BAD_PHONE' });
    expect(await s.call(bank({ orderId: "x' or 1=1" }))).toMatchObject({ code: 'BAD_ORDER_ID' });
    for (let i = 0; i < 5; i++) await s.call(bank({ orderId: `MBS-REPEAT00${i}` }));
    expect(await s.call(bank())).toMatchObject({ code: 'TOO_MANY' });
  });
});

it('서버의 상품과 가격은 화면의 판매가와 같다', () => {
  for (const [id, product] of Object.entries(GUEST_PRODUCTS)) {
    expect(FunnelCheckoutHelper.resolveProduct(id)).toMatchObject({ id, ...product });
  }
});

describe('서버: 값이 같은 상품 가리기', () => {
  const paid = (total: number, customData?: unknown) => server({ [ID]: { ...PAID, amount: { total }, customData } });
  const tierOf = async (s: ReturnType<typeof server>, extra: Partial<GuestOrderBody>) => (await s.call(confirm(extra))).order as Record<string, unknown>;

  it('같은 값의 새 상품은 결제 기록이나 요청대로 열고, 예전 구매는 예전 상품으로 연다', async () => {
    expect(await tierOf(paid(34900), { productId: 'prod-report-year2027' })).toMatchObject({ productId: 'prod-report-year2027', reportTier: 'YEAR_2027' });
    expect(await tierOf(paid(44900), { productId: 'prod-saju-all' })).toMatchObject({ productId: 'prod-saju-all' });
    expect(await tierOf(paid(14900), { productId: 'prod-saju-wall' })).toMatchObject({ productId: 'prod-saju-wall', reportTier: 'WALL_BOOK' });
    expect(await tierOf(paid(99000), { productId: 'prod-saju-couple' })).toMatchObject({ productId: 'prod-saju-couple', reportTier: 'CHEMISTRY' });
    expect(await tierOf(paid(44900), { productId: undefined })).toMatchObject({ productId: 'prod-saju-conflict' });
    // 창이 닫혀 상품을 모른 채 주문번호로 찾을 때
    const found = await paid(44900, '{"productId":"prod-saju-all"}').call({ action: 'guest_lookup', orderId: ID, phone: PHONE });
    expect(found).toMatchObject({ ok: true, order: { productId: 'prod-saju-all' } });
  });

  it('싼 값을 내고 묶음을 달라고 해도 낸 만큼만 열린다', async () => {
    expect(await tierOf(paid(14900, { productId: 'prod-saju-all' }), { productId: 'prod-saju-all' })).toMatchObject({ productId: 'prod-saju-gwimun', reportTier: 'GWIMUN' });
    expect(await tierOf(paid(14900, 'not json'), {})).toMatchObject({ reportTier: 'GWIMUN' });
  });

  it('파는 상품의 가격만 알려 준다', async () => {
    expect(await server().call({ action: 'guest_quote', productId: 'prod-saju-all' })).toEqual({ ok: true, price: 44900 });
    expect(await server().call({ action: 'guest_quote', productId: 'constructor' })).toMatchObject({ ok: false });
  });
});

describe('화면: 서버가 확인한 주문만 연다', () => {
  let store: Map<string, string>;
  beforeEach(() => {
    store = new Map();
    const localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    vi.stubGlobal('window', { localStorage });
    vi.stubGlobal('localStorage', localStorage);
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  // supabase.functions는 부를 때마다 새로 만들어지므로 통째로 바꿔 끼운다
  const respond = (result: { data: unknown; error: unknown }) => {
    const invoke = vi.fn().mockResolvedValue(result);
    vi.spyOn(supabase, 'functions', 'get').mockReturnValue({ invoke } as never);
    return invoke;
  };
  const reply = (data: unknown) => respond({ data, error: null });
  const okReply = (orderId: string, status = 'completed') => ({
    ok: true, saved: true, token: 'key', order: { orderId, productId: 'prod-paid-saju-premium', reportTier: 'PAID', status, sajuInput: { solarBirthDate: '1975-11-02' } },
  });

  it('세트를 사면 네 결과가 열리고, 낱개를 사면 그것만 열린다', () => {
    const order = (productId: string, reportTier: string) => ({ orderId: `MBS-${reportTier.replace('_', '')}01`, productId, reportTier, status: 'completed' });
    acceptGuestOrder({ ok: true, saved: true, token: 'k', order: order('prod-saju-gwimun', 'GWIMUN') });
    expect(['GWIMUN', 'YEAR_2027', 'CONFLICT_MALSAL'].map(canViewTier)).toEqual([true, false, false]);
    expect(tiersBoughtWith('GWIMUN')).toEqual([]);
    const all = order('prod-saju-all', 'YEAR_2027');
    acceptGuestOrder({ ok: true, saved: true, token: 'k', order: all });
    expect(['YEAR_2027', 'PAID', 'GWIMUN', 'CONFLICT_MALSAL', 'PREMIUM'].map(canViewTier)).toEqual([true, true, true, false, false]);
    expect(hasGuestReceipt({ tier: 'PAID' })).toBe(true); // 새로고침 뒤에도 서버에 다시 물을 수 있다
    expect(tiersBoughtWith('PAID')).toEqual(['YEAR_2027', 'PAID', 'WALL_BOOK', 'SAJU_REPORT', 'GWIMUN']);
    expect(['WALL_BOOK', 'SAJU_REPORT', 'CHEMISTRY'].map(canViewTier)).toEqual([true, true, false]);
    acceptGuestOrder({ ok: true, saved: true, token: 'k', order: { ...all, status: 'refunded' } });
    expect(canViewTier('PAID')).toBe(false);
  });

  it('서버가 아직 팔지 않는 상품은 결제창을 열지 않는다', async () => {
    vi.spyOn(UserSajuStore, 'hasSajuProfile').mockReturnValue(true);
    const pay = vi.spyOn(PaymentService, 'checkout');
    for (const answer of [{ ok: false, error: 'Unauthorized' }, { ok: true, price: 1000 }]) {
      reply(answer);
      expect(await FunnelCheckoutHelper.executePayment({ productId: 'prod-saju-all', method: 'card', buyerPhone: PHONE })).toMatchObject({ success: false });
    }
    expect(pay).not.toHaveBeenCalled();
  });

  it('브라우저 기록만 꾸며서는 열리지 않는다', async () => {
    const fake = { orderId: 'MBS-FAKE0001', tier: 'PREMIUM', grantedAt: '', order: { productId: 'prod-paid-saju-vip', status: 'completed' } };
    store.set('mabosal_guest_paid_receipts_v1', JSON.stringify([fake]));
    expect(canViewTier('PREMIUM')).toBe(false);
    reply({ ok: false, code: 'NOT_PAID', error: '' });
    expect(await refreshGuestOrders({ tier: 'PREMIUM' })).toBe('idle');
    expect(canViewTier('PREMIUM')).toBe(false);
  });

  it('확인된 주문은 열리고, 환불되면 닫히며, 생년월일은 브라우저 기록에 남기지 않는다', async () => {
    const invoke = reply(okReply('MBS-OK000001'));
    acceptGuestOrder({ ok: true, saved: true, token: 'key', order: okReply('MBS-OK000001').order });
    expect(canViewTier('PAID')).toBe(true);
    expect(canViewTier('CONFLICT_MALSAL')).toBe(false);
    expect(renderGuestOrderNumber('PAID')).toContain('MBS-OK000001');
    expect([...store.values()].join()).not.toContain('1975');

    expect(await refreshGuestOrders({ tier: 'PAID' })).toBe('idle');
    expect(invoke).toHaveBeenLastCalledWith('portone-payment', { body: { action: 'guest_lookup', orderId: 'MBS-OK000001', token: 'key' } });

    reply(okReply('MBS-OK000001', 'refunded'));
    expect(await refreshGuestOrders({ tier: 'PAID' })).toBe('refunded');
    expect(canViewTier('PAID')).toBe(false);
    expect(findGuestReceiptOrder({ tier: 'PAID' })).toBeNull();
  });

  it('입금 전에는 대기로 알리고, 연결이 안 되면 기록을 지우지 않는다', async () => {
    acceptGuestOrder({ ok: true, saved: true, token: 'key', order: okReply('MBS-BANK0001', 'pending').order });
    expect(canViewTier('PAID')).toBe(false);
    reply(okReply('MBS-BANK0001', 'pending'));
    expect(await refreshGuestOrders({ tier: 'PAID' })).toBe('pending');
    respond({ data: null, error: new Error('x') });
    expect(await refreshGuestOrders({ tier: 'PAID' })).toBe('unreachable');
    expect(hasGuestReceipt({ tier: 'PAID' })).toBe(true);
  });

  it('휴대폰에서 결제를 취소하고 돌아오면 완료로 보지 않는다', async () => {
    const invoke = reply(okReply('MBS-CANCEL01'));
    const draft = { orderId: 'MBS-CANCEL01', productId: 'prod-paid-saju-premium', amount: 34900, orderName: '', buyerName: '', buyerPhone: PHONE, buyerEmail: '', createdAt: new Date().toISOString(), guest: true };
    store.set('mabosal_payment_drafts_v2', JSON.stringify({ [draft.orderId]: draft }));
    const back = new URLSearchParams('payment=success&orderId=MBS-CANCEL01&code=FAILURE_TYPE_PG&message=취소');
    expect(await PaymentService.handleReturn(back)).toMatchObject({ kind: 'error' });
    expect(invoke).not.toHaveBeenCalled();
    expect(PaymentService.hasGuestDrafts()).toBe(false);
  });

  it('결제 뒤 창이 닫힌 주문은 다음 방문 때 이어서 확인한다', async () => {
    const draft = { orderId: 'MBS-RESUME01', productId: 'prod-paid-saju-premium', amount: 34900, orderName: '', buyerName: '', buyerPhone: PHONE, buyerEmail: '', createdAt: new Date().toISOString(), guest: true };
    store.set('mabosal_payment_drafts_v2', JSON.stringify({ [draft.orderId]: draft }));
    reply({ ok: false, code: 'NOT_PAID', error: '' });
    await PaymentService.resumeGuestDrafts();
    expect(PaymentService.hasGuestDrafts()).toBe(true); // 다른 창에서 결제 중일 수 있다
    reply(okReply('MBS-RESUME01'));
    await PaymentService.resumeGuestDrafts();
    expect(PaymentService.hasGuestDrafts()).toBe(false);
    expect(findGuestReceiptOrder({ orderId: 'MBS-RESUME01' })).not.toBeNull();
  });

  it('주문번호는 겹치지 않고 서버가 받는 형식이다', () => {
    const ids = Array.from({ length: 500 }, generateOrderId);
    expect(new Set(ids).size).toBe(500);
    for (const id of ids) expect(id).toMatch(/^MBS-[A-Z0-9]{16}$/);
  });
});
