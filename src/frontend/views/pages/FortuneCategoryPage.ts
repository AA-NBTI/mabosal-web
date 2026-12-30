/**
 * /fortune : 2027 정미년 신년운세 독립 카테고리 페이지
 */

import { AppStateData } from '../../state/app-state.js';
import { renderBreadcrumbs, renderCategoryNavTabs, renderCategoryHeader, renderCategoryFaq, renderStoreProductButton } from './CategoryCommon.js';

export function renderFortuneCategoryPage(state?: AppStateData): string {
  return `
  <div class="category-page-container fortune-category-page" style="max-width: 960px; margin: 0 auto; padding: 1rem 1rem 4rem;">
    <!-- 헤더 -->
    ${renderCategoryHeader({
      tag: '2027 NEW YEAR FORECAST',
      title: '2027 정미년(丁未年) 신년운',
      description: '같은 해를 살아도 사주마다 이야기가 다릅니다. 내가 타고난 힘과 올해 할 일을 처음부터 끝까지 이어지는 한 편의 이야기로 풀어 드립니다.',
      highlights: ['타고난 힘과 올해 할 일', '열두 달 풀이', '좋은 날과 쉬어 갈 날'],
    })}

    <!-- 메인 신년 상품 상세 카드 -->
    <div style="background: linear-gradient(135deg, rgba(24, 28, 42, 0.95), rgba(35, 25, 20, 0.9)); border: 1px solid rgba(242, 202, 80, 0.4); border-radius: 16px; padding: 2rem; margin-bottom: 2.5rem; box-shadow: 0 8px 32px rgba(0,0,0,0.35);">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1.5rem; flex-wrap: wrap;">
        <div style="flex: 1; min-width: 280px;">
          <span style="background: rgba(242, 202, 80, 0.15); color: var(--primary); font-size: 0.75rem; padding: 0.2rem 0.6rem; border-radius: 4px; font-weight: 800; letter-spacing: 0.05em;">
            2027 정미년 신년운
          </span>
          <h2 style="font-size: 1.5rem; font-weight: 800; color: #ffffff; margin: 0.6rem 0 0.8rem;">
            나의 2027년 이야기
          </h2>
          <p style="font-size: 0.92rem; color: #cbd5e1; line-height: 1.6; margin-bottom: 1.25rem;">
            새해의 글자가 내 사주와 만나 무엇이 달라지는지 차례로 풀어 갑니다. 조심할 것을 먼저 알려 드리고, 내가 가진 힘으로 오늘 시작할 수 있는 일을 말씀드립니다.
          </p>
          <ul style="margin: 0; padding-left: 1.25rem; font-size: 0.88rem; color: #a1a1aa; line-height: 1.7;">
            <li>삼재와 마, 그리고 내가 타고난 힘</li>
            <li>일, 재물, 귀인, 인연에서 잡을 것과 조심할 것</li>
            <li>열두 달 풀이와 달마다 좋은 날, 쉬어 갈 날</li>
            <li>TXT와 PDF로 간직하기</li>
          </ul>
        </div>

        <div style="background: rgba(15, 19, 29, 0.85); border: 1px solid rgba(242, 202, 80, 0.25); border-radius: 12px; padding: 1.5rem; min-width: 240px; text-align: center; display: flex; flex-direction: column; gap: 1rem; align-items: center;">
          <div style="font-size: 0.78rem; color: var(--text-muted); font-weight: 600;">신년 특화 완결 리포트</div>
          <div style="font-size: 1.75rem; font-weight: 800; color: var(--primary); line-height: 1;">19,900원</div>
          ${renderStoreProductButton({
            productId: 'prod-report-year2027',
            label: '구매하기',
            style: 'width: 100%; padding: 0.85rem 1.25rem; font-size: 1rem; font-weight: 800; border-radius: 8px; cursor: pointer; background: var(--primary); color: #241a00; border: none; box-shadow: 0 4px 14px rgba(242, 202, 80, 0.35);',
          })}
          <div style="font-size: 0.74rem; color: #71717a;">생년월일 입력 후 즉시 열람</div>
        </div>
      </div>
    </div>

    <!-- 신년 리포트 미리보기 포인트 3 -->
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.25rem; margin-bottom: 3rem;">
      <div style="background: rgba(24, 28, 42, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; padding: 1.25rem;">
        <div style="font-size: 1.5rem; margin-bottom: 0.5rem; color: var(--primary);">
          <span class="material-symbols-outlined">auto_awesome</span>
        </div>
        <h3 style="font-size: 1.05rem; font-weight: 700; color: #fff; margin: 0 0 0.4rem;">내가 타고난 힘</h3>
        <p style="font-size: 0.85rem; color: #94a3b8; margin: 0; line-height: 1.55;">
          사주에서 가장 넘치는 힘을 찾아 올해 어디에 쓰면 좋은지 말씀드립니다.
        </p>
      </div>
      <div style="background: rgba(24, 28, 42, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; padding: 1.25rem;">
        <div style="font-size: 1.5rem; margin-bottom: 0.5rem; color: var(--primary);">
          <span class="material-symbols-outlined">calendar_month</span>
        </div>
        <h3 style="font-size: 1.05rem; font-weight: 700; color: #fff; margin: 0 0 0.4rem;">열두 달과 좋은 날</h3>
        <p style="font-size: 0.85rem; color: #94a3b8; margin: 0; line-height: 1.55;">
          달마다 할 일을 풀어 드리고, 약속을 잡기 좋은 날과 쉬어 갈 날을 날짜로 적어 드립니다.
        </p>
      </div>
      <div style="background: rgba(24, 28, 42, 0.6); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; padding: 1.25rem;">
        <div style="font-size: 1.5rem; margin-bottom: 0.5rem; color: var(--primary);">
          <span class="material-symbols-outlined">menu_book</span>
        </div>
        <h3 style="font-size: 1.05rem; font-weight: 700; color: #fff; margin: 0 0 0.4rem;">다시 찾아보는 부록</h3>
        <p style="font-size: 0.85rem; color: #94a3b8; margin: 0; line-height: 1.55;">
          좋은 것과 조심할 것, 어려운 말 풀이를 모아 두어 한 해 동안 꺼내 볼 수 있습니다.
        </p>
      </div>
    </div>

    <!-- FAQ -->
    ${renderCategoryFaq([
      {
        question: '신년운세는 언제 보는 것이 가장 좋은가요?',
        answer: '사주에서는 입춘(2027년 2월 4일)부터 새해로 봅니다. 그전에 읽어 두면 준비할 시간이 생기고, 한 해가 시작된 뒤에는 남은 달을 보며 쓸 수 있습니다.',
      },
      {
        question: '일반 토정비결과 마보살 신년운세의 차이는 무엇인가요?',
        answer: '토정비결은 태어난 해와 달과 날로 정해진 괘를 찾아 읽습니다. 마보살 신년운은 태어난 시간까지 더한 내 사주를 새해의 글자와 맞추어 풉니다. 시간을 모르셔도 읽을 수 있습니다.',
      },
    ])}
  </div>
  `;
}
