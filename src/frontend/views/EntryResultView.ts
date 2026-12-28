/**
 * 정통 입문 사주 진단서 독립 전용 결과지 화면 (19,900원 · 13개 섹션 완결본)
 * - 4주 8자 만세력 미니 원국 카드 + 오행 에너지 분포도 + 일주 본원 핵심 성향
 * - 13개 입문 정밀 서술형 섹션 전체 수록 (무료 체험 4섹션과 명확히 분리)
 * - 결제 권한(canViewTier('ENTRY')) 게이트 및 소장용 TXT / A4 PDF 저장 지원
 */

import { resolveBirthDate } from '../modules/birth-date/index.js';
import { formatBirthTime, resolveBirthTime } from '../modules/birth-time/index.js';
import { AppStateData } from '../state/app-state.js';
import { AuthService } from '../state/auth-service.js';
import { ModuleRegistry } from '../state/module-registry.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { canViewTier } from '../modules/entitlement/index.js';
import {
  buildDynamicVisualChartProps,
  extractReportContext,
  getFreeReportMarkdown,
  renderNarrativeReport,
  splitRenderedNarrativeByChapters,
} from '../components/tier-templates.js';
import { renderMiniSajuPillarsCard, renderEmptySajuGuideView } from '../components/common-components.js';
import { renderPdfReportCover } from '../components/PdfPrintCover.js';
import { renderMabosalStoryBanner, renderIntroSectorMabosalCard } from '../components/MabosalStoryBanner.js';
import { renderCheonmyeongwonFiveElementsMultiBar } from '../components/VisualCharts.js';
import {
  ensurePaidReportSnapshot,
  renderPaidFiveAxisKpiBoard,
  renderPaidLifetimeTalismanCard,
  renderPaidSealSecretsSuite,
  renderPaidStickyActBar,
} from '../components/PaidReportEnhancementSuite.js';

function renderEntryActDivider(num: string, title: string, sub: string): string {
  return `
    <div class="paid-act-divider">
      <span class="paid-act-num">PART ${num}</span>
      <h2 class="paid-act-title">${title}</h2>
      <p class="paid-act-sub">${sub}</p>
    </div>
  `;
}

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
  const snap = ensurePaidReportSnapshot(state, reportCtx, 'ENTRY');
  const narrativeMarkdown = getFreeReportMarkdown(reportCtx);
  const fullNarrativeHtml = renderNarrativeReport(narrativeMarkdown, { omitFiveElementList: true });
  const [act1Html, act2Html, act3Html, act4Html] = splitRenderedNarrativeByChapters(
    fullNarrativeHtml,
    [4, 8, 11]
  );

  const savedProf = UserSajuStore.getProfile();
  const user = AuthService.getCurrentUser();
  const userName = state.userName || savedProf?.userName || (user.role !== 'guest' ? user.name : '의뢰인');
  const curGender = state.gender || savedProf?.gender || 'female';
  const genderTag = curGender === 'female' ? '坤命 · 陰' : '乾命 · 陽';
  const birth = resolveBirthDate(state, '1993-08-15');
  const bTime = formatBirthTime(resolveBirthTime(state));
  const birthSummary = `${birth.birthDate} ${bTime} · ${birth.calendarLabel}`;
  const dynCharts = buildDynamicVisualChartProps(reportCtx, `${pillars.day.stem}${pillars.day.branch} 일주`);

  return `
    <div class="result-view-container paid-result-view entry-result-view" style="max-width: 640px; width: 100%; margin: 0 auto; padding: 0 1rem 4rem; box-sizing: border-box;">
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

      <!-- 최상단 고정 5대단원 탭 (모바일 1줄) -->
      ${renderPaidStickyActBar({
        token: snap.token,
        tabs: [
          { target: 'en-act-1', label: '원국·오행' },
          { target: 'en-act-2', label: '일·재물' },
          { target: 'en-act-3', label: '대운·전망' },
          { target: 'en-act-4', label: '신살·변화' },
          { target: 'en-act-5', label: '비책·개운패' },
        ],
      })}

      ${renderMabosalStoryBanner({
        image: '/assets/webtoon/scene-entry.jpg',
        badge: `마보살 정통 입문 13장 · ${birthSummary}`,
        title: `${userName}님의 여덟 글자, 첫 획을 긋다`,
        dialogue: `"${userName}님, 사주 원국표와 오행 균형, 그리고 지금 반드시 짚고 가셔야 할 현실 행동 전략 13장을 차분히 펼쳐드리겠습니다."`,
      })}

      <section id="en-act-1" class="paid-act-section" style="scroll-margin-top:68px;">
        ${renderEntryActDivider('01', '타고난 원국과 오행 균형', '5대 역량 지수 · 4주 8자 원국표 · 오행 분포 · 1~3장')}
        ${renderPaidFiveAxisKpiBoard(reportCtx, '입문 진단 5대 천명 역량')}
        ${renderIntroSectorMabosalCard('pillars', userName)}
        ${renderMiniSajuPillarsCard({
          year: pillars.year,
          month: pillars.month,
          day: pillars.day,
          hour: pillars.hour,
        })}
        ${ModuleRegistry.isEnabled('five_elements_multibar') ? `${renderIntroSectorMabosalCard('elements', userName)}${renderCheonmyeongwonFiveElementsMultiBar(dynCharts.fiveElements)}` : ''}
        <div class="product-sections-container entry-sections-body">
          ${act1Html}
        </div>
      </section>

      <section id="en-act-2" class="paid-act-section" style="scroll-margin-top:68px;">
        ${renderEntryActDivider('02', '일 · 재물 · 인연의 결', '직업·돈·관계에서 드러나는 핵심 성향 (4~7장)')}
        <div class="product-sections-container entry-sections-body">
          ${act2Html}
        </div>
      </section>

      <section id="en-act-3" class="paid-act-section" style="scroll-margin-top:68px;">
        ${renderEntryActDivider('03', '현재 대운과 2026~2027 전망', '큰 물줄기와 앞으로의 흐름 (8~10장)')}
        <div class="product-sections-container entry-sections-body">
          ${act3Html}
        </div>
      </section>

      <section id="en-act-4" class="paid-act-section" style="scroll-margin-top:68px;">
        ${renderEntryActDivider('04', '신살 활용과 필요한 변화', '내 운을 여는 변화 포인트 (11~13장)')}
        <div class="product-sections-container entry-sections-body">
          ${act4Html}
        </div>
      </section>

      <section id="en-act-5" class="paid-act-section" style="scroll-margin-top:68px;">
        ${renderEntryActDivider('05', '봉인 비책 & 평생 개운패', '핵심 처방 3선 · 천명 호신 개운패 · 평생 소장')}
        <div id="pr-sec-seals">
          ${renderIntroSectorMabosalCard('seals', userName)}
          ${renderPaidSealSecretsSuite(state, reportCtx, userName, 'entry')}
        </div>
        <div id="pr-sec-talisman">
          ${renderIntroSectorMabosalCard('talisman', userName)}
          ${renderPaidLifetimeTalismanCard({
            state,
            ctx: reportCtx,
            userName,
            tierBadge: '입문 사주 진단서 13장 정본',
            token: snap.token,
          })}
        </div>
        ${renderIntroSectorMabosalCard('vault', userName)}
        <section class="no-print paid-footer-save-bar" style="margin: 0 0 2rem; padding: 1.25rem 1.2rem; border-radius: 16px; background: rgba(15, 20, 34, 0.92); border: 1px solid rgba(242, 202, 80, 0.28); text-align: center;">
          <p style="margin: 0 0 0.9rem; font-size: 0.88rem; color: #cbd5e1; line-height: 1.55;">
            이 입문 사주 진단서는 고유 링크나 PDF로 평생 소장하실 수 있습니다.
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

