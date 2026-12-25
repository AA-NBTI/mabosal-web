/**
 * 유료 29개 전 챕터(VIP 완결판 기준) 독립 미디어·영상·대화 레지스트리 (모바일 세로형 3:4 최적화)
 * - 1~13번(입문), 1~18번(정통), 1~20번(상충마기), 1~29번(VIP)까지 단 하나의 대사 중복 없이
 *   고유 막 배지·화자·2줄 대사·독립 이미지/MP4 영상 슬롯을 제공
 * - 앞단 3개 핵심 섹터(intro_pillars, intro_elements, intro_daymaster)용 캐릭터 연출 포함
 */

import { isBrowserRuntime } from '../../utils/runtime-env.js';

export type ChapterStoryTone = 'gold' | 'crimson' | 'emerald' | 'indigo';

export interface ChapterMediaConfig {
  chapterNo: number;
  actTag: string;
  speaker: string;
  imageUrl: string;
  videoUrl: string;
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
    actTag: '제2막 · 오행의 결',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-02.jpg',
    videoUrl: '',
    dialogueLines: [
      '먹물 아래 숨겨진 다섯 기운의 쏠림과 빈자리를 보아라.',
      '네가 왜 특정 상황에서 유독 흔들리고, 또 어떤 순간에 폭발적인 힘을 내는지 그 뿌리가 여기 있다.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 3,
    actTag: '제3막 · 십신의 지도',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-03.jpg',
    videoUrl: '',
    dialogueLines: [
      '다섯 기운이 열 개의 역할(십신)로 나뉘어 네 삶의 무대를 짜고 있다.',
      '타고난 무기가 어디에 배치되어 있는지 한눈에 읽어내거라.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 4,
    actTag: '제4막 · 격국과 강약',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-04.jpg',
    videoUrl: '',
    dialogueLines: [
      '잠깐… 이 자리의 그릇과 힘의 균형을 다시 보아라.',
      '밀어붙여야 할 사주인지, 흐름을 타고 설계해야 할 사주인지 여기서 완전히 갈린다.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 5,
    actTag: '제5막 · 일과 천직의 판',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-05.jpg',
    videoUrl: '',
    dialogueLines: [
      '그릇의 모양을 알아야 쓸데없는 자리에서 힘을 빼지 않는 법이다.',
      '네가 가장 크게 빛나고 인정받을 수밖에 없는 직업과 무대를 선명히 짚어주마.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 6,
    actTag: '제6막 · 재물의 물길',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-06.jpg',
    videoUrl: '',
    dialogueLines: [
      '돈은 무작정 쫓는 자가 아니라 물길을 아는 자에게 고이는 법.',
      '네 사주에서 재물이 들어오고 쌓이는 정확한 통로와 누수 지점을 열어보거라.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 7,
    actTag: '제7막 · 인연과 사랑의 결',
    speaker: '도화선녀',
    imageUrl: '/assets/chapters/ch-07.jpg',
    videoUrl: '',
    dialogueLines: [
      '사랑은 우연처럼 다가오지만, 사실 원국 속 붉은 실의 결을 따라 움직여요.',
      '왜 매번 비슷한 사람에게 끌리고 마음이 다치는지 그 매듭을 풀어드릴게요.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 8,
    actTag: '제8막 · 가족과 삶의 터전',
    speaker: '청운도사',
    imageUrl: '/assets/chapters/ch-08.jpg',
    videoUrl: '',
    dialogueLines: [
      '가장 가까운 울타리가 편안해야 바깥의 큰 승부도 흔들리지 않습니다.',
      '가족과 생활 환경에서 기운을 지키는 균형점을 확인해 보세요.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 9,
    actTag: '제9막 · 몸과 기운의 관리',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-09.jpg',
    videoUrl: '',
    dialogueLines: [
      '큰 운이 들어와도 몸과 멘탈이 버티지 못하면 그릇이 넘치고 만다.',
      '네 오행 체질에서 가장 먼저 돌봐야 할 약점과 회복 리듬을 챙기거라.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 10,
    actTag: '제10막 · 균열의 신호(破)',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-10.jpg',
    videoUrl: '',
    dialogueLines: [
      '여기서부터는 정신 바짝 차리고 읽어라.',
      '작은 틈이 반복되며 큰 구조적 문제로 번지는 지점, 그 원인을 정확히 짚어주마.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 11,
    actTag: '제11막 · 관계의 마찰(害)',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-11.jpg',
    videoUrl: '',
    dialogueLines: [
      '일보다 사람 때문에 환경 전체가 버거워지는 순간이 있다.',
      '불필요한 감정 소모를 끊어내고 내 기운을 지키는 거리 두기 비책을 보거라.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 12,
    actTag: '제12막 · 지금 가장 중요한 질문',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-12.jpg',
    videoUrl: '',
    dialogueLines: [
      '수많은 고민을 걷어내고 나면 지금 네 앞에 놓인 진짜 질문은 딱 하나다.',
      '흔들리는 마음을 붙잡고 오늘 답을 내려야 할 핵심 갈림길을 마주하거라.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 13,
    actTag: '제13막 · 현재 대운의 파도',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-13.jpg',
    videoUrl: '',
    dialogueLines: [
      '10년마다 하늘의 바람 방향이 크게 바뀐다.',
      '지금 네가 서 있는 현재 대운이 어떤 무대를 열어두고 있는지 똑바로 보거라.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 14,
    actTag: '제14막 · 다음 대운 전환점',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-14.jpg',
    videoUrl: '',
    dialogueLines: [
      '다가오는 다음 10년의 바람은 지금과 전혀 다른 결로 불어온다.',
      '미리 준비하는 자만이 대운이 바뀌는 문턱에서 단숨에 판을 뒤집는다.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 15,
    actTag: '제15막 · 2026년 병오년의 불꽃',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-15.jpg',
    videoUrl: '',
    dialogueLines: [
      '병오년(丙午年)의 강렬한 불기운이 네 원국을 어떻게 흔드는지 보아라.',
      '속도를 내야 할 지점과 열기를 식혀야 할 지점을 정확히 갈라두었다.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 16,
    actTag: '제16막 · 2027년 열두 달 나침반',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-16.jpg',
    videoUrl: '',
    dialogueLines: [
      '정미년 열두 달 중 승부를 걸 달과 지갑·입을 닫아야 할 달은 이미 정해져 있다.',
      '월별 흐름을 달력에 표시해 두고 남들보다 한 박자 먼저 움직이거라.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 17,
    actTag: '제17막 · 2028년 무신년의 결실',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-17.jpg',
    videoUrl: '',
    dialogueLines: [
      '무신년(戊申年)은 그동안 쌓아온 기준을 현실의 성과로 수확하는 해다.',
      '3개년 흐름의 종착점에서 네 손에 남게 될 결실의 모양을 미리 보거라.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 18,
    actTag: '제18막 · 3개년 대서사 통합',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-18.jpg',
    videoUrl: '',
    dialogueLines: [
      '한 해만 보면 흔들리지만, 3년을 이어 보면 큰 그림이 선명해진다.',
      '2026~2028년 세 해가 어떻게 하나의 계단으로 이어지는지 확인하거라.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 19,
    actTag: '제19막 · 신살(神殺)의 현현',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-19.jpg',
    videoUrl: '',
    dialogueLines: [
      '긴장하거라. 이제 원국 곳곳에 숨어 있던 신살의 실제 위치를 열어본다.',
      '신살은 흉하기만 한 것이 아니라, 제대로 다루면 남다른 칼날이 된다.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 20,
    actTag: '제20막 · 핵심 신살 집중 해독',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-20.jpg',
    videoUrl: '',
    dialogueLines: [
      '네 지금 고민과 가장 직접적으로 맞닿아 있는 핵심 신살이 바로 이것이다.',
      '왜 하필 지금 이 사건이 터졌는지 그 숨은 고리를 단번에 끊어주마.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 21,
    actTag: '제21막 · 문제의 핵심 구조',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-21.jpg',
    videoUrl: '',
    dialogueLines: [
      '겉으로 보이는 증상에 속지 마라. 진짜 원인은 더 깊은 구조에 있다.',
      '얽힌 실타래의 매듭 하나만 풀어내면 나머지는 저절로 따라 풀린다.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 22,
    actTag: '제22막 · 퇴사 vs 잔류 최종 판정',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-22.jpg',
    videoUrl: '',
    dialogueLines: [
      '떠나야 할 때인가, 버텨야 할 때인가. 감정이 아니라 명리 데이터로 답을 내린다.',
      '후회 없는 선택을 위한 A/B 대조와 결정적 타이밍을 확인하거라.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 23,
    actTag: '제23막 · 4주 실행 로드맵',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-23.jpg',
    videoUrl: '',
    dialogueLines: [
      '큰 변화는 거창한 결심이 아니라 앞으로 4주의 작은 움직임에서 시작된다.',
      '1주차부터 4주차까지 당장 따라 할 수 있는 현실 실행표를 쥐어주마.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 24,
    actTag: '제24막 · 가장 먼저 바꿀 한 가지',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-24.jpg',
    videoUrl: '',
    dialogueLines: [
      '열 가지를 한꺼번에 바꾸려다 지치지 마라. 단 한 가지 핵심 기록이면 충분하다.',
      '오늘 당장 시작해 판세를 뒤집는 첫 번째 행동 지렛대를 열어보거라.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 25,
    actTag: '제25막 · 용신 환경 개운 처방',
    speaker: '청운도사',
    imageUrl: '/assets/chapters/ch-25.jpg',
    videoUrl: '',
    dialogueLines: [
      '사람의 의지만으로 버티기 힘들 때는 공간과 환경의 기운을 내 편으로 돌려야 합니다.',
      '부족한 오행을 일상 공간·색상·습관으로 채우는 환경 처방을 확인하세요.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 26,
    actTag: '제26막 · 마(魔) 차단 행동 처방',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-26.jpg',
    videoUrl: '',
    dialogueLines: [
      '흉한 기운이 다가올 때 피하는 법을 알면 화가 오히려 복의 발판이 된다.',
      '반드시 지켜야 할 행동 원칙과 절대 피해야 할 금기를 가슴에 새기거라.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 27,
    actTag: '제27막 · 미래 직업·선택 기준표',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-27.jpg',
    videoUrl: '',
    dialogueLines: [
      '앞으로 어떤 제안이나 기회가 들어오든 이 기준표에 비춰보면 답이 보인다.',
      '네 사주의 그릇에 딱 맞는 자리만 골라내는 평생의 나침반이다.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 28,
    actTag: '제28막 · 마보살 최종 진단',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-28.jpg',
    videoUrl: '',
    dialogueLines: [
      '스물여덟 걸음을 걸어오며 네 사주의 빛과 그림자를 모두 보았다.',
      '이제 한 줄로 압축된 마보살의 최종 판정을 똑바로 마주할 시간이다.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 29,
    actTag: '제29막 · 천명 완결 & 새 출발',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-29.jpg',
    videoUrl: '',
    dialogueLines: [
      '여덟 글자의 비밀을 모두 열었다. 이제 두려워할 것도, 망설일 것도 없다.',
      '네 운명의 주인은 팔자가 아니라, 이를 읽고 당당히 나아가는 바로 너 자신이다.',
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
