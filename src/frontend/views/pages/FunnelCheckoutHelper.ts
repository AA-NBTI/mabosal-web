/**
 * FunnelCheckoutHelper (A안: 천기문식 최소 입력 원클릭 직결 결제 시트)
 *
 * - 무료 퍼널에서 입력한 이름·생년월일시를 그대로 이어받아 배송지·장바구니·강제 로그인 생략
 * - 연락처(휴대폰 번호) 1칸만 가볍게 확인 후 포트원 V2(카드·간편결제) 또는 무통장 입금 즉시 실행
 * - 카드/간편결제 승인 즉시 27장 풀 웹툰 운명서(/result?tier=PAID) 자동 오픈
 */

import { appState, type PartnerInfo, type ProductTierTab } from '../../state/app-state.js';
import { renderPartnerFields } from '../../modules/partner-form/index.js';
import { AuthService } from '../../state/auth-service.js';
import { UserSajuStore } from '../../state/user-saju-store.js';
import {
  createStoreOrder,
  isProductAlreadyPurchased,
  OFFICIAL_BANK_ACCOUNT,
} from '../../extensions/commerce-store/store-service.js';
import { AbTestService } from '../../modules/ab-test/ab-test-service.js';
import { VoucherStore } from '../../modules/voucher/voucher-store.js';
import { PaymentConfigStore } from '../../modules/payment/payment-config.js';
import { generateOrderId, PaymentService } from '../../modules/payment/payment-service.js';
import { requestGuestOrder, requestGuestQuote } from '../../modules/payment/guest-order-api.js';
import { COUPLE_BUNDLE, STORY_BUNDLE, STORY_PRODUCTS } from '../../modules/main-story/products.js';
import { acceptGuestOrder } from '../../modules/entitlement/guest-receipt.js';

export type FunnelPayMethod = 'card' | 'easy_pay' | 'bank_transfer';

export interface FunnelPaymentOptions {
  productId?: string;
  method?: FunnelPayMethod;
  buyerName?: string;
  buyerPhone?: string;
  buyerEmail?: string;
  /** 궁합 세트에서 함께 볼 상대방 */
  partner?: PartnerInfo;
}

export interface FunnelPaymentResult {
  success: boolean;
  message: string;
  autoOpenReport?: boolean;
  reportTier?: FunnelTier;
  orderId?: string;
}

type FunnelTier = Extract<ProductTierTab, 'PAID' | 'CONFLICT_MALSAL' | 'YEAR_2027' | 'GWIMUN' | 'WALL_BOOK' | 'CHEMISTRY'>;

interface FunnelProduct {
  id: string;
  title: string;
  price: number;
  originalPrice?: number;
  tier: FunnelTier;
  /** 서버가 이 상품을 팔 준비가 됐는지 결제창을 열기 전에 묻는다. 돈만 내고 결과를 못 여는 일을 막는다 */
  askServer?: boolean;
  /** 상대방의 사주까지 받아야 하는 상품 */
  needsPartner?: boolean;
}

const FUNNEL_PRODUCT_MAP: Record<string, FunnelProduct> = {
  // 첫 화면 이야기에서 파는 상품. 귀문관살은 /gwimun 에서만 판다
  [STORY_PRODUCTS.year.id]: { id: STORY_PRODUCTS.year.id, title: '2027 신년운세', price: STORY_PRODUCTS.year.price, originalPrice: STORY_PRODUCTS.year.originalPrice, tier: 'YEAR_2027', askServer: true },
  [STORY_PRODUCTS.life.id]: { id: STORY_PRODUCTS.life.id, title: '평생 총운', price: STORY_PRODUCTS.life.price, originalPrice: STORY_PRODUCTS.life.originalPrice, tier: 'PAID', askServer: true },
  [STORY_PRODUCTS.wall.id]: { id: STORY_PRODUCTS.wall.id, title: STORY_PRODUCTS.wall.title, price: STORY_PRODUCTS.wall.price, originalPrice: STORY_PRODUCTS.wall.originalPrice, tier: 'WALL_BOOK', askServer: true },
  'prod-saju-gwimun': { id: 'prod-saju-gwimun', title: '귀문관살', price: 14900, originalPrice: 25000, tier: 'GWIMUN', askServer: true },
  [STORY_BUNDLE.id]: { id: STORY_BUNDLE.id, title: STORY_BUNDLE.title, price: STORY_BUNDLE.price, originalPrice: STORY_BUNDLE.originalPrice, tier: 'YEAR_2027', askServer: true },
  [COUPLE_BUNDLE.id]: { id: COUPLE_BUNDLE.id, title: COUPLE_BUNDLE.title, price: COUPLE_BUNDLE.price, originalPrice: COUPLE_BUNDLE.originalPrice, tier: 'CHEMISTRY', askServer: true, needsPartner: true },
  'prod-paid-saju-premium': {
    id: 'prod-paid-saju-premium',
    title: '마보살 운명 설계서',
    price: 34900,
    originalPrice: 59000,
    tier: 'PAID',
  },
  'prod-saju-conflict': {
    id: 'prod-saju-conflict',
    title: '마보살 파마(破魔) 완전 해법서',
    price: 44900,
    originalPrice: 79000,
    tier: 'CONFLICT_MALSAL',
  },
};

export class FunnelCheckoutHelper {
  public static readonly PRODUCT_ID = 'prod-paid-saju-premium';
  public static readonly PRODUCT_TITLE = '마보살 운명 설계서';
  public static readonly PRICE = 34900;
  public static readonly ORIGINAL_PRICE = 59000;

  public static resolveProduct(productId?: string): FunnelProduct {
    return (productId && FUNNEL_PRODUCT_MAP[productId]) || FUNNEL_PRODUCT_MAP[this.PRODUCT_ID];
  }

  /**
   * 원클릭 간편 결제 시트 HTML 렌더링 (34,900원 운명 설계서 / 44,900원 파마 해법서 공용)
   */
  public static renderCheckoutModal(productId?: string): string {
    const prod = this.resolveProduct(productId);
    const state = appState.getState();
    const sajuSnap = UserSajuStore.getProfile();
    const sessionReq = state.sessionState?.request;
    const currentUser = AuthService.getCurrentUser();
    const hasSaju = Boolean(sajuSnap && sajuSnap.solarBirthDate?.trim());

    // 방금 퍼널에서 입력·계산한 대상자 정보를 최우선으로 일치시킴
    const userName =
      (state.userName && state.userName.trim()) ||
      (sajuSnap?.userName && sajuSnap.userName.trim()) ||
      (currentUser.role !== 'guest' ? currentUser.name : '의뢰인');
    const resolvedGender = sessionReq?.gender || sajuSnap?.gender || state.gender || 'female';
    const resolvedBirthDate =
      (sajuSnap?.birthYear && sajuSnap?.birthMonth && sajuSnap?.birthDay
        ? `${sajuSnap.birthYear}-${String(sajuSnap.birthMonth).padStart(2, '0')}-${String(sajuSnap.birthDay).padStart(2, '0')}`
        : '') ||
      sessionReq?.birthDate ||
      sajuSnap?.solarBirthDate ||
      '';
    const resolvedCalendar = sajuSnap?.calendarType === 'lunar'
      ? (sajuSnap.isLeapMonth ? '음력 윤달' : '음력')
      : '양력';
    const resolvedTime = sajuSnap?.isUnknownTime
      ? '시간 모름'
      : (sajuSnap?.birthTime || sessionReq?.birthTime || '');

    const savedPhone =
      currentUser.role !== 'guest' && currentUser.phone && currentUser.phone !== '010-0000-0000'
        ? currentUser.phone
        : '';
    const cardEnabled = PaymentConfigStore.isCardEnabled();
    const defaultMethod: FunnelPayMethod = cardEnabled ? 'card' : 'bank_transfer';

    const birthInfoText =
      hasSaju && resolvedBirthDate
        ? `${userName} (${resolvedGender === 'female' ? '여성' : '남성'} · ${resolvedCalendar} ${resolvedBirthDate}${resolvedTime ? ` ${resolvedTime}` : ''})`
        : '';

    const ctaLabel = !hasSaju
      ? '사주 입력 후 결제 가능'
      : defaultMethod === 'card'
        ? `${prod.price.toLocaleString()}원 카드 결제`
        : `${prod.price.toLocaleString()}원 무통장 신청`;

    return `
    <div id="modal-funnel-checkout" data-product-id="${prod.id}" data-price="${prod.price}" style="position: fixed; inset: 0; background: rgba(4, 7, 15, 0.84); backdrop-filter: blur(8px); z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 0.9rem; box-sizing: border-box; animation: fadeIn 0.18s ease;">
      <div style="background: linear-gradient(165deg, #151b2c 0%, #0d111d 100%); border: 1.5px solid rgba(242, 202, 80, 0.45); border-radius: 20px; max-width: 440px; width: 100%; max-height: 92vh; overflow-y: auto; padding: 1.4rem 1.25rem 1.3rem; box-shadow: 0 22px 60px rgba(0, 0, 0, 0.82); color: #dfe2f1; font-family: var(--font-body); position: relative;">

        <!-- 닫기 버튼 -->
        <button type="button" class="btn-close-funnel-modal" aria-label="결제창 닫기" style="position: absolute; top: 0.95rem; right: 0.95rem; width: 32px; height: 32px; border-radius: 50%; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: #cbd5e1; font-size: 20px; cursor: pointer; display: flex; align-items: center; justify-content: center; line-height: 1;">×</button>

        <!-- 상단 헤더 -->
        <div style="text-align: left; margin-bottom: 1rem; padding-right: 2rem;">
          <h3 style="font-family: var(--font-serif); font-size: 1.22rem; font-weight: 900; color: #ffffff; margin: 0 0 0.25rem 0; line-height: 1.3;">
            ${prod.title}
          </h3>
          <div style="font-size: 0.78rem; color: #94a3b8;">결제 완료 즉시 전체 풀이가 바로 열립니다</div>
        </div>

        <!-- 주문 요약 카드 -->
        <div style="background: rgba(0,0,0,0.34); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 0.9rem 1rem; margin-bottom: 1rem; font-size: 0.82rem; line-height: 1.55;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 0.48rem; margin-bottom: 0.48rem;">
            <span style="color: #94a3b8; flex-shrink: 0;">분석 대상</span>
            ${hasSaju ? `
              <strong style="color: #f8fafc; text-align: right;">${birthInfoText}</strong>
            ` : `
              <strong style="color: #f87171;">미등록 (사주 입력 필수)</strong>
            `}
          </div>
          <div style="display: flex; justify-content: space-between; align-items: baseline;">
            <span style="color: #94a3b8;">최종 결제 금액</span>
            <div style="display: flex; align-items: baseline; gap: 0.45rem;">
              <span style="font-size: 0.76rem; color: #64748b; text-decoration: line-through;">${prod.originalPrice ? `₩ ${prod.originalPrice.toLocaleString()}` : ''}</span>
              <span style="font-size: 1.32rem; font-weight: 900; color: var(--primary); font-family: var(--font-display);">₩ ${prod.price.toLocaleString()}</span>
            </div>
          </div>
        </div>

        ${prod.needsPartner ? `<div class="funnel-partner"><strong>함께 볼 상대방</strong>${renderPartnerFields(sajuSnap?.partner, resolvedGender)}</div>` : ''}

        <!-- 최소 입력: 결과 보관용 휴대폰 번호 1칸 -->
        <div style="margin-bottom: 1rem;">
          <label for="funnel-buyer-phone" style="display: flex; align-items: center; justify-content: space-between; font-size: 0.78rem; font-weight: 700; color: #cbd5e1; margin-bottom: 0.4rem;">
            <span>결제 확인 · 결과 링크 보관용 연락처</span>
            <span style="font-size: 0.7rem; color: #94a3b8; font-weight: 500;">회원가입 불필요</span>
          </label>
          <input
            type="tel"
            id="funnel-buyer-phone"
            inputmode="numeric"
            autocomplete="tel"
            placeholder="010-1234-5678 (숫자만 입력해도 자동 정리)"
            value="${savedPhone}"
            style="width: 100%; box-sizing: border-box; padding: 0.72rem 0.9rem; border-radius: 10px; border: 1px solid rgba(255,255,255,0.16); background: rgba(7,10,18,0.88); color: #f8fafc; font-size: 0.92rem; outline: none;"
          />
        </div>

        <!-- 결제 수단 선택 (포트원 V2 라이브 카드·간편결제 + 무통장) -->
        <div style="margin-bottom: 1rem;">
          <div style="font-size: 0.78rem; font-weight: 700; color: #cbd5e1; margin-bottom: 0.45rem;">
            결제 수단 선택
          </div>
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.45rem;">
            <label class="funnel-pay-option" data-method="card" style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.22rem; padding: 0.7rem 0.35rem; border-radius: 10px; background: ${defaultMethod === 'card' ? 'rgba(242,202,80,0.14)' : 'rgba(255,255,255,0.03)'}; border: 1.5px solid ${defaultMethod === 'card' ? 'var(--primary)' : 'rgba(255,255,255,0.1)'}; cursor: ${cardEnabled ? 'pointer' : 'not-allowed'}; opacity: ${cardEnabled ? '1' : '0.45'}; text-align: center;">
              <input type="radio" name="funnel-pay-method" value="card" ${defaultMethod === 'card' ? 'checked' : ''} ${!cardEnabled ? 'disabled' : ''} style="display: none;" />
              <span class="material-symbols-outlined" style="font-size: 20px; color: ${defaultMethod === 'card' ? 'var(--primary)' : '#cbd5e1'};">credit_card</span>
              <span style="font-size: 0.76rem; font-weight: 800; color: #fff;">신용·체크카드</span>
              <span style="font-size: 0.63rem; color: ${cardEnabled ? '#4ade80' : '#f87171'}; background: ${cardEnabled ? 'rgba(74,222,128,0.14)' : 'rgba(239,68,68,0.15)'}; padding: 0.05rem 0.32rem; border-radius: 4px; font-weight: 800;">${cardEnabled ? '즉시 열람' : '준비중'}</span>
            </label>
            <label class="funnel-pay-option" data-method="easy_pay" style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.22rem; padding: 0.7rem 0.35rem; border-radius: 10px; background: rgba(255,255,255,0.03); border: 1.5px solid rgba(255,255,255,0.1); cursor: ${cardEnabled ? 'pointer' : 'not-allowed'}; opacity: ${cardEnabled ? '1' : '0.45'}; text-align: center;">
              <input type="radio" name="funnel-pay-method" value="easy_pay" ${!cardEnabled ? 'disabled' : ''} style="display: none;" />
              <span class="material-symbols-outlined" style="font-size: 20px; color: #cbd5e1;">wallet</span>
              <span style="font-size: 0.76rem; font-weight: 800; color: #fff;">간편결제</span>
              <span style="font-size: 0.63rem; color: ${cardEnabled ? '#93c5fd' : '#f87171'}; background: ${cardEnabled ? 'rgba(96,165,250,0.15)' : 'rgba(239,68,68,0.15)'}; padding: 0.05rem 0.32rem; border-radius: 4px; font-weight: 800;">${cardEnabled ? '카카오·토스' : '준비중'}</span>
            </label>
            <label class="funnel-pay-option" data-method="bank_transfer" style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.22rem; padding: 0.7rem 0.35rem; border-radius: 10px; background: ${defaultMethod === 'bank_transfer' ? 'rgba(242,202,80,0.14)' : 'rgba(255,255,255,0.03)'}; border: 1.5px solid ${defaultMethod === 'bank_transfer' ? 'var(--primary)' : 'rgba(255,255,255,0.1)'}; cursor: pointer; text-align: center;">
              <input type="radio" name="funnel-pay-method" value="bank_transfer" ${defaultMethod === 'bank_transfer' ? 'checked' : ''} style="display: none;" />
              <span class="material-symbols-outlined" style="font-size: 20px; color: ${defaultMethod === 'bank_transfer' ? 'var(--primary)' : '#cbd5e1'};">account_balance</span>
              <span style="font-size: 0.76rem; font-weight: 800; color: #fff;">무통장 입금</span>
              <span style="font-size: 0.63rem; color: #fbbf24; background: rgba(251,191,36,0.14); padding: 0.05rem 0.32rem; border-radius: 4px; font-weight: 800;">계좌 이체</span>
            </label>
          </div>
        </div>

        <!-- 무통장 공식 입금 계좌 안내 (무통장 선택 시 노출) -->
        <div id="funnel-bank-info-box" style="display: ${defaultMethod === 'bank_transfer' ? 'block' : 'none'}; background: rgba(10, 14, 24, 0.95); border: 1px solid rgba(242, 202, 80, 0.32); border-radius: 10px; padding: 0.8rem 0.95rem; margin-bottom: 1rem;">
          <div style="font-size: 0.74rem; color: var(--primary); font-weight: 700; margin-bottom: 0.22rem; display: flex; align-items: center; gap: 0.3rem;">
            <span class="material-symbols-outlined" style="font-size: 15px;">account_balance</span>
            공식 입금 계좌 안내
          </div>
          <div style="font-size: 0.92rem; font-weight: 800; color: #fff;">
            ${OFFICIAL_BANK_ACCOUNT.bankName} <span style="color: var(--primary);">${OFFICIAL_BANK_ACCOUNT.accountNumber}</span>
          </div>
          <div style="font-size: 0.76rem; color: #cbd5e1; margin-top: 0.16rem;">
            예금주: <strong style="color: #fff;">${OFFICIAL_BANK_ACCOUNT.holder}</strong> · 입금 확인 즉시 열람
          </div>
        </div>

        <!-- 최종 결제 실행 버튼 -->
        <button type="button" id="btn-confirm-funnel-pay" ${!hasSaju ? 'disabled' : ''} style="width: 100%; background: ${!hasSaju ? '#334155' : 'linear-gradient(135deg, #f2ca50, #d4af37)'}; color: ${!hasSaju ? '#94a3b8' : '#1c1500'}; border: none; border-radius: 12px; padding: 1rem; font-size: 1rem; font-weight: 900; cursor: ${!hasSaju ? 'not-allowed' : 'pointer'}; display: flex; align-items: center; justify-content: center; gap: 0.45rem; box-shadow: ${!hasSaju ? 'none' : '0 6px 22px rgba(242, 202, 80, 0.38)'};">
          <span class="material-symbols-outlined" style="font-size: 19px;">lock_open</span>
          <span id="funnel-pay-btn-label">${ctaLabel}</span>
        </button>

        <div style="text-align: center; font-size: 0.71rem; color: #94a3b8; margin-top: 0.65rem; line-height: 1.45;">
          ${prod.askServer ? '결제가 끝나면 바로 열립니다. 주문번호로 언제든 다시 볼 수 있습니다.' : '결제 완료 즉시 27컷 풀 웹툰 운명서와 평생 소장 고유 링크가 바로 열립니다.'}
        </div>
      </div>
    </div>
    `;
  }

  /**
   * 원클릭 결제 실행 (포트원 V2 카드·간편결제 직결 + 무통장 입금 접수)
   */
  public static async executePayment(options?: FunnelPaymentOptions): Promise<FunnelPaymentResult> {
    const prod = this.resolveProduct(options?.productId);
    const state = appState.getState();
    const sajuSnap = UserSajuStore.getProfile();
    const currentUser = AuthService.getCurrentUser();
    const userName =
      options?.buyerName?.trim() ||
      state.userName ||
      sajuSnap?.userName ||
      (currentUser.role !== 'guest' ? currentUser.name : '의뢰인');

    if (!UserSajuStore.hasSajuProfile()) {
      return {
        success: false,
        message: '사주 분석 대상 정보(성별·생년월일시)를 먼저 입력해 주세요.',
      };
    }

    const { partner } = options ?? {};
    if (prod.needsPartner && !partner) return { success: false, message: '함께 볼 상대방의 생년월일을 입력해 주세요.' };
    // 결제 기록과 주문에 상대방이 함께 남아야 다른 기기에서도 같은 두 사람으로 열린다
    if (prod.needsPartner && partner) {
      UserSajuStore.saveProfile({ partner });
      appState.setPartnerInfo(partner);
    }

    const method: FunnelPayMethod = options?.method || 'bank_transfer';
    const rawPhone = (options?.buyerPhone || currentUser.phone || '').replace(/[^0-9]/g, '');
    const buyerPhone =
      rawPhone.length >= 10
        ? rawPhone.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3')
        : currentUser.phone || '010-0000-0000';
    const buyerEmail =
      options?.buyerEmail?.trim() ||
      (currentUser.role !== 'guest' && currentUser.email ? currentUser.email : 'guest@mabosal.com');

    // 중복 결제 방지 (이미 완료된 동일 상품 주문이 있는 경우 즉시 열람)
    const mine = isProductAlreadyPurchased(prod.id, userName);
    // 궁합 세트는 상대방이 다르면 다른 상품이다
    const already = prod.needsPartner
      ? mine.purchased && mine.order?.sajuInput?.partner?.birthDate === partner?.birthDate
      : mine.purchased || isProductAlreadyPurchased(prod.id).purchased;
    if (already) {
      UserSajuStore.ensureAnalysisReady(prod.tier);
      appState.setActiveTierTab(prod.tier);
      return {
        success: true,
        autoOpenReport: true,
        reportTier: prod.tier,
        message: `이미 결제가 완료된 ${prod.title}입니다. 즉시 열람합니다.`,
      };
    }

    // 1) 포트원 V2 카드 / 간편결제 직결
    if (method === 'card' || method === 'easy_pay') {
      if (prod.askServer && currentUser.role === 'guest') {
        const quote = await requestGuestQuote(prod.id);
        if (quote !== prod.price) {
          return { success: false, message: '지금은 이 상품을 결제할 수 없습니다. 잠시 뒤 다시 시도해 주세요. 결제는 진행되지 않았습니다.' };
        }
      }
      const result = await PaymentService.checkout({
        userId: currentUser.role !== 'guest' ? currentUser.id : undefined,
        productId: prod.id,
        buyerName: userName,
        buyerPhone,
        buyerEmail,
        method,
        quotedAmount: prod.price,
      });

      if (result.kind === 'order') {
        UserSajuStore.ensureAnalysisReady(prod.tier);
        appState.setActiveTierTab(prod.tier);
        AbTestService.trackEvent('purchase', prod.price);
        return {
          success: true,
          autoOpenReport: true,
          reportTier: prod.tier,
          orderId: result.order.orderId,
          message: `결제가 완료되었습니다! ${prod.title}를 즉시 열어드립니다.`,
        };
      }

      if (result.kind === 'redirect') {
        return {
          success: true,
          message: '결제창으로 이동 중입니다...',
        };
      }

      return {
        success: false,
        message: result.kind === 'error' ? result.message : '결제가 취소되었습니다.',
      };
    }

    // 2) 무통장 입금 접수 (입금 확인 전까지 pending 유지)
    try {
      const isGuest = currentUser.role === 'guest';
      const orderId = generateOrderId();
      if (isGuest) {
        const saved = await requestGuestOrder({
          action: 'guest_bank_order',
          orderId,
          phone: buyerPhone,
          productId: prod.id,
          buyerName: userName,
          sajuInput: UserSajuStore.getProfile() || undefined,
        });
        // 저장되지 않은 신청에 입금하면 확인할 수 없으므로 계좌를 안내하지 않는다
        if (!saved.ok) return { success: false, message: saved.error };
        acceptGuestOrder(saved);
      }
      const order = createStoreOrder({
        orderId,
        productId: prod.id,
        buyerName: userName,
        buyerPhone,
        buyerEmail,
        paymentMethod: 'bank_transfer',
        status: 'pending',
        amount: prod.price,
      });

      if (!isGuest) {
        VoucherStore.createBankTransferRequest(
          order.buyerName,
          order.amount,
          order.productTitle,
          order.buyerEmail,
          order.orderId
        );
      }

      AbTestService.trackEvent('purchase', prod.price);

      return {
        success: true,
        orderId: order.orderId,
        message: `[무통장 입금 신청 완료]\n주문번호: ${order.orderId}\n입금계좌: ${OFFICIAL_BANK_ACCOUNT.bankName} ${OFFICIAL_BANK_ACCOUNT.accountNumber} (${OFFICIAL_BANK_ACCOUNT.holder})\n${isGuest ? '입금이 확인되면 이 브라우저에서 바로 볼 수 있습니다. 다른 기기에서는 화면 아래 [비회원 주문 찾기]에 주문번호와 전화번호를 넣어 주세요.' : `입금이 확인되면 ${prod.title}를 볼 수 있습니다.`}`,
      };
    } catch (err: any) {
      console.error('[FunnelCheckout] execution error:', err);
      return {
        success: false,
        message: '주문 접수 중 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
      };
    }
  }
}
