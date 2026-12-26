/**
 * 유료 사주풀이 화면 전용 마보살 캐릭터 스토리 배너 & 대단원 1:1 비중복 챕터 연출 엔진
 * - 핵심 대단원(showVisualByDefault 또는 커스텀 이미지/MP4 영상 등록 챕터)에만 3:4 큰 세로 화면 표시
 * - 나머지 일반 챕터는 중복 이미지 없이 깔끔한 도사 한마디 텍스트 큐(.msb-chapter-text-cue) 표시
 * - 전 구간 품격 있는 도사 경어체로 100% 통일
 */

import { getChapterMediaForSection } from '../modules/catalog/ChapterMediaRegistry.js';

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

function renderMediaElement(
  imageUrl: string,
  videoUrl: string | undefined,
  alt: string,
  extraClass = '',
  eager = false
): string {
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
  return `<img src="${safeImg}" alt="${escapeHtml(alt)}" class="msb-portrait-img ${extraClass}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" />`;
}

export function renderMabosalStoryBanner(props: MabosalStoryBannerProps): string {
  const speaker = props.speaker || '마보살';
  return `
    <section class="msb-story-banner no-print">
      <div class="msb-story-media">
        ${renderMediaElement(props.image, props.videoUrl, props.title, 'drv-kenburns-img', true)}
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
 * 각 장 앞단 연출 (장 번호가 아닌 장 제목의 주제로 소개를 연결):
 * - 핵심 대단원(또는 커스텀 이미지/영상 등록 챕터)은 3:4 큰 세로 화면 + 2단 말풍선
 * - 일반 챕터는 이미지 중복 없이 세련된 도사 한마디 텍스트 큐로 전개
 */
export function renderChapterMabosalCut(sectionNo: number, sectionTitle: string): string {
  const cfg = getChapterMediaForSection(sectionNo, sectionTitle);
  const numLabel = String(sectionNo).padStart(2, '0');
  const hasVideo = Boolean(cfg.videoUrl?.trim());
  const hasVisual = Boolean(cfg.showVisualByDefault && (cfg.imageUrl?.trim() || hasVideo));

  if (!hasVisual) {
    return `
      <div class="msb-chapter-text-cue tone-${cfg.tone} no-print">
        <div class="msb-cue-top">
          <span class="msb-act-pill">${escapeHtml(cfg.actTag)}</span>
          <span class="msb-speaker-name">${escapeHtml(cfg.speaker)}</span>
        </div>
        <p class="msb-cue-line">"${escapeHtml(cfg.dialogueLines.filter(Boolean).join(' '))}"</p>
      </div>
    `;
  }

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
 * 유료 결과지 앞단 핵심 섹터(원국표 · 오행 분포 · 일주 본원) 전용 마보살 안내 바
 * (이미지 중복 방지를 위해 금빛 인장 아이콘 + 품격 있는 경어체 멘트로 통일)
 */
export function renderIntroSectorMabosalCard(
  sector: 'pillars' | 'elements' | 'daymaster',
  userName?: string
): string {
  const who = userName ? `${escapeHtml(userName)}님, ` : '';
  const map: Record<
    'pillars' | 'elements' | 'daymaster',
    { icon: string; badge: string; line: string }
  > = {
    pillars: {
      icon: 'auto_awesome',
      badge: '서막 01 · 천명 원국 개시',
      line: `"${who}먼저 여덟 글자 천명 원국표부터 펼쳐보겠습니다. 이 네 기둥이 인생 전체의 설계도입니다."`,
    },
    elements: {
      icon: 'donut_large',
      badge: '서막 02 · 오행 에너지 해독',
      line: `"다섯 기운 중 어디에 힘이 쏠려 있고 어디가 비어 있는지 확인해 보십시오. 운의 균형점이 여기 찍혀 있습니다."`,
    },
    daymaster: {
      icon: 'psychology',
      badge: '서막 03 · 일주 본원 간파',
      line: `"이제 일주(日柱) 본원이 품은 고유한 기질과 숨은 승부처를 차분히 짚어드리겠습니다."`,
    },
  };

  const item = map[sector];
  return `
    <div class="msb-intro-sector-card no-print">
      <div class="msb-intro-seal" aria-hidden="true">
        <span class="material-symbols-outlined" style="font-size:22px;color:var(--primary);">${item.icon}</span>
      </div>
      <div class="msb-intro-copy">
        <span class="msb-act-pill">${item.badge}</span>
        <p>${item.line}</p>
      </div>
    </div>
  `;
}
