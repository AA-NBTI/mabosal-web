/**
 * 정통 입문 사주 진단서 독립 전용 결과지 화면 (19,900원 · 13개 섹션 완결본)
 * - 4주 8자 만세력 미니 원국 카드 + 오행 에너지 분포도 + 일주 본원 핵심 성향
 * - 13개 입문 정밀 서술형 섹션 전체 수록 (무료 체험 4섹션과 명확히 분리)
 * - 결제 권한(canViewTier('ENTRY')) 게이트 및 소장용 TXT / A4 PDF 저장 지원
 */

import { AppStateData } from '../state/app-state.js';
import { AuthService } from '../state/auth-service.js';
import { ModuleRegistry } from '../state/module-registry.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { canViewTier } from '../modules/entitlement/index.js';
import {
  buildDynamicVisualChartProps,
  extractNarrativeTocItems,
  extractReportContext,
  getFreeReportMarkdown,
  renderNarrativeReport,
  renderReportTocBox,
} from '../components/tier-templates.js';
import { renderMiniSajuPillarsCard, renderAffiliatePromoBanner, renderEmptySajuGuideView } from '../components/common-components.js';
import { renderPdfReportCover } from '../components/PdfPrintCover.js';
import { renderMabosalStoryBanner, renderIntroSectorMabosalCard } from '../components/MabosalStoryBanner.js';
import {
  renderCheonmyeongwonFiveElementsMultiBar,
  renderCheonmyeongwonDayMasterArchetype,
} from '../components/VisualCharts.js';
import { renderStoreProductButton } from './pages/CategoryCommon.js';
import {
  ensurePaidReportSnapshot,
  renderPaidFiveAxisKpiBoard,
  renderPaidLifetimeTalismanCard,
  renderPaidSealSecretsSuite,
  renderPaidStickyActBar,
} from '../components/PaidReportEnhancementSuite.js';

export function renderEntryResultView(state: AppStateData): string {
  const hasValidOrder = canViewTier('ENTRY');

  if (!hasValidOrder) {
    return `
      <div class="result-view-container" style="max-width: 580px; margin: 3rem auto; padding: 2rem 1.5rem; text-align: center;">
        <div style="background: rgba(14, 18, 28, 0.85); border: 1.5px solid rgba(242, 202, 80, 0.35); border-radius: 18px; padding: 3rem 1.5rem; box-shadow: 0 12px 40px rgba(0,0,0,0.6);">
          <div style="width: 60px; height: 60px; border-radius: 50%; background: rgba(242, 202, 80, 0.12); border: 1px solid var(--primary); display: flex; align-items: center; justify-content: center; margin: 0 auto 1.25rem; color: var(--primary);">
            <span class="material-symbols-outlined" style="font-size: 32px;">lock</span>
          </div>
          <h2 style="font-size: 1.45rem; font-weight: 800; color: #fff; margin: 0 0 0.6rem 0;">
            마보살 정통 입문 사주 진단서 (19,900원)
          </h2>
          <p style="font-size: 0.9rem; color: #cbd5e1; line-height: 1.6; margin: 0 0 2rem 0;">
            본 리포트는 4주 원국표·오행 균형 분석과 13개 정밀 입문 해설 전체가 포함되어 있으며, 주문 및 결제 완료 후 열람하실 수 있습니다.
          </p>
          <button type="button" class="btn-select-product" data-tier="ENTRY" style="width: 100%; padding: 1rem; border-radius: 10px; background: var(--primary); color: #1c1500; font-size: 1.05rem; font-weight: 800; border: none; cursor: pointer; box-shadow: 0 4px 18px rgba(242,202,80,0.35);">
            구매하기
          </button>
        </div>
      </div>
    `;
  }

  const session = state.sessionState;
  const pillars = session?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
  if (!pillars) {
    return renderEmptySajuGuideView('정통 입문 사주 진단서');
  }

  const reportCtx = extractReportContext(state);
  const narrativeMarkdown = getFreeReportMarkdown(reportCtx);
  const narrativeHtml = renderNarrativeReport(narrativeMarkdown);
  const tocHtml = renderReportTocBox(extractNarrativeTocItems(narrativeMarkdown), '입문 사주 진단 목차');

  const savedProf = UserSajuStore.getProfile();
  const user = AuthService.getCurrentUser();
  const userName = state.userName || savedProf?.userName || (user.role !== 'guest' ? user.name : '의뢰인');
  const curGender = state.gender || savedProf?.gender || 'female';
  const genderTag = curGender === 'female' ? '坤命 · 陰' : '乾命 · 陽';
  const bDate = state.sessionState?.request?.birthDate || savedProf?.solarBirthDate || '1993.08.15';
  const bTime = state.sessionState?.request?.birthTime || savedProf?.birthTime || '14:30';
  const calType = state.calendarType || savedProf?.calendarType || 'solar';
  const birthSummary = `${bDate} ${bTime} · ${calType === 'lunar' ? '음력' : '양력'}`;

  return `
    <div class="result-view-container entry-result-view" style="max-width: 900px; margin: 0 auto; padding: 1.5rem 1.25rem 4rem;">
      ${renderPdfReportCover({
        tierLabel: '입문 정밀 진단 · 13 CHAPTERS',
        reportTitle: '마보살 정통 입문 사주 진단서',
        reportSubtitle: '4주 8자 원국표와 오행 과다·결핍 균형, 나의 강점·주의할 흐름·현실 행동 전략 13개 섹션 완결본입니다.',
        userName,
        genderTag,
        birthSummary,
        dayPillar: `${pillars.day.stem}${pillars.day.branch} 일주`,
        chapterCount: 13,
      })}

      <div class="no-print" style="margin-bottom: 1.5rem; text-align: left;">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.5rem;">
          <span class="card-badge gold-badge" style="font-size: 0.82rem; padding: 0.2rem 0.65rem; background: rgba(242, 202, 80, 0.15); color: var(--primary); border: 1px solid rgba(242, 202, 80, 0.35); border-radius: 6px; font-weight: 700;">
            입문 정밀 진단 · 13 CHAPTERS
          </span>
          <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
            <button type="button" class="btn-cta-secondary btn-download-txt" style="padding: 0.4rem 0.85rem; font-size: 0.82rem; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.4); color: var(--primary); border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 0.3rem;">
              <span class="material-symbols-outlined" style="font-size: 16px;">description</span>
              소장용 TXT 다운로드
            </button>
            <button type="button" class="btn-cta-secondary btn-download-pdf" style="padding: 0.4rem 0.85rem; font-size: 0.82rem; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.4); color: var(--primary); border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 0.3rem;">
              <span class="material-symbols-outlined" style="font-size: 16px;">picture_as_pdf</span>
              PDF 저장
            </button>
          </div>
        </div>
        <h1 style="font-size: 1.85rem; font-weight: 700; color: var(--primary); margin: 0 0 0.35rem 0;">
          마보살 정통 입문 사주 진단서
        </h1>
        <p style="color: var(--text-muted); font-size: 0.95rem; margin: 0;">
          4주 8자 원국과 오행 분포를 바탕으로 핵심 기질, 올해 전환점, 실행 전략 13개 챕터를 온전히 수록한 입문 완결본입니다.
        </p>
      </div>

      ${renderMabosalStoryBanner({
        image: '/assets/webtoon/scene-entry.jpg',
        badge: '마보살 정통 입문 진단 · 13 CHAPTERS',
        title: `${userName}님의 여덟 글자, 첫 획을 긋다`,
        dialogue: `"${userName}님, 사주 원국표와 오행 균형, 그리고 지금 반드시 짚고 가셔야 할 현실 행동 전략 13장을 차분히 펼쳐드리겠습니다."`,
      })}

      ${(() => {
        const snap = ensurePaidReportSnapshot(state, reportCtx, 'ENTRY');
        return renderPaidStickyActBar({
          token: snap.token,
          tabs: [
            { target: 'pr-overview', label: '입문 지수' },
            { target: 'nsec-1', label: '원국·강점' },
            { target: 'nsec-4', label: '일·재물·인연' },
            { target: 'nsec-8', label: '대운·2027전망' },
            { target: 'pr-seals', label: '봉인 비책' },
            { target: 'pr-talisman', label: '호신개운패' },
          ],
        });
      })()}

      <div id="pr-overview" style="scroll-margin-top:112px;">
        ${tocHtml}
        ${renderPaidFiveAxisKpiBoard(reportCtx, '입문 진단 5대 천명 역량 & 상위 백분율')}
      </div>

      ${renderIntroSectorMabosalCard('pillars', userName)}
      ${renderMiniSajuPillarsCard({
        year: pillars.year,
        month: pillars.month,
        day: pillars.day,
        hour: pillars.hour,
      })}

      ${(() => {
        const dynCharts = buildDynamicVisualChartProps(reportCtx, `${pillars.day.stem}${pillars.day.branch} 일주`);
        return `
          ${ModuleRegistry.isEnabled('five_elements_multibar') ? `${renderIntroSectorMabosalCard('elements', userName)}${renderCheonmyeongwonFiveElementsMultiBar(dynCharts.fiveElements)}` : ''}
          ${ModuleRegistry.isEnabled('day_master_archetype') ? `${renderIntroSectorMabosalCard('daymaster', userName)}${renderCheonmyeongwonDayMasterArchetype(dynCharts.dayMasterArchetype)}` : ''}
        `;
      })()}

      <div class="product-sections-container entry-sections-body" style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 2rem;">
        ${narrativeHtml}
      </div>

      ${(() => {
        const snap = ensurePaidReportSnapshot(state, reportCtx, 'ENTRY');
        return `
          ${renderPaidSealSecretsSuite(state, reportCtx, userName, 'entry')}
          ${renderPaidLifetimeTalismanCard({
            state,
            ctx: reportCtx,
            userName,
            tierBadge: '입문 사주 진단서 13장 정본',
            token: snap.token,
          })}
        `;
      })()}

      <div class="no-print" style="background: rgba(242, 202, 80, 0.08); border: 1px solid rgba(242, 202, 80, 0.35); border-radius: 14px; padding: 1.5rem; margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="font-size: 0.82rem; font-weight: 700; color: var(--primary); margin-bottom: 0.25rem;">
            다음 단계 심층 분석 업그레이드
          </div>
          <div style="font-family: var(--font-serif); font-size: 1.15rem; font-weight: 700; color: #dfe2f1; margin-bottom: 0.35rem;">
            마보살 정통 유료 심층 사주풀이 (18개 섹션 + 대운·월운 차트)
          </div>
          <div style="font-size: 0.82rem; color: var(--text-muted);">
            대운 흐름 그래프, 12개월 월운 곡선, 재물·직업·연애 3개년 변화와 실천 처방까지 모두 확인하세요.
          </div>
        </div>
        ${renderStoreProductButton({
          productId: 'prod-paid-saju-premium',
          label: '심층 사주 보기 (39,900원)',
          style: 'padding: 0.65rem 1.25rem; font-weight: 700; font-size: 0.88rem;',
          extraAttrs: 'data-title="마보살 정통 유료 심층 사주풀이" data-price="39900"',
        })}
      </div>

      ${renderAffiliatePromoBanner()}
    </div>
  `;
}

