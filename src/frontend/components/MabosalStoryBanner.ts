/**
 * 유료 사주풀이 화면 전용 마보살 캐릭터 스토리 배너 & 18단계 모바일 세로형(3:4) 대화 컷 엔진
 * - 모바일 세로형(3:4) 큰 화면 + 2단 말풍선 대화로 무료 첫 화면과 동일한 몰입감 구현
 * - videoUrl 등록 시 자동으로 <video autoplay loop muted playsinline> 움직이는 영상 재생
 */

import { getChapterMediaByNo } from '../modules/catalog/ChapterMediaRegistry.js';

export interface MabosalStoryBannerProps {
  image: string;
  videoUrl?: string;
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

function renderMediaElement(imageUrl: string, videoUrl: string | undefined, alt: string, extraClass = ''): string {
  const safeImg = escapeHtml(imageUrl);
  const safeVid = (videoUrl || '').trim();
  if (safeVid) {
    return `
      <video
        src="${escapeHtml(safeVid)}"
        poster="${safeImg}"
        class="msb-portrait-media ${extraClass}"
        autoplay
        loop
        muted
        playsinline
        preload="metadata"
      ></video>
    `;
  }
  return `<img src="${safeImg}" alt="${escapeHtml(alt)}" class="msb-portrait-img ${extraClass}" loading="lazy" />`;
}

export function renderMabosalStoryBanner(props: MabosalStoryBannerProps): string {
  const speaker = props.speaker || '마보살';
  return `
    <section class="msb-story-banner no-print">
      <div class="msb-story-media">
        ${renderMediaElement(props.image, props.videoUrl, props.title, 'drv-kenburns-img')}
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

/**
 * 1~18+(29) 각 번호 챕터 앞단에 삽입되는 모바일 세로형(3:4) 큰 화면 + 1:1 대화 카드
 */
export function renderChapterMabosalCut(sectionNo: number, sectionTitle: string): string {
  const cfg = getChapterMediaByNo(sectionNo);
  const numLabel = String(sectionNo).padStart(2, '0');
  const hasVideo = Boolean(cfg.videoUrl?.trim());

  return `
    <div class="msb-mobile-chapter-stage tone-${cfg.tone} no-print">
      <div class="msb-mobile-media-frame">
        ${renderMediaElement(cfg.imageUrl, cfg.videoUrl, `제${sectionNo}장 ${sectionTitle}`)}
        <div class="msb-mobile-media-top">
          <span class="msb-chapter-num">CH.${numLabel}</span>
          <span class="msb-act-pill">${escapeHtml(cfg.actTag)}</span>
          ${hasVideo ? '<span class="msb-video-pill">MOTION</span>' : ''}
        </div>
      </div>
      <div class="msb-mobile-dialogue-stack">
        ${cfg.dialogueLines
          .map(
            line => `
          <div class="gf-speech-bubble">
            <span class="gf-speaker-tag">${escapeHtml(cfg.speaker)}</span>
            <p>"${escapeHtml(line)}"</p>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}
