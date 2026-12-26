/**
 * 유료 사주풀이 — 심층 분석 독립 전용 결과지 화면 (39,900원)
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
import { buildDynamicDaewunProps, buildDynamicMonthlyScores, buildDynamicVisualChartProps, extractNarrativeTocItems, extractReportContext, getPaidReportMarkdown, renderNarrativeReport, renderReportTocBox } from '../components/tier-templates.js';
import { renderMiniSajuPillarsCard, renderEmptySajuGuideView } from '../components/common-components.js';
import { renderPdfReportCover } from '../components/PdfPrintCover.js';
import { renderMabosalStoryBanner, renderIntroSectorMabosalCard } from '../components/MabosalStoryBanner.js';
import {
  ensurePaidReportSnapshot,
  renderPaidAiDeepExpansionHub,
  renderPaidFiveAxisKpiBoard,
  renderPaidLifetimeTalismanCard,
  renderPaidSealSecretsSuite,
  renderPaidStickyActBar,
} from '../components/PaidReportEnhancementSuite.js';
import { renderYear2027TwelveMonthAlmanacSection } from './Year2027StoryEngine.js';
import {
 renderDaewunLifeCycleChart,
 renderSplineMonthlyChart,
 renderGoldProgressRing,
 renderCheonmyeongwonLifeAspectsAccordion,
 renderCheonmyeongwonFiveElementsMultiBar,
 renderCheonmyeongwonDayMasterArchetype,
 renderCheonmyeongwonDailyDashboard,
 renderCheonmyeongwonArchiveVault,
} from '../components/VisualCharts.js';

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
          <h2 style="font-size: 1.45rem; font-weight: 800; color: #fff; margin: 0 0 0.6rem 0;">
            마보살 운명 설계서 &amp; 2027 완전 분석판 (34,900원)
          </h2>
          <p style="font-size: 0.9rem; color: #cbd5e1; line-height: 1.6; margin: 0 0 2rem 0;">
            본 리포트는 18막 풀컬러 스토리와 2027 정미년 12절기 전월 월력, 봉인 비책 및 AI 초장문 서사가 통합된 단일 완결판으로, 결제 완료 후 열람하실 수 있습니다.
          </p>
          <button type="button" class="btn-select-product" data-tier="PAID" style="width: 100%; padding: 1rem; border-radius: 10px; background: var(--primary); color: #1c1500; font-size: 1.05rem; font-weight: 800; border: none; cursor: pointer; box-shadow: 0 4px 18px rgba(242,202,80,0.35);">
            구매하기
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
 const narrativeMarkdown = getPaidReportMarkdown(reportCtx);
 const narrativeHtml = renderNarrativeReport(narrativeMarkdown);
 const tocHtml = renderReportTocBox(extractNarrativeTocItems(narrativeMarkdown), '심층 사주풀이 목차');

 const savedProf = UserSajuStore.getProfile();
 const user = AuthService.getCurrentUser();
  const userName = state.userName || savedProf?.userName || (user.role !== 'guest' ? user.name : '의뢰인');
 const curGender = state.gender || savedProf?.gender || 'female';
 const genderTag = curGender === 'female' ? '坤命 · 陰' : '乾命 · 陽';
 const birth = resolveBirthDate(state, '1995-04-12');
 const bTime = formatBirthTime(resolveBirthTime(state));
 const birthSummary = `${birth.birthDate} ${bTime} · ${birth.calendarLabel}`;

 return `
 <div class="result-view-container paid-result-view" style="max-width: 900px; margin: 0 auto; padding: 1.5rem 1.25rem 4rem;">
 ${renderPdfReportCover({
   tierLabel: '단일 올인원 완결판 · 18막 스토리 & 2027 12절기',
   reportTitle: '마보살 운명 설계서 — 평생 원국 & 2027 완전 분석판',
   reportSubtitle: '4주 8자 평생 원국·격국·용신·대운 18막 풀컬러 해설과 2027 정미년 1~12월 전월 정밀 월력, 봉인 비책 완결본입니다.',
   userName,
   genderTag,
   birthSummary,
   dayPillar: `${pillars.day.stem}${pillars.day.branch} 일주`,
   chapterCount: 18,
 })}
 <!-- 최상단 서비스 타이틀 & 다운로드 버튼군 -->
 <div class="no-print" style="margin-bottom: 1.5rem; text-align: left;">
 <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.5rem;">
 <span class="card-badge gold-badge" style="font-size: 0.82rem; padding: 0.2rem 0.65rem; background: rgba(242, 202, 80, 0.15); color: var(--primary); border: 1px solid rgba(242, 202, 80, 0.35); border-radius: 6px; font-weight: 700;">
 ✦ 단일 시그니처 완결판 · 34,900원 정본
 </span>
 <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
 <button class="btn-cta-secondary btn-download-txt" style="padding: 0.4rem 0.85rem; font-size: 0.82rem; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.4); color: var(--primary); border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 0.3rem;">
 <span class="material-symbols-outlined" style="font-size: 16px;">description</span>
 소장용 TXT 다운로드
 </button>
 <button class="btn-cta-secondary btn-download-pdf" style="padding: 0.4rem 0.85rem; font-size: 0.82rem; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.4); color: var(--primary); border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 0.3rem;">
 <span class="material-symbols-outlined" style="font-size: 16px;">picture_as_pdf</span>
 PDF 저장
 </button>
 
 </div>
 </div>
 <h1 style="font-size: 1.75rem; font-weight: 800; color: var(--primary); margin: 0 0 0.35rem 0; word-break: keep-all;">
 마보살 운명 설계서 — 평생 원국 &amp; 2027 정미년 완전 분석판
 </h1>
 <p style="color: var(--text-muted); font-size: 0.92rem; margin: 0; line-height: 1.55;">
 평생 4주 원국·격국·용신·대운 18막 스토리텔링과 2027 정미년 1~12월 전월 정밀 월력, 봉인 비책 및 AI 초장문 서사를 하나로 통합한 완결본입니다.
 </p>
 </div>



 ${renderMabosalStoryBanner({
   image: '/assets/webtoon/scene-classic.jpg',
   badge: '마보살 단일 완결판 · 18막 스토리 × 2027 12절기 월력',
   title: `${userName}님의 평생 운명 설계서와 2027 정미년 비책을 봉인 해제하다`,
   dialogue: `"${userName}님, 타고난 여덟 글자의 평생 그릇부터 2027년 열두 달 매달의 길일과 승부처까지 단 한 권에 모두 담아두었습니다. 중요한 결정을 앞두실 때마다 이 설계서를 펼쳐보십시오."`,
 })}

 ${(() => {
   const snap = ensurePaidReportSnapshot(state, reportCtx, 'PAID');
   return renderPaidStickyActBar({
     token: snap.token,
     tabs: [
       { target: 'pr-overview', label: '운명 지수' },
       { target: 'nsec-1', label: '1~3막 본원' },
       { target: 'nsec-4', label: '4~9막 재물·인연' },
       { target: 'nsec-10', label: '10~18막 대운·처방' },
       { target: 'pr-almanac-2027', label: '2027 12개월 월력' },
       { target: 'pr-seals', label: '봉인 비책' },
       { target: 'pr-ai-hub', label: 'AI 초장문' },
       { target: 'pr-talisman', label: '호신개운패' },
     ],
   });
 })()}

 <div id="pr-overview" style="scroll-margin-top:112px;">
 <!-- 리포트 최상단 숫자 목차 -->
 ${tocHtml}

 <!-- [천명원 핵심 비주얼 1] 사주 성취 지수 골드 링 + 천기문식 5대 역량 점수 바 -->
 ${renderGoldProgressRing(reportCtx.rsiScore, '성취지수', reportCtx.rsiScore >= 85 ? '대도약과 재물 결실기' : '균형 조율과 내실 성장기')}
 ${renderPaidFiveAxisKpiBoard(reportCtx, '마보살 정통사주 5대 천명 역량')}
 </div>

 ${renderIntroSectorMabosalCard('pillars', userName)}
 <!-- 공통 1: 사주 4주 8자 만세력 미니 원국 카드 -->
 ${renderMiniSajuPillarsCard({
 year: pillars.year,
 month: pillars.month,
 day: pillars.day,
 hour: pillars.hour,
 })}

 <!-- 천명원 _5 규격 1: 오행(五行) 에너지 분포도 (Segmented Multi-Bar + 5대 뱃지 + 진단 메시지) -->
 ${(() => {
 const dynCharts = buildDynamicVisualChartProps(reportCtx, `${pillars.day.stem}${pillars.day.branch} 일주`);
 return `
 ${ModuleRegistry.isEnabled('five_elements_multibar') ? `${renderIntroSectorMabosalCard('elements', userName)}${renderCheonmyeongwonFiveElementsMultiBar(dynCharts.fiveElements)}` : ''}

 <!-- 천명원 _5 규격 2: 일주(日柱) 본원 핵심 성향 카드 & 기운 보완 처방 (풍수 & 라이프) -->
 ${ModuleRegistry.isEnabled('day_master_archetype') ? `${renderIntroSectorMabosalCard('daymaster', userName)}${renderCheonmyeongwonDayMasterArchetype(dynCharts.dayMasterArchetype)}` : ''}
 `;
 })()}

 <!-- [천명원 핵심 비주얼 2] 대운 10년 주기 라이프사이클 곡선 차트 -->
 ${ModuleRegistry.isEnabled('daewun_lifecycle_curve') ? renderDaewunLifeCycleChart(buildDynamicDaewunProps(state)) : ''}

 <!-- [천명원 핵심 비주얼 3] 2027 정미년 12개월 월운 스플라인 추이 SVG 차트 & 동적 영역 진단 -->
 ${(() => {
 const m2027 = buildDynamicMonthlyScores(state, 2027);
 const peakM = m2027.find(m => m.isPeak) || m2027[5];
 const dipM = m2027.find(m => m.isDip) || m2027[3];
 return `
   ${ModuleRegistry.isEnabled('spline_monthly_chart') ? renderSplineMonthlyChart({
     yearTitle: '2027 정미년(丁未年) 세운',
     subTitle: '1월(壬寅)~12월(癸丑) 12절기 월별 에너지 파동',
     data: m2027,
   }) : ''}
   ${renderCheonmyeongwonLifeAspectsAccordion({
     yongshin: reportCtx.yongshin,
     dominantElement: reportCtx.dominantElement,
     dayBranchLabel: reportCtx.dayBranchLabel,
     geokgukName: reportCtx.geokgukName,
     peakMonthText: `2027년 ${peakM.month}월(${peakM.stemBranch}월)`,
     dipMonthText: `2027년 ${dipM.month}월(${dipM.stemBranch}월)`,
   })}
 `;
 })()}

 <!-- 18개 심층 서술형 결과지 본문 (1~18막 전 챕터 풀컬러 고유 원화 연출) -->
 <div class="product-sections-container paid-sections-body" style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 2rem;">
 ${narrativeHtml}
 </div>

 <!-- 2027 정미년(丁未年) 1월~12월 전월 정밀 월력 캘린더 통합 수록 -->
 ${renderYear2027TwelveMonthAlmanacSection(state)}

 ${(() => {
   const snap = ensurePaidReportSnapshot(state, reportCtx, 'PAID');
   return `
     ${renderPaidSealSecretsSuite(state, reportCtx, userName, 'paid')}
     ${renderPaidAiDeepExpansionHub(snap, userName)}
     ${renderPaidLifetimeTalismanCard({
       state,
       ctx: reportCtx,
       userName,
       tierBadge: '운명 설계서 & 2027 완결판',
       token: snap.token,
     })}
   `;
 })()}

 <!-- [천명원 6번 & 4번 규격] 사주 리포트 마이페이지 [주문내역] 단일 확인 시스템 -->
 ${(() => {
 let orderCount = 1;
 try {
   orderCount = Math.max(1, UserOrderService.getCurrentUserOrderSummarySync().orders.length);
 } catch {
   orderCount = 1;
 }
 return `
 ${ModuleRegistry.isEnabled('archive_digital_vault') ? renderCheonmyeongwonArchiveVault({
 userName,
 totalRecordsCount: orderCount,
 }) : ''}
 `;
 })()}
 </div>
 `;
}
