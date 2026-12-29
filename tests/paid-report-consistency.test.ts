/**
 * 유료 결과가 무료 진단·기준서와 같은 말을 하는지 지키는 테스트
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';

vi.mock('../src/frontend/modules/entitlement/index.js', async importOriginal => ({
  ...(await importOriginal<typeof import('../src/frontend/modules/entitlement/index.js')>()),
  canViewTier: () => true,
}));

import { renderResultView } from '../src/frontend/components/views.js';
import { extractReportContext, buildDynamicMonthlyScores } from '../src/frontend/components/tier-templates.js';
import { buildPaMaDiagnosisPacket, pickJosa } from '../src/frontend/modules/pama-bridge/PaMaDiagnosisBridge.js';
import { fixHanjaJosa } from '../src/frontend/modules/text/josa.js';
import { SINSAL_GUIDES } from '../src/frontend/modules/pama-bridge/sinsal-guide.js';
import { SINSAL_DEFINITIONS } from '../src/modules/sinsal/sinsal-db.js';
import { findGuestReceiptOrder, recordGuestCompletedReceipt } from '../src/frontend/modules/entitlement/guest-receipt.js';
import { appState, type PartnerInfo, type ProductTierTab } from '../src/frontend/state/app-state.js';
import { UserSajuStore } from '../src/frontend/state/user-saju-store.js';

const TIERS: ProductTierTab[] = ['ENTRY', 'PAID', 'PREMIUM', 'CONFLICT_MALSAL', 'YEAR_2027', 'CHEMISTRY', 'CAREER', 'WEALTH', 'LOVE_REUNION'];
const PEOPLE = {
  sky: { userName: '스카이', solarBirthDate: '1975-11-02', birthTime: '23:40', calendarType: 'lunar', gender: 'male' },
  weak: { userName: '가온', solarBirthDate: '1992-03-15', birthTime: '08:30', calendarType: 'solar', gender: 'female' },
  nohour: { userName: '나래', solarBirthDate: '1988-07-20', birthTime: null, calendarType: 'solar', gender: 'female' },
} as const;
const PARTNER: PartnerInfo = {
  name: '하늘', gender: 'female', calendarType: 'solar', isLeapMonth: false,
  birthDate: '1978-04-09', birthTime: '10:20', isHourUnknown: false, relation: '연인',
};

function open(who: keyof typeof PEOPLE, tier: ProductTierTab, partner?: PartnerInfo): string {
  appState.clearSession();
  appState.setPartnerInfo(undefined);
  const p = PEOPLE[who];
  const [birthYear, birthMonth, birthDay] = p.solarBirthDate.split('-').map(Number);
  UserSajuStore.saveProfile({ ...p, birthYear, birthMonth, birthDay, isUnknownTime: !p.birthTime, isLeapMonth: false, partner });
  UserSajuStore.ensureAnalysisReady(tier);
  return renderResultView(appState.getState())
    .split('<div class="engine-test-compat-layer"')[0] // 화면에 보이지 않는 옛 테스트용 영역은 뺀다
    .replace(/<(style|script)[\s\S]*?<\/\1>/g, '')
    .replace(/<\/(div|p|h\d|li|tr|section|text|small|strong)>/g, m => (m === '</strong>' ? '' : '\n'))
    .replace(/<[^>]+>/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n');
}

describe('유료 결과의 말이 서로 맞는다', () => {
  for (const who of Object.keys(PEOPLE) as Array<keyof typeof PEOPLE>) {
    it(`${who}: 아홉 가지 결과에 어긋난 말이 없다`, () => {
      for (const tier of TIERS) {
        const text = open(who, tier, PARTNER);
        const dump = process.env.REVIEW_OUT;
        if (dump) fs.writeFileSync(`${dump}/${who}_${tier}.txt`, text);
        const label = `${who} ${tier}`;
        expect(text.length, label).toBeGreaterThan(1000);
        expect(text, label).not.toMatch(/undefined|NaN|\[object|\*\*/);
        // 용신은 하나만 적는다
        expect(text, label).not.toMatch(/용신[^\n]{0,12}[목화토금수]\([木火土金水]\) \/ /);
        // 달은 명리의 달 번호가 아니라 양력 기간으로 적는다
        expect(text, label).not.toMatch(/\d월 ?\([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/);
        expect(text, label).toBe(fixHanjaJosa(text));
        expect(text, label).not.toMatch(/[을은이과으]\([를는가와]\)|이\(가\)/);
      }
    });

    it(`${who}: 무료에서 말한 대표 살이 파마 해법서에도 대표로 나온다`, () => {
      const text = open(who, 'CONFLICT_MALSAL');
      const free = buildPaMaDiagnosisPacket(appState.getState().sessionState!);
      expect(extractReportContext(appState.getState()).primarySinsalName).toBe(free.primarySinsalName);
      expect(text).toContain(free.primarySinsalName);
    });

    it(`${who}: 좋은 달과 조심할 달을 어디서나 같은 양력 날짜로 말한다`, () => {
      const text = open(who, 'PAID');
      const months = buildDynamicMonthlyScores(appState.getState(), 2027);
      const free = buildPaMaDiagnosisPacket(appState.getState().sessionState!);
      const peak = months.find(m => m.isPeak)!.periodLabel.replace('양력 ', '');
      const dip = months.find(m => m.isDip)!.periodLabel.replace('양력 ', '');
      expect(text).toContain(peak);
      expect(text).toContain(dip);
      expect(JSON.stringify(free)).toContain(dip);
    });
  }

  it('스카이: 대표 살은 겁살, 용신은 불 하나', () => {
    open('sky', 'PAID');
    const ctx = extractReportContext(appState.getState());
    expect(ctx.primarySinsalName).toBe('겁살');
    expect(ctx.yongshin).toBe('화(火)');
    expect(ctx.heeshin).toBe('금(金)');
  });

  it('스카이: 5월 6일~6월 5일은 좋은 달이어도 태어난 달과의 충을 함께 적는다', () => {
    expect(open('sky', 'YEAR_2027')).toMatch(/육합 결속[^\n]*태어난 달의 해\(亥\)과는 충|육합 결속[^\n]*태어난 달의 해\(亥\)와는 충/);
  });

  it('약한 사주에는 강한 사주용 문장을 쓰지 않는다', () => {
    for (const tier of ['ENTRY', 'PAID'] as ProductTierTab[]) {
      expect(open('weak', tier)).not.toContain('이미 강한');
      expect(open('sky', tier)).toContain('이미 강한 힘을 더 밀어붙이기보다');
    }
  });

  it('살 25가지 모두 쉬운 설명이 있다', () => {
    expect(Object.keys(SINSAL_GUIDES).sort()).toEqual(Object.keys(SINSAL_DEFINITIONS).sort());
  });
});

describe('궁합은 실제 상대로만 본다', () => {
  it('상대 정보가 없으면 점수 대신 입력 안내를 보여 준다', () => {
    const text = open('sky', 'CHEMISTRY');
    expect(text).toContain('함께 볼 상대방을 알려 주세요');
    expect(text).not.toContain('100점');
  });

  it('입력한 상대는 저장되어 다시 열어도 같은 사람이다', () => {
    const first = open('sky', 'CHEMISTRY', PARTNER);
    appState.clearSession();
    appState.setPartnerInfo(undefined);
    UserSajuStore.ensureAnalysisReady('CHEMISTRY');
    expect(appState.getState().partnerInfo).toEqual(PARTNER);
    expect(first).toContain('하늘님');
  });
});

describe('비로그인 결제 영수증', () => {
  afterEach(() => vi.unstubAllGlobals());
  const order = { orderId: 'MBS-T1', productId: 'prod-paid-saju-premium', status: 'completed', category: 'report', deliveryType: 'saju_report', buyerName: '스카이' };
  function stubStorage(): Map<string, string> {
    const map = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) },
    });
    return map;
  }

  it('결제한 상품만 다시 열린다', () => {
    stubStorage();
    recordGuestCompletedReceipt(order, 'PAID');
    expect(findGuestReceiptOrder({ tier: 'PAID' })?.orderId).toBe('MBS-T1');
    expect(findGuestReceiptOrder({ orderId: 'MBS-T1' })?.orderId).toBe('MBS-T1');
    expect(findGuestReceiptOrder({ tier: 'PREMIUM' })).toBeNull();
    expect(findGuestReceiptOrder({})).toBeNull();
  });

  it('입금 전 주문은 기록하지 않고, 연락처는 남기지 않는다', () => {
    const map = stubStorage();
    recordGuestCompletedReceipt({ ...order, status: 'pending' }, 'PAID');
    expect(findGuestReceiptOrder({ tier: 'PAID' })).toBeNull();
    const withContact = { ...order, buyerPhone: '010-1234-5678', buyerEmail: 'a@b.c' };
    recordGuestCompletedReceipt(withContact, 'PAID');
    expect([...map.values()].join()).not.toMatch(/1234|a@b/);
  });
});

it('조사는 받침에 맞춘다', () => {
  expect(pickJosa('화(火)', '은', '는')).toBe('는');
  expect(pickJosa('금(金)', '은', '는')).toBe('은');
});
