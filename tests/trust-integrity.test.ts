import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { renderMiniSajuPillarsCard } from '../src/frontend/components/common-components.js';
import { getChapterMediaForSection } from '../src/frontend/modules/catalog/ChapterMediaRegistry.js';
import { computeRarityScore } from '../src/frontend/views/GradeFunnelView.js';
import { getRarityTopPercent } from '../src/frontend/modules/rarity/rarity-distribution.js';
import { ProductReviewStore } from '../src/frontend/state/product-review-store.js';
import { CustomerInquiryStore } from '../src/frontend/state/customer-inquiry-store.js';

const engine = new MabosalSessionEngine();
const createSession = (birthDate: string, birthTime: string | null, gender: 'male' | 'female') => {
  const r = engine.createSession({ birthDate, birthTime, gender, region: '서울', depthMode: 'STANDARD' });
  if (!r.success || !r.data) throw new Error(`세션 생성 실패: ${birthDate}`);
  return r.data;
};

/** 카드에서 십신 행만 순서대로(시·일·월·년) 뽑는다 */
const tenGodsIn = (html: string, from: string, to: string): string[] => {
  const block = html.slice(html.indexOf(from), html.indexOf(to));
  return [...block.matchAll(/>\s*(비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|일원|미상)/g)].map(m => m[1]);
};

describe('고객에게 보이는 정보의 신뢰성', () => {
  it('사주원국표의 십신은 고정 문구가 아니라 각자의 사주로 계산한 값이다', () => {
    // [생년월일, 시각, 성별, 천간 시·월·년]
    const cases: [string, string, 'male' | 'female', string[]][] = [
      ['1988-03-21', '14:15', 'female', ['편인', '비견', '정재']],
      ['1993-08-15', '12:15', 'male', ['비견', '식신', '정재']],
      ['1979-11-02', '05:15', 'female', ['식신', '상관', '편관']],
      ['2000-06-30', '22:15', 'male', ['편관', '정재', '상관']],
      ['1985-01-09', '08:15', 'female', ['편인', '정인', '편관']],
      ['1996-10-24', '17:15', 'male', ['정인', '편재', '식신']],
    ];
    for (const [date, time, gender, [hour, month, year]] of cases) {
      const html = renderMiniSajuPillarsCard(createSession(date, time, gender).fact.four_pillars);
      expect(tenGodsIn(html, '천간 십신', '천간(天干) 글자'), date).toEqual([hour, '일원', month, year]);
    }
    const branches = renderMiniSajuPillarsCard(createSession('1988-03-21', '14:15', 'female').fact.four_pillars);
    expect(tenGodsIn(branches, '지지 십신', '지장간(Hidden')).toEqual(['편재', '정인', '비견', '정재']);
  });

  it('출생시간을 모르면 임의의 시주를 만들지 않고 미상으로 표시한다', () => {
    const pillars = createSession('1988-03-21', null, 'female').fact.four_pillars;
    const html = renderMiniSajuPillarsCard({ ...pillars, hour: null });
    expect(html).toContain('시주 미상');
    expect(html).not.toContain('辛未');
    expect(tenGodsIn(html, '천간 십신', '천간(天干) 글자')[0]).toBe('미상');
    expect(tenGodsIn(html, '지지 십신', '지장간(Hidden')[0]).toBe('미상');
  });

  it('막 소개는 장 번호가 아니라 장의 주제를 따른다', () => {
    const cases: [number, string, string][] = [
      [3, '격국·강약·용신으로 보는 핵심', '제3막 · 격국과 강약'],
      [5, '재물', '제5막 · 재물의 물길'],
      [6, '연애·결혼', '제6막 · 인연과 사랑의 결'],
      [10, '현재 대운 — 병진', '제10막 · 현재 대운의 전환점'],
      [14, '2027년 월별 흐름', '제14막 · 2027년 열두 달 나침반'],
      [16, '환경 처방 — 수 보완', '제16막 · 용신 환경 개운 처방'],
      [7, '인간관계', '제7막 · 인간관계'],
      [0, '이번 진단에서 확인하는 질문', '서막 · 이번 진단에서 확인하는 질문'],
    ];
    for (const [no, title, expected] of cases) {
      expect(getChapterMediaForSection(no, title).actTag).toBe(expected);
    }
  });

  it('표시하는 상위 %는 실제 분포와 일치한다', () => {
    const total = 1200;
    let seed = 20261226;
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const scores: number[] = [];
    for (let i = 0; i < total; i++) {
      const date = new Date(Date.UTC(1950, 0, 1) + Math.floor(rnd() * 61 * 365.25) * 86_400_000).toISOString().slice(0, 10);
      const time = `${String(Math.floor(rnd() * 24)).padStart(2, '0')}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}`;
      scores.push(computeRarityScore(createSession(date, time, rnd() < 0.5 ? 'male' : 'female')));
    }
    for (const score of [90, 87, 84, 82, 80, 77]) {
      const actual = (scores.filter(s => s >= score).length / total) * 100;
      expect(Math.abs(getRarityTopPercent(score) - actual), `${score}점 실제 ${actual.toFixed(1)}%`).toBeLessThan(6);
    }
  }, 30_000);

  it('리포트 문장에 내부 등급 코드가 노출되지 않는다', () => {
    const codes = /LATENT|SERENE|BALANCED_TENSION|TURBULENT|AMPLIFIED|CONFLICTING|MITIGATED|TRANSFERRED/;
    for (const [date, time] of [['1988-03-21', '14:15'], ['1993-08-15', '12:15'], ['1979-11-02', '05:15'], ['2000-06-30', '22:15']]) {
      const session = createSession(date, time, 'female');
      expect(JSON.stringify(session.userReport.finalSynthesis)).not.toMatch(codes);
      expect(session.userReport.themes.map(t => t.summary).join(' ')).not.toMatch(codes);
    }
  });

  it('실제 고객이 남기지 않은 후기와 문의를 기본값으로 넣지 않는다', () => {
    expect(ProductReviewStore.getReviews()).toEqual([]);
    expect(ProductReviewStore.getReviewStats('prod-paid-saju-premium')).toEqual({ average: 0, count: 0 });
    expect(CustomerInquiryStore.getInquiries()).toEqual([]);
  });
});
