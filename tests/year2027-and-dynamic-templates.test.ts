import { describe, it, expect, vi } from 'vitest';
import { appState } from '../src/frontend/state/app-state.js';
import { AuthService } from '../src/frontend/state/auth-service.js';
import { UserSajuStore } from '../src/frontend/state/user-saju-store.js';
import { getDestinySnapshot } from '../src/frontend/modules/report-snapshot/report-snapshot-store.js';
import { renderYear2027SingleProductView } from '../src/frontend/views/SingleProductViews.js';
import { renderEntryResultView } from '../src/frontend/views/EntryResultView.js';
import { renderPaidResultView } from '../src/frontend/views/PaidResultView.js';
import { renderConflictResultView } from '../src/frontend/views/ConflictResultView.js';
import { renderPremiumResultView } from '../src/frontend/views/PremiumResultView.js';
import {
  extractReportContext,
  generateDownloadableReportText,
  getConflictMalSalReportMarkdown,
  getFreeReportMarkdown,
  getPaidReportMarkdown,
  getPremiumReportMarkdown,
} from '../src/frontend/components/tier-templates.js';

describe('2027 정미년 신년운세 완결판 8막 스토리 & 정통 템플릿 동적 개인화 무결성 검증', () => {
  const buildMockState = (params: {
    userName: string;
    birthDate: string;
    gender: 'male' | 'female';
    pillars: {
      year: { stem: string; branch: string };
      month: { stem: string; branch: string };
      day: { stem: string; branch: string };
      hour: { stem: string; branch: string };
    };
    dominantElement: '목' | '화' | '토' | '금' | '수';
    counts: Record<'목' | '화' | '토' | '금' | '수', number>;
    strength: string;
  }) =>
    ({
      ...appState.getState(),
      userName: params.userName,
      gender: params.gender,
      activeTierTab: 'YEAR_2027' as const,
      sessionState: {
        request: {
          birthDate: params.birthDate,
          birthTime: '10:30',
          gender: params.gender,
        },
        fact: {
          four_pillars: params.pillars,
          five_elements: {
            dominantElement: params.dominantElement,
            distribution: {
              목: { count: params.counts.목 },
              화: { count: params.counts.화 },
              토: { count: params.counts.토 },
              금: { count: params.counts.금 },
              수: { count: params.counts.수 },
            },
          },
          day_master_strength: { classification: params.strength, score: 68 },
        },
      } as any,
    }) as any;

  it('2027 신년운세 완결판이 8막 고유 마보살 비주얼(중복 0%), 5대 지수, 1~12월 전월 카드, 봉인 비책 4종, 호신 개운패를 모두 렌더링한다', () => {
    const stateA = buildMockState({
      userName: '김도현',
      birthDate: '1988-05-17',
      gender: 'male',
      pillars: {
        year: { stem: '무', branch: '진' },
        month: { stem: '정', branch: '사' },
        day: { stem: '갑', branch: '신' },
        hour: { stem: '기', branch: '사' },
      },
      dominantElement: '화',
      counts: { 목: 1, 화: 3, 토: 2, 금: 1, 수: 1 },
      strength: '신약',
    });

    const html = renderYear2027SingleProductView(stateA);

    // 1. 8막 타이틀 및 구버전 가격(19,900원) 미노출 확인
    expect(html).toContain('29,900원 정본');
    expect(html).not.toContain('19,900원 완결본');
    for (let act = 1; act <= 8; act++) {
      expect(html).toContain(`제0${act}막`);
    }

    // 2. 8막 마보살 이미지 중복 0% 검증
    const imgMatches = [...html.matchAll(/<header class="y27-act-stage[\s\S]*?<img[\s\S]*?src="([^"]+)"/g)].map(
      m => m[1]
    );
    expect(imgMatches).toHaveLength(8);
    expect(new Set(imgMatches).size).toBe(8);

    // 3. 1월(壬寅월) ~ 12월(癸丑월) 전월 12개월 카드 완비
    const expectedGanji12 = ['壬寅', '癸卯', '甲辰', '乙巳', '丙午', '丁未', '戊申', '己酉', '庚戌', '辛亥', '壬子', '癸丑'];
    expectedGanji12.forEach((gj, idx) => {
      expect(html).toContain(`${idx + 1}월 (${gj}월)`);
    });

    // 4. 4대 터치형 봉인 해제 비책 + 호신 개운패 + AI 초장문 슬롯 4종 존재 확인
    expect(html).toContain('data-y27-seal="wealth-vault"');
    expect(html).toContain('data-y27-seal="career-decision"');
    expect(html).toContain('data-y27-seal="noble-person"');
    expect(html).toContain('data-y27-seal="magi-shield"');
    expect(html).toContain('丁未年 護身開運牌');
    expect(html).toContain('data-y27-part="y27_part1"');
    expect(html).toContain('data-y27-part="y27_part4"');

    // 5. 소장용 TXT 다운로드 시 무료 13장이 아닌 2027 정미년 8막 전문이 출력되고 충분한 분량을 갖는다
    const txt = generateDownloadableReportText(stateA);
    expect(txt).toContain('마보살 2027 정미년(丁未年) 신년운세 완결판');
    expect(txt).toContain('[제 01 장] 제1막');
    expect(txt).toContain('[제 08 장] 제8막');
    expect(txt.length).toBeGreaterThan(5500);
  });

  it('서로 다른 사주 원국 입력 시 2027 십신 테마가 다르게 산출되며, 기존 13/18/20/29장 템플릿에 고정 샘플 문구가 유출되지 않는다', () => {
    // 갑신일주 (갑목에게 2027 정화 = 상관)
    const stateWood = buildMockState({
      userName: '이서연',
      birthDate: '1992-09-10',
      gender: 'female',
      pillars: {
        year: { stem: '임', branch: '신' },
        month: { stem: '기', branch: '유' },
        day: { stem: '갑', branch: '인' },
        hour: { stem: '병', branch: '인' },
      },
      dominantElement: '목',
      counts: { 목: 3, 화: 1, 토: 1, 금: 2, 수: 1 },
      strength: '신강',
    });

    // 임자일주 (임수에게 2027 정화 = 정재, 일지 자수 × 미토 = 자미원진)
    const stateWater = buildMockState({
      userName: '박준혁',
      birthDate: '1990-11-22',
      gender: 'male',
      pillars: {
        year: { stem: '경', branch: '오' },
        month: { stem: '정', branch: '해' },
        day: { stem: '임', branch: '자' },
        hour: { stem: '경', branch: '자' },
      },
      dominantElement: '수',
      counts: { 목: 0, 화: 2, 토: 0, 금: 2, 수: 4 },
      strength: '신강',
    });

    const htmlWood = renderYear2027SingleProductView(stateWood);
    const htmlWater = renderYear2027SingleProductView(stateWater);

    expect(htmlWood).toContain('갑인일주');
    expect(htmlWood).toContain('상관');
    expect(htmlWater).toContain('임자일주');
    expect(htmlWater).toContain('정재');
    expect(htmlWater).toContain('자미원진');

    // 정통 4대 마크다운 템플릿에서 과거 샘플 명식(기축일·무인·축진파·인사해·계축대운·임자대운) 하드코딩 유출 0% 검증
    const ctxWood = extractReportContext(stateWood);
    const allTemplates = [
      getFreeReportMarkdown(ctxWood),
      getPaidReportMarkdown(ctxWood),
      getConflictMalSalReportMarkdown(ctxWood),
      getPremiumReportMarkdown(ctxWood),
    ].join('\n');

    expect(allTemplates).not.toContain('축진파');
    expect(allTemplates).not.toContain('인사해');
    expect(allTemplates).not.toContain('일지 축토');
    expect(allTemplates).not.toContain('계축대운');
    expect(allTemplates).not.toContain('연간 무(戊)');
    expect(allTemplates).toContain('갑목(甲木)');
    expect(allTemplates).toContain('인목(寅木)');
  });

  it('새로고침(?tier=YEAR_2027) 시 이전 주문으로 덮어쓰지 않으며, 13·18·20·29장 전 유료 화면에 고정 탭·5대 지수·봉인 비책·호신 개운패가 모두 적용된다', () => {
    const adminSpy = vi.spyOn(AuthService, 'getCurrentUser').mockReturnValue({
      id: 'admin-master',
      username: 'admin',
      name: '최고관리자',
      role: 'admin',
      email: 'admin@mabosal.com',
      createdAt: '2026-01-01T00:00:00Z',
    } as any);

    try {
      // 1) ?tier=YEAR_2027 새로고침 복원 시 activeTierTab이 YEAR_2027로 정확히 유지되는지 검증
      UserSajuStore.restoreLastActiveAnalysis(null, 'YEAR_2027');
      expect(appState.getActiveTierTab()).toBe('YEAR_2027');

      const stateSample = buildMockState({
        userName: '최유진',
        birthDate: '1994-03-21',
        gender: 'female',
        pillars: {
          year: { stem: '갑', branch: '술' },
          month: { stem: '정', branch: '묘' },
          day: { stem: '병', branch: '인' },
          hour: { stem: '계', branch: '사' },
        },
        dominantElement: '화',
        counts: { 목: 3, 화: 3, 토: 1, 금: 0, 수: 1 },
        strength: '신강',
      });

      // 2) 2027 고유 링크 토큰이 YEAR_2027 티어 스냅샷으로 저장되어 /r/:token 진입 시 2027 8막 화면으로 직결되는지 검증
      const y27Html = renderYear2027SingleProductView(stateSample);
      const tokenMatch = y27Html.match(/data-y27-token="([^"]+)"/);
      expect(tokenMatch).not.toBeNull();
      const savedSnap = getDestinySnapshot(tokenMatch![1]);
      if (savedSnap) {
        expect(savedSnap.tier).toBe('YEAR_2027');
        expect(savedSnap.personaId).toBe('mabosal_2027');
      }

      // 3) 13장(ENTRY) · 18장(PAID) · 20장(CONFLICT) · 29장(PREMIUM) 전 유료 리포트 UI 통일 업그레이드 검증
      const entryHtml = renderEntryResultView(stateSample);
      const paidHtml = renderPaidResultView(stateSample);
      const conflictHtml = renderConflictResultView(stateSample);
      const premiumHtml = renderPremiumResultView(stateSample);

      for (const viewHtml of [entryHtml, paidHtml, conflictHtml, premiumHtml]) {
        expect(viewHtml).toContain('paid-sticky-act-bar');
        expect(viewHtml).toContain('paid-kpi-board');
        expect(viewHtml).toContain('天命 護身開運牌');
        expect(viewHtml).not.toContain('동남방 (木·火 기운 합치)');
        expect(viewHtml).not.toContain('양력 5월 12일, 9월 21일');
        expect(viewHtml).not.toContain('인간관계 충돌(축진파/인사해)');
      }

      expect(paidHtml).toContain('paid-ai-deep-hub');
      expect(conflictHtml).toContain('paid-ai-deep-hub');
      expect(premiumHtml).toContain('paid-ai-deep-hub');
      expect(paidHtml).toContain('data-y27-seal="paid-wealth"');
      expect(premiumHtml).toContain('data-y27-seal="vip-wealth"');
    } finally {
      adminSpy.mockRestore();
    }
  });
});
