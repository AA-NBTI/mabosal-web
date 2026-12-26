/**
 * 상충·마·살 특화 독립 전용 결과지 화면 (79,900원) - 천명원 통일 디자인 시스템
 * - 천명원 폰트 (Noto Serif KR + Space Grotesk + Pretendard)
 * - 4주 8자 만세력 미니 원국 카드 + 오행 멀티바 + 일주 아키타입 카드
 * - 소장용 TXT 다운로드 + 정본 PDF 다운로드 버튼 탑재
 * - 20개 특화 서술형 섹션 (축진파/인사해, 원국 관계 지도, 갈등 방어 대화법)
 */

import { resolveBirthDate } from '../modules/birth-date/index.js';
import { formatBirthTime, resolveBirthTime } from '../modules/birth-time/index.js';
import { AppStateData } from '../state/app-state.js';
import { buildDynamicVisualChartProps, extractNarrativeTocItems, extractReportContext, getConflictMalSalReportMarkdown, renderNarrativeReport, renderReportTocBox } from '../components/tier-templates.js';
import { renderMiniSajuPillarsCard, renderAffiliatePromoBanner, renderEmptySajuGuideView } from '../components/common-components.js';
import { renderPdfReportCover } from '../components/PdfPrintCover.js';
import { renderMabosalStoryBanner, renderIntroSectorMabosalCard } from '../components/MabosalStoryBanner.js';
import { renderCheonmyeongwonFiveElementsMultiBar, renderCheonmyeongwonDayMasterArchetype } from '../components/VisualCharts.js';
import { renderStoreProductButton } from './pages/CategoryCommon.js';
import {
  ensurePaidReportSnapshot,
  renderPaidAiDeepExpansionHub,
  renderPaidFiveAxisKpiBoard,
  renderPaidLifetimeTalismanCard,
  renderPaidSealSecretsSuite,
  renderPaidStickyActBar,
} from '../components/PaidReportEnhancementSuite.js';

export function renderConflictResultView(state: AppStateData): string {
 const session = state.sessionState;
 const pillars = session?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
 if (!pillars) {
  return renderEmptySajuGuideView('상충·마·살 특화 리포트');
 }

 const reportCtx = extractReportContext(state);
 const narrativeMarkdown = getConflictMalSalReportMarkdown(reportCtx);
 const narrativeHtml = renderNarrativeReport(narrativeMarkdown);
 const tocHtml = renderReportTocBox(extractNarrativeTocItems(narrativeMarkdown), '상충·마·살 특화 목차');

 const userName = state.userName || (state.userTroubleText ? '의뢰인' : '홍길동');
 const genderTag = state.gender === 'female' ? '坤命 · 陰' : '乾命 · 陽';
 const birthSummary = state.sessionState?.request?.birthDate
 ? `${resolveBirthDate(state, state.sessionState.request.birthDate).birthDate} ${formatBirthTime(resolveBirthTime(state))} · ${resolveBirthDate(state, state.sessionState.request.birthDate).calendarLabel}`
 : '1993.08.15 14:30 · 양력 (31세)';


 return `
 <div class="result-view-container conflict-result-view" style="max-width: 580px; margin: 0 auto; padding: 1.25rem 1rem 4rem; font-family: var(--font-body);">
 ${renderPdfReportCover({
   tierLabel: 'CONFLICT & MAL-SAL · 20 CHAPTERS',
   reportTitle: '마보살 상충·마·살 특화 분석 리포트',
   reportSubtitle: `${reportCtx.primaryNatalRelTitle} · ${reportCtx.primarySinsalName} 중심 원국 역동, 퇴사 vs 잔류 4주 점검표, 갈등 방어 대화법 집중 분석 완결본입니다.`,
   userName,
   genderTag,
   birthSummary,
   dayPillar: `${pillars.day.stem}${pillars.day.branch} 일주`,
   chapterCount: 20,
 })}
 <!-- 최상단 서비스 타이틀 & 다운로드 버튼군 -->
 <div style="margin-bottom: 1.5rem; text-align: left;">
 <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.5rem;">
 <span class="card-badge gold-badge" style="font-family: var(--font-display); font-size: 0.78rem; padding: 0.2rem 0.65rem; background: rgba(242, 202, 80, 0.15); color: var(--primary); border: 1px solid rgba(242, 202, 80, 0.35); border-radius: 6px; font-weight: 700;">
 CONFLICT &amp; MAL-SAL · 20 CHAPTERS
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
 마보살 상충·마·살 특화 분석 리포트
 </h1>
 <p style="color: var(--text-muted); font-size: 0.88rem; margin: 0; line-height: 1.5;">
 원국 역동(${reportCtx.primaryNatalRelTitle}) 및 ${reportCtx.primarySinsalName} 위치 정밀 해독, 퇴사 vs 잔류 4주 점검표, 갈등 방어 대화법 집중 분석 완결본입니다.
 </p>
 </div>

 ${renderMabosalStoryBanner({
   image: '/assets/webtoon/scene-conflict.jpg',
   badge: '상충·마·살 특화 방비서 · 20 CHAPTERS',
   title: `흐름을 막는 마기(魔氣)를 걷어내다`,
   dialogue: `"이유 없이 부딪히고 꼬이는 시기에는 원국 속 상충과 마(魔)의 결을 먼저 읽으셔야 합니다. 피해야 할 함정과 정면 돌파의 시기를 정확히 나누어 두었으니 차분히 참고해 보십시오."`,
 })}

 ${(() => {
   const snap = ensurePaidReportSnapshot(state, reportCtx, 'CONFLICT_MALSAL');
   return renderPaidStickyActBar({
     token: snap.token,
     tabs: [
       { target: 'pr-overview', label: '방비 지수' },
       { target: 'nsec-1', label: '원국 역동' },
       { target: 'nsec-6', label: '2026~2028' },
       { target: 'nsec-10', label: '신살·4주점검' },
       { target: 'pr-seals', label: '봉인 비책' },
       { target: 'pr-ai-hub', label: 'AI 초장문' },
       { target: 'pr-talisman', label: '호신개운패' },
     ],
   });
 })()}

 <div id="pr-overview" style="scroll-margin-top:112px;">
 <!-- 리포트 최상단 숫자 목차 -->
 ${tocHtml}
 ${renderPaidFiveAxisKpiBoard(reportCtx, '상충·마(魔) 방비 5대 역량')}
 </div>

 ${renderIntroSectorMabosalCard('pillars')}
 <!-- 공통 1: 사주 4주 8자 만세력 미니 원국 카드 -->
 ${renderMiniSajuPillarsCard({
 year: pillars.year,
 month: pillars.month,
 day: pillars.day,
 hour: pillars.hour,
 })}

 <!-- 천명원 5번 규격: 오행 에너지 분포도 & 일주 본원 핵심 성향 카드 -->
 ${(() => {
 const dynCharts = buildDynamicVisualChartProps(reportCtx, `${pillars.day.stem}${pillars.day.branch} 일주`, ['#갈등방어', '#상충극복', '#현실대안', '#멘탈방어', '#타이밍']);
 return `
 ${renderIntroSectorMabosalCard('elements')}
 ${renderCheonmyeongwonFiveElementsMultiBar(dynCharts.fiveElements)}
 ${renderIntroSectorMabosalCard('daymaster')}
 ${renderCheonmyeongwonDayMasterArchetype(dynCharts.dayMasterArchetype)}
 `;
 })()}

 <!-- 20개 상충마살 특화 서술형 결과지 본문 -->
 <div class="product-sections-container conflict-sections-body" style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 2rem;">
 ${narrativeHtml}
 </div>

 ${(() => {
   const snap = ensurePaidReportSnapshot(state, reportCtx, 'CONFLICT_MALSAL');
   return `
     ${renderPaidSealSecretsSuite(state, reportCtx, userName, 'conflict')}
     ${renderPaidAiDeepExpansionHub(snap, userName)}
     ${renderPaidLifetimeTalismanCard({
       state,
       ctx: reportCtx,
       userName,
       tierBadge: '상충·마기 방비서 20장 정본',
       token: snap.token,
     })}
   `;
 })()}

 <!-- 하단: VIP 프리미엄 업그레이드 연계 카드 -->
 <div class="no-print" style="background: rgba(242, 202, 80, 0.08); border: 1px solid rgba(242, 202, 80, 0.35); border-radius: 14px; padding: 1.5rem; margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
 <div>
 <div style="font-size: 0.82rem; font-weight: 700; color: var(--primary); margin-bottom: 0.25rem;">
 마보살 최고급 VIP 전수 풀이
 </div>
 <div style="font-family: var(--font-serif); font-size: 1.15rem; font-weight: 700; color: #dfe2f1; margin-bottom: 0.35rem;">
 프리미엄 정밀 사주 진단 (29개 섹션 완비)
 </div>
 <div style="font-size: 0.82rem; color: var(--text-muted);">
 원국·격국·신살·대운·세운 전수 분석과 현실 딜레마 A/B 대안, 4주 실행 로드맵 완비
 </div>
 </div>
 ${renderStoreProductButton({
   productId: 'prod-paid-saju-vip',
   label: '구매하기',
   style: 'padding: 0.65rem 1.25rem; font-weight: 700; font-size: 0.88rem;',
   extraAttrs: 'data-title="마보살 프리미엄 정밀 사주 진단" data-price="149900" data-original="250000"',
 })}
 </div>

 <!-- 공통 2: 마보살 파트너스 제휴 마케팅 배너 -->
 ${renderAffiliatePromoBanner()}
 </div>
 `;
}
