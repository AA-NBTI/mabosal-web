/**
 * 유료 29개 전 챕터(VIP 완결판 기준) 스토리·미디어·영상 레지스트리
 * - 핵심 대단원 8곳에만 서로 다른 고유 이미지를 1:1 배치(중복 0% · 주제 일치 100%)
 * - 나머지 챕터는 깔끔한 도사 한마디 텍스트 큐로 표시하되, 관리자에서 이미지/MP4 영상을
 *   등록하면 해당 챕터만 자동으로 3:4 큰 세로 화면/영상으로 활성화(Opt-in)
 * - 전 구간 품격 있는 현대적 도사 경어체(~입니다 / ~하십시오 / ~짚어드리겠습니다)로 100% 통일
 */

import { isBrowserRuntime } from '../../utils/runtime-env.js';

export type ChapterStoryTone = 'gold' | 'crimson' | 'emerald' | 'indigo';

export interface ChapterMediaConfig {
  chapterNo: number;
  actTag: string;
  speaker: string;
  imageUrl: string;
  videoUrl: string;
  /** 기본으로 큰 3:4 비주얼 카드를 노출할 핵심 대단원 여부 (중복 0% 유지) */
  showVisualByDefault: boolean;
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
    showVisualByDefault: true,
    dialogueLines: [
      '이제 본격적으로 타고난 사주를 펼쳐보겠습니다. 타고난 판의 뼈대부터 차분히 마주해 보시지요.',
      '겉으로 드러난 이미지가 아니라, 원국 깊숙이 자리한 본래의 기운을 정확히 짚어드리겠습니다.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 2,
    actTag: '제2막 · 오행의 균형',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-02.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '다섯 오행 중 어디에 힘이 쏠려 있고, 어디가 비어 있는지 한눈에 보이실 것입니다.',
      '비어 있는 기운을 채우는 순간부터 막혀 있던 운의 물꼬가 자연스럽게 트이기 시작합니다.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 3,
    actTag: '제3막 · 십신의 지도',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-03.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '다섯 기운이 열 개의 역할(십신)로 나뉘어 삶의 무대를 구성하고 있습니다.',
      '타고난 무기가 어느 자리에 배치되어 있는지 차분히 읽어보시지요.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 4,
    actTag: '제4막 · 격국과 강약',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-04.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '이 자리의 그릇과 힘의 균형을 주목해 보십시오.',
      '직접 밀어붙여야 빛나는 사주인지, 흐름을 설계하며 협력해야 크게 성장하는 사주인지 여기서 갈립니다.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 5,
    actTag: '제5막 · 일과 천직의 판',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-05.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '그릇의 모양을 정확히 알아야 불필요한 자리에서 힘을 소진하지 않습니다.',
      '가장 크게 인정받고 성과를 낼 수 있는 직업과 무대를 선명히 짚어드리겠습니다.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 6,
    actTag: '제6막 · 재물의 물길',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-06.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '재물은 무작정 쫓는 분이 아니라 물길을 아는 분께 고이는 법입니다.',
      '원국에서 돈이 들어오고 쌓이는 고유한 통로와 누수 지점을 함께 살펴보겠습니다.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 7,
    actTag: '제7막 · 인연과 사랑의 결',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-07.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '사랑은 우연처럼 다가오지만, 사실 원국 속 인연의 결을 따라 움직입니다.',
      '왜 비슷한 유형에게 끌리고 마음이 흔들리는지 그 매듭을 차분히 풀어드리겠습니다.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 8,
    actTag: '제8막 · 가족과 삶의 터전',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-08.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '가장 가까운 울타리가 편안해야 바깥의 큰 승부도 흔들리지 않습니다.',
      '가족과 생활 환경에서 기운을 안정시키는 균형점을 확인해 보십시오.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 9,
    actTag: '제9막 · 몸과 기운의 관리',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-09.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '큰 운이 들어와도 체력과 멘탈이 받쳐주지 못하면 그릇이 넘치기 마련입니다.',
      '타고난 오행 체질에서 가장 먼저 돌봐야 할 약점과 회복 리듬을 정리해 드립니다.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 10,
    actTag: '제10막 · 균열의 신호(破)',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-10.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '여기서부터는 한 줄 한 줄 유심히 살펴보시지요.',
      '작은 틈이 반복되며 구조적 피로로 번지는 지점과 그 해법을 짚어드리겠습니다.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 11,
    actTag: '제11막 · 관계의 마찰(害)',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-11.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '일 자체보다 사람 때문에 환경 전체가 버거워지는 시기가 있습니다.',
      '불필요한 감정 소모를 줄이고 내 기운을 지키는 거리 조절법을 확인해 보십시오.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 12,
    actTag: '제12막 · 지금 가장 중요한 질문',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-12.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '수많은 고민을 걷어내고 나면 지금 앞에 놓인 진짜 질문은 하나로 좁혀집니다.',
      '흔들리는 마음을 가다듬고 오늘 기준을 세워야 할 핵심 갈림길을 짚어드리겠습니다.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 13,
    actTag: '제13막 · 현재 대운의 전환점',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-13.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '10년마다 하늘의 바람 방향이 크게 바뀝니다.',
      '지금 서 계신 대운의 갈림길이 어떤 무대를 열어두고 있는지 분명히 확인해 보시지요.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 14,
    actTag: '제14막 · 다음 대운의 바람',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-14.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '다가오는 다음 10년의 흐름은 지금과는 또 다른 결로 펼쳐집니다.',
      '미리 준비하는 분만이 대운이 바뀌는 문턱에서 단숨에 판을 주도하실 수 있습니다.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 15,
    actTag: '제15막 · 2026년 병오년의 흐름',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-15.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '병오년(丙午年)의 강렬한 화기운이 원국에 미치는 영향을 정밀히 보겠습니다.',
      '속도를 내야 할 시점과 열기를 식히며 지켜야 할 시점을 정확히 나누어 두었습니다.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 16,
    actTag: '제16막 · 2027년 열두 달 나침반',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-16.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '열두 달 가운데 승부를 걸어야 할 달과 신중히 지켜야 할 달은 이미 결이 다릅니다.',
      '월별 흐름을 참고하시어 남들보다 한 박자 먼저 움직여 보십시오.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 17,
    actTag: '제17막 · 2028년 무신년의 결실',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-17.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '무신년(戊申年)은 그동안 다져온 기준을 현실의 성과로 거두는 시기입니다.',
      '3개년 흐름의 종착점에서 손에 남게 될 결실의 모양을 미리 살펴보시지요.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 18,
    actTag: '제18막 · 핵심 흐름 완결',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-18.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '한 해만 보면 흔들릴 수 있지만, 큰 흐름을 이어 보면 길이 선명해집니다.',
      '어느 영역이 가장 먼저 움직이며 변화를 여는지 핵심 결론을 확인해 보십시오.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 19,
    actTag: '제19막 · 신살(神殺)의 현현',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-19.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '이제 원국 곳곳에 자리한 신살의 실제 위치와 작용을 열어보겠습니다.',
      '신살은 두려워할 대상이 아니라, 구조를 알면 남다른 무기로 활용할 수 있는 신호입니다.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 20,
    actTag: '제20막 · 핵심 신살 집중 해독',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-20.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '현재 고민과 가장 직접적으로 맞닿아 있는 핵심 신살을 집중 분석했습니다.',
      '왜 지금 이 사건이 반복되는지 그 숨은 고리를 명쾌하게 풀어드리겠습니다.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 21,
    actTag: '제21막 · 문제의 핵심 구조',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-21.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '겉으로 드러난 증상보다 그 아래에 놓인 구조적 원인을 먼저 보아야 합니다.',
      '핵심 매듭 하나만 풀어내면 나머지 흐름은 훨씬 수월하게 정리됩니다.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 22,
    actTag: '제22막 · 퇴사 vs 잔류 최종 판정',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-22.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '떠나야 할 때인지, 자리를 지키며 힘을 모아야 할 때인지 명리 데이터로 대조했습니다.',
      '후회 없는 결정을 위한 선택 기준과 타이밍을 차분히 확인해 보십시오.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 23,
    actTag: '제23막 · 4주 실행 로드맵',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-23.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '큰 변화는 거창한 결심이 아니라 앞으로 4주의 구체적인 실천에서 시작됩니다.',
      '1주차부터 4주차까지 바로 적용하실 수 있는 현실 로드맵을 정리해 드립니다.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 24,
    actTag: '제24막 · 가장 먼저 바꿀 한 가지',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-24.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '모든 것을 한꺼번에 바꾸려다 지치실 필요는 없습니다.',
      '오늘 바로 시작해 흐름을 바꾸는 첫 번째 행동 지렛대를 확인해 보시지요.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 25,
    actTag: '제25막 · 용신 환경 개운 처방',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-25.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '의지만으로 버티기 어려울 때는 공간과 환경의 기운을 내 편으로 돌려야 합니다.',
      '부족한 오행을 일상 공간·색상·습관으로 보완하는 환경 처방을 안내해 드립니다.',
    ],
    tone: 'emerald',
  },
  {
    chapterNo: 26,
    actTag: '제26막 · 마(魔) 차단 행동 처방',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-26.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '흉한 기운이 다가올 때 미리 피하는 법을 알면 오히려 도약의 발판이 됩니다.',
      '꼭 지켜야 할 행동 원칙과 피해야 할 금기를 정리해 두었습니다.',
    ],
    tone: 'crimson',
  },
  {
    chapterNo: 27,
    actTag: '제27막 · 미래 직업·선택 기준표',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-27.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '앞으로 어떤 제안이나 기회가 들어오든 이 기준표에 비춰보시면 답이 선명해집니다.',
      '본인의 그릇에 가장 잘 맞는 자리만 선별하는 평생의 나침반으로 활용해 보십시오.',
    ],
    tone: 'indigo',
  },
  {
    chapterNo: 28,
    actTag: '제28막 · 마보살 최종 진단',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-28.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '스물여덟 단계를 거치며 원국의 빛과 그림자를 빠짐없이 살펴보았습니다.',
      '이제 한 문장으로 압축된 마보살의 최종 진단을 확인해 보시지요.',
    ],
    tone: 'gold',
  },
  {
    chapterNo: 29,
    actTag: '제29막 · 천명 완결 & 새 출발',
    speaker: '마보살',
    imageUrl: '/assets/chapters/ch-29.jpg',
    videoUrl: '',
    showVisualByDefault: true,
    dialogueLines: [
      '타고난 사주를 모두 펼쳐보았습니다. 이제 지나치게 염려하거나 망설이실 필요 없습니다.',
      '운명의 주인은 정해진 팔자가 아니라, 이를 읽고 당당히 걸어가시는 의뢰인님 자신입니다.',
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
    const customImg = typeof ov.imageUrl === 'string' ? ov.imageUrl.trim() : base.imageUrl;
    const customVid = typeof ov.videoUrl === 'string' ? ov.videoUrl.trim() : base.videoUrl;
    const hasCustomMedia = Boolean(customVid || (customImg && customImg !== base.imageUrl));
    return {
      ...base,
      ...ov,
      chapterNo: base.chapterNo,
      imageUrl: customImg,
      videoUrl: customVid,
      showVisualByDefault: hasCustomMedia ? true : base.showVisualByDefault,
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

/**
 * 리포트 장 제목 → 레지스트리 주제 번호 연결표 (위에서부터 먼저 맞는 규칙 적용)
 * - 레지스트리는 29장 VIP 순서라서, 13·18·20장 상품에 번호로 연결하면 소개와 본문이 어긋난다.
 *   반드시 "장의 주제"로 연결하고, 맞는 주제가 없으면 대사 없이 본문으로 바로 들어간다.
 */
const SECTION_TOPIC_RULES: { pattern: RegExp; chapterNo: number; label?: string; dialogue?: [string, string] }[] = [
  { pattern: /반복되는 마찰|원국 핵심 역동 ①/, chapterNo: 10, label: '반복되는 균열의 신호' },
  { pattern: /사람과 속도 차이|원국 핵심 역동 ②/, chapterNo: 11, label: '관계에서 오는 피로' },
  { pattern: /집중 해석|직접 연결되는 신살/, chapterNo: 20 },
  { pattern: /^신살/, chapterNo: 19 },
  { pattern: /퇴사/, chapterNo: 22, label: '떠날 때와 머물 때' },
  { pattern: /직업 선택 기준/, chapterNo: 27 },
  { pattern: /문제의 핵심 구조|가장 중요한 구조/, chapterNo: 21 },
  { pattern: /가장 중요한 질문/, chapterNo: 12 },
  { pattern: /2026~2028|어느 영역이 먼저/, chapterNo: 18 },
  { pattern: /현재.*대운/, chapterNo: 13 },
  { pattern: /다음 대운/, chapterNo: 14 },
  { pattern: /2026년/, chapterNo: 15 },
  { pattern: /2027년.*월별/, chapterNo: 16 },
  { pattern: /^2027년/, chapterNo: 3, label: '2027 정미년 세운 천명', dialogue: ['2027년은 불과 흙의 기운이 함께 들어오는 해입니다.', '이 해가 내 사주의 어느 자리를 건드리는지부터 보겠습니다.'] },
  { pattern: /2028년/, chapterNo: 17 },
  { pattern: /4주/, chapterNo: 23 },
  { pattern: /가장 먼저 (할 일|바꿀)/, chapterNo: 24 },
  { pattern: /환경 처방/, chapterNo: 25 },
  { pattern: /행동 처방/, chapterNo: 26 },
  { pattern: /최종 진단/, chapterNo: 28 },
  { pattern: /최종 변화 방향/, chapterNo: 29 },
  { pattern: /한눈에|전체 구조/, chapterNo: 1 },
  { pattern: /격국/, chapterNo: 4 },
  { pattern: /오행/, chapterNo: 2 },
  { pattern: /십신/, chapterNo: 3 },
  { pattern: /직업/, chapterNo: 5 },
  { pattern: /재물|돈을/, chapterNo: 6 },
  { pattern: /연애/, chapterNo: 7 },
  { pattern: /^인간관계$/, chapterNo: 11, label: '인간관계' },
  { pattern: /가족/, chapterNo: 8 },
  { pattern: /건강/, chapterNo: 9 },
];

/** 장 제목의 주제에 맞는 소개 연출을 돌려준다. 막 번호는 항상 해당 리포트의 실제 장 번호를 쓴다. */
export function getChapterMediaForSection(sectionNo: number, sectionTitle: string): ChapterMediaConfig {
  const title = sectionTitle.trim();
  // 번호가 없는 도입부는 '제1막'과 겹치지 않도록 '서막'으로 표시
  const actNo = sectionNo > 0 ? `제${sectionNo}막` : '서막';
  const rule = SECTION_TOPIC_RULES.find(r => r.pattern.test(title));
  if (rule) {
    const base = getChapterMediaByNo(rule.chapterNo);
    const label = rule.label || base.actTag.replace(/^제\s*\d+막\s*·\s*/, '');
    return { ...base, actTag: `${actNo} · ${label}`, dialogueLines: rule.dialogue || base.dialogueLines };
  }

  const shortTitle = title.split('—')[0].trim() || title;
  return {
    chapterNo: sectionNo,
    actTag: `${actNo} · ${shortTitle}`,
    speaker: '마보살',
    imageUrl: '',
    videoUrl: '',
    showVisualByDefault: false,
    dialogueLines: ['', ''],
    tone: 'gold',
  };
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
