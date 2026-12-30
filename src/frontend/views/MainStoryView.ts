/**
 * 첫 화면(/): 물음 → 고르기 → 태어난 날 → 웹툰 15컷 → 상품 선택
 * - 대사와 그림은 main-story 모듈이 정하고, 여기서는 옮겨 적기만 한다
 * - 생년월일·시간·성별·이름을 받는 화면은 GradeFunnelView의 것을 그대로 쓴다
 */

import {
  STORY_BUNDLE, TOPIC_LABEL, buildMainStory, storyOffer, type StoryCut, type StoryProduct, type StoryTopic,
} from '../modules/main-story/index.js';
import { ReportRouterMapper } from '../modules/checkout/report-router-mapper.js';
import type { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import type { Pillar } from '../../core/types.js';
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
        ${cut.lines.map(line => `<p>${rich(line)}</p>`).join('')}
        ${cut.punch ? `<p class="ms-punch">${rich(cut.punch)}</p>` : ''}
        ${extra}
      </div>
    </article>`;
}

function renderIntro(): string {
  return `
    <section class="ms-stage">
      <article class="ms-cut ms-first">
        <img src="/assets/chapters/ch-28.jpg" alt="등불 앞에 앉은 마보살" />
        <div class="ms-talk">
          <h1 class="ms-title">거의 다 됐는데,<br/>왜 꼭 거기서 멈출까요?</h1>
          <p>한 번은 운이라고 쳐요. 자꾸 그러면, 까닭이 있는 거예요.</p>
          <button type="button" id="gf-btn-start" class="gf-primary-btn gf-pulse-btn">까닭 찾아보기</button>
          <p class="ms-small">무료 · 로그인 없음</p>
        </div>
      </article>
    </section>`;
}

function renderTopic(): string {
  return `
    <section class="ms-stage">
      <article class="ms-cut ms-first">
        <img src="/assets/chapters/ch-08.jpg" alt="찻상 앞에 앉은 마보살" />
        <div class="ms-talk">
          <h2 class="ms-title">어디서 제일 자주 멈춰요?</h2>
          <div class="ms-topics">
            ${Object.entries(TOPIC_LABEL).map(([key, label]) => `<button type="button" data-story-topic="${key}">${label}</button>`).join('')}
          </div>
          <button type="button" id="gf-btn-prev" class="ms-back">이전</button>
        </div>
      </article>
    </section>`;
}

/** 관리자는 결제 없이 결과를 바로 본다 */
function buyButton(productId: string, label: string, className: string, isAdmin: boolean): string {
  return isAdmin
    ? `<button type="button" class="${className} gf-admin-preview-btn" data-admin-tier="${ReportRouterMapper.resolveTier(productId)}">${label} (관리자 바로 보기)</button>`
    : `<button type="button" class="${className} btn-open-oneclick-checkout" data-product-id="${productId}">${label}</button>`;
}

const priceTag = (p: StoryProduct): string =>
  `<s>${won(p.originalPrice)}</s> <i>${Math.round((1 - p.price / p.originalPrice) * 100)}%</i> <b>${won(p.price)}</b>`;

function renderOffer(hasGwimun: boolean): string {
  const isAdmin = AuthService.getCurrentUser().role === 'admin';
  const { items, sum } = storyOffer(hasGwimun);
  const count = items.length === 3 ? '세 편' : '두 편';
  return `
    <section class="ms-offer" id="gf-upgrade-section">
      <h2 class="ms-title">이 장, 마저 넘길까요?</h2>

      <div class="ms-bundle">
        <h3>${count} 모두 보기</h3>
        <ul>${items.map(p => `<li><span><strong>${p.title}</strong><small>${p.line}</small></span><em>${won(p.price)}</em></li>`).join('')}</ul>
        <p class="ms-sum">따로 보면 <s>${won(sum)}</s></p>
        <p class="ms-price">${won(STORY_BUNDLE.price)}</p>
        ${buyButton(STORY_BUNDLE.id, `${count} 모두 열기`, 'gf-primary-btn', isAdmin)}
      </div>

      <h3 class="ms-single-title">하나만 볼게요</h3>
      <div class="ms-singles">
        ${items.map(p => `
        <div>
          <span><strong>${p.title}</strong><small>${priceTag(p)}</small></span>
          ${buyButton(p.id, '열기', 'ms-single-btn', isAdmin)}
        </div>`).join('')}
      </div>

      <p class="ms-small">로그인 없이 바로 열리고, 다시 볼 수 있어요.</p>
      <p class="ms-small">오늘 할 일 한 가지는 결제하지 않아도 할 수 있어요. 그것부터 하세요.</p>
      <p class="ms-small">사주는 앞날을 보장하지 않습니다. 드문 정도는 가상의 사주를 계산해 어림한 것으로 인구 통계가 아닙니다.</p>
      <button type="button" id="gf-btn-retry" class="ms-back">다른 사주로 다시 보기</button>
    </section>`;
}

const letter = (label: string, pillar?: Pillar | null): string =>
  `<span><small>${label}</small><b>${pillar ? `${pillar.stem}<br/>${pillar.branch}` : '·'}</b></span>`;

function renderStory(session: MabosalSessionState, userName: string, topic: StoryTopic): string {
  const fact = session.fact as unknown as YearSignsFact;
  const story = buildMainStory(fact, userName.trim() || '의뢰인', topic, storyInput(appState.getState()));
  const { year, month, day, hour } = fact.four_pillars;
  const extras: Record<number, string> = {
    4: `<div class="ms-letters">${letter('해', year)}${letter('달', month)}${letter('날', day)}${letter('시', hour)}</div>`,
    12: `<div class="ms-answers"><button type="button" data-story-next="ms-cut-13">있어요</button><button type="button" data-story-next="ms-cut-13">생각해 볼게요</button></div>`,
  };
  return `
    <section class="ms-stage ms-story">
      ${story.acts.map(act => `
      <h2 class="ms-act"><span>${act.title}</span></h2>
      ${act.cuts.map(cut => renderCut(cut, extras[cut.no])).join('')}`).join('')}
      ${renderOffer(story.hasGwimun)}
    </section>`;
}

export function renderMainStoryView(params: {
  stage: GradeFunnelStage;
  form: GradeFunnelFormState;
  session: MabosalSessionState | null;
  topic: StoryTopic;
}): string {
  const { stage, form, session, topic } = params;
  let body = '';
  if (stage === 'topic') body = renderTopic();
  else if (stage === 'webtoon' && session) body = renderStory(session, form.userName, topic);
  else if (stage === 'intro' || stage === 'webtoon') body = renderIntro();
  else {
    const guide = stage === 'step1' ? `<div class="ms-guide"><img src="/assets/chapters/ch-01.jpg" alt="" /><p>태어난 날을 알려 주세요.<br/>글자를 펴 볼게요.</p></div>` : '';
    return guide + renderGradeFunnelView({ stage, form, session, submitLabel: '왜 멈췄는지 보기' });
  }
  return `<div class="grade-funnel-root" id="grade-funnel-root">${body}</div>`;
}
