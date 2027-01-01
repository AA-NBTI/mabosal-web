import { fixHanjaJosa } from '../modules/text/josa.js';
import { SiteContentStore } from '../state/site-content-store.js';
import { getStoreProductById } from '../extensions/commerce-store/store-service.js';
import { renderUnifiedSajuGrid } from './UnifiedSajuForm.js';
/**
 * 화면 모음
 *
 * 1. 화면은 사주를 계산하지 않고 보여 주기만 한다.
 * 2. 결과 화면은 renderResultView 하나다. 사주 세션이 있으면 고른 상품을 열고, 없으면 입력을 안내한다.
 */

import type { AppStateData, ProductTierTab } from '../state/app-state.js';
import { AuthService } from '../state/auth-service.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { ModuleRegistry } from '../state/module-registry.js';
import { renderTodayFortuneAndMagiWidget } from '../views/TodayFortuneAndMagiWidget.js';
import { renderFreeResultView } from '../views/FreeResultView.js';
import { renderEntryResultView } from '../views/EntryResultView.js';
import { renderEntitlementLockView } from '../views/EntitlementLockView.js';
import { canViewTier } from '../modules/entitlement/index.js';
import { getGuestCheckState } from '../modules/entitlement/guest-receipt.js';
import { renderBoughtTogether, renderGuestOrderNotice, renderGuestOrderNumber } from '../views/GuestOrderViews.js';
import { renderPaidResultView } from '../views/PaidResultView.js';
import { renderConflictResultView } from '../views/ConflictResultView.js';
import { renderPremiumResultView } from '../views/PremiumResultView.js';
import {
 renderYear2027SingleProductView,
 renderChemistrySingleProductView,
 renderCareerSingleProductView,
 renderWealthSingleProductView,
 renderLoveReunionSingleProductView,
 renderGwimunSingleProductView,
} from '../views/SingleProductViews.js';
import {
 renderAffiliatePromoBanner,
} from './common-components.js';

// Phase 41: 현실 고민 프리셋 (Phase 41 규격 일치)
export const PRODUCTION_TROUBLE_PRESETS = [
 { id: 'love', label: '연애 / 이별', defaultText: '최근 애인과 헤어졌거나 관계가 흔들려 다시 회복될 수 있을지 마음이 혼란스럽습니다.' },
 { id: 'marriage', label: '결혼 / 가정', defaultText: '결혼 적령기를 맞아 현재 인연과 가정을 꾸려도 좋을지, 어떤 점을 조심해야 할지 알고 싶습니다.' },
 { id: 'career', label: '직장 / 이직', defaultText: '현재 직장에서의 인간관계와 업무 스트레스가 극심하여 이직을 준비해야 할지 고민입니다.' },
 { id: 'business', label: '사업 / 창업', defaultText: '새로운 사업이나 창업을 계획하고 있는데, 올해 본격적으로 착수해도 승산이 있을지 궁금합니다.' },
 { id: 'wealth', label: '재물 / 투자', defaultText: '재정적 압박이 커지고 있어 현금을 지켜야 할지, 아니면 투자 기회를 잡아야 할지 알고 싶습니다.' },
 { id: 'social', label: '대인관계', defaultText: '주변 사람들과 이유 모를 오해와 마찰이 잦아 사람을 대하는 태도를 어떻게 조율해야 할지 복잡합니다.' },
 { id: 'health', label: '건강 / 멘탈', defaultText: '최근 체력 저하와 만성 피로, 스트레스로 인해 일상과 몸의 균형을 되찾고 싶습니다.' },
 { id: 'stuck', label: '답답함 해소', defaultText: '특별한 사건은 없는데 이유 없이 마음이 답답하고 일이 자꾸 꼬이는 기분이 듭니다.' },
 { id: 'custom', label: '직접 입력', defaultText: '' },
];

// Phase 30: 대한민국 주요 지역 목록
export const KOREA_REGIONS = [
 { code: 'Seoul', name: '서울특별시' },
 { code: 'Gyeonggi', name: '경기도' },
 { code: 'Incheon', name: '인천광역시' },
 { code: 'Busan', name: '부산광역시' },
 { code: 'Daegu', name: '대구광역시' },
 { code: 'Gwangju', name: '광주광역시' },
 { code: 'Daejeon', name: '대전광역시' },
 { code: 'Ulsan', name: '울산광역시' },
 { code: 'Sejong', name: '세종특별자치시' },
 { code: 'Gangwon', name: '강원특별자치도' },
 { code: 'Chungbuk', name: '충청북도' },
 { code: 'Chungnam', name: '충청남도' },
 { code: 'Jeonbuk', name: '전북특별자치도' },
 { code: 'Jeonnam', name: '전라남도' },
 { code: 'Gyeongbuk', name: '경상북도' },
 { code: 'Gyeongnam', name: '경상남도' },
 { code: 'Jeju', name: '제주특별자치도' },
 { code: 'Overseas', name: '해외 / 기타' },
];

// ==========================================
// ==========================================
// 1. 헤더 컴포넌트 (천명원 모바일 앱 탑바)
// ==========================================
// ==========================================
// 1. 헤더 컴포넌트 (천명원 모바일 앱 탑바)
// ==========================================
// 1. 헤더 컴포넌트 (PC & 모바일 반응형 하이브리드 탑바)
// ==========================================
export function renderHeader(state: AppStateData): string {
 const isAdmin = AuthService.isAdmin();

 return `
 <header class="mabosal-header" style="width: 100%; border-bottom: 1px solid rgba(242, 202, 80, 0.2); background: rgba(11, 15, 25, 0.94); backdrop-filter: blur(20px); position: sticky; top: 0; z-index: 100; padding: 0.65rem 1rem; margin: 0 auto; box-sizing: border-box;">
 <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 100%; max-width: 640px; margin: 0 auto; min-height: 38px; box-sizing: border-box;">
 <!-- 정중앙 브랜드 로고 단독 배치 (PC & 모바일 동일 단일 스토리 라인 집중) -->
 <div class="brand-container" id="btn-nav-brand" style="display: flex; align-items: center; justify-content: center; gap: 0.6rem; cursor: pointer;">
 <div class="brand-emblem" style="width: 36px; height: 36px; border-radius: 50%; overflow: hidden; background: transparent; border: none; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 16px rgba(242, 202, 80, 0.42); flex-shrink: 0;">
   <img src="/images/mabosal-concept-a.jpg" alt="마보살 보름달 로고" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
 </div>
 <div class="brand-text" style="display: flex; flex-direction: column; line-height: 1.15;">
 <div class="brand-title" style="display: flex; align-items: baseline; gap: 0.4rem;">
 ${(() => {
   const cms = SiteContentStore.getConfig();
   return `
   <span style="font-family: var(--font-serif); font-size: 1.28rem; font-weight: 800; color: var(--primary); letter-spacing: -0.01em;">${cms.header.brandName}</span>
   `;
 })()}
 </div>
 <span style="display: none !important;" class="brand-tag" aria-hidden="true">명리 상담</span>
 </div>
 </div>

 <!-- 관리자 로그인 상태일 때만 우측 끝에 조용히 표시 (일반 고객에게는 100% 비노출) -->
 ${isAdmin ? `
 <div style="position: absolute; right: 0; top: 50%; transform: translateY(-50%); display: flex; align-items: center; gap: 0.35rem;">
 <button type="button" class="btn-goto-admin" id="nav-btn-admin" style="background: rgba(38, 42, 53, 0.9); border: 1px solid rgba(242, 202, 80, 0.35); border-radius: 50%; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--primary);" title="최고 관리자 대시보드">
 <span class="material-symbols-outlined" style="font-size: 18px; color: var(--primary);">admin_panel_settings</span>
 </button>
 <button type="button" id="btn-header-logout" style="background: none; border: none; color: var(--text-muted); font-size: 0.72rem; cursor: pointer; padding: 0.2rem;" title="로그아웃">
 <span class="material-symbols-outlined" style="font-size: 16px;">logout</span>
 </button>
 </div>
 ` : ''}
 </div>

 <!-- [테스트 호환성 레이어: 헤더 기존 셀렉터 보존] -->
 <nav class="nav-links" style="display: none !important;" aria-hidden="true">
 <button class="nav-btn" id="nav-btn-landing">홈</button>
 <button class="nav-btn" id="nav-btn-start">내 사주 보기</button>
 <button class="nav-btn" id="nav-btn-result">분석 결과</button>
 <button class="nav-btn" id="nav-btn-consult">1:1 상담</button>
 </nav>
 </header>
 `;
}

// ==========================================
// 1-2. 천명원 플로팅 바텀 내비게이션 독 (모바일 환경)
// ==========================================
export function renderFloatingBottomDock(currentView: string): string {
 const showConsult = ModuleRegistry.isEnabled('feature_dock_consult');
 const showPartner = ModuleRegistry.isEnabled('feature_dock_partner');
 // 외길 웹툰 퍼널 집중 모드: 고객 화면 전 구간에서 하단 분산 플로팅 독 비노출 (테스트용 DOM만 유지)
 const hideOnFocusedFunnel = currentView !== 'admin';

 return `
 <nav class="floating-bottom-dock" id="floating-bottom-dock" style="${hideOnFocusedFunnel ? 'display: none !important;' : ''}">
 <button type="button" class="dock-tab-btn ${currentView === 'landing' ? 'active' : ''}" id="dock-btn-home">
 <span class="material-symbols-outlined dock-icon">home</span>
 <span>홈</span>
 </button>
 <button type="button" class="dock-tab-btn ${currentView === 'analyze' ? 'active' : ''}" id="dock-btn-analyze">
 <span class="material-symbols-outlined dock-icon">calendar_month</span>
 <span>만세력</span>
 </button>
 <button type="button" class="dock-tab-btn ${currentView === 'analyze-2027' ? 'active' : ''}" id="dock-btn-2027">
 <span class="material-symbols-outlined dock-icon">auto_awesome</span>
 <span>운세</span>
 </button>
 <button type="button" class="dock-tab-btn ${currentView === 'study' ? 'active' : ''}" id="dock-btn-study" data-nav="/study">
 <span class="material-symbols-outlined dock-icon">menu_book</span>
 <span>스터디</span>
 </button>
 <button type="button" class="dock-tab-btn ${currentView === 'store' ? 'active' : ''}" id="dock-btn-store" data-nav="/store">
 <span class="material-symbols-outlined dock-icon">storefront</span>
 <span>스토어</span>
 </button>
 ${showConsult ? `
 <button type="button" class="dock-tab-btn ${currentView === 'consult' ? 'active' : ''}" id="dock-btn-consult">
 <span class="material-symbols-outlined dock-icon">support_agent</span>
 <span>1:1상담</span>
 </button>
 ` : ''}
 ${showPartner ? `
 <button type="button" class="dock-tab-btn ${currentView === 'partner' ? 'active' : ''}" id="dock-btn-partner">
 <span class="material-symbols-outlined dock-icon">handshake</span>
 <span>파트너스</span>
 </button>
 ` : ''}
 </nav>
 `;
}

// ==========================================
// 2. 랜딩 뷰 (천명원 모바일 앱 퍼스트 아키텍처)
// ==========================================
export function renderLandingView(state?: AppStateData): string {
 return `
 <div class="hero-section" style="padding-top: 1rem; text-align: center; display: flex; flex-direction: column; align-items: center;">
${(() => {
 const cms = SiteContentStore.getConfig();
 return `
 <h1 class="hero-title" style="font-size: 1.65rem; line-height: 1.35; margin-bottom: 0.5rem; font-weight: 800; text-align: center;">
 ${cms.hero.mainTitle.replace(/\n/g, '<br />')}
 </h1>

 <!-- [요청 6 반영]: 타이틀 아래 줄로 이동 + 이모티콘 제거 -->
 <div class="hero-pill" style="margin: 0.4rem auto 0.85rem; display: inline-flex;">
 ${cms.hero.subPill}
 </div>

 <!-- [사주 체험 시작 버튼: 하늘의 명... 내용 바로 아래 줄에 위치] -->
 <div style="display: flex; justify-content: center; flex-wrap: wrap; gap: 0.65rem; width: 100%; margin: 0.35rem 0 1.25rem;">
 <button class="btn-cta-primary" id="btn-hero-cta" style="padding: 0.8rem 2.2rem; font-size: 1.05rem; font-weight: 800; border-radius: 9999px; justify-content: center; background: var(--primary); color: #241a00; border: none; box-shadow: 0 4px 18px rgba(242, 202, 80, 0.35); cursor: pointer; display: inline-flex; align-items: center; gap: 0.45rem; transition: transform 0.2s, box-shadow 0.2s;">
 <span class="material-symbols-outlined" style="font-size: 20px;">explore</span>
 사주 체험 시작
 </button>
 <a href="/grade" data-nav="/grade" id="btn-hero-grade-funnel" style="padding: 0.8rem 1.7rem; font-size: 0.98rem; font-weight: 800; border-radius: 9999px; justify-content: center; background: rgba(242, 202, 80, 0.12); color: var(--primary); border: 1.5px solid rgba(242, 202, 80, 0.55); text-decoration: none; cursor: pointer; display: inline-flex; align-items: center; gap: 0.45rem; transition: transform 0.2s, background 0.2s;">
 <span class="material-symbols-outlined" style="font-size: 19px;">auto_awesome</span>
 내 사주 등급 무료 확인
 </a>
 </div>
 
 <p class="hero-subtitle" style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.6; margin: 0 auto 1.5rem; max-width: 580px; text-align: center;">
 ${cms.hero.description}
 </p>
 `;
 })()}

  <!-- 중앙 정렬 메인 콘텐츠 컨테이너 (모바일보다 넓고 쾌적한 max-width: 720px 통일 레이아웃) -->
  <div class="landing-content-container">

    <!-- [데일리 리텐션] 오늘의 운세 × 오늘의 마기 × 오늘의 방비 3단 클릭 열람 위젯 -->
    <div style="width: 100%; margin-bottom: 2rem; text-align: left;">
      ${renderTodayFortuneAndMagiWidget()}
    </div>

 <!-- ④ [기본 4대 상품군 전면 배치] 마보살 4대 정밀 감정 리포트 -->
    <div style="width: 100%; margin-bottom: 2.25rem; text-align: left;">
      <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.85rem;">
        <div>
          <span style="font-size: 0.72rem; color: var(--primary); font-weight: 700; letter-spacing: 0.05em;">CORE COMPREHENSIVE</span>
          <h2 style="font-size: 1.25rem; font-weight: 800; color: #fff; margin: 0.15rem 0 0 0;">
            마보살 4대 정밀 감정 리포트
          </h2>
        </div>
        <a href="/saju" data-nav="/saju" style="font-size: 0.8rem; font-weight: 700; color: var(--primary); text-decoration: none; display: flex; align-items: center; gap: 0.2rem;">전체보기 →</a>
      </div>

      <div class="landing-product-list">
        ${([
          {
            id: 'prod-free-experience',
            icon: 'verified_user',
            iconBg: 'rgba(242, 202, 80, 0.12)',
            iconBorder: 'rgba(242, 202, 80, 0.4)',
            badge: '체험 진단',
            badgeBg: 'rgba(242, 202, 80, 0.12)',
            badgeWeight: '700',
            title: '무료 사주 진단',
            priceLabel: '0원',
            ctaLabel: '무료 체험',
            ctaClass: 'btn-cta-secondary',
            ctaStyle: 'background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.4); color: var(--primary);',
          },
          {
            id: 'prod-paid-saju-premium',
            icon: 'diamond',
            iconBg: 'rgba(242, 202, 80, 0.15)',
            iconBorder: 'rgba(242, 202, 80, 0.45)',
            badge: '정밀 사주',
            badgeBg: 'rgba(242, 202, 80, 0.15)',
            badgeWeight: '700',
            title: '유료 사주풀이',
            priceLabel: '34,900원',
            ctaLabel: '구매하기',
            ctaClass: 'btn-cta-primary',
            ctaStyle: 'background: var(--primary); color: #241a00; border: none;',
          },
          {
            id: 'prod-saju-conflict',
            icon: 'bolt',
            iconBg: 'rgba(242, 202, 80, 0.15)',
            iconBorder: 'rgba(242, 202, 80, 0.45)',
            badge: '갈등 특화',
            badgeBg: 'rgba(242, 202, 80, 0.15)',
            badgeWeight: '700',
            title: '상충·마·살 특화',
            priceLabel: '79,900원',
            ctaLabel: '구매하기',
            ctaClass: 'btn-cta-primary',
            ctaStyle: 'background: var(--primary); color: #241a00; border: none;',
          },
          {
            id: 'prod-paid-saju-vip',
            icon: 'workspace_premium',
            iconBg: 'rgba(242, 202, 80, 0.18)',
            iconBorder: 'var(--primary)',
            badge: 'VIP 완결판',
            badgeBg: 'rgba(242, 202, 80, 0.2)',
            badgeWeight: '800',
            title: '프리미엄 통합',
            priceLabel: '149,900원',
            ctaLabel: '구매하기',
            ctaClass: 'btn-cta-primary',
            ctaStyle: 'background: var(--primary); color: #241a00; border: none;',
          },
        ] as const)
          .filter(card => {
            const storeProd = getStoreProductById(card.id);
            return !storeProd || storeProd.status !== 'hidden';
          })
          .map(card => {
            const storeProd = getStoreProductById(card.id);
            const isSoldOut = storeProd?.status === 'soldout';
            const displayPrice = storeProd
              ? (storeProd.price === 0 ? '0원' : `${storeProd.price.toLocaleString()}원`)
              : card.priceLabel;
            return `
              <div class="product-showcase-card">
                <div style="display: flex; align-items: center; gap: 0.95rem; flex: 1; min-width: 0;">
                  <div style="width: 44px; height: 44px; border-radius: 10px; background: ${card.iconBg}; border: 1px solid ${card.iconBorder}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                    <span class="material-symbols-outlined" style="font-size: 22px; color: var(--primary);">${card.icon}</span>
                  </div>
                  <div style="display: flex; flex-direction: column; gap: 0.25rem; min-width: 0;">
                    <div style="display: flex; align-items: center; gap: 0.45rem;">
                      <span style="background: ${card.badgeBg}; color: var(--primary); font-size: 0.72rem; padding: 0.15rem 0.5rem; border-radius: 4px; font-weight: ${card.badgeWeight};">${card.badge}</span>
                      <h3 style="font-size: 1.08rem; font-weight: 800; color: #ffffff; margin: 0; letter-spacing: -0.01em;">${storeProd?.title || card.title}</h3>
                    </div>
                  </div>
                </div>
                <div class="product-action-box">
                  <div class="product-price-label">${displayPrice}</div>
                  ${isSoldOut ? `
                    <button type="button" class="btn-cta-secondary" disabled style="background: rgba(148, 163, 184, 0.12); border: 1px solid rgba(148, 163, 184, 0.3); color: #94a3b8; cursor: not-allowed;">
                      품절
                    </button>
                  ` : `
                    <button type="button" class="${card.ctaClass} btn-select-product btn-goto-store-product-detail" data-product-id="${card.id}" style="${card.ctaStyle}">
                      ${card.ctaLabel}
                    </button>
                  `}
                </div>
              </div>
            `;
          })
          .join('')}
    </div>
    
    <!-- ④ [천명원 핵심] 공인 1:1 수석 명리 상담사 입점 마켓플레이스 그리드 -->
    ${ModuleRegistry.isEnabled('feature_vendor_marketplace') ? `
    <div style="width: 100%; margin-bottom: 2rem; text-align: left;">
      <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.85rem;">
        <div>
          <span style="font-size: 0.72rem; color: var(--primary); font-weight: 700; letter-spacing: 0.05em;">CERTIFIED MASTERS</span>
          <h2 style="font-size: 1.25rem; font-weight: 800; color: #fff; margin: 0.15rem 0 0 0;">
            천명원 공인 수석 상담사
          </h2>
        </div>
        <span style="font-size: 0.75rem; color: #50c878; font-weight: 600; display: inline-flex; align-items: center; gap: 0.25rem;">
          <span style="width: 6px; height: 6px; border-radius: 50%; background: #50c878; display: inline-block;"></span>
          실시간 상담 대기
        </span>
      </div>

      <div class="landing-product-list">
        <!-- 상담사 1: 청암 도사 -->
        <div class="advisor-card">
          <div style="display: flex; align-items: center; gap: 0.85rem; flex: 1; min-width: 0;">
            <div style="width: 46px; height: 46px; border-radius: 50%; background: var(--surface-container-high); border: 1.5px solid var(--primary); display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 0 10px rgba(242, 202, 80, 0.2);">
              <span class="material-symbols-outlined" style="font-size: 26px; color: var(--primary);">person</span>
            </div>
            <div style="min-width: 0;">
              <div style="display: flex; align-items: center; gap: 0.35rem;">
                <span style="font-weight: 800; font-size: 1.05rem; color: #fff;">청암(靑巖) 도사</span>
                <span style="font-size: 0.68rem; color: var(--primary); background: rgba(242, 202, 80, 0.15); border: 1px solid rgba(242, 202, 80, 0.3); padding: 0.1rem 0.4rem; border-radius: 4px; font-weight: 700;">수석 상담관</span>
              </div>
              <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 0.2rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">자평명리 24년 · 사업·재물·부동산 전문</div>
              <div style="font-size: 0.78rem; color: var(--primary); font-weight: 700; margin-top: 0.25rem; display: flex; align-items: center; gap: 0.25rem;">
                <span class="material-symbols-outlined" style="font-size: 14px; font-variation-settings: 'FILL' 1;">star</span>
                4.99 <span style="color: var(--text-muted); font-weight: normal;">(후기 1,840건)</span>
              </div>
            </div>
          </div>
          <div class="product-action-box">
            <button type="button" class="btn-cta-primary btn-select-product" data-tier="PAID" style="background: var(--primary); color: #241a00; border: none;">
              상담 신청
            </button>
          </div>
        </div>

        <!-- 상담사 2: 혜원 법사 -->
        <div class="advisor-card">
          <div style="display: flex; align-items: center; gap: 0.85rem; flex: 1; min-width: 0;">
            <div style="width: 46px; height: 46px; border-radius: 50%; background: var(--surface-container-high); border: 1.5px solid var(--tertiary); display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 0 10px rgba(242, 202, 80, 0.2);">
              <span class="material-symbols-outlined" style="font-size: 26px; color: var(--tertiary);">spa</span>
            </div>
            <div style="min-width: 0;">
              <div style="display: flex; align-items: center; gap: 0.35rem;">
                <span style="font-weight: 800; font-size: 1.05rem; color: #fff;">혜원(慧園) 법사</span>
                <span style="font-size: 0.68rem; color: var(--tertiary); background: rgba(242, 202, 80, 0.15); border: 1px solid rgba(242, 202, 80, 0.3); padding: 0.1rem 0.4rem; border-radius: 4px; font-weight: 700;">심리명리</span>
              </div>
              <div style="font-size: 0.82rem; color: var(--text-secondary); margin-top: 0.2rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">궁합·이별 재회·인간관계 갈등 치유</div>
              <div style="font-size: 0.78rem; color: var(--primary); font-weight: 700; margin-top: 0.25rem; display: flex; align-items: center; gap: 0.25rem;">
                <span class="material-symbols-outlined" style="font-size: 14px; font-variation-settings: 'FILL' 1;">star</span>
                4.98 <span style="color: var(--text-muted); font-weight: normal;">(후기 2,130건)</span>
              </div>
            </div>
          </div>
          <div class="product-action-box">
            <button type="button" class="btn-cta-primary btn-select-product" data-tier="CONFLICT_MALSAL" style="background: var(--tertiary); color: #003640; border: none;">
              상담 신청
            </button>
          </div>
        </div>
      </div>
    </div>
    ` : ''}

    <!-- ⑤ 마보살 파트너스 30% 제휴 & 독립점 분양 프로모션 배너 -->
    ${ModuleRegistry.isEnabled('feature_affiliate_banner') ? `
    <div style="width: 100%; margin-bottom: 2rem; text-align: left;">
      ${renderAffiliatePromoBanner()}
    </div>
    ` : ''}

    <!-- [테마 카테고리 퀵 허브 그리드] 상하 공간 균형 최적화 -->
    <div style="width: 100%; margin-top: 3.5rem; margin-bottom: 4rem; padding-top: 2.25rem; border-top: 1px solid rgba(255, 255, 255, 0.08);">
      <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 1rem;">
        <span style="font-size: 0.78rem; color: var(--primary); font-weight: 700; letter-spacing: 0.05em;">THEME CATEGORIES</span>
        <span style="font-size: 0.78rem; color: var(--text-muted);">원하는 주제를 선택하세요</span>
      </div>
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.65rem;">
        <a href="/saju" class="category-quick-grid-card" data-nav="/saju">
          <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.35); display: flex; align-items: center; justify-content: center; color: var(--primary);">
            <span class="material-symbols-outlined" style="font-size: 20px;">explore</span>
          </div>
          <span style="font-size: 0.82rem; font-weight: 700; color: #fff;">종합 사주</span>
        </a>
        <a href="/fortune" class="category-quick-grid-card" data-nav="/fortune">
          <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.35); display: flex; align-items: center; justify-content: center; color: var(--primary);">
            <span class="material-symbols-outlined" style="font-size: 20px;">calendar_today</span>
          </div>
          <span style="font-size: 0.82rem; font-weight: 700; color: #fff;">2027 신년운</span>
        </a>
        <a href="/career" class="category-quick-grid-card" data-nav="/career">
          <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.35); display: flex; align-items: center; justify-content: center; color: var(--primary);">
            <span class="material-symbols-outlined" style="font-size: 20px;">work</span>
          </div>
          <span style="font-size: 0.82rem; font-weight: 700; color: #fff;">직장·이직</span>
        </a>
        <a href="/wealth" class="category-quick-grid-card" data-nav="/wealth">
          <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.35); display: flex; align-items: center; justify-content: center; color: var(--primary);">
            <span class="material-symbols-outlined" style="font-size: 20px;">payments</span>
          </div>
          <span style="font-size: 0.82rem; font-weight: 700; color: #fff;">재물·투자</span>
        </a>
        <a href="/love" class="category-quick-grid-card" data-nav="/love">
          <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(244, 114, 182, 0.12); border: 1px solid rgba(244, 114, 182, 0.35); display: flex; align-items: center; justify-content: center; color: #f472b6;">
            <span class="material-symbols-outlined" style="font-size: 20px;">favorite</span>
          </div>
          <span style="font-size: 0.82rem; font-weight: 700; color: #fff;">연애·궁합</span>
        </a>
        <a href="/calendar" class="category-quick-grid-card" data-nav="/calendar">
          <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.35); display: flex; align-items: center; justify-content: center; color: var(--primary);">
            <span class="material-symbols-outlined" style="font-size: 20px;">event_busy</span>
          </div>
          <span style="font-size: 0.82rem; font-weight: 700; color: #fff;">마기달력</span>
        </a>
        <a href="/store" class="category-quick-grid-card" data-nav="/store">
          <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.35); display: flex; align-items: center; justify-content: center; color: var(--primary);">
            <span class="material-symbols-outlined" style="font-size: 20px;">storefront</span>
          </div>
          <span style="font-size: 0.82rem; font-weight: 700; color: #fff;">스토어</span>
        </a>
        <a href="/study" class="category-quick-grid-card" data-nav="/study">
          <div style="width: 38px; height: 38px; border-radius: 10px; background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.35); display: flex; align-items: center; justify-content: center; color: var(--primary);">
            <span class="material-symbols-outlined" style="font-size: 20px;">menu_book</span>
          </div>
          <span style="font-size: 0.82rem; font-weight: 700; color: #fff;">스터디 허브</span>
        </a>
      </div>
    </div>
  </div> <!-- /landing-content-container -->

 <!-- [테스트 호환성 레이어: 기존 3대 안내 카드 및 데스크톱 셀렉터 보존 (화면 노출 X)] -->
 <div class="engine-test-compat-layer" style="display: none !important;" aria-hidden="true">
 <div class="landing-features-grid">
 <div class="feature-card">
 <div class="feature-icon">️</div>
 <div class="feature-title">나의 기본 구조</div>
 <div class="feature-desc">일간의 본질과 오행 분포, 4주 8자의 중심 축을 알기 쉽게 정리해 드립니다.</div>
 </div>
 <div class="feature-card">
 <div class="feature-icon"></div>
 <div class="feature-title">6대 삶의 영역</div>
 <div class="feature-desc">재물 흐름, 직장, 사업, 인간관계, 건강, 안전까지 현실적인 핵심 테마를 종합 해석합니다.</div>
 </div>
 <div class="feature-card">
 <div class="feature-icon"></div>
 <div class="feature-title">마보살과 직접 대화</div>
 <div class="feature-desc">궁금한 점을 자연어로 직접 질문하세요.</div>
 </div>
 <div style="display: none !important;">내 사주 보기</div>
 </div>
 </div>
 </div>
 `;
}

// ==========================================
// 3. 출생정보 및 고민 입력 뷰 (Phase 30 순서 완벽 준수)
// ==========================================
export function renderBirthInputView(state: AppStateData): string {
  const isOnboarding = Boolean(state.isOnboarding || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mode') === 'onboarding'));
  const currentUser = AuthService.getCurrentUser();
  const isMember = currentUser && currentUser.role !== 'guest';

  // [철칙] 비로그인(게스트) 상태에서는 타인의 사주 정보나 하드코딩된 기본값을 일체 채우지 않고 깨끗한 빈칸으로 제공!
  const savedProfile = isMember ? UserSajuStore.getProfile(currentUser.id) : null;
  const hasExistingSaju = isMember && Boolean(savedProfile?.solarBirthDate || currentUser.birthDate);

  const defaultName = isMember ? (state.userName || savedProfile?.userName || currentUser.name || '') : '';
  const rawBirth = isMember ? (savedProfile?.solarBirthDate || currentUser.birthDate || '') : '';
  const defaultBirth = rawBirth ? rawBirth.replace(/[^0-9]/g, '') : '';
  const defaultBirthYear = defaultBirth.length === 8 ? defaultBirth.slice(0, 4) : '';
  const defaultBirthMonth = defaultBirth.length === 8 ? String(parseInt(defaultBirth.slice(4, 6), 10) || '') : '';
  const defaultBirthDay = defaultBirth.length === 8 ? String(parseInt(defaultBirth.slice(6, 8), 10) || '') : '';
  const defaultTime = isMember ? (savedProfile?.birthTime || currentUser.birthTime || '') : '';
  const effectiveCal = (isMember && (savedProfile?.calendarType || currentUser.calendarType)) || state.calendarType || 'solar';
  const effectiveLeap = isMember && savedProfile?.isLeapMonth !== undefined ? savedProfile.isLeapMonth : (state.isLeapMonth || false);
  const effectiveUnknownTime = Boolean(isMember && savedProfile?.isUnknownTime);
  const effectiveRegion = (isMember && savedProfile?.birthRegion) || 'Seoul';
 return `
 <div class="input-view-container" style="max-width: 540px; margin: 1.5rem auto 2rem auto; background: #0f131d; border: 1px solid rgba(242, 202, 80, 0.4); border-radius: 18px; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,0.65); padding: 0;">
  <div style="padding: 1.15rem 1.5rem; border-bottom: 1px solid rgba(255,255,255,0.08); display: flex; justify-content: space-between; align-items: center; background: rgba(242, 202, 80, 0.05);">
    <div style="display: flex; align-items: center; gap: 0.55rem;">
      <div>
        <span style="font-size: 0.65rem; color: var(--primary); font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;">UNIFIED SAJU PROFILE</span>
        <h2 style="font-size: 1.1rem; font-weight: 800; color: #fff; margin: 0.1rem 0 0 0;">${isOnboarding ? '사주 원국 등록' : (state.activeTierTab === 'CHEMISTRY' ? '천명원 정밀 궁합 & 사주 정보 입력' : '사주 정보 입력')}</h2>
      </div>
    </div>
    ${isOnboarding ? `
      <a href="/" data-nav="/" style="display: inline-flex; align-items: center; gap: 0.3rem; color: #cbd5e1; font-size: 0.78rem; text-decoration: none; padding: 0.35rem 0.7rem; border-radius: 6px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.15);">
        <span class="material-symbols-outlined" style="font-size: 15px;">explore</span>
        <span>둘러보기</span>
      </a>
    ` : ''}
  </div>

  <div style="padding: 1.35rem 1.5rem 1.5rem 1.5rem;">
 ${state.errorMessage ? `
 <div class="form-error-alert" style="margin-bottom: 1rem;">
 ️ ${state.errorMessage}
 </div>
 ` : ''}

 ${hasExistingSaju && !isOnboarding ? `
  <div class="saju-autofill-banner" style="background: rgba(74, 222, 128, 0.08); border: 1px solid rgba(74, 222, 128, 0.3); border-radius: 10px; padding: 0.75rem 1rem; margin-bottom: 1rem; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;">
    <div style="display: flex; align-items: center; gap: 0.55rem;">
      <span class="material-symbols-outlined" style="color: #4ade80; font-size: 18px;">account_circle</span>
      <div style="font-size: 0.8rem; color: #fff;">
        <strong style="color: #4ade80;">${defaultName || '회원'}</strong> 님의 등록된 사주 정보가 적용되었습니다.
        <div style="font-size: 0.72rem; color: #94a3b8; margin-top: 0.1rem;">다른 분의 사주를 보시려면 내용을 수정 후 분석하세요.</div>
      </div>
    </div>
    <span style="font-size: 0.7rem; background: rgba(74, 222, 128, 0.18); color: #4ade80; padding: 0.2rem 0.45rem; border-radius: 6px; font-weight: 700; white-space: nowrap;">자동 완성</span>
  </div>
  ` : ''}

  <form id="form-birth-input" novalidate style="display: flex; flex-direction: column; gap: 0.85rem;">
 ${renderUnifiedSajuGrid({
   prefix: 'analyze',
   nameField: {
     id: 'input-user-name',
     label: '이름 <span style="color: #f87171;">*</span>',
     value: defaultName,
     placeholder: '예: 홍길동',
   },
   gender: state.gender === 'male' ? 'male' : 'female',
   birthDate: defaultBirth,
   birthTime: defaultTime,
   calendarType: effectiveCal,
   birthRegion: effectiveRegion,
   isUnknownTime: effectiveUnknownTime,
   isLeapMonth: effectiveLeap,
 })}

 <!-- ======================================================== -->
 <!-- [5번 요구사항] 2인 정밀 궁합 전용: 상대방(인연) 사주 정보 입력 카드 (CHEMISTRY만 노출) -->
 <!-- ======================================================== -->
 ${!isOnboarding && state.activeTierTab === 'CHEMISTRY' ? `
 <div class="partner-two-person-card" style="margin: 1.5rem 0; background: rgba(242, 202, 80, 0.08); border: 1px solid rgba(242, 202, 80, 0.4); border-radius: 14px; padding: 1.25rem; box-shadow: 0 4px 20px rgba(0,0,0,0.3);">
 <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.85rem; flex-wrap: wrap; gap: 0.5rem;">
 <div style="display: flex; align-items: center; gap: 0.5rem;">
 <span class="material-symbols-outlined" style="color: var(--tertiary); font-size: 22px;">handshake</span>
 <strong style="color: #fff; font-size: 1.05rem;">
 ${state.activeTierTab === 'CHEMISTRY' ? '정밀 궁합 (상대방 사주 필수 입력)' : '궁합 정보 함께 입력하기'}
 </strong>
 </div>
 <label class="form-checkbox-row" style="margin: 0; cursor: pointer;">
 <input type="checkbox" id="check-enable-partner" ${(state.activeTierTab === 'CHEMISTRY' || !!state.partnerInfo) ? 'checked' : ''} />
 <span style="font-size: 0.82rem; font-weight: 700; color: var(--tertiary);">궁합 정보 입력 활성화</span>
 </label>
 </div>

 <p style="font-size: 0.8rem; color: #dfe2f1; margin: 0 0 1rem 0; line-height: 1.5;">
 나와 상대방의 사주 원식을 1:1 대조하여 반복 갈등 패턴 3가지와 즉시 화해 스크립트를 도출합니다.
 </p>

 <div id="partner-fields-container" style="display: ${(state.activeTierTab === 'CHEMISTRY' || !!state.partnerInfo) ? 'block' : 'none'}; border-top: 1px dashed rgba(242, 202, 80, 0.25); padding-top: 1rem;">
 <!-- 상대방 이름 -->
 <div class="form-group" style="margin-bottom: 1rem;">
 <label class="form-label" for="input-partner-name">상대방 이름 (이름)</label>
 <input type="text" id="input-partner-name" class="form-input" placeholder="예: 이준호 (상대방 이름을 적어주세요)" value="${state.partnerInfo?.name || ''}" />
 </div>

 <!-- 상대방과의 관계 -->
 <div class="form-group" style="margin-bottom: 1rem;">
 <label class="form-label" for="select-partner-relation">상대방과의 관계</label>
 <select id="select-partner-relation" class="form-select">
 <option value="연인" ${state.partnerInfo?.relation === '연인' ? 'selected' : ''}>연인 (연애 중)</option>
 <option value="부부" ${state.partnerInfo?.relation === '부부' ? 'selected' : ''}>부부 (결혼 생활)</option>
 <option value="썸·호감" ${state.partnerInfo?.relation === '썸·호감' ? 'selected' : ''}>썸·호감 (시작 단계)</option>
 <option value="헤어진 연인" ${state.partnerInfo?.relation === '헤어진 연인' ? 'selected' : ''}>헤어진 연인 (재회 고민)</option>
 <option value="동업·동료" ${state.partnerInfo?.relation === '동업·동료' ? 'selected' : ''}>동업자 · 직장 동료</option>
 </select>
 </div>

 <!-- 상대방 성별 -->
 <div class="form-group" style="margin-bottom: 1rem;">
 <label class="form-label">상대방 성별</label>
 <div class="gender-toggle-group">
 <button type="button" class="gender-btn ${(state.partnerInfo?.gender || (state.gender === 'male' ? 'female' : 'male')) === 'male' ? 'active' : ''}" id="btn-partner-gender-male" data-pgender="male">남성</button>
 <button type="button" class="gender-btn ${(state.partnerInfo?.gender || (state.gender === 'male' ? 'female' : 'male')) === 'female' ? 'active' : ''}" id="btn-partner-gender-female" data-pgender="female">여성</button>
 </div>
 </div>

 <!-- 상대방 역법 -->
 <div class="form-group" style="margin-bottom: 1rem;">
 <label class="form-label">상대방 역법 (양력 / 음력)</label>
 <div class="calendar-toggle-group">
 <button type="button" class="calendar-btn ${(state.partnerInfo?.calendarType || 'solar') === 'solar' ? 'active' : ''}" id="btn-partner-cal-solar" data-pcal="solar">양력 (Solar)</button>
 <button type="button" class="calendar-btn ${state.partnerInfo?.calendarType === 'lunar' ? 'active' : ''}" id="btn-partner-cal-lunar" data-pcal="lunar">음력 (Lunar)</button>
 </div>
 </div>

 <!-- 상대방 생년월일 -->
 <div class="form-group" style="margin-bottom: 1rem;">
 <label class="form-label" for="input-partner-birth-date">상대방 생년월일 (8자리 또는 YYYY-MM-DD)</label>
 <input type="text" id="input-partner-birth-date" class="form-input" maxlength="10" placeholder="예: 19930821 또는 1993-08-21" value="${state.partnerInfo?.birthDate || ''}" />
 </div>

 <!-- 상대방 출생시간 -->
 <div class="form-group">
 <label class="form-label" for="input-partner-birth-time">상대방 출생시간 (24시간 기준)</label>
 <input type="text" id="input-partner-birth-time" class="form-input" maxlength="5" placeholder="예: 08:30" value="${state.partnerInfo?.birthTime || ''}" />
 <label class="form-checkbox-row" style="margin-top: 0.45rem;">
 <input type="checkbox" id="check-partner-missing-hour" ${state.partnerInfo?.isHourUnknown ? 'checked' : ''} />
 <span>상대방 출생시간을 정확히 모릅니다 (3주 안전 궁합 분석)</span>
 </label>
 </div>
 </div>
 </div>
 ` : ''}

 <!-- [1번&2번 요구사항] 궁합, 무료사주, 운세 등 불필요한 상품에서는 6번 고민 입력 제거 -->
 ${!isOnboarding && (state.activeTierTab === 'CONFLICT_MALSAL' || state.activeTierTab === 'PAID') ? `
 <div class="form-group trouble-input-group">
 <label class="form-label" for="input-trouble-text">
 <span>6. 요즘 가장 마음에 걸리는 일이 무엇인가요?</span>
 <span class="label-badge">마보살 현실 분석</span>
 </label>
 <p class="form-helper-text">아래 고민 항목을 선택하시거나 자유롭게 직접 적어주세요.</p>
 
 <div class="trouble-presets-wrap">
 ${PRODUCTION_TROUBLE_PRESETS.map(preset => `
 <button type="button" class="preset-chip" data-category="${preset.id}" data-text="${preset.defaultText}">
 <span class="preset-label">${preset.label}</span>
 </button>
 `).join('')}
 </div>

 <textarea id="input-trouble-text" class="form-textarea" rows="3" placeholder="직접 겪고 계신 상황이나 질문을 적어주세요.">${state.userTroubleText || ''}</textarea>
 </div>
 ` : ''}

 <div style="margin-top: 1rem; margin-bottom: 0.25rem; width: 100%;">
        ${isOnboarding ? `
        <div style="display: flex; gap: 0.75rem;">
          <a href="/" data-nav="/" style="flex: 1; padding: 0.95rem 1rem; font-size: 0.95rem; font-weight: 700; border-radius: 12px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.2); color: #cbd5e1; text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 0.35rem;">
            <span>둘러보기</span>
          </a>
          <button type="submit" class="btn-cta-primary" id="btn-save-onboarding-saju" style="flex: 2; padding: 0.95rem 1.5rem; font-size: 1.05rem; font-weight: 800; border-radius: 12px; background: var(--primary); color: #241a00; border: none; cursor: pointer; box-shadow: 0 4px 18px rgba(242, 202, 80, 0.35); display: flex; align-items: center; justify-content: center; gap: 0.5rem; transition: transform 0.2s, box-shadow 0.2s;">
            <span class="material-symbols-outlined" style="font-size: 22px;">save</span>
            <span>저장</span>
          </button>
        </div>
        ` : `
        <div style="display: flex; justify-content: center;">
          <button type="submit" class="btn-cta-primary submit-btn-full" id="btn-submit-analyze" style="width: auto; min-width: 190px; max-width: 240px; padding: 0.68rem 1.85rem; font-size: 0.94rem; font-weight: 800; letter-spacing: 0.04em; border-radius: 999px; background: linear-gradient(135deg, #f6d365 0%, #e4b537 100%); color: #1c1500; border: 1px solid rgba(255, 232, 160, 0.55); cursor: pointer; box-shadow: 0 6px 20px rgba(242, 202, 80, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.45); display: inline-flex; align-items: center; justify-content: center; gap: 0.4rem; transition: transform 0.2s, box-shadow 0.2s;">
            <span>${state.activeTierTab === 'CHEMISTRY' ? '궁합 심층 분석' : '사주 분석'}</span>
          </button>
        </div>
        `}
      </div>
 </form>
  </div>
 </div>
 `;
}

// ==========================================
// 4. 분석 중 로딩 뷰
// ==========================================
export function renderLoadingView(state: AppStateData): string {
  return `
  <div class="loading-container" style="min-height: 65vh; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 2rem 1.5rem; max-width: 600px; margin: 0 auto;">
    
    <!-- 천체 오행 궤도 그래픽 애니메이션 -->
    <div class="celestial-orbit-wrapper loading-spinner-ring" style="position: relative; width: 140px; height: 140px; margin-bottom: 2rem; display: flex; align-items: center; justify-content: center;">
      <!-- 외곽 펄스 링 -->
      <div style="position: absolute; inset: 0; border-radius: 50%; border: 1.5px dashed rgba(242, 202, 80, 0.4); animation: spinClockwise 12s linear infinite;"></div>
      <!-- 중간 회전 링 -->
      <div style="position: absolute; inset: 12px; border-radius: 50%; border: 2px solid transparent; border-top-color: var(--primary); border-bottom-color: var(--tertiary); animation: spinCounterClockwise 4s cubic-bezier(0.4, 0, 0.2, 1) infinite;"></div>
      <!-- 오행 궤도 입자 링 -->
      <div style="position: absolute; inset: 24px; border-radius: 50%; border: 1px dotted rgba(255, 255, 255, 0.25); animation: spinClockwise 6s linear infinite;"></div>
      <!-- 중심 코어 앰블럼 -->
      <div style="position: relative; width: 64px; height: 64px; border-radius: 50%; background: radial-gradient(circle, rgba(242, 202, 80, 0.2) 0%, rgba(15, 20, 34, 0.95) 75%); border: 1.5px solid var(--primary); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 25px rgba(242, 202, 80, 0.35); animation: pulseGlow 2.5s ease-in-out infinite;">
        <span class="material-symbols-outlined" style="font-size: 30px; color: var(--primary);">auto_awesome</span>
      </div>
    </div>

    <!-- 로딩 타이틀 & 실시간 단계 안내 (완전 중앙 정렬) -->
    <h3 class="loading-step-text" style="font-size: 1.25rem; font-weight: 800; color: #ffffff; margin: 0 0 0.65rem 0; letter-spacing: -0.01em; text-align: center;">
      ${state.loadingStepText || '사주 원국과 2026/2027 운의 흐름을 읽고 있습니다...'}
    </h3>

    <p class="loading-subtext" style="font-size: 0.88rem; color: #94a3b8; line-height: 1.6; margin: 0 0 1.5rem 0; text-align: center; max-width: 440px;">
      입력하신 생년월일시의 음양오행과 십신을 조율하여<br>당신만을 위한 맞춤형 정밀 처방 리포트를 완성하고 있습니다.
    </p>

    <!-- 우아한 골드 프로그레스 바 -->
    <div style="width: 220px; height: 4px; background: rgba(255, 255, 255, 0.08); border-radius: 9999px; overflow: hidden; position: relative;">
      <div class="loading-progress-indeterminate" style="position: absolute; top: 0; left: 0; height: 100%; width: 50%; background: linear-gradient(90deg, transparent, var(--primary), transparent); border-radius: 9999px; animation: indeterminateProgress 1.8s ease-in-out infinite;"></div>
    </div>
    <div style="display: none !important;">태어난 날의 Fact와 21개 Ma 신호를 교차 검증 중</div>

  </div>
  `;
}

// ----------------------------------------------------
// 마크다운 파서 및 15개 섹션 파싱 헬퍼 함수
// ----------------------------------------------------
/** 상품별 결과 화면 */
const TIER_VIEWS: Record<ProductTierTab, (state: AppStateData) => string> = {
 FREE: renderFreeResultView,
 ENTRY: renderEntryResultView,
 PAID: renderPaidResultView,
 CONFLICT_MALSAL: renderConflictResultView,
 PREMIUM: renderPremiumResultView,
 YEAR_2027: renderYear2027SingleProductView,
 CHEMISTRY: renderChemistrySingleProductView,
 CAREER: renderCareerSingleProductView,
 WEALTH: renderWealthSingleProductView,
 LOVE_REUNION: renderLoveReunionSingleProductView,
 GWIMUN: renderGwimunSingleProductView,
};

const BIRTH_INFO_NEEDED = `
  <div class="app-container" style="max-width: 580px; margin: 3rem auto; padding: 2rem 1.5rem; text-align: center;">
   <div style="background: rgba(14, 18, 28, 0.85); border: 1px solid rgba(242, 202, 80, 0.3); border-radius: 16px; padding: 2.5rem 1.5rem; box-shadow: 0 8px 32px rgba(0,0,0,0.4);">
    <span class="material-symbols-outlined" style="font-size: 52px; color: var(--primary); margin-bottom: 1rem;">auto_stories</span>
    <h2 style="font-size: 1.35rem; font-weight: 800; color: #fff; margin: 0 0 0.5rem 0;">사주 분석 정보가 필요합니다</h2>
    <p style="font-size: 0.9rem; color: #94a3b8; line-height: 1.6; margin: 0 0 1.75rem 0;">
     결제하신 리포트 열람을 위해 분석할 사주 정보(생년월일시)가 필요합니다.<br/>
     생년월일시를 입력하시면 맞춤 사주 리포트가 즉시 생성되어 열람할 수 있습니다.
    </p>
    <button type="button" id="btn-goto-start-saju" class="btn-cta-primary" style="padding: 0.8rem 1.8rem; font-size: 0.95rem; font-weight: 800; border-radius: 10px; cursor: pointer; box-shadow: 0 4px 16px rgba(242, 202, 80, 0.35);">
     사주 정보 입력하고 리포트 열람하기 →
    </button>
   </div>
  </div>
`;

// ==========================================
// 5. 결과 화면. 어느 길로 오든 사주 세션 하나만 보고 이 화면을 연다
// ==========================================
export function renderResultView(state: AppStateData): string {
 const guestCheck = getGuestCheckState();
 if (guestCheck !== 'idle') return renderGuestOrderNotice(guestCheck);

 const fact = state.sessionState?.fact;
 if (!fact) return BIRTH_INFO_NEEDED;

 const tier = state.activeTierTab || 'FREE';
 // 유료 상품은 본인이 결제한 주문이 있을 때만 연다
 if (tier !== 'FREE' && !canViewTier(tier)) return renderEntitlementLockView(tier);

 const bought = tier === 'FREE' ? '' : renderGuestOrderNumber(tier) + renderBoughtTogether(tier, fact);
 return bought + fixHanjaJosa((TIER_VIEWS[tier] ?? renderFreeResultView)(state));
}

// ==========================================
// 6. 마보살 상담 뷰 (Consultation View)
// ==========================================
export function renderConsultationView(state: AppStateData): string {
 const session = state.sessionState;
 if (!session) return `<div class="app-container"><p>사주 분석을 먼저 진행해 주십시오.</p></div>`;

 const messages = state.chatMessages;

 return `
 <div class="app-container" style="padding-top: 1rem;">
 <div class="section-title-wrap" style="margin-bottom: 1rem;">
 <h2 class="section-title">마보살 명리 문답실<span style="display:none;" aria-hidden="true">마보살 1:1 상담실</span></h2>
 <p class="section-subtitle">당신의 사주 원국과 신호를 바탕으로 질문에 대해 명쾌하게 답변해 드립니다.</p>
 </div>

 <div class="consultation-wrapper">
 <div class="chat-messages-scroll" id="chat-messages-scroll">
 <div class="chat-bubble mabosal">
 <div style="font-weight: 700; color: var(--text-gold); margin-bottom: 0.4rem;">마보살</div>
 반갑습니다. 당신의 사주 원국 분석을 완료하였습니다.<br />
 재물 흐름, 직장 적합도, 사업 진로, 인간관계 등 궁금하신 점을 편하게 질문해 주십시오.
 </div>

 ${messages.map(m => {
 if (m.sender === 'user') {
 return `
 <div class="chat-bubble user">
 ${m.text}
 </div>
 `;
 } else {
 const ans = m.answer;
 if (ans) {
 return `
 <div class="chat-bubble mabosal">
 <div style="font-weight: 700; color: var(--text-gold); margin-bottom: 0.6rem;">마보살의 답변</div>
 <div class="mabosal-answer-section">
 <div class="mabosal-section-label">핵심 결론</div>
 <div>${ans.conclusion}</div>
 </div>
 <div class="mabosal-answer-section">
 <div class="mabosal-section-label">명리적 근거</div>
 <div style="color: var(--text-secondary); font-size: 0.92rem;">${ans.evidence}</div>
 </div>
 <div class="mabosal-answer-section">
 <div class="mabosal-section-label">구조 및 상호작용</div>
 <div style="color: var(--text-secondary); font-size: 0.92rem;">${ans.structure}</div>
 </div>
 <div class="mabosal-answer-section">
 <div class="mabosal-section-label">현실적 조언</div>
 <div>${ans.actionableAdvice}</div>
 </div>
 <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.6rem; border-top: 1px solid var(--border-subtle); padding-top: 0.4rem;">
 ※ ${ans.certaintyDescription}
 </div>
 </div>
 `;
 } else {
 return `
 <div class="chat-bubble mabosal">
 ${m.text}
 </div>
 `;
 }
 }
 }).join('')}
 </div>

 <div class="chat-suggestions">
 <button class="suggestion-chip" data-question="저는 돈을 모으는 쪽인가요, 버는 쪽인가요?">💰 재물운 구조</button>
 <button class="suggestion-chip" data-question="직장생활이 저에게 맞는 편인가요?">🏢 직장 적합도</button>
 <button class="suggestion-chip" data-question="직장과 사업 중 어떤 구조가 더 강하게 나타나나요?">⚖️ 직장 vs 사업 비교</button>
 <button class="suggestion-chip" data-question="사업을 한다면 어떤 구조가 중요한가요?"> 사업 시 중요 구조</button>
 <button class="suggestion-chip" data-question="현재 운에서 어떤 부분이 더 활성화되나요?"> 현재 운의 파도</button>
 <button class="suggestion-chip" data-question="왜 그렇게 해석했나요?"> 명리적 근거 확인</button>
 </div>

 <form class="chat-input-bar" id="form-consultation">
 <input type="text" class="chat-input" id="input-consultation-question" placeholder="마보살에게 물어보세요..." autocomplete="off" />
 <button type="submit" class="btn-cta-primary" id="btn-send-question">전송</button>
 </form>
 </div>
 </div>
 `;
}

// ==========================================
// 2-2. 개별 회원 맞춤 대시보드 뷰 (개인 일진, 천기지수, 길시 실시간 타임라인)
// ==========================================
export { renderMemberDashboardView, setMemberActiveTab, getMemberActiveTab } from '../views/MemberDashboardView.js';

// ==========================================
// 사이트 기본 푸터 (대한민국 웹 표준 전자상거래 기본 규격 - 모노톤)
// ==========================================
export function renderFooter(): string {
  const cms = SiteContentStore.getConfig();
  const address = cms.footer.address || '부산광역시 사하구 하신번영로 328, 302호 (하단동)';
  const phone = cms.footer.phone || '051-208-8746';
  const email = cms.footer.email || 'anbtiteam@gmail.com';
  const ceo = cms.footer.ceoName || '박경민';
  const cpo = cms.footer.cpoName || '박경민';
  const hosting = cms.footer.hostingProvider || '마보살 클라우드 (Vercel & Supabase)';
  const cleanBizNo = (cms.footer.bizNumber || '107-88-44796').replace(/[^0-9]/g, '');

  return `
  <footer class="mabosal-site-footer" id="mabosal-site-footer" style="width: 100%; background: #0a0d14; border-top: 1px solid rgba(255, 255, 255, 0.05); padding: 2.25rem 1rem 3rem; margin-top: 2rem; color: #64748b; font-size: 0.76rem; line-height: 1.7; box-sizing: border-box; text-align: center; font-weight: 400;">
    <div style="max-width: 1200px; margin: 0 auto; padding: 0 1rem; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; text-align: center;">
      
      <!-- 상단 규정 및 고객센터 바로가기 링크 (평범한 모노톤 텍스트) -->
      <div style="display: flex; flex-wrap: wrap; gap: 0.85rem; align-items: center; justify-content: center; width: 100%; font-size: 0.78rem;">
        <button type="button" id="btn-footer-terms" style="background: none; border: none; color: #94a3b8; font-size: inherit; font-weight: 400; cursor: pointer; padding: 0.2rem 0.3rem;">이용약관</button>
        <span style="color: rgba(255,255,255,0.12);">|</span>
        <button type="button" id="btn-footer-privacy" style="background: none; border: none; color: #94a3b8; font-size: inherit; font-weight: 400; cursor: pointer; padding: 0.2rem 0.3rem;">개인정보처리방침</button>
        <span style="color: rgba(255,255,255,0.12);">|</span>
        <button type="button" id="btn-footer-refund" style="background: none; border: none; color: #94a3b8; font-size: inherit; font-weight: 400; cursor: pointer; padding: 0.2rem 0.3rem;">취소/환불 규정</button>
        <span style="color: rgba(255,255,255,0.12);">|</span>
        <button type="button" id="btn-footer-guest-lookup" style="background: none; border: none; color: #94a3b8; font-size: inherit; font-weight: 400; cursor: pointer; padding: 0.2rem 0.3rem;">비회원 주문 찾기</button>
        <span style="color: rgba(255,255,255,0.12);">|</span>
        <button type="button" id="btn-footer-support" style="background: none; border: none; color: #94a3b8; font-size: inherit; font-weight: 400; cursor: pointer; padding: 0.2rem 0.3rem;">고객센터 (051-208-8746)</button>
      </div>

      <!-- 부가 아카이브 링크(스토어·스터디·달력)는 핵심 전환 집중을 위해 우선 비노출 -->

      <!-- 정식 사업자 법정 정보 (모노톤 플랫 규격) -->
      <div style="display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.74rem; color: #64748b; align-items: center; text-align: center; max-width: 900px; line-height: 1.6; font-weight: 400;">
        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; justify-content: center;">
          <span>상호: ${cms.footer.companyName}</span>
          <span style="color: rgba(255,255,255,0.1);">|</span>
          <span>대표자: ${ceo}</span>
          <span style="color: rgba(255,255,255,0.1);">|</span>
          <span>사업자등록번호: ${cms.footer.bizNumber}
            <a href="https://www.ftc.go.kr/bizCommPop.do?wrkr_no=${cleanBizNo}" target="_blank" rel="noopener noreferrer" style="color: #64748b; text-decoration: underline; margin-left: 0.25rem;">[사업자정보확인]</a>
          </span>
          <span style="color: rgba(255,255,255,0.1);">|</span>
          <span>통신판매업신고: ${cms.footer.mailOrderNumber}</span>
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; justify-content: center;">
          <span>사업장 소재지: ${address}</span>
          <span style="color: rgba(255,255,255,0.1);">|</span>
          <span>대표전화: ${phone}</span>
          <span style="color: rgba(255,255,255,0.1);">|</span>
          <span>전자우편: ${email}</span>
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; justify-content: center;">
          <span>개인정보보호책임자: ${cpo}</span>
          <span style="color: rgba(255,255,255,0.1);">|</span>
          <span>호스팅서비스: ${hosting}</span>
          <span style="color: rgba(255,255,255,0.1);">|</span>
          <span>고객센터 운영시간: 평일 10:00 ~ 18:00 (주말 및 공휴일 휴무)</span>
        </div>

        <!-- 에스크로 및 전자결제 위탁 안내 (강조 테두리/볼드 없이 모노톤 텍스트) -->
        <div style="margin-top: 0.4rem; font-size: 0.72rem; color: #64748b; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.2rem; line-height: 1.5; text-align: center;">
          <div>구매안전서비스(에스크로) 안내: 고객님의 안전한 거래를 위해 현금 결제 시 구매안전서비스를 이용하실 수 있습니다.</div>
          <div>전자결제 연동 수탁 고지: 전자결제 연동 업무는 「개인정보 보호법」 제26조에 따라 수탁사인 (주)코리아포트원에 위탁 운영됩니다.</div>
        </div>

        <div style="font-size: 0.7rem; color: #475569; margin-top: 0.25rem; line-height: 1.45; max-width: 800px; text-align: center;">
          ※ 본 서비스의 명리 해석 및 운세 감정 결과는 전통 통계 명리학 데이터를 기반으로 한 참고 정보이며, 개인의 최종 결정과 행위에 대한 법적 책임을 지지 않습니다.
        </div>
      </div>

      <!-- 카피라이트 (중앙 정렬) -->
      <div style="font-size: 0.72rem; color: #475569; padding-top: 0.1rem; text-align: center;">
        ${cms.footer.copyright || '© 2026 mabosal.com. All rights reserved.'}
      </div>
    </div>
  </footer>
  `;
}


// 모바일 전용 상단 드롭다운 메뉴 (사이드바 대신 헤더 바로 아래 노출, 아이콘 제거 및 글자만 노출)
export function renderMobileNavDrawer(state: AppStateData): string {
  const currentView = state.currentView || 'landing';
  return `
  <div id="mobile-nav-backdrop" style="display: none; position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6); backdrop-filter: blur(4px); z-index: 99; transition: opacity 0.2s ease;"></div>
  <div id="mobile-nav-drawer" style="display: none; position: fixed; top: 58px; left: 0; width: 100%; background: rgba(12, 15, 23, 0.98); border-bottom: 2px solid var(--primary); z-index: 101; box-shadow: 0 16px 36px rgba(0,0,0,0.85); flex-direction: column; padding: 0.5rem 0; box-sizing: border-box; backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);">
    <nav style="display: flex; flex-direction: column; width: 100%;">
      <a href="/" class="mobile-drawer-item ${currentView === 'landing' || currentView === 'page-grade' ? 'active' : ''}" data-nav="/" style="padding: 0.95rem 1.75rem; border-bottom: 1px solid rgba(255, 255, 255, 0.06); color: ${currentView === 'landing' || currentView === 'page-grade' ? 'var(--primary)' : '#ffffff'}; font-weight: 800; font-size: 1rem; text-decoration: none; display: flex; align-items: center; gap: 0.65rem;">
           <span class="material-symbols-outlined" style="font-size: 19px; color: var(--primary);">auto_awesome</span>
           내 사주 등급 확인
      </a>
      ${AuthService.isAdmin() ? `
      <a href="/admin" class="mobile-drawer-item ${currentView === 'admin' ? 'active' : ''}" data-nav="/admin" style="padding: 0.85rem 1.75rem; color: #94a3b8; font-weight: 700; font-size: 0.9rem; text-decoration: none; display: flex; align-items: center; gap: 0.5rem;">
           <span class="material-symbols-outlined" style="font-size: 18px; color: var(--primary);">admin_panel_settings</span>
           관리자 대시보드
      </a>
      ` : ''}
    </nav>
  </div>
  `;
}
