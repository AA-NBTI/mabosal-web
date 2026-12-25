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


/**
 * 유료 결과지 앞단 핵심 섹터(원국표 · 오행 분포 · 일주 본원) 전용 마보살 캐릭터 도입 카드
 */
export function renderIntroSectorMabosalCard(
  sector: 'pillars' | 'elements' | 'daymaster',
  userName?: string
): string {
  const who = userName ? `${escapeHtml(userName)}, ` : '';
  const map: Record<
    'pillars' | 'elements' | 'daymaster',
    { image: string; badge: string; line: string }
  > = {
    pillars: {
      image: '/assets/chapters/ch-01.jpg',
      badge: '서막 01 · 천명 원국 개시',
      line: `"${who}먼저 네 여덟 글자 천명 원국표부터 펼쳐보마. 이 네 기둥이 네 인생 전체의 설계도다."`,
    },
    elements: {
      image: '/assets/chapters/ch-03.jpg',
      badge: '서막 02 · 오행 에너지 해독',
      line: `"다섯 기운 중 어디에 힘이 쏠려 있고 어디가 비어 있는지 보아라. 운의 균형점이 여기 찍혀 있다."`,
    },
    daymaster: {
      image: '/assets/chapters/ch-02.jpg',
      badge: '서막 03 · 일주 본원 간파',
      line: `"이제 네 일주(日柱) 본원이 품은 진짜 기질과 숨은 승부처를 꿰뚫어 볼 차례다."`,
    },
  };

  const item = map[sector];
  return `
    <div class="msb-intro-sector-card no-print">
      <div class="msb-intro-avatar">
        <img src="${item.image}" alt="${item.badge}" class="msb-portrait-img" loading="lazy" />
      </div>
      <div class="msb-intro-copy">
        <span class="msb-act-pill">${item.badge}</span>
        <p>${item.line}</p>
      </div>
    </div>
  `;
}
