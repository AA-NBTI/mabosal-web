import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { ReportRouterMapper } from '../src/frontend/modules/checkout/report-router-mapper.js';
import { getAllStoreProducts } from '../src/frontend/extensions/commerce-store/store-service.js';
import { renderGwimunInputView, renderGwimunSingleProductView } from '../src/frontend/views/GwimunSingleProductView.js';
import { INITIAL_GRADE_FUNNEL_FORM } from '../src/frontend/pages/GradeFunnelPage.js';
import { getPageByPathname } from '../src/frontend/pages/index.js';
import { getViewPath } from '../src/frontend/modules/router/index.js';
import type { AppStateData } from '../src/frontend/state/app-state.js';

function makeState(birthDate: string, birthTime: string | null, userName: string): AppStateData {
  const session = new MabosalSessionEngine().createSession({
    birthDate,
    birthTime,
    gender: 'male',
    region: '서울',
    depthMode: 'STANDARD',
  } as Parameters<MabosalSessionEngine['createSession']>[0]).data!;

  return {
    currentView: 'result',
    sessionState: session,
    integratedResult: null,
    reportMode: 'STANDARD',
    chatMessages: [],
    isAnalyzing: false,
    loadingStepText: '',
    activeTraceData: null,
    errorMessage: null,
    calendarType: 'solar',
    isLeapMonth: false,
    gender: 'male',
    userName,
    userTroubleText: '',
    selectedTier: 'paid_detailed_saju',
    isPaidUser: true,
    selectedSituation: '',
    additionalContext: '',
    desiredQuestion: '',
    deepResult: null,
    latestProduct: null,
    productOutputSet: null,
    activeTierTab: 'GWIMUN',
  };
}

describe('귀문관살 단품 등록 및 렌더링', () => {
  it('스토어 상품 및 ReportRouterMapper에 GWIMUN 단품이 등록되어 있다', () => {
    const product = getAllStoreProducts().find(p => p.id === 'prod-saju-gwimun');
    expect(product).toBeDefined();
    expect(product?.status).toBe('active');
    expect(product?.reportTier).toBe('GWIMUN');
    expect(product?.thumbnailUrl).toBe('/assets/stories/gwimun/gwimun-02.jpg');
    expect(ReportRouterMapper.resolveTier('prod-saju-gwimun')).toBe('GWIMUN');
    expect(ReportRouterMapper.resolveTier(undefined, 'GWIMUN')).toBe('GWIMUN');
    expect(ReportRouterMapper.getReportTitle('GWIMUN')).toContain('귀문관살');
  });

  it('귀문관살이 있는 사주(스카이)는 8장 삽화, 마보살 화자 풀이, 8장 본문과 달력을 모두 출력한다', () => {
    const html = renderGwimunSingleProductView(makeState('1975-12-04', '23:40', '스카이'));

    for (let i = 1; i <= 8; i += 1) {
      const num = String(i).padStart(2, '0');
      expect(html).toContain(`/assets/stories/gwimun/gwimun-${num}.jpg`);
      expect(html).toContain(`id="gw-ch-${i}"`);
    }
    expect(html).toContain('마보살의 풀이');
    expect(html).toContain('귀문관 짝 확인');
    expect(html).toContain('2027년 귀문 흐름의 달력');
    expect(html).toContain('오늘 동그라미 칠 딱 한 가지');
    expect(html).toContain('미는 곳이 틀렸을 뿐입니다.');
  });

  it('귀문관살이 없는 사주는 없는 마를 지어내지 않고 정직하게 안내한다', () => {
    // 1990-05-15 (경오년 신사월): 귀문관 짝 없음 여부 확인 후 테스트
    const html = renderGwimunSingleProductView(makeState('1990-05-15', '12:00', '민수'));
    expect(html).toContain('타고난 귀문관살이 없습니다');
    expect(html).toContain('없는 마를 지어내어 겁을 드리지 않는 것이 마보살의 원칙입니다');
    expect(html).not.toContain('gw-ch-1');
  });

  it('/gwimun 독립 페이지 라우트와 무료 입구·미리보기 게이트가 정상 동작한다', () => {
    const page = getPageByPathname('/gwimun');
    expect(page.id).toBe('page-gwimun');
    expect(typeof page.onMount).toBe('function');
    expect(getViewPath('page-gwimun')).toBe('/gwimun');

    const inputHtml = renderGwimunInputView({ ...INITIAL_GRADE_FUNNEL_FORM });
    expect(inputHtml).toContain('id="gw-entry-form"');
    expect(inputHtml).toContain('/assets/stories/gwimun/gwimun-02.jpg');

    const previewHtml = renderGwimunSingleProductView(makeState('1975-12-04', '23:40', '스카이'), {
      previewOnly: true,
      showBackToInput: true,
    });
    expect(previewHtml).toContain('id="gw-ch-1"');
    expect(previewHtml).toContain('id="gw-ch-2"');
    expect(previewHtml).not.toContain('id="gw-ch-3"');
    expect(previewHtml).toContain('data-product-id="prod-saju-gwimun"');
    expect(previewHtml).toContain('id="btn-gw-back-input"');
  });
});
