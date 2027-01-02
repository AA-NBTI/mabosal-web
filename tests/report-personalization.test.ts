import { readFileSync } from 'node:fs';
/**
 * 사주가 다른데 같은 판정이 나가는 문제를 막는 회귀 시험
 * (2026-12-28 점검: 모두에게 '태산', '기축 일주', '긴급 권고'가 나가던 문제)
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { appState } from '../src/frontend/state/app-state.js';
import { createMemoryStorage, setStorageBackend } from '../src/frontend/modules/persistence/index.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { getSolarPeriodLabel } from '../src/modules/daily-fortune/auspicious-day-engine.js';
import {
  buildDynamicMonthlyScores,
  extractReportContext,
  getConflictMalSalReportMarkdown,
  getPaidReportMarkdown,
  getPremiumReportMarkdown,
} from '../src/frontend/components/tier-templates.js';
import { readLuck } from '../src/modules/saju-core/luck-rule.js';
import { resolveDayMasterEssence } from '../src/frontend/components/DynamicMabosalNarrativeEngine.js';
import { renderPaidFiveAxisKpiBoard } from '../src/frontend/components/PaidReportEnhancementSuite.js';
import { buildPaMaDiagnosisPacket, pickJosa } from '../src/frontend/modules/pama-bridge/PaMaDiagnosisBridge.js';
import { renderFreeResultView } from '../src/frontend/views/FreeResultView.js';
import { renderPaidResultView } from '../src/frontend/views/PaidResultView.js';

vi.mock('../src/frontend/modules/entitlement/index.js', async (original: any) => ({
  ...(await original()),
  canViewTier: () => true,
}));

const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];

/** 일간은 10일 주기로 돌아오므로 97일 간격이면 열 가지 일간이 고르게 섞인다 */
function makeStates(count: number): any[] {
  const engine = new MabosalSessionEngine();
  return Array.from({ length: count }, (_, i) => {
    const birthDate = new Date(Date.UTC(1970, 0, 5) + i * 97 * 86400000).toISOString().slice(0, 10);
    const birthTime = `${String((i * 5) % 24).padStart(2, '0')}:20`;
    const result = engine.createSession({
      birthDate, birthTime, gender: i % 2 ? 'male' : 'female', region: '서울', depthMode: 'STANDARD',
    } as any);
    return {
      ...appState.getState(), userName: '홍길동', sessionState: (result as any).data,
    };
  });
}

describe('보고서 개인화', () => {
  let states: any[] = [];
  beforeAll(() => {
    setStorageBackend(createMemoryStorage());
    states = makeStates(120);
  });

  it('시험 대상에 열 가지 일간이 모두 들어 있다', () => {
    expect(new Set(states.map(s => s.sessionState.fact.four_pillars.day.stem))).toEqual(new Set(STEMS));
  });

  it('일간 비유가 본인 일간과 일치하고 무토가 아닌 사람에게 태산이라 하지 않는다', () => {
    expect(new Set(STEMS.map(s => resolveDayMasterEssence(`${s}목`).metaphor)).size).toBe(10);
    for (const state of states.slice(0, 30)) {
      const ctx = extractReportContext(state);
      const stem = state.sessionState.fact.four_pillars.day.stem;
      for (const markdown of [getPaidReportMarkdown(ctx), getPremiumReportMarkdown(ctx)]) {
        expect(markdown).toContain(resolveDayMasterEssence(stem).metaphor);
        if (stem !== '무') expect(markdown).not.toContain('태산(泰山)');
      }
    }
  });

  it('무료 결과의 일주 풀이와 보완 처방이 사람마다 다르다', () => {
    const htmls = states.slice(0, 20).map(s => renderFreeResultView(s));
    states.slice(0, 20).forEach((s, i) => {
      const { stem, branch } = s.sessionState.fact.four_pillars.day;
      if (`${stem}${branch}` !== '기축') expect(htmls[i]).not.toContain('기축(己丑) 일주는');
      expect(htmls[i]).toContain(resolveDayMasterEssence(stem).coreDrive);
    });
    const directions = new Set(htmls.map(h => h.match(/행운의 방위:<\/strong> ([^<]+)/)?.[1]));
    expect(directions.has(undefined)).toBe(false);
    expect(directions.size).toBeGreaterThan(2);
  });

  it('마 진단의 단계와 점수가 한쪽으로 몰리지 않는다', () => {
    const packets = states.map(s => buildPaMaDiagnosisPacket(s.sessionState));
    const badges = packets.map(p => p.urgencyBadge);
    expect(new Set(badges).size).toBe(3);
    expect(badges.filter(b => b === '집중해서 살필 신호').length / badges.length).toBeLessThan(0.3);
    for (const index of [0, 1, 2, 3]) {
      expect(new Set(packets.map(p => p.metrics[index].score)).size).toBeGreaterThan(4);
    }
    // 재물과 인간관계 점수는 대표 점수에서 일정 값을 뺀 것이 아니라 따로 계산된다
    expect(new Set(packets.map(p => p.metrics[0].score - p.metrics[1].score)).size).toBeGreaterThan(10);
  });

  it('무료 진단이 말하는 달이 유료 보고서의 최고·최저 달과 같다', () => {
    for (const state of states) {
      const packet = buildPaMaDiagnosisPacket(state.sessionState);
      const paid = buildDynamicMonthlyScores(state, 2027);
      expect(packet.dipMonth2027.month).toBe(paid.find(p => p.isDip)?.month);
      expect(packet.peakMonth2027.month).toBe(paid.find(p => p.isPeak)?.month);
      expect(packet.dipMonth2027.label).toMatch(/^202[78]년 \d{1,2}월 \d{1,2}일~.*\d{1,2}월 \d{1,2}일$/);
    }
  });

  it('명리 월에 실제 양력 기간을 붙인다', () => {
    expect(getSolarPeriodLabel(2027, 1)).toContain('양력 2월 4일~');
    expect(getSolarPeriodLabel(2027, 12)).toContain('2028년 1월');
  });

  it('무료 화면은 AI를 부르지 않고 미리 쓴 문장만 보여 준다', () => {
    for (const kind of ['Ma', 'Story']) {
      const page = readFileSync(`src/frontend/pages/${kind}FunnelPage.ts`, 'utf8');
      const view = readFileSync(`src/frontend/views/${kind}FunnelView.ts`, 'utf8');
      expect(page + view).not.toMatch(/functions\.invoke|generateFree|aiScript/);
    }
    for (const state of states) {
      const packet = buildPaMaDiagnosisPacket(state.sessionState);
      expect(packet.factMemoLines[2]).toContain(packet.dipMonth2027.label);
    }
  });

  it('받침에 맞는 조사를 고른다', () => {
    expect(pickJosa('백호', '은', '는')).toBe('는');
    expect(pickJosa('겁살', '이', '가')).toBe('이');
    expect(pickJosa('겁살', '으로', '로')).toBe('로');
    expect(pickJosa('돌파력(突破力)', '으로', '로')).toBe('으로');
  });

  it('연도 판정과 대운 결론이 사주에 따라 갈린다', () => {
    const contexts = states.map(s => extractReportContext(s));
    for (const key of ['outlook2026', 'outlook2027', 'outlook2028'] as const) {
      expect(new Set(contexts.map(c => c[key])).size).toBe(3);
    }
    expect(new Set(contexts.map(c => c.currentDaewunAdvice)).size).toBeGreaterThan(2);
  });

  it('안정도와 5대 역량 점수가 사주마다 다르다', () => {
    const contexts = states.map(s => extractReportContext(s));
    expect(new Set(contexts.map(c => c.rsiScore)).size).toBeGreaterThan(6);
    const boards = contexts.map(c => [...renderPaidFiveAxisKpiBoard(c).matchAll(/>(\d+)점</g)].map(m => Number(m[1])));
    for (const axis of [0, 1, 2, 3, 4]) {
      expect(new Set(boards.map(b => b[axis])).size).toBeGreaterThan(4);
    }
  });

  it('필요한 기운이 들어오면 좋게, 짐이 되는 기운이 들어오면 조심으로 판정한다', () => {
    const base = { yongshin: '수', heeshin: '금', dominant: '화' } as const;
    const worth = { 목: -2, 화: -3, 토: 0, 금: 2, 수: 5 };
    expect(readLuck({ ...base, worth }, '임', '신', []).outlook).toBe('good');
    expect(readLuck({ ...base, worth }, '정', '미', []).outlook).toBe('caution');
    // 충은 점수를 바꾸지 않는다
    expect(readLuck({ ...base, worth }, '임', '신', [['일지', '인']])).toEqual(readLuck({ ...base, worth }, '임', '신', []));
    // 첫째·둘째 기준은 충을 점수에 넣는다
    expect(readLuck({ ...base, worth: null }, '을', '묘', []).outlook).toBe('steady');
    expect(readLuck({ ...base, worth: null }, '을', '묘', [['일지', '유']]).outlook).toBe('caution');
  });

  it('해법서는 검출되지 않은 신살을 있는 것처럼 말하지 않는다', () => {
    for (const state of states.slice(0, 30)) {
      const markdown = getConflictMalSalReportMarkdown(extractReportContext(state));
      expect(markdown).not.toContain('망신살이나 상충 관계보다 낮으므로');
      expect(markdown).not.toContain('undefined');
    }
  });

  it('보고서에 근거 없는 수치나 투자 지시가 없다', () => {
    for (const state of states.slice(0, 5)) {
      expect(renderPaidResultView(state)).not.toMatch(/분할 익절|분할 확정|손실의 90%|누수의 80%|undefined/);
    }
  });
});
