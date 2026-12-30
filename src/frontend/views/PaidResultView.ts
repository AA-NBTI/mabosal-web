/**
 * 유료 사주풀이 — 심층 분석 독립 전용 결과지 화면 (34,900원)
 * - 4주 8자 만세력 미니 원국 카드 (Trust Anchor)
 * - 18개 심층 서술형 섹션 (12개월 월운, 3개년 직업/재물/연애, 금수 일상 처방)
 * - 상충마살 특화 및 1:1 상담 연결 CTA
 */

import { resolveBirthDate } from '../modules/birth-date/index.js';
import { formatBirthTime, resolveBirthTime } from '../modules/birth-time/index.js';
import { AppStateData } from '../state/app-state.js';
import { ModuleRegistry } from '../state/module-registry.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { AuthService } from '../state/auth-service.js';
import { canViewTier } from '../modules/entitlement/index.js';
import { ReportRouterMapper } from '../modules/checkout/report-router-mapper.js';
import { UserOrderService } from '../modules/order/user-order-service.js';
import {
  buildDynamicDaewunProps,
  buildDynamicMonthlyScores,
  buildDynamicVisualChartProps,
  YEAR_OUTLOOK_TEXT,
  extractReportContext,
  getPaidReportMarkdown,
  renderNarrativeReport,
  splitRenderedNarrativeByChapters,
} from '../components/tier-templates.js';
import { renderMiniSajuPillarsCard, renderEmptySajuGuideView } from '../components/common-components.js';
import { renderPdfReportCover } from '../components/PdfPrintCover.js';
import { renderPaidNote } from '../modules/story-packs/note-view.js';
import { renderIntroSectorMabosalCard } from '../components/MabosalStoryBanner.js';
import {
  ensurePaidReportSnapshot,
  injectSavedDeepReadings,
  renderPaidFiveAxisKpiBoard,
  renderPaidLifetimeTalismanCard,
  renderPaidSealSecretsSuite,
  renderPaidStickyActBar,
} from '../components/PaidReportEnhancementSuite.js';
import { renderLifeStory } from './LifeStoryView.js';
import { renderYear2027TwelveMonthAlmanacSection } from './Year2027StoryEngine.js';
import {
  renderDaewunLifeCycleChart,
  renderYearFlowChart,
  renderGoldProgressRing,
  renderCheonmyeongwonFiveElementsMultiBar,
} from '../components/VisualCharts.js';

function renderActDivider(num: string, title: string, sub: string): string {
  return `
    <div class="paid-act-divider">
      <span class="paid-act-num">PART ${num}</span>
      <h2 class="paid-act-title">${title}</h2>
      <p class="paid-act-sub">${sub}</p>
    </div>
  `;
}

export function renderPaidResultView(state: AppStateData): string {
  // [보안 게이트키퍼] 정식 결제 완료 주문(StoreOrder) 검증
  const hasValidOrder = canViewTier('PAID');

  if (!hasValidOrder) {
    return `
      <div class="result-view-container" style="max-width: 580px; margin: 3rem auto; padding: 2rem 1.5rem; text-align: center;">
        <div style="background: rgba(14, 18, 28, 0.85); border: 1.5px solid rgba(242, 202, 80, 0.35); border-radius: 18px; padding: 3rem 1.5rem; box-shadow: 0 12px 40px rgba(0,0,0,0.6);">
          <div style="width: 60px; height: 60px; border-radius: 50%; background: rgba(242, 202, 80, 0.12); border: 1px solid var(--primary); display: flex; align-items: center; justify-content: center; margin: 0 auto 1.25rem; color: var(--primary);">
            <span class="material-symbols-outlined" style="font-size: 32px;">lock</span>
          </div>
          <h2 style="font-size: 1.35rem; font-weight: 800; color: #fff; margin: 0 0 0.55rem 0;">
            마보살 운명 설계서
          </h2>
          <p style="font-size: 0.88rem; color: #cbd5e1; line-height: 1.6; margin: 0 0 1.75rem 0;">
            평생 사주 원국부터 2027년 12개월 월력, 맞춤 개운 비책까지 결제 후 바로 열람하실 수 있습니다.
          </p>
          <button type="button" class="btn-open-oneclick-checkout" data-product-id="prod-paid-saju-premium" data-tier="PAID" style="width: 100%; padding: 1rem; border-radius: 12px; background: var(--primary); color: #1c1500; font-size: 1rem; font-weight: 800; border: none; cursor: pointer; box-shadow: 0 4px 18px rgba(242,202,80,0.35);">
            전체 풀이 열기 · 34,900원
          </button>
        </div>
      </div>
    `;
  }

  const session = state.sessionState;
  const pillars = session?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
  if (!pillars) {
    return renderEmptySajuGuideView('유료 심층 사주 리포트');
  }

  const reportCtx = extractReportContext(state);
  const outlook2027 = YEAR_OUTLOOK_TEXT[reportCtx.outlook2027];
  const narrativeMarkdown = getPaidReportMarkdown(reportCtx);
  const paidSnap = ensurePaidReportSnapshot(state, reportCtx, 'PAID');
  const fullNarrativeHtml = injectSavedDeepReadings(
    renderNarrativeReport(narrativeMarkdown, { omitFiveElementList: true }),
    paidSnap
  );
  // 18장 본문을 4구간(1~3장 / 4~9장 / 10~15장 / 16~18장)으로 나누어 각 차트 바로 아래 1:1 결합
  const [act1Html, act2Html, act3Html, act5Html] = splitRenderedNarrativeByChapters(
    fullNarrativeHtml,
    [4, 10, 16]
  );

  const savedProf = UserSajuStore.getProfile();
  const user = AuthService.getCurrentUser();
  const userName = state.userName || savedProf?.userName || (user.role !== 'guest' ? user.name : '의뢰인');
  const curGender = state.gender || savedProf?.gender || 'female';
  const genderTag = curGender === 'female' ? '坤命 · 陰' : '乾命 · 陽';
  const birth = resolveBirthDate(state, '1995-04-12');
  const bTime = formatBirthTime(resolveBirthTime(state));
  const birthSummary = `${birth.birthDate} ${bTime} · ${birth.calendarLabel}`;

  const dynCharts = buildDynamicVisualChartProps(reportCtx, `${pillars.day.stem}${pillars.day.branch} 일주`);
  const m2027 = buildDynamicMonthlyScores(state, 2027);

  return `
  <div class="result-view-container paid-result-view" style="max-width: 640px; width: 100%; margin: 0 auto; padding: 0 1rem 4rem; box-sizing: border-box;">
    ${renderPdfReportCover({
      tierLabel: '평생 총운',
      reportTitle: `${userName}님의 일생 이야기`,
      reportSubtitle: '타고난 나, 타고난 힘, 막히는 까닭, 큰 운의 흐름을 네 글자 네 장으로 풀고, 일과 돈과 가까운 사람, 자세한 풀이를 붙였습니다.',
      userName,
      genderTag,
      birthSummary,
      dayPillar: `${pillars.day.stem}${pillars.day.branch} 일주`,
      chapterCount: 18,
    })}

    <!-- 평생 총운: 이 상품의 본문 -->
    ${renderLifeStory(state)}
    <div class="ys-report ls-report"><div class="ys-save no-print">
      <p>언제든 다시 꺼내 볼 수 있게 보관해 두세요.</p>
      <div>
        <button type="button" class="btn-y27-copy-link ys-save-main" data-y27-token="${paidSnap.token}">고유 링크 복사</button>
        <button type="button" class="btn-cta-secondary btn-download-txt">TXT 저장</button>
        <button type="button" class="btn-cta-secondary btn-download-pdf">PDF 저장</button>
      </div>
    </div></div>

    <!-- 먼저 산 분들이 받은 풀이. 그대로 두고 접어 놓는다 (인쇄할 때는 펴진다) -->
    <details class="ls-more">
    <summary>차트와 함께 보는 자세한 풀이 18장</summary>
    <!-- 최상단 고정 5대단원 탭 (모바일 한 줄 정렬) -->
    ${renderPaidStickyActBar({
      token: paidSnap.token,
      tabs: [
        { target: 'pr-act-1', label: '원국·오행' },
        { target: 'pr-act-2', label: '재물·인연' },
        { target: 'pr-act-3', label: '대운 흐름' },
        { target: 'pr-act-4', label: '열두 달' },
        { target: 'pr-act-5', label: '비책·개운패' },
      ],
    })}

    <!-- 쪽지를 펼치는 장면 + 답 한 장 -->
    ${renderPaidNote({
      state,
      ctx: reportCtx,
      userName,
      birthSummary,
      hasJumps: true,
    })}

    <!-- ══ PART 01: 원국 · 오행 · 격국·용신 (차트 + 1~3장 직결) ══ -->
    <section id="pr-act-1" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderActDivider('01', '타고난 원국과 오행의 판', '4주 8자 설계도 · 오행 에너지 균형 · 격국과 용신')}
      ${renderGoldProgressRing(reportCtx.yearScore2027, '2027 흐름', outlook2027.badge, outlook2027.title, outlook2027.short)}
      ${renderIntroSectorMabosalCard('pillars', userName)}
      ${renderMiniSajuPillarsCard({
        year: pillars.year,
        month: pillars.month,
        day: pillars.day,
        hour: pillars.hour,
      })}
      ${ModuleRegistry.isEnabled('five_elements_multibar') ? `${renderIntroSectorMabosalCard('elements', userName)}${renderCheonmyeongwonFiveElementsMultiBar(dynCharts.fiveElements)}` : ''}
      <div class="product-sections-container paid-sections-body">
        ${act1Html}
      </div>
    </section>

    <!-- ══ PART 02: 재물 · 직업 · 인연 (5대 역량 + 4~9장 직결) ══ -->
    <section id="pr-act-2" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderActDivider('02', '재물 · 직업 · 인연의 승부처', '5대 천명 역량 지수와 삶의 핵심 영역 맞춤 풀이')}
      ${renderPaidFiveAxisKpiBoard(reportCtx, '마보살 정통사주 5대 천명 역량')}
      <div class="product-sections-container paid-sections-body">
        ${act2Html}
      </div>
    </section>

    <!-- ══ PART 03: 10년 대운 & 앞으로 3년 (대운 곡선 + 10~15장 직결) ══ -->
    <section id="pr-act-3" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderActDivider('03', '10년 대운과 앞으로 3년의 파도', '인생 큰 물줄기 곡선과 2026~2028 세운·신살 해독')}
      ${ModuleRegistry.isEnabled('daewun_lifecycle_curve') ? renderDaewunLifeCycleChart(buildDynamicDaewunProps(state)) : ''}
      <div class="product-sections-container paid-sections-body">
        ${act3Html}
      </div>
    </section>

    <!-- ══ PART 04: 2027 정미년 12개월 완전 월력 (2027 곡선 + 4분기 월력 직결) ══ -->
    <section id="pr-act-4" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderActDivider('04', '2027년 열두 달 길 안내', '열리기 쉬운 때와 조심할 때, 달마다 한 걸음')}
      ${renderIntroSectorMabosalCard('almanac2027', userName)}
      ${ModuleRegistry.isEnabled('spline_monthly_chart') ? renderYearFlowChart({
        yearTitle: '2027 정미년(丁未年)',
        data: m2027,
      }) : ''}
      ${renderYear2027TwelveMonthAlmanacSection(state)}
    </section>

    <!-- ══ PART 05: 마보살 처방 · 봉인 비책 · 평생 개운패 (16~18장 + 비책 + 개운패 + 소장 바) ══ -->
    <section id="pr-act-5" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderActDivider('05', '마보살 개운 처방 & 평생 소장', '용신 환경·행동 처방 · 봉인 비책 3선 · 천명 호신 개운패')}
      <div class="product-sections-container paid-sections-body">
        ${act5Html}
      </div>
      <div id="pr-sec-seals">
        ${renderIntroSectorMabosalCard('seals', userName)}
        ${renderPaidSealSecretsSuite(state, reportCtx, userName, 'paid')}
      </div>
      <div id="pr-sec-talisman">
        ${renderIntroSectorMabosalCard('talisman', userName)}
        ${renderPaidLifetimeTalismanCard({
          state,
          ctx: reportCtx,
          userName,
          tierBadge: '운명 설계서 & 2027 완결판',
          token: paidSnap.token,
        })}
      </div>
      ${renderIntroSectorMabosalCard('vault', userName)}
      <section class="no-print paid-footer-save-bar" style="margin: 0 0 2rem; padding: 1.25rem 1.2rem; border-radius: 16px; background: rgba(15, 20, 34, 0.92); border: 1px solid rgba(242, 202, 80, 0.28); text-align: center;">
        <p style="margin: 0 0 0.9rem; font-size: 0.88rem; color: #cbd5e1; line-height: 1.55;">
          이 운명 설계서는 고유 링크나 PDF로 평생 소장하실 수 있습니다.
        </p>
        <div style="display: flex; gap: 0.55rem; justify-content: center; flex-wrap: wrap;">
          <button type="button" class="btn-y27-copy-link" data-y27-token="${paidSnap.token}" style="flex: 1; min-width: 150px; padding: 0.75rem 1.15rem; border-radius: 10px; border: none; background: var(--primary); color: #1a1300; font-size: 0.88rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem;">
            <span class="material-symbols-outlined" style="font-size: 17px;">link</span>
            평생 소장 링크 복사
          </button>
          <button type="button" class="btn-cta-secondary btn-download-pdf" style="flex: 1; min-width: 140px; padding: 0.75rem 1.15rem; border-radius: 10px; border: 1px solid rgba(242, 202, 80, 0.45); background: rgba(242, 202, 80, 0.12); color: #f2ca50; font-size: 0.88rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem;">
            <span class="material-symbols-outlined" style="font-size: 17px;">picture_as_pdf</span>
            PDF 저장
          </button>
        </div>
      </section>
    </section>
    </details>
  </div>
  `;
}
