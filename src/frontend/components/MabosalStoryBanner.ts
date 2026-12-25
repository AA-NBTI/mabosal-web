/**
 * 유료 사주풀이 화면 전용 마보살 캐릭터 스토리 배너 & 18단계 챕터별 스토리 컷 엔진
 * - 얼굴/상반신 잘림 방지(aspect-ratio + object-position: center 15%)
 * - 1~18+(29) 각 번호 단계의 주제와 서사 흐름(기·승·전·결)에 맞춰
 *   서로 다른 마보살 장면과 긴장감 있는 1:1 도사 멘트를 자동 배치
 */

export interface MabosalStoryBannerProps {
  image: string;
  badge: string;
  speaker?: string;
  title: string;
  dialogue: string;
}

interface ChapterStoryPreset {
  image: string;
  actTag: string;
  speaker: string;
  dialogue: string;
  tone: 'gold' | 'crimson' | 'emerald' | 'indigo';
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
        <img src="${escapeHtml(props.image)}" alt="${escapeHtml(props.title)}" class="msb-portrait-img drv-kenburns-img" loading="lazy" />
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
 * 18단계 서사 아크(기·승·전·결 + 긴장·반전·처방) 전용 컷 시나리오
 */
const CHAPTER_ARC_PRESETS: ChapterStoryPreset[] = [
  {
    image: '/assets/webtoon/cut-01-greet.jpg',
    actTag: '제1막 · 개안(開眼)',
    speaker: '마보살',
    dialogue: '"자, 이제부터가 진짜다. 여덟 글자의 첫 장을 열며 네 타고난 판의 뼈대부터 똑바로 마주해 보거라."',
    tone: 'gold',
  },
  {
    image: '/assets/webtoon/scene-entry.jpg',
    actTag: '제2막 · 원국 해독',
    speaker: '마보살',
    dialogue: '"겉으로 드러난 성격만 보지 마라. 먹물 아래 숨겨진 진짜 일간의 결이 바로 여기서 드러난다."',
    tone: 'indigo',
  },
  {
    image: '/assets/webtoon/cut-02-read.jpg',
    actTag: '제3막 · 오행 균형',
    speaker: '마보살',
    dialogue: '"어디에 기운이 쏠려 있고 어디가 비어 있는지 보이느냐? 네 인생의 호불호가 여기서 갈린다."',
    tone: 'indigo',
  },
  {
    image: '/assets/webtoon/cut-03-surprise.jpg',
    actTag: '제4막 · 숨은 반전',
    speaker: '마보살',
    dialogue: '"잠깐… 이 자리의 배열을 보아라. 남들은 쉽게 갖지 못하는 반전의 열쇠가 여기 숨어 있구나."',
    tone: 'gold',
  },
  {
    image: '/assets/webtoon/scene-classic.jpg',
    actTag: '제5막 · 격국과 그릇',
    speaker: '마보살',
    dialogue: '"그릇의 크기를 알면 쓸데없는 곳에서 힘을 빼지 않는다. 네가 앉아야 할 자리를 선명히 짚어주마."',
    tone: 'gold',
  },
  {
    image: '/assets/webtoon/cut-04-warning.jpg',
    actTag: '제6막 · 그림자 경보',
    speaker: '마보살',
    dialogue: '"여기서부터는 정신 바짝 차리고 읽어라. 잘 풀리던 일이 갑자기 꺾이는 이유가 바로 이 대목에 있다."',
    tone: 'crimson',
  },
  {
    image: '/assets/webtoon/scene-wealth.jpg',
    actTag: '제7막 · 재물의 물길',
    speaker: '마보살',
    dialogue: '"돈은 쫓는 자가 아니라 물길을 아는 자에게 고인다. 네 사주에서 재물이 들어오는 정확한 통로를 보거라."',
    tone: 'emerald',
  },
  {
    image: '/assets/webtoon/cut-02-read.jpg',
    actTag: '제8막 · 일과 승부처',
    speaker: '마보살',
    dialogue: '"남의 밑에서 빛날 팔자인가, 스스로 판을 짤 팔자인가. 직장·사업의 승부수를 여기서 갈라주마."',
    tone: 'indigo',
  },
  {
    image: '/assets/webtoon/scene-love.jpg',
    actTag: '제9막 · 인연의 홍실',
    speaker: '도화선녀',
    dialogue: '"사랑은 우연이 아니에요. 왜 매번 비슷한 사람에게 끌리고 흔들리는지, 붉은 실의 매듭을 풀어드릴게요."',
    tone: 'crimson',
  },
  {
    image: '/assets/webtoon/scene-chemistry.jpg',
    actTag: '제10막 · 귀인과 관계',
    speaker: '청운도사',
    dialogue: '"옆에 두면 운이 트이는 귀인이 있고, 가까이할수록 기운이 새는 인연이 있습니다. 거울에 비춰 가려내세요."',
    tone: 'indigo',
  },
  {
    image: '/assets/webtoon/scene-conflict.jpg',
    actTag: '제11막 · 상충·마기(魔氣)',
    speaker: '마보살',
    dialogue: '"긴장하거라. 네 원국 안쪽에서 상충과 마(魔)가 고개를 드는 순간이다. 미리 알면 부채 한 번에 막아낼 수 있다."',
    tone: 'crimson',
  },
  {
    image: '/assets/webtoon/cut-03-surprise.jpg',
    actTag: '제12막 · 대운 전환점',
    speaker: '마보살',
    dialogue: '"10년마다 바람의 방향이 바뀐다. 지금 네가 서 있는 대운이 오르막의 초입인지, 숨 고르기 구간인지 확인하거라."',
    tone: 'gold',
  },
  {
    image: '/assets/webtoon/scene-wealth.jpg',
    actTag: '제13막 · 올해 월별 승부',
    speaker: '마보살',
    dialogue: '"열두 달 중 승부를 걸 달과 지갑을 닫아야 할 달은 이미 정해져 있다. 달력에 표시해 두고 움직이거라."',
    tone: 'emerald',
  },
  {
    image: '/assets/webtoon/cut-04-warning.jpg',
    actTag: '제14막 · 함정 회피',
    speaker: '마보살',
    dialogue: '"계약·구설·충동 결정… 작은 방심이 큰 손실로 번지는 시기를 콕 집어두었다. 이 경고만큼은 넘기지 마라."',
    tone: 'crimson',
  },
  {
    image: '/assets/webtoon/scene-entry.jpg',
    actTag: '제15막 · 몸과 마음의 균형',
    speaker: '마보살',
    dialogue: '"운이 크게 들어올 때 몸이 받쳐주지 못하면 그릇이 넘친다. 네 오행에 맞는 기운 회복 비책을 챙기거라."',
    tone: 'emerald',
  },
  {
    image: '/assets/webtoon/scene-conflict.jpg',
    actTag: '제16막 · 현실 방비 전략',
    speaker: '마보살',
    dialogue: '"사주는 겁먹으라고 보는 게 아니다. 알고 피하고, 알고 취하는 자가 결국 판을 이긴다."',
    tone: 'crimson',
  },
  {
    image: '/assets/webtoon/cut-05-cliffhanger.jpg',
    actTag: '제17막 · 황금 행동 지침',
    speaker: '마보살',
    dialogue: '"이제 마지막 한 수만 남았다. 오늘 당장 실천해 운의 물꼬를 트는 핵심 행동 전략을 손에 쥐어주마."',
    tone: 'gold',
  },
  {
    image: '/assets/webtoon/scene-classic.jpg',
    actTag: '제18막 · 천명 완결',
    speaker: '마보살',
    dialogue: '"여덟 글자의 비밀을 모두 열었다. 이제 네 운명의 주인은 팔자가 아니라, 이를 읽고 움직이는 너 자신이다."',
    tone: 'gold',
  },
];

function resolveChapterPreset(sectionNo: number, sectionTitle: string): ChapterStoryPreset {
  const base = CHAPTER_ARC_PRESETS[(Math.max(1, sectionNo) - 1) % CHAPTER_ARC_PRESETS.length];
  const title = sectionTitle || '';

  // 챕터 제목 키워드에 맞춰 가장 몰입감 있는 전용 장면으로 스마트 보정
  if (/재물|금전|투자|돈|자산|손재/.test(title)) {
    return { ...base, image: '/assets/webtoon/scene-wealth.jpg', tone: 'emerald' };
  }
  if (/연애|애정|재회|이성|배우자|결혼/.test(title)) {
    return { ...base, image: '/assets/webtoon/scene-love.jpg', speaker: '도화선녀' };
  }
  if (/궁합|귀인|인간관계|인연|대인/.test(title)) {
    return { ...base, image: '/assets/webtoon/scene-chemistry.jpg', speaker: '청운도사' };
  }
  if (/상충|마기|마\(|살|갈등|위험|주의|방어|충돌|망신/.test(title)) {
    return { ...base, image: '/assets/webtoon/scene-conflict.jpg', tone: 'crimson' };
  }
  if (/처방|전략|행동|실행|로드맵|개운/.test(title)) {
    return { ...base, image: '/assets/webtoon/cut-05-cliffhanger.jpg', tone: 'gold' };
  }

  return base;
}

/**
 * 1~18+(29) 각 번호 챕터 앞단에 삽입되는 컴팩트 마보살 캐릭터 스토리 컷
 */
export function renderChapterMabosalCut(sectionNo: number, sectionTitle: string): string {
  const preset = resolveChapterPreset(sectionNo, sectionTitle);
  const numLabel = String(sectionNo).padStart(2, '0');

  return `
    <div class="msb-chapter-cut tone-${preset.tone} no-print">
      <div class="msb-chapter-thumb">
        <img src="${preset.image}" alt="제${sectionNo}장 ${escapeHtml(sectionTitle)}" class="msb-portrait-img" loading="lazy" />
        <span class="msb-chapter-num">CH.${numLabel}</span>
      </div>
      <div class="msb-chapter-voice">
        <div class="msb-chapter-meta">
          <span class="msb-act-pill">${escapeHtml(preset.actTag)}</span>
          <span class="msb-speaker-name">${escapeHtml(preset.speaker)}</span>
        </div>
        <p class="msb-chapter-line">${preset.dialogue}</p>
      </div>
    </div>
  `;
}
