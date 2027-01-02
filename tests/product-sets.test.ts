/**
 * 운명 감정서 세트와 궁합 세트
 * 여기서 실패하면 산 사람이 산 글을 못 열거나, 두 사람의 글이 뒤바뀐다는 뜻이다.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderResultView } from '../src/frontend/components/views.js';
import { generateDownloadableReportText } from '../src/frontend/components/tier-templates.js';
import { acceptGuestOrder } from '../src/frontend/modules/entitlement/guest-receipt.js';
import { isOnSale, showCardsOnSale } from '../src/frontend/modules/payment/on-sale.js';
import { readPartnerForm } from '../src/frontend/modules/partner-form/index.js';
import { supabase } from '../src/frontend/modules/supabase/supabase-client.js';
import { fixHanjaJosa } from '../src/frontend/modules/text/josa.js';
import { appState } from '../src/frontend/state/app-state.js';
import { partnerProfile, UserSajuStore } from '../src/frontend/state/user-saju-store.js';
import { FunnelCheckoutHelper } from '../src/frontend/views/pages/FunnelCheckoutHelper.js';
import { renderWallBookView } from '../src/frontend/views/WallBookView.js';
import { STANDARD_5_SINCE, STANDARD_7_SINCE, type SajuStandard } from '../src/modules/saju-core/saju-standard.js';
import { buildSajuReport } from '../src/modules/saju-report/index.js';
import { MAX_SAJU_INPUT_BYTES } from '../supabase/functions/portone-payment/guest-order.js';

const partner = { name: '하루', gender: 'female' as const, calendarType: 'solar' as const, isLeapMonth: false, birthDate: '1979-04-18', birthTime: '10:20', isHourUnknown: false, relation: '부부' };
const sky = { userName: '스카이', solarBirthDate: '1975-11-02', birthYear: 1975, birthMonth: 11, birthDay: 2, birthTime: '23:40', isUnknownTime: false, gender: 'male' as const, calendarType: 'lunar' as const, isLeapMonth: false, partner };
let no = 0;
const buy = (productId: string, paidAt = '2027-02-01T10:00:00+09:00', sajuInput: object = sky) => {
  const order = { orderId: `MBS-SETTEST${no++}`, productId, status: 'completed', deliveryType: 'saju_report', category: 'report', paidAt, buyerName: '스카이', sajuInput };
  acceptGuestOrder({ ok: true, saved: true, token: 'k', order });
  return order.orderId;
};
const open = (orderId: string, tier: string, who?: string): string => {
  UserSajuStore.restoreLastActiveAnalysis(orderId, tier, who);
  return renderResultView(appState.getState());
};
const pillarsNow = (): string => { const p = appState.getState().sessionState!.fact.four_pillars; return [p.year, p.month, p.day, p.hour!].map(x => x.stem + x.branch).join(' '); };
const tabs = (html: string): string[] => [...html.matchAll(/class="btn-bought-story"[^>]*>([^<]+)</g)].map(m => m[1]);

beforeEach(() => appState.clearSession());
afterEach(() => vi.restoreAllMocks());

describe('운명 감정서 세트', () => {
  it('네 가지가 모두 열리고, 감정서는 인쇄본과 같은 글이다', () => {
    const id = buy('prod-saju-all');
    const html = open(id, 'SAJU_REPORT');
    expect(tabs(html)).toEqual(['내 벽의 해법서', '2027 신년운세', '평생 총운', '운명 감정서']);
    const report = buildSajuReport({ name: '스카이', birthDate: '1975-12-04', birthTime: '23:40', gender: 'male', year: 2027 });
    expect(html.includes(fixHanjaJosa(report.content))).toBe(true);
    expect(generateDownloadableReportText(appState.getState())).toBe(report.text);
    for (const tier of ['YEAR_2027', 'PAID', 'WALL_BOOK']) expect(open(id, tier).length, tier).toBeGreaterThan(5000);
    expect(open(id, 'CHEMISTRY')).not.toMatch(/다섯 자리 풀이|cb-report/);
  });

  it('해법서가 생기기 전에 산 세트는 산 날 권한 그대로 열린다', () => {
    const before = new Date(Date.parse(STANDARD_5_SINCE) - 1000).toISOString();
    expect(tabs(open(buy('prod-saju-all', before), 'PAID'))).toEqual(['귀문관살', '2027 신년운세', '평생 총운', '운명 감정서']);
  });

  it('감정서는 어느 기준으로 산 글이든 빈칸 없이 만들어진다', () => {
    for (const standard of [1, 2, 3, 4, 5, 6, 7] as SajuStandard[]) {
      for (const [birthDate, birthTime] of [['1990-05-12', '09:20'], ['2001-08-30', null]] as const) {
        expect(buildSajuReport({ name: '나래', birthDate, birthTime, gender: 'female', year: 2027, standard }).text, `${standard} ${birthDate}`).not.toMatch(/undefined|NaN|\[object/);
      }
    }
  });

  it('해법서는 어떤 사주에도 여덟 장과 달력이 있다', () => {
    const titles = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const birthDate = new Date(Date.UTC(1950, 0, 1) + i * 317.3 * 864e5).toISOString().slice(0, 10);
      const id = buy('prod-saju-wall', undefined, { ...sky, userName: '나래', solarBirthDate: birthDate, birthYear: 0, calendarType: 'solar', birthTime: i % 4 ? '10:20' : null, isUnknownTime: !(i % 4) });
      const html = open(id, 'WALL_BOOK');
      expect(html, birthDate).not.toMatch(/undefined|NaN|\{[A-Z]+\}|사주 정보를 먼저/);
      expect(tabs(html)).toEqual([]);
      if (!html.includes('wb-report')) { expect(html).toContain('귀문관살'); continue; }
      expect(html.match(/id="wb-ch-\d"/g), birthDate).toHaveLength(8);
      expect(generateDownloadableReportText(appState.getState()), birthDate).toContain('2027년 벽의 달력');
      titles.add(html.match(/class="wb-letters">([^<]+)/)![1]);
    }
    expect(titles.size).toBeGreaterThan(8);
  });
});

describe('궁합 세트', () => {
  it('두 사람의 글을 저마다의 사주로 열고, 궁합은 산 사람을 앞에 둔다', () => {
    const id = buy('prod-saju-couple');
    const mine = open(id, 'PAID');
    expect(pillarsNow()).toBe('을묘 정해 갑신 병자');
    expect(tabs(mine)).toEqual(['스카이님', '하루님', '두 사람의 궁합', '내 벽의 해법서', '2027 신년운세', '평생 총운', '운명 감정서']);
    const hers = open(id, 'PAID', 'partner');
    expect(pillarsNow()).toBe('기미 무진 을묘 신사');
    expect(appState.getState()).toMatchObject({ userName: '하루', gender: 'female', calendarType: 'solar', viewPerson: 'partner' });
    expect(hers).toContain('하루님의 일생 이야기');
    expect(tabs(hers).slice(0, 3)).toEqual(['스카이님', '하루님', '두 사람의 궁합']);
    expect(hers).toMatch(/data-who="partner" aria-current="page">하루님/);
    const report = open(id, 'SAJU_REPORT', 'partner');
    expect(report).toContain('하루님의 사주 감정서');
    const both = open(id, 'CHEMISTRY', 'partner');
    expect(appState.getState()).toMatchObject({ userName: '스카이', viewPerson: 'me', partnerInfo: { name: '하루' } });
    expect(both).toContain('스카이님과 하루님의 여덟 글자를');
    expect(both.match(/class="ys-chapter"/g)).toHaveLength(15);
    expect(tabs(both)).toEqual(['스카이님', '하루님', '두 사람의 궁합']);
  });

  it('열다섯 장이 생기기 전에 산 궁합은 산 날의 글 그대로 열린다', () => {
    const before = new Date(Date.parse(STANDARD_7_SINCE) - 1000).toISOString();
    const html = open(buy('prod-saju-couple', before), 'CHEMISTRY');
    expect(html).toContain('다섯 자리 풀이');
    expect(html).not.toContain('cb-report');
    expect(generateDownloadableReportText(appState.getState())).toContain('다섯 자리 풀이');
  });

  it('어느 글이든 종이용 틀 안에 있어 PDF의 글자가 보인다', () => {
    // 이 틀이 빠지면 어두운 화면용 밝은 글자가 흰 종이에 그대로 찍힌다. 감정서만 인쇄본을 따로 연다
    const id = buy('prod-saju-couple');
    for (const who of ['me', 'partner']) {
      for (const tier of ['WALL_BOOK', 'YEAR_2027', 'PAID', 'CHEMISTRY']) expect(open(id, tier, who), `${who} ${tier}`).toMatch(/class="result-view-container [^"]*(report|result-view)/);
    }
  });

  it('궁합 세트가 아닌 주문에서는 상대방의 글을 열지 않는다', () => {
    open(buy('prod-saju-all'), 'PAID', 'partner');
    expect(appState.getState()).toMatchObject({ userName: '스카이', viewPerson: 'me' });
  });

  it('상대방의 시간을 모르면 모르는 대로 두고, 자리를 두 번 바꾸면 처음과 같다', () => {
    const unknown = partnerProfile({ ...sky, birthRegion: '서울', userTroubleText: '', updatedAt: '', partner: { ...partner, birthTime: '', isHourUnknown: true } })!;
    expect(unknown).toMatchObject({ birthTime: null, isUnknownTime: true });
    expect(partnerProfile(unknown)).toMatchObject({ userName: '스카이', solarBirthDate: '1975-11-02', birthTime: '23:40', calendarType: 'lunar' });
    expect(partnerProfile({ ...unknown, partner: undefined })).toBeNull();
  });

  it('상대방을 적어야 결제로 넘어가고, 두 사람의 정보가 서버가 받는 크기 안에 든다', async () => {
    vi.spyOn(UserSajuStore, 'hasSajuProfile').mockReturnValue(true);
    expect(await FunnelCheckoutHelper.executePayment({ productId: 'prod-saju-couple', method: 'card', buyerPhone: '010-1234-5678' })).toMatchObject({ success: false, message: expect.stringContaining('상대방') });
    expect(FunnelCheckoutHelper.renderCheckoutModal('prod-saju-couple')).toContain('input-partner-birth-date');
    expect(FunnelCheckoutHelper.renderCheckoutModal('prod-saju-all')).not.toContain('input-partner-birth-date');
    expect(JSON.stringify(sky).length * 3).toBeLessThan(MAX_SAJU_INPUT_BYTES);
  });

  it('상대방 입력칸은 없는 날짜와 시간을 받지 않는다', () => {
    const form = (values: Record<string, string>, lunar = false): ParentNode => ({
      querySelector: (q: string) => q === '[data-pcal].active' ? { dataset: { pcal: lunar ? 'lunar' : 'solar' } } : q.startsWith('#input') || q.startsWith('#select') ? { value: values[q.replace(/#(input|select)-partner-/, '')] ?? '' } : null,
    }) as unknown as ParentNode;
    const read = (date: string, time = '', lunar = false) => readPartnerForm(form({ name: '하루', 'birth-date': date, 'birth-time': time }, lunar), 'male');
    expect(read('19790418', '1020')).toMatchObject({ ok: true, partner: { name: '하루', gender: 'female', birthDate: '1979-04-18', birthTime: '10:20', isHourUnknown: false } });
    expect(read('790418')).toMatchObject({ ok: true, partner: { birthDate: '1979-04-18', isHourUnknown: true } });
    for (const [d, t, l] of [['', '', false], ['19790231', '', false], ['19791399', '', false], ['19790418', '2570', false], ['19790230', '', true]] as const) expect(read(d, t, l), `${d} ${t}`).toMatchObject({ ok: false });
  });
});

it('새 상품의 카드는 서버가 같은 값에 판다고 답한 뒤에만 보인다', async () => {
  const card = (productId: string, askPrice: string) => ({ dataset: { productId, askPrice }, hidden: true });
  const answers: Record<string, unknown> = { 'prod-saju-couple': { ok: true, price: 99000 }, 'prod-saju-wall': { ok: false, code: 'BAD_PRODUCT' } };
  const invoke = vi.fn(async (_: string, { body }: { body: { productId: string } }) => ({ data: answers[body.productId], error: null }));
  vi.spyOn(supabase, 'functions', 'get').mockReturnValue({ invoke } as never);
  const cards = [card('prod-saju-couple', '99000'), card('prod-saju-wall', '14900')];
  await showCardsOnSale({ querySelectorAll: () => cards } as unknown as ParentNode);
  expect(cards.map(c => c.hidden)).toEqual([false, true]);
  expect([isOnSale('prod-saju-couple', 99000), isOnSale('prod-saju-couple', 1000), isOnSale('prod-saju-wall', 14900)]).toEqual([true, false, false]);
});
