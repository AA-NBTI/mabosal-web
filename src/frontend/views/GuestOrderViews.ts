/**
 * 비회원 주문 화면 조각: 확인 안내, 주문번호 표시, 주문 찾기 창
 */
import { findGuestReceiptOrder, type GuestCheckState } from '../modules/entitlement/guest-receipt.js';
import { bundleBoughtWith } from '../modules/entitlement/index.js';
import { getIdentity } from '../modules/identity/index.js';

import { offersGwimun } from '../modules/main-story/index.js';
import { writesHanja } from '../modules/text/natal-hanja.js';
import type { AppStateData } from '../state/app-state.js';
import type { YearSignsFact } from '../../modules/year-signs/index.js';

const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);

const NOTICES: Record<Exclude<GuestCheckState, 'idle'>, { icon: string; title: string; body: string; retry: boolean }> = {
  checking: { icon: 'hourglass_top', title: '주문을 확인하고 있습니다', body: '잠시만 기다려 주세요. 확인되면 바로 열립니다.', retry: false },
  unreachable: { icon: 'wifi_off', title: '주문을 확인하지 못했습니다', body: '인터넷 연결을 확인하고 다시 시도해 주세요. 결제하신 주문은 그대로 보관되어 있습니다.', retry: true },
  pending: { icon: 'account_balance', title: '입금을 확인하고 있습니다', body: '입금이 확인되면 이 화면에서 바로 볼 수 있습니다.', retry: true },
  refunded: { icon: 'receipt_long', title: '취소되었거나 환불된 주문입니다', body: '이 주문의 결과는 더 이상 볼 수 없습니다. 궁금한 점은 고객센터로 연락해 주세요.', retry: false },
};

export function renderGuestOrderNotice(state: Exclude<GuestCheckState, 'idle'>): string {
  const notice = NOTICES[state];
  return `
    <div class="result-view-container guest-order-notice" role="status" style="max-width: 580px; margin: 3rem auto; padding: 2rem 1.5rem; text-align: center;">
      <div style="background: rgba(14, 18, 28, 0.88); border: 1.5px solid rgba(242, 202, 80, 0.32); border-radius: 18px; padding: 2.75rem 1.5rem; box-shadow: 0 12px 40px rgba(0,0,0,0.55);">
        <span class="material-symbols-outlined" style="font-size: 40px; color: var(--primary); margin-bottom: 1rem;">${notice.icon}</span>
        <h2 style="font-size: 1.35rem; font-weight: 800; color: #fff; margin: 0 0 0.6rem 0; word-break: keep-all;">${notice.title}</h2>
        <p style="font-size: 0.9rem; color: #cbd5e1; line-height: 1.6; margin: 0; word-break: keep-all;">${notice.body}</p>
        ${notice.retry ? `<button type="button" class="btn-cta-primary btn-guest-order-retry" style="width: 100%; max-width: 280px; margin-top: 1.75rem; padding: 0.9rem 1.25rem; border-radius: 10px; background: var(--primary); color: #1c1500; font-size: 1rem; font-weight: 800; border: none; cursor: pointer;">다시 확인하기</button>` : ''}
      </div>
    </div>
  `;
}

/** 비회원이 나중에 다시 찾을 수 있도록 결과 위에 주문번호를 보여 준다 */
export function renderGuestOrderNumber(tier: string): string {
  const order = getIdentity().isGuest ? findGuestReceiptOrder({ tier }) : null;
  if (!order) return '';
  return `
    <div class="guest-order-number no-print" style="max-width: 580px; margin: 1rem auto 0; padding: 0.7rem 1rem; box-sizing: border-box; border: 1px solid rgba(242, 202, 80, 0.25); border-radius: 10px; font-size: 0.8rem; line-height: 1.6; color: #cbd5e1; text-align: center; word-break: keep-all;">
      주문번호 <strong style="color: var(--primary); user-select: all; word-break: break-all;">${escapeHtml(order.orderId)}</strong><br/>
      다른 기기에서 볼 때 필요합니다. 적어 두거나 화면을 저장해 주세요.
    </div>
  `;
}

const STORY_NAMES: Record<string, string> = {
  WALL_BOOK: '내 벽의 해법서', GWIMUN: '귀문관살', YEAR_2027: '2027 신년운세', PAID: '평생 총운', SAJU_REPORT: '운명 감정서',
};

/**
 * 세트로 산 결과 사이를 오가는 단추. 궁합 세트는 누구의 글인지부터 고른다
 * 해법서가 생기기 전의 기준으로 산 글에는 해법서가 없고, 그때 귀문관살을 권한 사주에만 귀문관살을 연다
 */
export function renderBoughtTogether(tier: string, fact: unknown, state: Pick<AppStateData, 'userName' | 'partnerInfo' | 'viewPerson'>): string {
  const saju = fact as YearSignsFact | undefined;
  const isAdmin = getIdentity().role === 'admin' && (tier in STORY_NAMES || tier === 'CHEMISTRY');
  // 관리자는 주문이 없어도 모든 글을 오갈 수 있어야 한다
  const bundle = bundleBoughtWith(tier)
    ?? (isAdmin ? { orderId: '', tiers: [...Object.keys(STORY_NAMES), 'CHEMISTRY'], couple: Boolean(state.partnerInfo?.birthDate) } : null);
  if (!bundle || !saju) return '';
  const hasBook = writesHanja(saju);
  const shown = Object.keys(STORY_NAMES).filter(t => bundle.tiers.includes(t)
    && (t !== 'WALL_BOOK' || hasBook) && (t !== 'GWIMUN' || (!hasBook && offersGwimun(saju))));
  const button = (label: string, target: string, who: string, current: boolean): string =>
    `<button type="button" class="btn-bought-story" data-tier="${target}"${bundle.orderId ? ` data-order-id="${escapeHtml(bundle.orderId)}"` : ''}${who === 'partner' ? ' data-who="partner"' : ''}${current ? ' aria-current="page"' : ''}>${escapeHtml(label)}</button>`;

  const who = state.viewPerson === 'partner' ? 'partner' : 'me';
  const stories = tier === 'CHEMISTRY' ? '' : shown.map(t => button(STORY_NAMES[t], t, who, t === tier)).join('');
  if (!bundle.couple) return shown.length < 2 ? '' : `<nav class="ms-mine no-print" aria-label="함께 산 이야기">${stories}</nav>`;

  const partner = state.partnerInfo?.name || '상대방';
  const [buyer, other] = who === 'partner' ? [partner, state.userName] : [state.userName, partner];
  const at = tier === 'CHEMISTRY' ? shown[0] : tier;
  return `
    <nav class="ms-mine no-print" aria-label="누구의 이야기">
      ${button(`${buyer}님`, at, 'me', tier !== 'CHEMISTRY' && who === 'me')}${button(`${other}님`, at, 'partner', who === 'partner')}${button('두 사람의 궁합', 'CHEMISTRY', 'me', tier === 'CHEMISTRY')}
    </nav>
    ${stories ? `<nav class="ms-mine ms-mine-sub no-print" aria-label="함께 산 이야기">${stories}</nav>` : ''}`;
}

export function renderGuestLookupModal(): string {
  const input = 'width: 100%; box-sizing: border-box; padding: 0.72rem 0.9rem; border-radius: 10px; border: 1px solid rgba(255,255,255,0.16); background: rgba(7,10,18,0.88); color: #f8fafc; font-size: 1rem; margin: 0.35rem 0 0.9rem;';
  return `
    <div id="modal-guest-lookup" role="dialog" aria-modal="true" aria-labelledby="guest-lookup-title" style="position: fixed; inset: 0; background: rgba(4, 7, 15, 0.84); z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 0.9rem; box-sizing: border-box;">
      <form id="form-guest-lookup" style="position: relative; width: 100%; max-width: 420px; box-sizing: border-box; padding: 1.4rem 1.25rem; border-radius: 18px; border: 1.5px solid rgba(242, 202, 80, 0.45); background: #111726; color: #cbd5e1; font-size: 0.85rem; text-align: left;">
        <button type="button" class="btn-close-funnel-modal" aria-label="닫기" style="position: absolute; top: 0.9rem; right: 0.9rem; width: 32px; height: 32px; border-radius: 50%; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); color: #cbd5e1; font-size: 20px; line-height: 1; cursor: pointer;">×</button>
        <h3 id="guest-lookup-title" style="margin: 0 0 0.4rem; font-size: 1.15rem; font-weight: 800; color: #fff;">비회원 주문 찾기</h3>
        <p style="margin: 0 0 1.1rem; line-height: 1.6; word-break: keep-all;">주문번호와 결제할 때 적은 휴대폰 번호를 넣어 주세요.</p>
        <label for="guest-lookup-order">주문번호</label>
        <input id="guest-lookup-order" type="text" autocomplete="off" autocapitalize="characters" placeholder="MBS-로 시작하는 번호" required style="${input}" />
        <label for="guest-lookup-phone">휴대폰 번호</label>
        <input id="guest-lookup-phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="010-1234-5678" required style="${input}" />
        <p id="guest-lookup-message" role="alert" style="margin: 0 0 0.8rem; color: #fca5a5; line-height: 1.5; word-break: keep-all;"></p>
        <button type="submit" id="btn-guest-lookup-submit" class="btn-cta-primary" style="width: 100%; padding: 0.9rem; border: none; border-radius: 10px; background: var(--primary); color: #1c1500; font-size: 1rem; font-weight: 800; cursor: pointer;">결과 열기</button>
      </form>
    </div>
  `;
}
