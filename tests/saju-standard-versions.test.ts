/**
 * 풀이 기준의 번호 잠금 (docs/saju-standard.md)
 * 여기서 실패하면 이미 산 글이 달라지거나, 기준서와 다른 용신이 나간다는 뜻이다.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import type { EarthlyBranch, FourPillars, HeavenlyStem } from '../src/core/types.js';
import { acceptGuestOrder } from '../src/frontend/modules/entitlement/guest-receipt.js';
import { createDestinySnapshot, standardOfSnapshot } from '../src/frontend/modules/report-snapshot/report-snapshot-store.js';
import { appState } from '../src/frontend/state/app-state.js';
import { UserSajuStore } from '../src/frontend/state/user-saju-store.js';
import { CURRENT_SAJU_STANDARD, STANDARD_2_SINCE, STANDARD_3_SINCE, STANDARD_4_SINCE, STANDARD_5_SINCE, STANDARD_6_SINCE, STANDARD_7_SINCE, standardOfPurchase } from '../src/modules/saju-core/saju-standard.js';
import { seasonElements } from '../src/modules/saju-core/season-table.js';
import { resolveYongshinFromFact, resolveYongshinFromPillars } from '../src/modules/saju-core/yongshin-resolver.js';

const SINCE = Date.parse(STANDARD_2_SINCE);
const BEFORE = new Date(SINCE - 1000).toISOString();
const AFTER = new Date(SINCE).toISOString();
const BEFORE_3 = new Date(Date.parse(STANDARD_3_SINCE) - 1000).toISOString();
const AFTER_3 = new Date(Date.parse(STANDARD_3_SINCE)).toISOString();
const BEFORE_4 = new Date(Date.parse(STANDARD_4_SINCE) - 1000).toISOString();
const AFTER_4 = new Date(Date.parse(STANDARD_4_SINCE)).toISOString();
const BEFORE_5 = new Date(Date.parse(STANDARD_5_SINCE) - 1000).toISOString();
const AFTER_5 = new Date(Date.parse(STANDARD_5_SINCE)).toISOString();
const BEFORE_6 = new Date(Date.parse(STANDARD_6_SINCE) - 1000).toISOString();
const AFTER_6 = new Date(Date.parse(STANDARD_6_SINCE)).toISOString();
const BEFORE_7 = new Date(Date.parse(STANDARD_7_SINCE) - 1000).toISOString();
const AFTER_7 = new Date(Date.parse(STANDARD_7_SINCE)).toISOString();
/** 1990-05-12 09:20 정축일주. 첫째 기준은 흙, 둘째 기준은 쇠 */
const sajuInput = { userName: '손님', solarBirthDate: '1990-05-12', birthTime: '09:20', gender: 'male' as const, calendarType: 'solar' as const };
const order = (paidAt?: string) => ({ orderId: 'T-1', productId: 'prod-saju-all', reportTier: 'YEAR_2027', status: 'completed', deliveryType: 'saju_report', category: 'report', sajuInput, paidAt });
const opened = () => {
  const fact = appState.getState().sessionState!.fact;
  return [fact.saju_standard, resolveYongshinFromFact(fact).yongshin];
};
const pillars = (text: string): FourPillars => {
  const [year, month, day, hour] = text.split(' ').map(x => ({ stem: x[0] as HeavenlyStem, branch: x[1] as EarthlyBranch, name: x }));
  return { year, month, day, hour: hour ?? null } as FourPillars;
};

describe('산 글은 산 날의 기준으로 연다', () => {
  beforeEach(() => appState.clearSession());

  it('결제한 때로 기준을 가르고, 알 수 없으면 글을 바꾸지 않는다', () => {
    expect([BEFORE, AFTER, BEFORE_3, AFTER_3, BEFORE_4, AFTER_4, BEFORE_5, AFTER_5, BEFORE_6, AFTER_6, BEFORE_7, AFTER_7, '', undefined, null, '모름'].map(standardOfPurchase)).toEqual([1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 1, 1, 1, 1]);
    // 데이터베이스가 주는 모양으로 적혀 있어도 같다
    expect(standardOfPurchase(BEFORE.replace('T', ' ').replace('Z', '+00:00'))).toBe(1);
    expect(standardOfPurchase(AFTER.replace('T', ' ').replace('Z', '+00:00'))).toBe(2);
  });

  it('주문은 산 날의 기준으로 열린다', () => {
    UserSajuStore.ensureAnalysisReadyFromOrder(order(BEFORE), true);
    expect(opened()).toEqual([1, '토']);
    UserSajuStore.ensureAnalysisReadyFromOrder(order(AFTER), true);
    expect(opened()).toEqual([2, '금']);
    UserSajuStore.ensureAnalysisReadyFromOrder(order(AFTER_3), true);
    expect(opened()).toEqual([3, '금']);
    UserSajuStore.ensureAnalysisReadyFromOrder(order(AFTER_4), true);
    expect(opened()).toEqual([4, '금']);
    UserSajuStore.ensureAnalysisReadyFromOrder(order(AFTER_5), true);
    expect(opened()).toEqual([5, '금']);
    UserSajuStore.ensureAnalysisReadyFromOrder(order(AFTER_6), true);
    expect(opened()).toEqual([6, '금']);
    UserSajuStore.ensureAnalysisReadyFromOrder(order(AFTER_7), true);
    expect(opened()).toEqual([7, '금']);
  });

  it('주문번호 없이 상품으로 열어도 산 날의 기준을 찾고, 무료는 지금 기준이다', () => {
    expect(UserSajuStore.standardForTier('YEAR_2027')).toBe(CURRENT_SAJU_STANDARD);
    acceptGuestOrder({ ok: true, token: 't', saved: true, order: order(BEFORE) });
    expect(UserSajuStore.standardForTier('YEAR_2027')).toBe(1);
    expect(UserSajuStore.standardForTier('FREE')).toBe(CURRENT_SAJU_STANDARD);
  });

  it('공유 링크는 만들 때의 기준을 적고, 적힌 것이 없으면 첫째 기준이다', () => {
    const input = { userName: '손님', gender: 'male' as const, calendarType: 'solar' as const, isLeapMonth: false, birthDate: '1990-05-12', birthTime: '09:20', personaId: 'mabosal_2027' as const, tier: 'YEAR_2027' as const };
    expect(standardOfSnapshot({})).toBe(1);
    expect(standardOfSnapshot(createDestinySnapshot(input))).toBe(CURRENT_SAJU_STANDARD);
    expect(standardOfSnapshot(createDestinySnapshot({ ...input, generationMeta: { sajuStandard: 1 } }))).toBe(1);
  });
});

describe('둘째 기준의 용신', () => {
  it('계절표 120칸이 기준서와 같다', () => {
    const months: EarthlyBranch[] = ['인', '묘', '진', '사', '오', '미', '신', '유', '술', '해', '자', '축'];
    const table = (['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'] as HeavenlyStem[])
      .map(stem => `${stem} ${months.map(m => seasonElements(stem, m).join('')).join(' ')}`);
    expect(table).toEqual([
      '갑 화수 금토 금수 수화 수화 화금 화금 화금 화수 금화 화금 금화',
      '을 화수 화수 수화 수화 수화 수화 화수 화수 수금 화토 화 화',
      '병 수금 수금 수목 수금 수금 수금 수토 수 목수 목토 수토 수목',
      '정 금목 금목 목금 목금 수금 목수 목금 목금 목금 목금 목금 목금',
      '무 화목 화목 목화 목화 수목 수화 화수 화수 목수 목화 화목 화목',
      '기 화금 목수 화수 수화 수화 수화 수화 수화 목수 화목 화목 화목',
      '경 화목 화목 목화 수토 수 화목 화목 화목 목수 화목 화목 화목',
      '신 토수 수목 수목 수목 수토 수금 수목 수목 수목 수화 수화 화수',
      '임 금화 토금 목금 수금 수금 금목 토화 목금 목화 토화 토화 화목',
      '계 금화 금 화금 금 금수 금 화 금화 금목 금 화금 화',
    ]);
  });

  it.each([
    ['을묘 정해 갑신 병자', '화', '금', '수', 'strength'], // 스카이
['정미 임자 병진 갑오', '목', '화', '금', 'strength'], // 약함, 나를 낳는 기운
    ['신해 신묘 신축 무자', '수', '목', '토', 'strength'], // 중화, 내가 낳는 기운
    ['경신 임오 무오 정사', '수', '금', '토', 'strength'], // 강함, 내가 다스리는 기운
    ['무진 을묘 을축 기묘', '화', '토', '수', 'strength'], // 강함, 내가 낳는 기운
    ['갑자 신미 을묘 정축', '수', '화', '토', 'strength'], // 중화, 나를 낳는 기운
    ['무오 임술 무오 갑인', '목', '수', '금', 'strength'], // 강함, 나를 다스리는 기운
    ['병오 신축 계유 신유', '화', '금', '수', 'season'], // 중화, 내가 다스리는 기운
    ['병자 신축 을묘 경진', '화', '목', '수', 'season'], // 약함, 내가 낳는 기운
    ['기미 정축 계미 무오', '화', '금', '수', 'season'], // 약함, 내가 다스리는 기운
  ])('%s', (text, yongshin, heeshin, gishin, reason) => {
    expect(resolveYongshinFromPillars(pillars(text), 2)).toMatchObject({ yongshin, heeshin, gishin, reason });
  });

  it('넷째 기준은 용신을 그대로 두고, 운의 값과 어긋나던 희신과 기신만 바꾼다', () => {
    const read = (text: string, standard: 3 | 4) => {
      const { yongshin, heeshin, gishin } = resolveYongshinFromPillars(pillars(text), standard);
      return yongshin + heeshin + gishin;
    };
    const people = ['을묘 정해 갑신 병자', '정미 임자 병진 갑오', '병자 신축 을묘 경진', '기미 정축 계미 무오'];
    expect(people.map(t => [read(t, 3), read(t, 4)])).toEqual([
      ['화금수', '화금수'], ['목화금', '목화금'],
      ['화목수', '화목금'], // 약한 을목에게 물은 반가운 기운이라 살필 기운이 될 수 없다
      ['화금수', '화금토'], // 약한 계수에게 물도 쇠도 반가워서, 값이 가장 낮은 흙이 기신이다
    ]);
  });
});
