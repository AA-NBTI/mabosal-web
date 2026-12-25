/**
 * 유료 18개 챕터 전용 미디어·영상·대화 레지스트리 (모바일 세로형 3:4 최적화)
 * - 각 챕터(1~18)가 독립 이미지 슬롯(/assets/chapters/ch-01.jpg ~ ch-18.jpg)과
 *   추후 움직이는 루프 영상 URL(videoUrl: .mp4/.webm)을 함께 보유
 * - 관리자 대시보드에서 이미지/영상 URL과 도사 대사를 직접 등록·수정 가능
 */

import { isBrowserRuntime } from '../../utils/runtime-env.js';

export type ChapterStoryTone = 'gold' | 'crimson' | 'emerald' | 'indigo';

export interface ChapterMediaConfig {
  chapterNo: number;
  actTag: string;
  speaker: string;
  imageUrl: string;
  videoUrl: string; // 비어있으면 imageUrl 표시, 등록 시 <video autoplay loop muted playsinline> 자동 재생
  dialogueLines: [string, string];
  tone: ChapterStoryTone;
}

const STORAGE_KEY = 'mabosal_chapter_media_overrides_v1';

export const DEFAULT_CHAPTER_MEDIA: ChapterMediaConfig[] = [
  {
    chapterNo: 1,
    actTag: '제1막 · 개안(開眼)',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-01.jpg',
    videoUrl: '',
    dialogueLines: [
      '자, 이제부터가 진짜다. 여덟 글자의 봉인을 풀고 네 타고난 판의 뼈대부터 마주해 보거라.',
      '남들이 보는 겉모습 말고, 네 사주 원국이 품은 진짜 시작점이 여기 적혀 있다.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 2,
    actTag: '제2막 · 원국 해독',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-02.jpg',
    videoUrl: '',
    dialogueLines: [
      '먹물 아래 숨겨진 일간(日干)의 본성을 보아라.',
      '네가 왜 특정 상황에서 유독 흔들리고, 또 어떤 순간에 무서운 집중력을 발휘하는지 그 뿌리가 여기 있다.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 3,
    actTag: '제3막 · 오행의 균형',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-03.jpg',
    videoUrl: '',
    dialogueLines: [
      '다섯 기운 중 어디에 힘이 쏠려 있고, 어디가 비어 있는지 한눈에 들어오느냐?',
      '비어 있는 오행을 채우는 순간부터 네 운의 막힌 물꼬가 트이기 시작한다.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 4,
    actTag: '제4막 · 숨은 반전',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-04.jpg',
    videoUrl: '',
    dialogueLines: [
      '잠깐… 이 자리의 배열을 다시 보아라.',
      '남들은 쉽게 갖지 못하는 반전의 열쇠가 네 원국 깊숙이 숨어 있구나.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 5,
    actTag: '제5막 · 격국과 그릇',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-05.jpg',
    videoUrl: '',
    dialogueLines: [
      '그릇의 모양을 알아야 쓸데없는 자리에서 힘을 빼지 않는 법이다.',
      '네가 가장 크게 빛나고 인정받을 수밖에 없는 무대를 선명히 짚어주마.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 6,
    actTag: '제6막 · 그림자 경보',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-06.jpg',
    videoUrl: '',
    dialogueLines: [
      '여기서부터는 정신 바짝 차리고 읽어라.',
      '잘 풀리던 일이 결정적 순간에 꺾이곤 했던 이유, 그 숨은 그림자가 바로 이 대목에 있다.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 7,
    actTag: '제7막 · 재물의 물길',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-07.jpg',
    videoUrl: '',
    dialogueLines: [
      '돈은 무작정 쫓는 자가 아니라 물길을 아는 자에게 고이는 법.',
      '네 사주에서 재물이 들어오고 쌓이는 정확한 통로와 누수 지점을 열어보거라.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 8,
    actTag: '제8막 · 일과 관직의 판',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-08.jpg',
    videoUrl: '',
    dialogueLines: [
      '조직 안에서 정상에 설 팔자인가, 스스로 판을 짜서 독립할 팔자인가.',
      '직장·이직·승진의 결정적 갈림길에서 네게 유리한 수를 명확히 갈라주마.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 9,
    actTag: '제9막 · 사업과 확장의 수',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-09.jpg',
    videoUrl: '',
    dialogueLines: [
      '판을 키울 때와 지킬 때를 구분하지 못하면 애써 쌓은 공이 한순간에 흔들린다.',
      '네 원국에 맞는 수익 구조와 동업·계약의 철칙을 가슴에 새겨두거라.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 10,
    actTag: '제10막 · 인연의 홍실',
    speaker: '도화선녀',
    imageUrl: '/assets/chapters/ch-10.jpg',
    videoUrl: '',
    dialogueLines: [
      '사랑은 우연처럼 다가오지만, 사실 원국 속 붉은 실의 결을 따라 움직여요.',
      '왜 매번 비슷한 사람에게 끌리고 마음이 다치는지 그 매듭을 풀어드릴게요.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 11,
    actTag: '제11막 · 음양과 배우자',
    speaker: '청운도사',
    imageUrl: '/assets/chapters/ch-11.jpg',
    videoUrl: '',
    dialogueLines: [
      '평생을 함께할 인연은 서로의 부족한 오행을 채워주는 거울과 같습니다.',
      '나를 살리는 배우자의 기운과 오래가는 관계의 비결을 확인해 보세요.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 12,
    actTag: '제12막 · 어둠 속 귀인',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-12.jpg',
    videoUrl: '',
    dialogueLines: [
      '가장 막막할 때 등불을 들고 나타나는 이가 진짜 귀인이다.',
      '네 인생에서 놓치지 말아야 할 조력자의 특징과 만나는 계기를 짚어주마.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 13,
    actTag: '제13막 · 상충·마기(魔氣) 경보',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-13.jpg',
    videoUrl: '',
    dialogueLines: [
      '긴장하거라. 네 원국 안쪽에서 상충과 마(魔)가 고개를 드는 순간이다.',
      '정면으로 맞서지 말고 부채 한 번으로 바람을 돌리는 방비책을 지금 익혀두거라.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 14,
    actTag: '제14막 · 대운의 거대한 파도',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-14.jpg',
    videoUrl: '',
    dialogueLines: [
      '10년마다 하늘의 바람 방향이 바뀐다.',
      '지금 네가 서 있는 대운이 거친 오르막의 초입인지, 결실을 거둘 정상인지 똑바로 보거라.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 15,
    actTag: '제15막 · 열두 달 황금 나침반',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-15.jpg',
    videoUrl: '',
    dialogueLines: [
      '열두 달 중 승부를 걸어야 할 달과 지갑·입을 닫아야 할 달은 이미 정해져 있다.',
      '월별 흐름을 달력에 표시해 두고 한 박자 먼저 움직이거라.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 16,
    actTag: '제16막 · 몸과 기운의 회복',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-16.jpg',
    videoUrl: '',
    dialogueLines: [
      '큰 운이 들어와도 몸과 멘탈이 버티지 못하면 그릇이 넘치고 만다.',
      '네 체질과 오행에 맞는 기운 회복 루틴으로 바닥 체력을 단단히 다지거라.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 17,
    actTag: '제17막 · 황금 행동 비책',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-17.jpg',
    videoUrl: '',
    dialogueLines: [
      '이제 마지막 한 수만 남았다.',
      '알고만 있으면 점에 그치지만, 오늘 바로 움직이면 운명이 된다. 핵심 행동 지침을 손에 쥐어주마.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 18,
    actTag: '제18막 · 천명 완결',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-18.jpg',
    videoUrl: '',
    dialogueLines: [
      '여덟 글자의 비밀을 모두 열었다.',
      '이제 네 운명의 주인은 팔자가 아니라, 이를 읽고 당당히 걸어가는 너 자신이다.',
    ],
    tone: 'gold',
  },
];

type OverrideMap = Record<string, Partial<ChapterMediaConfig>>;

function readOverrides(): OverrideMap {
  if (!isBrowserRuntime()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getAllChapterMedia(): ChapterMediaConfig[] {
  const overrides = readOverrides();
  return DEFAULT_CHAPTER_MEDIA.map(base => {
    const ov = overrides[String(base.chapterNo)];
    if (!ov) return base;
    return {
      ...base,
      ...ov,
      chapterNo: base.chapterNo,
      dialogueLines: Array.isArray(ov.dialogueLines) && ov.dialogueLines.length === 2
        ? [String(ov.dialogueLines[0] || base.dialogueLines[0]), String(ov.dialogueLines[1] || base.dialogueLines[1])]
        : base.dialogueLines,
    };
  });
}

export function getChapterMediaByNo(sectionNo: number): ChapterMediaConfig {
  const all = getAllChapterMedia();
  const idx = (Math.max(1, sectionNo) - 1) % all.length;
  return all[idx];
}

export function saveChapterMediaItem(
  chapterNo: number,
  patch: Partial<Omit<ChapterMediaConfig, 'chapterNo'>>
): void {
  if (!isBrowserRuntime()) return;
  const overrides = readOverrides();
  overrides[String(chapterNo)] = {
    ...(overrides[String(chapterNo)] || {}),
    ...patch,
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // 무시
  }
}

export function resetAllChapterMediaOverrides(): void {
  if (!isBrowserRuntime()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 무시
  }
}
