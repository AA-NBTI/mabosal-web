/**
 * 유료 사주풀이 화면 전용 마보살 캐릭터 스토리 배너 컴포넌트
 * - 무료 체험에서 유료 결과지까지 끊김 없는 캐릭터 세계관 연결
 */

export interface MabosalStoryBannerProps {
  image: string;
  badge: string;
  speaker?: string;
  title: string;
  dialogue: string;
}

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderMabosalStoryBanner(props: MabosalStoryBannerProps): string {
  const speaker = props.speaker || '마보살';
  return `
    <section class="msb-story-banner no-print">
      <div class="msb-story-media">
        <img src="${escapeHtml(props.image)}" alt="${escapeHtml(props.title)}" class="drv-kenburns-img" loading="lazy" />
        <div class="msb-story-grad">
          <span class="msb-story-badge">${escapeHtml(props.badge)}</span>
          <h2 class="msb-story-title">${escapeHtml(props.title)}</h2>
        </div>
      </div>
      <div class="msb-story-dialogue">
        <span class="gf-speaker-tag">${escapeHtml(speaker)}</span>
        <p>${props.dialogue}</p>
      </div>
    </section>
  `;
}
