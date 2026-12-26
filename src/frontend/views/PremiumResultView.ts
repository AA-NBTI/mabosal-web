/**
 * 마보살 프리미엄 정밀 사주 진단 독립 전용 결과지 화면 (149,900원) - 천명원 통일 디자인 시스템
 * - 천명원 폰트 (Noto Serif KR + Space Grotesk + Pretendard)
 * - 4주 8자 만세력 미니 원국 카드 + 오행 멀티바 + 일주 아키타입 카드
 * - 소장용 TXT 다운로드 + 정본 PDF 다운로드 버튼 완비
 * - 29개 VIP 전수 서술형 섹션 (원국/격국/신살/대운/세운, A/B 대안, 업무변경 기록표, 4주 로드맵)
 * - 디지털 금고 보관 UI
 */

import { AppStateData } from '../state/app-state.js';
import { AuthService } from '../state/auth-service.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { canViewTier } from '../modules/entitlement/index.js';
import { ReportRouterMapper } from '../modules/checkout/report-router-mapper.js';
import { appState } from '../state/app-state.js';
import { buildDynamicDaewunProps, buildDynamicMonthlyScores, buildDynamicVisualChartProps, extractNarrativeTocItems, extractReportContext, getPremiumReportMarkdown, renderNarrativeReport, renderReportTocBox } from '../components/tier-templates.js';
import { renderMiniSajuPillarsCard, renderAffiliatePromoBanner, renderEmptySajuGuideView } from '../components/common-components.js';
import { renderPdfReportCover } from '../components/PdfPrintCover.js';
import { renderMabosalStoryBanner, renderIntroSectorMabosalCard } from '../components/MabosalStoryBanner.js';
import { renderCheonmyeongwonFiveElementsMultiBar, renderCheonmyeongwonDayMasterArchetype, renderDaewunLifeCycleChart, renderSplineMonthlyChart } from '../components/VisualCharts.js';
import {
  ensurePaidReportSnapshot,
  renderPaidAiDeepExpansionHub,
  renderPaidFiveAxisKpiBoard,
  renderPaidLifetimeTalismanCard,
  renderPaidSealSecretsSuite,
  renderPaidStickyActBar,
} from '../components/PaidReportEnhancementSuite.js';

export function renderPremiumResultView(state: AppStateData): string {
  // [보안 게이트키퍼] 정식 결제 완료 주문(StoreOrder) 검증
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
 const narrativeMarkdown = getPremiumReportMarkdown(reportCtx);
 const narrativeHtml = renderNarrativeReport(narrativeMarkdown);
 const tocHtml = renderReportTocBox(extractNarrativeTocItems(narrativeMarkdown), 'VIP 프리미엄 리포트 목차');

 const savedProf = UserSajuStore.getProfile();
 const user = AuthService.getCurrentUser();
  const userName = state.userName || savedProf?.userName || (user.role !== 'guest' ? user.name : '의뢰인');
 const curGender = state.gender || savedProf?.gender || 'female';
 const genderTag = curGender === 'female' ? '坤命 · 陰' : '乾命 · 陽';
 const bDate = state.sessionState?.request?.birthDate || savedProf?.solarBirthDate || '1995.04.12';
 const bTime = state.sessionState?.request?.birthTime || savedProf?.birthTime || '09:20';
 const calType = state.calendarType || savedProf?.calendarType || 'solar';
 const birthSummary = `${bDate} ${bTime} · ${calType === 'lunar' ? '음력' : '양력'}`;


 return `
 <div class="result-view-container premium-result-view" style="max-width: 580px; margin: 0 auto; padding: 1.25rem 1rem 4rem; font-family: var(--font-body);">
 ${renderPdfReportCover({
   tierLabel: 'VIP PREMIUM · 29 CHAPTERS',
   reportTitle: '마보살 프리미엄 정밀 사주 리포트',
   reportSubtitle: '원국·격국·신살·대운·세운 전수 분석, 현실 딜레마 A/B 대조표, 업무 변경 기록표 양식, 4주차 단계별 실행 로드맵 완결판입니다.',
   userName,
   genderTag,
   birthSummary,
   dayPillar: `${pillars.day.stem}${pillars.day.branch} 일주`,
   chapterCount: 29,
 })}
 <!-- 최상단 서비스 타이틀 & 다운로드 버튼군 -->
 <div style="margin-bottom: 1.5rem; text-align: left;">
 <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.5rem;">
 <span class="card-badge gold-badge" style="font-family: var(--font-display); font-size: 0.78rem; padding: 0.2rem 0.65rem; background: rgba(242, 202, 80, 0.15); color: var(--primary); border: 1px solid rgba(242, 202, 80, 0.35); border-radius: 6px; font-weight: 700;">
 VIP PREMIUM · 29 CHAPTERS
 </span>
 <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
 <button type="button" class="btn-cta-secondary btn-download-txt" style="padding: 0.4rem 0.75rem; font-size: 0.8rem; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.4); color: var(--primary); border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 0.25rem;">
 <span class="material-symbols-outlined" style="font-size: 16px;">description</span>
 소장용 TXT 다운로드
 </button>
 <button type="button" class="btn-cta-secondary btn-download-pdf" style="padding: 0.4rem 0.75rem; font-size: 0.8rem; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 0.25rem;">
 <span class="material-symbols-outlined" style="font-size: 16px;">print</span>
 PDF 인쇄
 </button>
 </div>
 </div>
 <h1 style="font-family: var(--font-serif); font-size: 1.65rem; font-weight: 700; color: #dfe2f1; margin: 0 0 0.35rem 0;">
 마보살 프리미엄 정밀 사주 리포트
 </h1>
 <p style="color: var(--text-muted); font-size: 0.88rem; margin: 0; line-height: 1.5;">
 원국·격국·신살·대운·세운 전수 분석, 현실 딜레마 A/B 대조표, 업무 변경 기록표 양식, 4주차 단계별 실행 로드맵 완결판입니다.
 </p>
 </div>

 ${renderMabosalStoryBanner({
   image: '/assets/webtoon/scene-classic.jpg',
   badge: 'VIP 통합 마스터 · 29 CHAPTERS',
   title: `${userName}님을 위한 최고위 운명 완결판`,
   dialogue: `"${userName}님, 평생 대운의 큰 물줄기부터 현실 딜레마 A/B 대조, 4주 실행 로드맵까지 단 한 글자도 빼놓지 않고 29장에 정성껏 담아냈습니다."`,
 })}

 ${(() => {
   const snap = ensurePaidReportSnapshot(state, reportCtx, 'PREMIUM');
   return renderPaidStickyActBar({
     token: snap.token,
     tabs: [
       { target: 'pr-overview', label: 'VIP 지수' },
       { target: 'nsec-1', label: '원국·십신' },
       { target: 'nsec-5', label: '직업·재물·관계' },
       { target: 'nsec-13', label: '대운·2027월력' },
       { target: 'nsec-19', label: '신살·로드맵' },
       { target: 'pr-seals', label: '봉인 비책' },
       { target: 'pr-ai-hub', label: 'AI 초장문' },
       { target: 'pr-talisman', label: '호신개운패' },
     ],
   });
 })()}

 <div id="pr-overview" style="scroll-margin-top:112px;">
 <!-- 리포트 최상단 숫자 목차 -->
 ${tocHtml}
 ${renderPaidFiveAxisKpiBoard(reportCtx, 'VIP 마스터 5대 천명 역량 & 상위 백분율')}
 </div>

 ${renderIntroSectorMabosalCard('pillars', userName)}
 <!-- 공통 1: 사주 4주 8자 만세력 미니 원국 카드 -->
 ${renderMiniSajuPillarsCard({
 year: pillars.year,
 month: pillars.month,
 day: pillars.day,
 hour: pillars.hour,
 })}

 <!-- 천명원 5번 규격: 오행 에너지 분포도 & 일주 본원 핵심 성향 카드 + 대운·2027 월운 차트 -->
 ${(() => {
 const dynCharts = buildDynamicVisualChartProps(reportCtx, `${pillars.day.stem}${pillars.day.branch} 일주`, ['#천명주도', '#황금대운', '#위기돌파', '#최고의사결정', '#평생보관']);
 return `
 ${renderIntroSectorMabosalCard('elements', userName)}
 ${renderCheonmyeongwonFiveElementsMultiBar(dynCharts.fiveElements)}
 ${renderIntroSectorMabosalCard('daymaster', userName)}
 ${renderCheonmyeongwonDayMasterArchetype(dynCharts.dayMasterArchetype)}
 ${renderDaewunLifeCycleChart(buildDynamicDaewunProps(state))}
 ${renderSplineMonthlyChart({
   yearTitle: '2027 정미년(丁未年) 세운',
   subTitle: '1월(壬寅)~12월(癸丑) 12절기 월별 에너지 파동',
   data: buildDynamicMonthlyScores(state, 2027),
 })}
 `;
 })()}

 <!-- 29개 VIP 전수 서술형 결과지 본문 -->
 <div class="product-sections-container premium-sections-body" style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 2rem;">
 ${narrativeHtml}
 </div>

 ${(() => {
   const snap = ensurePaidReportSnapshot(state, reportCtx, 'PREMIUM');
   return `
     ${renderPaidSealSecretsSuite(state, reportCtx, userName, 'vip')}
     ${renderPaidAiDeepExpansionHub(snap, userName)}
     ${renderPaidLifetimeTalismanCard({
       state,
       ctx: reportCtx,
       userName,
       tierBadge: 'VIP 통합 마스터 29장 완결본',
       token: snap.token,
     })}
   `;
 })()}

 <!-- 디지털 금고 및 영구 보관 카드 -->
 <div class="no-print" style="background: linear-gradient(135deg, rgba(242, 202, 80, 0.12), rgba(15, 19, 29, 0.95)); border: 1px solid rgba(242, 202, 80, 0.4); border-radius: 14px; padding: 1.5rem; margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
 <div>
 <div style="font-size: 0.82rem; font-weight: 700; color: var(--primary); margin-bottom: 0.25rem;">
 ️ 사주 리포트 온라인 영구 보관
 </div>
 <div style="font-family: var(--font-serif); font-size: 1.12rem; font-weight: 700; color: #dfe2f1; margin-bottom: 0.35rem;">
 평생 열람 가능한 A4 정본 문서 보관함
 </div>
 <div style="font-size: 0.82rem; color: var(--text-muted);">
 언제든 대시보드 주문내역에서 재열람하거나 PDF/TXT로 소장하실 수 있습니다.
 </div>
 </div>
 <div style="display: flex; gap: 0.5rem;">
 <button type="button" class="btn-cta-primary btn-download-txt" style="padding: 0.65rem 1rem; font-weight: 700; font-size: 0.85rem;">
 소장용 TXT 받기
 </button>
 <button type="button" class="btn-cta-secondary btn-download-pdf" style="padding: 0.65rem 1rem; font-weight: 700; font-size: 0.85rem;">
 ️ PDF 인쇄하기
 </button>
 </div>
 </div>

 <!-- 공통 2: 마보살 파트너스 제휴 마케팅 배너 -->
 ${renderAffiliatePromoBanner()}
 </div>
 `;
}
