/**
 * B안 A/B 테스트 전용: 마보살 파마(破魔) 완전 해법서 (44,900원 · CONFLICT_MALSAL)
 * - 최상단 고정 탭 -> 첫 그림(황금 결계 ch-26) -> 서막 3컷 + 대운/월별 세선 차트 + 원국×세운 맞춤 진단 컷
 * - 상충·마·살 20장 정밀 해독 본문(인라인 심층 풀이 포함) + 2027 12개월 4분기 월력(고점/저점 마보살 컷)
 * - 봉인 비책 + 천명 호신 개운패 + 맨 아래 단일 소장 바(링크 복사 + PDF 저장)
 */

import { resolveBirthDate } from '../modules/birth-date/index.js';
import { formatBirthTime, resolveBirthTime } from '../modules/birth-time/index.js';
import { AppStateData } from '../state/app-state.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { AuthService } from '../state/auth-service.js';
import { canViewTier } from '../modules/entitlement/index.js';
import {
  buildDynamicDaewunProps,
  buildDynamicMonthlyScores,
  buildDynamicVisualChartProps,
  extractReportContext,
  getConflictMalSalReportMarkdown,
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
import { renderYear2027TwelveMonthAlmanacSection } from './Year2027StoryEngine.js';
import {
  ensurePaidReportSnapshot,
  injectInlineMabosalDeepDrawers,
  renderPaidFiveAxisKpiBoard,
  renderPaidLifetimeTalismanCard,
  renderPaidSealSecretsSuite,
  renderPaidStickyActBar,
} from '../components/PaidReportEnhancementSuite.js';

function renderConflictActDivider(num: string, title: string, sub: string): string {
  return `
    <div class="paid-act-divider">
      <span class="paid-act-num">PART ${num}</span>
      <h2 class="paid-act-title">${title}</h2>
      <p class="paid-act-sub">${sub}</p>
    </div>
  `;
}

export function renderConflictResultView(state: AppStateData): string {
  const hasValidOrder = canViewTier('CONFLICT_MALSAL');

  if (!hasValidOrder) {
    return `
      <div class="result-view-container" style="max-width: 580px; margin: 3rem auto; padding: 2rem 1.5rem; text-align: center;">
        <div style="background: rgba(14, 18, 28, 0.9); border: 1.5px solid rgba(248, 113, 113, 0.42); border-radius: 18px; padding: 2.6rem 1.5rem; box-shadow: 0 12px 40px rgba(0,0,0,0.6);">
          <div style="width: 60px; height: 60px; border-radius: 50%; background: rgba(248, 113, 113, 0.14); border: 1px solid #f87171; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.25rem; color: #fca5a5;">
            <span class="material-symbols-outlined" style="font-size: 32px;">lock</span>
          </div>
          <h2 style="font-size: 1.35rem; font-weight: 800; color: #fff; margin: 0 0 0.55rem 0;">
            마보살 파마(破魔) 완전 해법서
          </h2>
          <p style="font-size: 0.88rem; color: #cbd5e1; line-height: 1.6; margin: 0 0 1.75rem 0;">
            원국 속 상충·마(魔)·신살 20장 정밀 해독과 2027년 12개월 방비·승부 월력을 결제 후 바로 열람하실 수 있습니다.
          </p>
          <button type="button" class="btn-open-oneclick-checkout" data-product-id="prod-saju-conflict" data-tier="CONFLICT_MALSAL" style="width: 100%; padding: 1rem; border-radius: 12px; background: var(--primary); color: #1c1500; font-size: 1rem; font-weight: 800; border: none; cursor: pointer; box-shadow: 0 4px 18px rgba(242,202,80,0.35);">
            파마 해법서 열기 · 44,900원
          </button>
        </div>
      </div>
    `;
  }

  const session = state.sessionState;
  const pillars = session?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
  if (!pillars) {
    return renderEmptySajuGuideView('마보살 파마(破魔) 완전 해법서');
  }

  const reportCtx = extractReportContext(state);
  const conflictSnap = ensurePaidReportSnapshot(state, reportCtx, 'CONFLICT_MALSAL');
  const narrativeMarkdown = getConflictMalSalReportMarkdown(reportCtx);
  const fullNarrativeHtml = injectInlineMabosalDeepDrawers(
    renderNarrativeReport(narrativeMarkdown, { omitFiveElementList: true }),
    conflictSnap
  );
  const [act1Html, act2Html, act3Html, act5Html] = splitRenderedNarrativeByChapters(
    fullNarrativeHtml,
    [6, 10, 16]
  );

  const savedProf = UserSajuStore.getProfile();
  const user = AuthService.getCurrentUser();
  const userName = state.userName || savedProf?.userName || (user.role !== 'guest' ? user.name : '의뢰인');
  const curGender = state.gender || savedProf?.gender || 'female';
  const genderTag = curGender === 'female' ? '坤命 · 陰' : '乾命 · 陽';
  const birth = resolveBirthDate(state, '1995-04-12');
  const bTime = formatBirthTime(resolveBirthTime(state));
  const birthSummary = `${birth.birthDate} ${bTime} · ${birth.calendarLabel}`;

  const m2027 = buildDynamicMonthlyScores(state, 2027);
  const dynCharts = buildDynamicVisualChartProps(
    reportCtx,
    `${pillars.day.stem}${pillars.day.branch} 일주`,
    ['#파마결계', '#상충해소', '#손재방어', '#관계정돈', '#반등타이밍']
  );

  return `
  <div class="result-view-container paid-result-view conflict-result-view" style="max-width: 640px; width: 100%; margin: 0 auto; padding: 0 1rem 4rem; box-sizing: border-box;">
    ${renderPdfReportCover({
      tierLabel: '마보살 파마(破魔) 완전 해법서 · 20 CHAPTERS',
      reportTitle: '마보살 파마(破魔) 완전 해법서',
      reportSubtitle: `${reportCtx.primaryNatalRelTitle} · ${reportCtx.primarySinsalName} 정밀 해독과 2027 정미년 12개월 방비·승부 월력 완결본입니다.`,
      userName,
      genderTag,
      birthSummary,
      dayPillar: `${pillars.day.stem}${pillars.day.branch} 일주`,
      chapterCount: 20,
    })}

    <!-- 최상단 고정 5대단원 탭 (모바일 1줄) -->
    ${renderPaidStickyActBar({
      token: conflictSnap.token,
      tabs: [
        { target: 'cf-act-1', label: '원국·충돌' },
        { target: 'cf-act-2', label: '대운·세운' },
        { target: 'cf-act-3', label: '신살·파마' },
        { target: 'cf-act-4', label: '2027 월력' },
        { target: 'cf-act-5', label: '비책·개운패' },
      ],
    })}

    <!-- 히어로 컷 -->
    ${renderMabosalStoryBanner({
      image: '/assets/chapters/ch-26.jpg',
      badge: `마보살 파마(破魔) 정본 · ${birthSummary}`,
      title: `${userName}님의 운을 막는 마기(魔氣)를 걷어내다`,
      dialogue: `"${userName}님, 괜히 겁주려는 풀이가 아닙니다. 왜 자꾸 같은 자리에서 꼬였는지 그 뿌리부터 짚고, 피해 갈 함정과 정면 돌파할 달을 정확히 챙겨 두었습니다."`,
    })}

    <!-- PART 01: 원국 · 오행 · 충돌 해독 (1~5장) -->
    <section id="cf-act-1" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderConflictActDivider('01', '원국 구조와 반복 충돌의 뿌리', '5대 방비 역량 · 4주 원국표 · 오행 분포 · 1~5장 해독')}
      ${renderPaidFiveAxisKpiBoard(reportCtx, '마보살 파마(破魔) 5대 방비 역량')}
      ${renderIntroSectorMabosalCard('pillars', userName)}
      ${renderMiniSajuPillarsCard({
        year: pillars.year,
        month: pillars.month,
        day: pillars.day,
        hour: pillars.hour,
      })}
      ${renderIntroSectorMabosalCard('elements', userName)}
      ${renderCheonmyeongwonFiveElementsMultiBar(dynCharts.fiveElements)}
      <div class="product-sections-container conflict-sections-body">
        ${act1Html}
      </div>
    </section>

    <!-- PART 02: 10년 대운 & 2026~2028 세운 (6~9장) -->
    <section id="cf-act-2" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderConflictActDivider('02', '대운 곡선과 3개년 세운 흐름', '10년 주기 파동 차트와 2026~2028 전환점 해독')}
      ${renderDaewunLifeCycleChart(buildDynamicDaewunProps(state))}
      <div class="product-sections-container conflict-sections-body">
        ${act2Html}
      </div>
    </section>

    <!-- PART 03: 원국 신살 & 파마 정밀 해독 (10~15장) -->
    <section id="cf-act-3" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderConflictActDivider('03', '신살 정밀 해독과 파마(破魔) 전략', '반복되는 막힘·손재·관계 마찰을 끊어내는 핵심 해법')}
      <div class="product-sections-container conflict-sections-body">
        ${act3Html}
      </div>
    </section>

    <!-- PART 04: 2027 정미년 12개월 파마·승부 월력 -->
    <section id="cf-act-4" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderConflictActDivider('04', '2027 정미년 12개월 방비·승부 월력', '월별 에너지 파동 차트와 4분기 12개월 행동 달력')}
      ${renderIntroSectorMabosalCard('almanac2027', userName)}
      ${renderSplineMonthlyChart({
        yearTitle: '2027 정미년(丁未年) 파마·승부 파동',
        subTitle: '1월(壬寅)~12월(癸丑) 12절기 월별 기운 추이',
        data: m2027,
      })}
      ${renderYear2027TwelveMonthAlmanacSection(state)}
    </section>

    <!-- PART 05: 파마 처방 · 봉인 비책 · 평생 개운패 (16~20장) -->
    <section id="cf-act-5" class="paid-act-section" style="scroll-margin-top:68px;">
      ${renderConflictActDivider('05', '파마 최종 처방 & 평생 소장', '16~20장 행동 처방 · 봉인 비책 3선 · 천명 호신 개운패')}
      <div class="product-sections-container conflict-sections-body">
        ${act5Html}
      </div>
      <div id="pr-sec-seals">
        ${renderIntroSectorMabosalCard('seals', userName)}
        ${renderPaidSealSecretsSuite(state, reportCtx, userName, 'conflict')}
      </div>
      <div id="pr-sec-talisman">
        ${renderIntroSectorMabosalCard('talisman', userName)}
        ${renderPaidLifetimeTalismanCard({
          state,
          ctx: reportCtx,
          userName,
          tierBadge: '파마(破魔) 완전 해법서',
          token: conflictSnap.token,
        })}
      </div>
      ${renderIntroSectorMabosalCard('vault', userName)}
      <section class="no-print paid-footer-save-bar" style="margin: 0 0 2rem; padding: 1.25rem 1.2rem; border-radius: 16px; background: rgba(15, 20, 34, 0.92); border: 1px solid rgba(242, 202, 80, 0.28); text-align: center;">
        <p style="margin: 0 0 0.9rem; font-size: 0.88rem; color: #cbd5e1; line-height: 1.55;">
          이 파마(破魔) 해법서는 고유 링크나 PDF로 평생 소장하실 수 있습니다.
        </p>
        <div style="display: flex; gap: 0.55rem; justify-content: center; flex-wrap: wrap;">
          <button type="button" class="btn-y27-copy-link" data-y27-token="${conflictSnap.token}" style="flex: 1; min-width: 150px; padding: 0.75rem 1.15rem; border-radius: 10px; border: none; background: var(--primary); color: #1a1300; font-size: 0.88rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem;">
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
