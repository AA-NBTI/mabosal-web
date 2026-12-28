/**
 * 마보살 프리미엄 정밀 사주 진단 독립 전용 결과지 화면 (149,900원) - 천명원 통일 디자인 시스템
 * - 천명원 폰트 (Noto Serif KR + Space Grotesk + Pretendard)
 * - 4주 8자 만세력 미니 원국 카드 + 오행 멀티바 + 일주 아키타입 카드
 * - 소장용 TXT 다운로드 + 정본 PDF 다운로드 버튼 완비
 * - 29개 VIP 전수 서술형 섹션 (원국/격국/신살/대운/세운, A/B 대안, 업무변경 기록표, 4주 로드맵)
 * - 디지털 금고 보관 UI
 */

import { resolveBirthDate } from '../modules/birth-date/index.js';
import { formatBirthTime, resolveBirthTime } from '../modules/birth-time/index.js';
import { AppStateData } from '../state/app-state.js';
import { AuthService } from '../state/auth-service.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { canViewTier } from '../modules/entitlement/index.js';
import { ReportRouterMapper } from '../modules/checkout/report-router-mapper.js';
import { appState } from '../state/app-state.js';
import {
  buildDynamicDaewunProps,
  buildDynamicMonthlyScores,
  buildDynamicVisualChartProps,
  extractReportContext,
  getPremiumReportMarkdown,
  renderNarrativeReport,
  splitRenderedNarrativeByChapters,
} from '../components/tier-templates.js';
import { renderMiniSajuPillarsCard, renderEmptySajuGuideView } from '../components/common-components.js';
import { renderPdfReportCover } from '../components/PdfPrintCover.js';
import { renderMabosalStoryBanner, renderIntroSectorMabosalCard } from '../components/MabosalStoryBanner.js';
import {
  renderCheonmyeongwonFiveElementsMultiBar,
  renderDaewunLifeCycleChart,
  renderSplineMonthlyChart,
} from '../components/VisualCharts.js';
import {
  ensurePaidReportSnapshot,
  injectInlineMabosalDeepDrawers,
  renderPaidFiveAxisKpiBoard,
  renderPaidLifetimeTalismanCard,
  renderPaidSealSecretsSuite,
  renderPaidStickyActBar,
} from '../components/PaidReportEnhancementSuite.js';

function renderVipActDivider(num: string, title: string, sub: string): string {
  return `
    <div class="paid-act-divider">
      <span class="paid-act-num">PART ${num}</span>
      <h2 class="paid-act-title">${title}</h2>
      <p class="paid-act-sub">${sub}</p>
    </div>
  `;
}

export function renderPremiumResultView(state: AppStateData): string {
  const hasValidOrder = canViewTier('PREMIUM');

  if (!hasValidOrder) {
    return `
      <div class="result-view-container" style="max-width: 580px; margin: 3rem auto; padding: 2rem 1.5rem; text-align: center;">
        <div style="background: rgba(14, 18, 28, 0.85); border: 1.5px solid rgba(242, 202, 80, 0.35); border-radius: 18px; padding: 3rem 1.5rem; box-shadow: 0 12px 40px rgba(0,0,0,0.6);">
          <div style="width: 60px; height: 60px; border-radius: 50%; background: rgba(242, 202, 80, 0.12); border: 1px solid var(--primary); display: flex; align-items: center; justify-content: center; margin: 0 auto 1.25rem; color: var(--primary);">
            <span class="material-symbols-outlined" style="font-size: 32px;">lock</span>
          </div>
          <h2 style="font-size: 1.45rem; font-weight: 800; color: #fff; margin: 0 0 0.6rem 0;">
            마보살 VIP 심층 사주 리포트
          </h2>
          <p style="font-size: 0.9rem; color: #cbd5e1; line-height: 1.6; margin: 0 0 2rem 0;">
            본 리포트는 29개 챕터 전수 완결본으로, 정식 주문 및 결제 완료 후 열람하실 수 있습니다.
          </p>
          <button type="button" class="btn-select-product" data-tier="PREMIUM" style="width: 100%; padding: 1rem; border-radius: 10px; background: var(--primary); color: #1c1500; font-size: 1.05rem; font-weight: 800; border: none; cursor: pointer; box-shadow: 0 4px 18px rgba(242,202,80,0.35);">
            구매하기
          </button>
        </div>
      </div>
    `;
  }

  const session = state.sessionState;
  const pillars = session?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
  if (!pillars) {
    return renderEmptySajuGuideView('마보살 VIP 심층 사주 리포트');
  }

  const reportCtx = extractReportContext(state);
  const snap = ensurePaidReportSnapshot(state, reportCtx, 'PREMIUM');
  const narrativeMarkdown = getPremiumReportMarkdown(reportCtx);
  const fullNarrativeHtml = injectInlineMabosalDeepDrawers(
    renderNarrativeReport(narrativeMarkdown, { omitFiveElementList: true }),
    snap
  );
  const [act1Html, act2Html, act3Html, act4Html, act5Html] = splitRenderedNarrativeByChapters(
    fullNarrativeHtml,
    [5, 13, 19, 26]
  );

  const savedProf = UserSajuStore.getProfile();
  const user = AuthService.getCurrentUser();
  const userName = state.userName || savedProf?.userName || (user.role !== 'guest' ? user.name : '의뢰인');
  const curGender = state.gender || savedProf?.gender || 'female';
  const genderTag = curGender === 'female' ? '坤命 · 陰' : '乾命 · 陽';
  const birth = resolveBirthDate(state, '1995-04-12');
  const bTime = formatBirthTime(resolveBirthTime(state));
  const birthSummary = `${birth.birthDate} ${bTime} · ${birth.calendarLabel}`;

  const dynCharts = buildDynamicVisualChartProps(
    reportCtx,
    `${pillars.day.stem}${pillars.day.branch} 일주`,
    ['#천명주도', '#황금대운', '#위기돌파', '#최고의사결정', '#평생보관']
  );

  return `
  <div class="result-view-container paid-result-view premium-result-view" style="max-width: 640px; width: 100%; margin: 0 auto; padding: 0 1rem 4rem; box-sizing: border-box;">
    ${renderPdfReportCover({
      tierLabel: 'VIP PREMIUM · 29 CHAPTERS',
      reportTitle: '마보살 프리미엄 정밀 사주 리포트',
      reportSubtitle: '원국·격국·신살·대운·세운 전수 분석, 현실 갈림길 A/B 대조, 4주 단계별 실행 로드맵 완결판입니다.',
      userName,
      genderTag,
      birthSummary,
      dayPillar: `${pillars.day.stem}${pillars.day.branch} 일주`,
      chapterCount: 29,
    })}

    <!-- 최상단 고정 5대단원 탭 (모바일 1줄) -->
    ${renderPaidStickyActBar({
      token: snap.token,
      tabs: [
        { target: 'vip-act-1', label: '원국·오행' },
        { target: 'vip-act-2', label: '직업·재물' },
        { target: 'vip-act-3', label: '대운·세운' },
        { target: 'vip-act-4', label: '2027·신살' },
        { target: 'vip-act-5', label: '비책·개운패' },
      ],
    })}

    <!-- 히어로 컷 -->
    ${renderMabosalStoryBanner({
      image: '/assets/webtoon/scene-classic.jpg',
      badge: `VIP 통합 마스터 29장 · ${birthSummary}`,
      title: `${userName}님을 위한 최고위 운명 완결판`,
      dialogue: `"${userName}님, 평생 대운의 큰 물줄기부터 갈림길 A/B 대조, 4주 실행 로드맵까지 단 한 글자도 빼놓지 않고 29장에 정성껏 담아냈습니다."`,
    })}

    <!-- PART 01: 원국 · 오행 · 격국 (1~4장) -->
    <section id="vip-act-1" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderVipActDivider('01', '원국과 오행의 마스터 설계도', 'VIP 5대 천명 역량 · 4주 8자 원국표 · 오행 분포 · 1~4장')}
      ${renderPaidFiveAxisKpiBoard(reportCtx, 'VIP 마스터 5대 천명 역량')}
      ${renderIntroSectorMabosalCard('pillars', userName)}
      ${renderMiniSajuPillarsCard({
        year: pillars.year,
        month: pillars.month,
        day: pillars.day,
        hour: pillars.hour,
      })}
      ${renderIntroSectorMabosalCard('elements', userName)}
      ${renderCheonmyeongwonFiveElementsMultiBar(dynCharts.fiveElements)}
      <div class="product-sections-container premium-sections-body">
        ${act1Html}
      </div>
    </section>

    <!-- PART 02: 직업 · 재물 · 인연 · 관계 (5~12장) -->
    <section id="vip-act-2" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderVipActDivider('02', '직업 · 재물 · 인연 정밀 분석', '타고난 승부처와 자산·관계의 핵심 구조 (5~12장)')}
      <div class="product-sections-container premium-sections-body">
        ${act2Html}
      </div>
    </section>

    <!-- PART 03: 10년 대운 & 세운 흐름 (13~18장) -->
    <section id="vip-act-3" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderVipActDivider('03', '10년 대운과 3개년 전환점', '대운 곡선 차트와 13~18장 시기별 전략')}
      ${renderDaewunLifeCycleChart(buildDynamicDaewunProps(state))}
      <div class="product-sections-container premium-sections-body">
        ${act3Html}
      </div>
    </section>

    <!-- PART 04: 2027 월별 파동 & 신살·A/B 결단 (19~25장) -->
    <section id="vip-act-4" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderVipActDivider('04', '2027 월별 파동과 신살·A/B 전략', '2027 세운 차트와 19~25장 정밀 결단 가이드')}
      ${renderSplineMonthlyChart({
        yearTitle: '2027 정미년(丁未年) 세운',
        subTitle: '1월(壬寅)~12월(癸丑) 12절기 월별 에너지 파동',
        data: buildDynamicMonthlyScores(state, 2027),
      })}
      <div class="product-sections-container premium-sections-body">
        ${act4Html}
      </div>
    </section>

    <!-- PART 05: 4주 로드맵 · 봉인 비책 · 평생 개운패 (26~29장) -->
    <section id="vip-act-5" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderVipActDivider('05', '4주 실행 로드맵 & 평생 소장', '26~29장 최종 처방 · 봉인 비책 3선 · 천명 호신 개운패')}
      <div class="product-sections-container premium-sections-body">
        ${act5Html}
      </div>
      <div id="pr-sec-seals">
        ${renderIntroSectorMabosalCard('seals', userName)}
        ${renderPaidSealSecretsSuite(state, reportCtx, userName, 'vip')}
      </div>
      <div id="pr-sec-talisman">
        ${renderIntroSectorMabosalCard('talisman', userName)}
        ${renderPaidLifetimeTalismanCard({
          state,
          ctx: reportCtx,
          userName,
          tierBadge: 'VIP 통합 마스터 29장 완결본',
          token: snap.token,
        })}
      </div>
      ${renderIntroSectorMabosalCard('vault', userName)}
      <section class="no-print paid-footer-save-bar" style="margin: 0 0 2rem; padding: 1.25rem 1.2rem; border-radius: 16px; background: rgba(15, 20, 34, 0.92); border: 1px solid rgba(242, 202, 80, 0.28); text-align: center;">
        <p style="margin: 0 0 0.9rem; font-size: 0.88rem; color: #cbd5e1; line-height: 1.55;">
          이 VIP 완결 리포트는 고유 링크나 PDF로 평생 소장하실 수 있습니다.
        </p>
        <div style="display: flex; gap: 0.55rem; justify-content: center; flex-wrap: wrap;">
          <button type="button" class="btn-y27-copy-link" data-y27-token="${snap.token}" style="flex: 1; min-width: 150px; padding: 0.75rem 1.15rem; border-radius: 10px; border: none; background: var(--primary); color: #1a1300; font-size: 0.88rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem;">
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
  </div>
  `;
}
