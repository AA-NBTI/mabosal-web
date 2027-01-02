/**
 * 첫 화면(/): 여는 말 → 태어난 날 → 무료 글 → 상품 선택
 * - 대사와 그림은 main-story 모듈이 정하고, 여기서는 옮겨 적기만 한다
 * - 생년월일·시간·성별·이름을 받는 화면은 GradeFunnelView의 것을 그대로 쓴다
 */

import {
  STORY_BUNDLE, buildMainStory, discountOf, storyOffer, type MainStory, type StoryCut,
} from '../modules/main-story/index.js';
import { ReportRouterMapper } from '../modules/checkout/report-router-mapper.js';
import type { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import { BRANCH_INFO, STEM_INFO } from '../../core/constants.js';
import type { HeavenlyStem, Pillar } from '../../core/types.js';
import { BRANCH_HANJA, STEM_HANJA, branchGod, stemGod } from '../../modules/saju-ledger/ledger.js';
import type { YearSignsFact } from '../../modules/year-signs/index.js';
import { appState } from '../state/app-state.js';
import { AuthService } from '../state/auth-service.js';
import { renderGradeFunnelView, type GradeFunnelFormState, type GradeFunnelStage } from './GradeFunnelView.js';
import { storyInput } from './YearStoryView.js';

const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
/** 대사 속의 ** 표시만 굵은 글씨로 바꾼다 */
const rich = (text: string): string => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const won = (price: number): string => `${price.toLocaleString('ko-KR')}원`;

function renderCut(cut: StoryCut, extra = ''): string {
  return `
    <article class="ms-cut" id="ms-cut-${cut.no}">
      <img src="${cut.img}" alt="" loading="lazy" />
      <div class="ms-talk">
        <h2 class="ms-act">${cut.title}</h2>
        ${extra}
        ${cut.paragraphs.map(p => `<p>${rich(p)}</p>`).join('')}
      </div>
    </article>`;
}

function renderIntro(): string {
  return `
    <section class="ms-stage">
      <article class="ms-cut ms-first">
        <img src="/assets/chapters/ch-12.jpg" alt="촛불 앞에 앉은 마보살" />
        <div class="ms-talk">
          <h1 class="ms-title">사주를 믿나요?<br/>믿지 마세요!!</h1>
          <p>태어난 날에는 저마다의 이야기가 새겨져 있습니다.<br/><strong>당신의 이야기를 무료로 읽어 드립니다.</strong></p>
          <button type="button" id="gf-btn-start" class="gf-primary-btn gf-pulse-btn">내 이야기 보기</button>
          <p class="ms-small">로그인 없이 바로 볼 수 있습니다</p>
        </div>
      </article>
    </section>`;
}

/** 상품 카드 한 장이 통째로 단추다. 관리자는 결제 없이 결과를 바로 본다 */
function offerCard(p: { id: string; title: string; price: number; originalPrice: number }, detail: string, isBundle = false): string {
  const isAdmin = AuthService.getCurrentUser().role === 'admin';
  const action = isAdmin
    ? `gf-admin-preview-btn" data-admin-tier="${ReportRouterMapper.resolveTier(p.id)}"`
    : `btn-open-oneclick-checkout" data-product-id="${p.id}" data-original-price="${p.originalPrice}"`;
  return `
        <button type="button" class="ms-card${isBundle ? ' ms-card-all' : ''} ${action}>
          <span class="ms-card-name">${isBundle ? '<em class="ms-sale">2027 신년특가</em>' : ''}<strong>${p.title}</strong>${detail}</span>
          <span class="ms-card-price">
            <small><s>${won(p.originalPrice)}</s> <i>특가 ${discountOf(p.price, p.originalPrice)}%↓</i></small>
            <b>${won(p.price)}</b>
          </span>
          <span class="ms-card-go">${isAdmin ? '관리자 바로 보기' : isBundle ? '모두 열기' : '열기'}</span>
        </button>`;
}

function renderOffer({ hasGwimun, ask }: MainStory): string {
  const { items, originalSum } = storyOffer(hasGwimun);
  const count = items.length === 3 ? '세 편' : '두 편';
  const list = items.map(p => `<span class="ms-card-row"><span>${p.title}</span><span>정가 ${won(p.originalPrice)}</span></span>`).join('');
  return `
    <section class="ms-offer" id="gf-upgrade-section">
      <h2 class="ms-title">${ask}</h2>
      <p class="ms-sale">2027 신년특가</p>
      <div class="ms-cards">
        ${items.map(p => offerCard(p, `<small>${p.line}</small>`)).join('')}
        ${offerCard({ ...STORY_BUNDLE, title: `${count} 모두 보기`, originalPrice: originalSum }, list, true)}
      </div>

      <p class="ms-small">로그인 없이 바로 열리고, 주문번호로 다시 볼 수 있습니다.</p>
      <p class="ms-small">오늘 할 일은 결제하지 않아도 할 수 있습니다. 그것부터 해 보세요.</p>
      <p class="ms-small">사주는 앞날을 보장하지 않습니다. 드문 정도는 가상의 사주를 계산해 어림한 것으로 인구 통계가 아닙니다.</p>
      <button type="button" id="gf-btn-retry" class="ms-back">다른 사주로 다시 보기</button>
    </section>`;
}

/** 원국 한 기둥: 십성, 윗글자, 아랫글자, 십성. 글자 색은 오행이다 */
function pillarCell(label: string, me: HeavenlyStem, pillar?: Pillar | null, isMe = false): string {
  if (!pillar) return `<span class="ms-letter-none"><small>${label}</small><b>모름</b></span>`;
  const { stem, branch } = pillar;
  return `<span${isMe ? ' class="ms-letter-me"' : ''}><small>${label}</small>
    <i>${isMe ? '나' : stemGod(me, stem)}</i>
    <b data-el="${STEM_INFO[stem].element}">${STEM_HANJA[stem]}<em>${stem}</em></b>
    <b data-el="${BRANCH_INFO[branch].element}">${BRANCH_HANJA[branch]}<em>${branch}</em></b>
    <i>${branchGod(me, branch)}</i></span>`;
}

function renderStory(session: MabosalSessionState, userName: string): string {
  const fact = session.fact as unknown as YearSignsFact;
  const story = buildMainStory(fact, userName.trim() || '의뢰인', storyInput(appState.getState()));
  const { year, month, day, hour } = fact.four_pillars;
  // 원국은 다 보여 준다. 글에서 짚는 글자를 손님이 표에서 찾을 수 있어야 한다. 차례는 만세력처럼 오른쪽이 해다
  const letters = `<div class="ms-letters" role="group" aria-label="사주 원국">${pillarCell('시', day.stem, hour)}${pillarCell('일', day.stem, day, true)}${pillarCell('월', day.stem, month)}${pillarCell('년', day.stem, year)}</div>`;
  return `
    <section class="ms-stage ms-story">
      ${story.cuts.map(cut => renderCut(cut, cut.no === 1 ? letters : '')).join('')}
      ${renderOffer(story)}
    </section>`;
}

export function renderMainStoryView(params: {
  stage: GradeFunnelStage;
  form: GradeFunnelFormState;
  session: MabosalSessionState | null;
}): string {
  const { stage, form, session } = params;
  let body = '';
  if (stage === 'webtoon' && session) body = renderStory(session, form.userName);
  else if (stage === 'intro' || stage === 'webtoon') body = renderIntro();
  else {
    const guide = stage === 'step1' ? `<div class="ms-guide"><img src="/assets/chapters/ch-01.jpg" alt="" /><p>태어난 날을 알려 주세요.<br/>사주를 펴 보겠습니다.</p></div>` : '';
    return guide + renderGradeFunnelView({ stage, form, session, submitLabel: '내 사주 보기' });
  }
  return `<div class="grade-funnel-root" id="grade-funnel-root">${body}</div>`;
}
