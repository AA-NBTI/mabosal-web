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
function stripActPrefix(tag: string): string {
  return String(tag || '')
    .replace(/^(?:제\s*\d+\s*막|서막(?:\s*\d+)?)\s*·\s*/u, '')
    .trim();
}

export function renderChapterMabosalCut(sectionNo: number, sectionTitle: string): string {
  const cfg = getChapterMediaForSection(sectionNo, sectionTitle);
  const cleanLabel = stripActPrefix(cfg.actTag) || sectionTitle.trim();
  const hasVideo = Boolean(cfg.videoUrl?.trim());
  const hasVisual = Boolean(cfg.showVisualByDefault && (cfg.imageUrl?.trim() || hasVideo));

  if (!hasVisual) {
    return `
      <div class="msb-chapter-text-cue tone-${cfg.tone} no-print">
        <div class="msb-cue-top">
          <span class="msb-act-pill">${escapeHtml(cleanLabel)}</span>
          <span class="msb-speaker-name">${escapeHtml(cfg.speaker)}</span>
        </div>
        <p class="msb-cue-line">"${escapeHtml(cfg.dialogueLines.filter(Boolean).join(' '))}"</p>
      </div>
    `;
  }

  return `
    <div class="msb-mobile-chapter-stage tone-${cfg.tone} no-print">
      <div class="msb-mobile-media-frame">
        ${renderMediaElement(cfg.imageUrl, cfg.videoUrl, cleanLabel)}
        <div class="msb-mobile-media-top">
          <span class="msb-act-pill">${escapeHtml(cleanLabel)}</span>
          ${hasVideo ? '<span class="msb-video-pill">MOTION</span>' : ''}
        </div>
      </div>
      <div class="msb-mobile-dialogue-stack">
        ${cfg.dialogueLines
          .filter(Boolean)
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

export type MabosalSectorKey =
  | 'pillars'
  | 'elements'
  | 'daymaster'
  | 'lifeAspects'
  | 'almanac2027'
  | 'seals'
  | 'aiHub'
  | 'talisman'
  | 'vault';

/**
 * 유료 결과지 서막(원국표 · 오행 분포 · 일주 본원) 및 하단 핵심 섹터(2027 월력 · 봉인 비책 · AI 심층 · 개운패 · 보관함)
 * 전용 풀 웹툰 컷 (본문 1~18장 일러스트와 0% 중복되는 ch-19~29 고유 원화 1:1 배치)
 */
export function renderIntroSectorMabosalCard(
  sector: MabosalSectorKey,
  userName?: string
): string {
  const who = userName ? `${escapeHtml(userName)}님, ` : '';
  const map: Record<
    MabosalSectorKey,
    { image: string; badge: string; tone: 'gold' | 'indigo' | 'crimson' | 'emerald'; line: string }
  > = {
    pillars: {
      image: '/assets/chapters/ch-28.jpg',
      badge: '천명 원국표',
      tone: 'gold',
      line: `${who}먼저 여덟 글자 원국표부터 펼쳐보겠습니다. 괜히 돌아가지 않고, 타고난 판의 뼈대부터 솔직하게 짚어드릴게요.`,
    },
    elements: {
      image: '/assets/chapters/ch-24.jpg',
      badge: '오행 에너지 분포',
      tone: 'emerald',
      line: `다섯 기운 중 어디가 넘치고 어디가 비어 있는지 한눈에 보십시오. 여기가 바로 운의 균형이 갈리는 지점입니다.`,
    },
    daymaster: {
      image: '/assets/chapters/ch-20.jpg',
      badge: '일주 본원 간파',
      tone: 'indigo',
      line: `이제 일주(日柱) 본원이 품은 진짜 기질과 남들은 모르는 승부처를 차분히 꺼내어 드리겠습니다.`,
    },
    lifeAspects: {
      image: '/assets/chapters/ch-21.jpg',
      badge: '원국 × 세운 맞춤 진단',
      tone: 'gold',
      line: `${who}타고난 원국과 2027년 세운이 맞물릴 때, 재물·직업·인연 중 어디서 먼저 매듭이 풀리는지 깔끔하게 정리해 두었습니다.`,
    },
    almanac2027: {
      image: '/assets/chapters/ch-27.jpg',
      badge: '2027 열두 달 월력',
      tone: 'gold',
      line: `2027년 정미년(丁未年) 열두 달 가운데 과감히 움직일 달과 꼭 버텨야 할 달을 한 달도 빠짐없이 짚어두었습니다.`,
    },
    seals: {
      image: '/assets/chapters/ch-19.jpg',
      badge: '봉인 비책 3선',
      tone: 'crimson',
      line: `결정적 순간에 꺼내어 쓰실 세 가지 비책을 봉인해 두었습니다. 카드를 눌러 하나씩 열어보십시오.`,
    },
    aiHub: {
      image: '/assets/chapters/ch-21.jpg',
      badge: '마보살 심층 첨삭',
      tone: 'indigo',
      line: `${who}여기서 한 걸음 더 깊이 보고 싶으시다면, 아래에서 맞춤 심층 풀이를 바로 펼쳐보실 수 있습니다.`,
    },
    talisman: {
      image: '/assets/chapters/ch-22.jpg',
      badge: '천명 호신 개운패',
      tone: 'gold',
      line: `마음이 흔들리는 날마다 꺼내어 기운을 다잡으실 수 있도록, ${who}용신 기운을 담은 평생 개운패를 새겨두었습니다.`,
    },
    vault: {
      image: '/assets/chapters/ch-29.jpg',
      badge: '운명 완결 & 새 출발',
      tone: 'gold',
      line: `이제 여덟 글자의 지도를 손에 쥐셨습니다. 중요한 갈림길이 올 때마다 다시 펼쳐보며 당당하게 걸어가십시오.`,
    },
  };

  const item = map[sector];
  return `
    <div class="msb-mobile-chapter-stage msb-sector-webtoon-stage tone-${item.tone} no-print">
      <div class="msb-mobile-media-frame">
        ${renderMediaElement(item.image, undefined, item.badge)}
        <div class="msb-mobile-media-top">
          <span class="msb-act-pill">${escapeHtml(item.badge)}</span>
        </div>
      </div>
      <div class="msb-mobile-dialogue-stack">
        <div class="gf-speech-bubble">
          <span class="gf-speaker-tag">마보살</span>
          <p>"${item.line}"</p>
        </div>
      </div>
    </div>
  `;
}
