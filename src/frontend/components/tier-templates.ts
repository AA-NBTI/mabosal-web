/**
 * src/frontend/components/tier-templates.ts
 *
 * 무료 - 유료 - 심화(상충마살) - 프리미엄 4단계 고객 완성형 리포트 템플릿 엔진
 * 사용자 예시 텍스트의 구조, 톤앤매너, 섹션 및 서술 체계를 100% 충실하게 구현
 */

import { resolveBirthDate } from '../modules/birth-date/index.js';
import { AppStateData } from '../state/app-state.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { formatBirthTime, resolveBirthTime } from '../modules/birth-time/index.js';
import { LifeAnalysisWarehouseBuilder, type DaewoonWarehouseRecord } from '../../modules/life-analysis/life-analysis-warehouse.js';
import { TenGodsEngine } from '../../modules/saju-core/ten-gods.js';
import { getSolarPeriodLabel } from '../../modules/daily-fortune/auspicious-day-engine.js';
import type { FourPillars } from '../../core/types.js';
import type { PillarLocation, SinsalCalculationResult } from '../../modules/sinsal/sinsal-types.js';
import { SINSAL_DEFINITIONS } from '../../modules/sinsal/sinsal-db.js';
import { rankNatalSinsals } from '../modules/pama-bridge/natal-sinsal-ranking.js';
import { fixHanjaJosa, pickJosa } from '../modules/text/josa.js';
import { NO_SINSAL_GUIDE, SINSAL_GUIDES, type SinsalGuide } from '../modules/pama-bridge/sinsal-guide.js';
import { resolveYongshin, resolveYongshinFromFact } from '../../modules/saju-core/yongshin-resolver.js';
import type { EarthlyBranch, HeavenlyStem } from '../../core/types.js';
import { classifyLuckMonths, type MonthKind, type YearMonthKinds } from '../../modules/luck/month-kind-engine.js';
import type { DaewunLifeCycleOptions, MonthlyScorePoint } from './VisualCharts.js';
import { renderChapterMabosalCut } from './MabosalStoryBanner.js';
import { getYear2027FullReportMarkdown } from '../views/YearStoryView.js';
import { getLifeStoryMarkdown } from '../views/LifeStoryView.js';
import {
  buildActionPrescription,
  buildBriefCareer,
  buildBriefLove,
  buildBriefWealth,
  buildCareerNarrative,
  buildClosingPriorityNarrative,
  buildEnvironmentPrescription,
  buildFamilyLivingNarrative,
  buildHealthNarrative,
  buildLoveNarrative,
  buildRelationshipNarrative,
  buildWealthNarrative,
  resolveDayMasterEssence,
} from './DynamicMabosalNarrativeEngine.js';

export interface ReportMetaContext {
  birthText: string;
  solarDate: string;
  /** 태어난 시간. 모르면 null */
  birthTime: string | null;
  genderKo: string;
  yearPillar: string;
  monthPillar: string;
  dayPillar: string;
  hourPillar: string;
  dayMaster: string;
  dayMasterHanja: string;
  dayMasterElement: '목' | '화' | '토' | '금' | '수';
  dayBranchLabel: string;
  woodCount: number;
  fireCount: number;
  earthCount: number;
  metalCount: number;
  waterCount: number;
  dominantElement: string;
  dominantCount: number;
  secondaryElement: string;
  secondaryCount: number;
  deficientElement: string;
  deficientCount: number;
  dominantTenGodGroup: string;
  secondaryTenGodGroup: string;
  deficientTenGodGroup: string;
  yongshin: string;
  heeshin: string;
  geokgukName: string;
  strengthScore: number;
  shingangStatus: string;
  rsiScore: number;
  troubleText: string;
  natalRelationsSummary: string;
  primaryNatalRelTitle: string;
  primaryNatalRelDesc: string;
  secondaryNatalRelTitle: string;
  secondaryNatalRelDesc: string;
  pillarBranchTableMarkdown: string;
  tenGodTableMarkdown: string;
  currentDaewunTitle: string;
  currentDaewunPeriod: string;
  currentDaewunSummary: string;
  nextDaewunTitle: string;
  year2026Summary: string;
  year2027Summary: string;
  year2028Summary: string;
  nextDaewunSummary: string;
  sinsalTableMarkdown: string;
  /** 대표 신살이 실제 생활에서 드러나는 모습과 활용법 */
  primarySinsalGuide: SinsalGuide;
  /** 대표 신살을 뺀 나머지 검출 신살 목록 */
  secondarySinsalMarkdown: string;
  outlook2026: YearOutlook;
  outlook2027: YearOutlook;
  outlook2028: YearOutlook;
  /** 2027년 판정 점수 (45~96) */
  yearScore2027: number;
  /** 연도별 판정 합계. 달 점수도 이 값만큼 함께 오르내린다 */
  yearPoints: Readonly<Record<number, number>>;
  currentDaewunAdvice: string;
  primarySinsalName: string;
  primarySinsalLocation: string;
  monthly2027ListMarkdown: string;
  monthly2027TableMarkdown: string;
}

const ELEMENT_FULL_LABEL: Record<'목' | '화' | '토' | '금' | '수', string> = {
  목: '목(木)',
  화: '화(火)',
  토: '토(土)',
  금: '금(金)',
  수: '수(水)',
};

const STEM_ELEMENT_MAP: Record<string, '목' | '화' | '토' | '금' | '수'> = {
  갑: '목', 을: '목',
  병: '화', 정: '화',
  무: '토', 기: '토',
  경: '금', 신: '금',
  임: '수', 계: '수',
};

const BRANCH_ELEMENT_MAP: Record<string, '목' | '화' | '토' | '금' | '수'> = {
  인: '목', 묘: '목',
  사: '화', 오: '화',
  진: '토', 술: '토', 축: '토', 미: '토',
  신: '금', 유: '금',
  해: '수', 자: '수',
};

const ELEMENT_HANJA_CHAR: Record<'목' | '화' | '토' | '금' | '수', string> = {
  목: '木', 화: '火', 토: '土', 금: '金', 수: '水',
};

const GENERATES: Record<'목' | '화' | '토' | '금' | '수', '목' | '화' | '토' | '금' | '수'> = {
  목: '화', 화: '토', 토: '금', 금: '수', 수: '목',
};
const CONTROLS: Record<'목' | '화' | '토' | '금' | '수', '목' | '화' | '토' | '금' | '수'> = {
  목: '토', 화: '금', 토: '수', 금: '목', 수: '화',
};
const CONTROLLED_BY: Record<'목' | '화' | '토' | '금' | '수', '목' | '화' | '토' | '금' | '수'> = {
  목: '금', 화: '수', 토: '목', 금: '화', 수: '토',
};

/**
 * 원국 안정도(0~100). 엔진이 낸 결속·긴장·회복 단계에 점수를 주고, 비어 있는 오행만큼 뺀다.
 * 엔진 결과가 없으면 중간값에서 시작한다.
 */
export function computeStabilityScore(
  rsi: { cohesion?: string; tension?: string; resilience?: string } | null | undefined,
  missingElementCount: number
): number {
  const pick = (table: Record<string, number>, key: string | undefined, fallback: number): number =>
    key !== undefined && key in table ? table[key] : fallback;
  const score =
    52 +
    pick({ STABLE: 14, MODERATE: 7, FRAGILE: 0 }, rsi?.cohesion, 7) +
    pick({ LOW: 16, TENSE: 8, CRITICAL: 0 }, rsi?.tension, 8) +
    pick({ HIGH: 14, PARTIAL: 7, DEFICIENT: 0 }, rsi?.resilience, 7) -
    missingElementCount * 3;
  return Math.max(40, Math.min(96, score));
}

export type YearOutlook = 'good' | 'steady' | 'caution';

/**
 * 한 해의 흐름을 용신·희신 유입과 원국 합·충으로 판정한다.
 * 천간·지지 오행이 용신이면 +2, 희신이면 +1, 이미 넘치는 오행이면 -1,
 * 일지·월지 충은 -2, 그 밖의 충과 원진은 -1, 육합은 +1 로 셈한다.
 */
export interface YearOutlookParams {
  stemElement: string;
  branchElement: string;
  yongshin: string;
  heeshin: string;
  dominant: string;
  relationTags: string[];
}

export function sumYearPoints(params: YearOutlookParams): number {
  let score = 0;
  for (const el of [params.stemElement, params.branchElement]) {
    if (el === params.yongshin) score += 2;
    else if (el === params.heeshin) score += 1;
    else if (el === params.dominant) score -= 1;
  }
  for (const tag of params.relationTags) {
    if (tag.includes('沖')) score += /^(일지|월지)/.test(tag) ? -2 : -1;
    else if (tag.includes('怨嗔')) score -= 1;
    else if (tag.includes('合')) score += 1;
  }
  return score;
}

export function judgeYearOutlook(params: YearOutlookParams): YearOutlook {
  const points = sumYearPoints(params);
  return points >= 2 ? 'good' : points <= -1 ? 'caution' : 'steady';
}

/** 화면에 보이는 한 해 점수. 판정과 같은 합계를 쓰므로 문장과 점수가 어긋나지 않는다 */
export function scoreYearOutlook(params: YearOutlookParams): number {
  return Math.max(45, Math.min(96, 68 + sumYearPoints(params) * 7));
}

export const YEAR_OUTLOOK_TEXT: Record<YearOutlook, { badge: string; short: string; advice: string; title: string; signs: string[] }> = {
  good: {
    badge: '펼치기 좋은 해',
    short: '필요한 기운이 들어오는 해라, 미뤄 둔 일을 실제로 움직이기 좋습니다.',
    advice: '따라서 이 해에는 준비만 거듭하기보다 **가장 이루고 싶은 일 하나를 골라 먼저 제안하고 먼저 신청하는 것**이 유리합니다. 잘 풀릴 때일수록 약속은 문서로 남겨 두십시오.',
    title: '막힌 곳이 풀리는 해',
    signs: ['미뤄지던 일에 답이 오기 시작하는 흐름', '먼저 손을 내밀었을 때 받아 주는 사람이 늘어남', '하고 싶은 일이 많아져 우선순위가 필요해짐'],
  },
  steady: {
    badge: '다지기 좋은 해',
    short: '크게 밀어주지도 막지도 않는 해라, 준비한 만큼 결과가 나옵니다.',
    advice: '따라서 이 해에는 큰 승부보다 **이미 하고 있는 일 가운데 성과가 나는 것에 시간을 더 쓰는 것**이 좋습니다. 새로운 일은 작게 시작해 반응을 본 뒤 키우십시오.',
    title: '실력대로 결과가 나오는 해',
    signs: ['눈에 띄는 행운이나 사고 없이 일상이 이어짐', '꾸준히 해 온 일에서 먼저 성과가 보임', '변화가 더뎌 조급한 마음이 들기 쉬움'],
  },
  caution: {
    badge: '지키는 것이 이득인 해',
    short: '부담이 커지기 쉬운 해라, 새로 벌이기보다 지키는 쪽이 유리합니다.',
    advice: '따라서 이 해에는 큰 계약이나 이동을 서두르지 말고 **무엇이 나를 가장 지치게 하는지 하나를 찾아 먼저 줄이는 것**이 중요합니다. 꼭 결정해야 할 일은 하루 이상 두고 조건을 다시 확인하십시오.',
    title: '막힌 곳이 드러나는 해',
    signs: ['애쓴 만큼 성과가 손에 남지 않는 느낌', '가까운 관계나 환경에서 생기는 불편함', '같은 고민을 되풀이하게 되는 피로감'],
  },
};

const DAEWUN_ADVICE: Record<string, string> = {
  대길: '따라서 현재 대운은 **준비해 온 일을 크게 펼치기 좋은 시기**입니다. 망설이던 도전이 있다면 이 10년 안에 시작하시되, 늘어난 수입과 기회의 일부는 다음 대운을 위해 남겨 두십시오.',
  호운: '따라서 현재 대운은 **하던 일을 한 단계 넓히기 좋은 시기**입니다. 잘되는 분야에 힘을 모으고, 도움을 주는 사람과의 관계를 오래 이어 가십시오.',
  평운: '따라서 현재 대운은 **실력과 기반을 쌓는 만큼 남는 시기**입니다. 한 번에 판을 바꾸기보다 자격·경력·저축처럼 다음 대운까지 가져갈 것을 늘리십시오.',
  주의: '따라서 현재 대운은 **넓히기보다 지키는 것이 이득인 시기**입니다. 보증과 무리한 대출을 피하고, 일과 관계에서 부담이 큰 것부터 하나씩 줄이십시오.',
  위험: '따라서 현재 대운은 **건강과 생활 기반을 가장 먼저 챙겨야 하는 시기**입니다. 큰 결정은 혼자 내리지 말고 믿을 만한 사람과 조건을 함께 확인하십시오.',
};

/** 열 가지 역할(십신)을 손님이 알아듣는 말로 옮긴 표 */
const TENGOD_EASY: Record<string, string> = {
  비견: '내 힘으로 서는 기운',
  겁재: '경쟁하며 커지는 기운',
  식신: '꾸준히 만들어 내는 기운',
  상관: '재주를 드러내는 기운',
  편재: '큰돈이 오가는 기운',
  정재: '차곡차곡 모으는 기운',
  편관: '책임이 무거워지는 기운',
  정관: '자리와 신용이 생기는 기운',
  편인: '깊이 배우고 궁리하는 기운',
  정인: '보살핌과 자격이 따르는 기운',
};

function describeTenGodPair(stemTenGod: string, branchTenGod: string): string {
  const easy = (tg: string): string => `${TENGOD_EASY[tg] || tg}(${tg})`;
  return stemTenGod === branchTenGod
    ? `${easy(stemTenGod)}이 겹쳐 흐릅니다`
    : `${easy(stemTenGod)}과 ${easy(branchTenGod)}이 함께 흐릅니다`;
}

const DAEWUN_DIRECTION: Record<string, string> = {
  대길: '필요한 기운이 들어와 하던 일을 넓히기 좋은 시기입니다.',
  호운: '하던 일을 한 단계 넓히기 좋은 시기입니다.',
  평운: '한 번에 판을 바꾸기보다 실력과 기반을 쌓는 시기입니다.',
  주의: '넓히기보다 가진 것을 지키는 편이 이득인 시기입니다.',
  위험: '큰 결정을 서두르지 말고 건강과 생활 기반을 먼저 챙길 시기입니다.',
};

export function extractReportContext(state: AppStateData): ReportMetaContext {
  const set = state.productOutputSet;
  const session = state.sessionState;
  const common = set?.common;

  const savedProfile = UserSajuStore.getProfile();
  const solarDate = common?.input?.solarBirthDate || resolveBirthDate(state, '1998-04-12').solarDate;
  const birthTime = resolveBirthTime(state);
  const genderKo = (common?.input?.gender || state.gender || savedProfile?.gender || 'female') === 'female' ? '여성' : '남성';

  const birth = resolveBirthDate(state, solarDate);
  const [y, m, d] = solarDate.split('-');
  const birthText = `${y}년 ${parseInt(m, 10)}월 ${parseInt(d, 10)}일${birth.calendarType === 'lunar' ? `(${birth.calendarLabel} ${birth.birthDate})` : ''} ${formatBirthTime(birthTime)} / ${genderKo}`;

  const pillars = session?.fact?.four_pillars || common?.pillars || {
    year: { stem: '무', branch: '인' },
    month: { stem: '병', branch: '진' },
    day: { stem: '기', branch: '축' },
    hour: { stem: '기', branch: '사' },
  };

  const STEM_HANJA: Record<string, string> = {
    갑: '甲', 을: '乙', 병: '丙', 정: '丁', 무: '戊',
    기: '己', 경: '庚', 신: '辛', 임: '壬', 계: '癸',
  };
  const BRANCH_HANJA: Record<string, string> = {
    자: '子', 축: '丑', 인: '寅', 묘: '卯', 진: '辰', 사: '巳',
    오: '午', 미: '未', 신: '申', 유: '酉', 술: '戌', 해: '亥',
  };

  const yp = `${pillars.year.stem}${pillars.year.branch}(${STEM_HANJA[pillars.year.stem] || ''}${BRANCH_HANJA[pillars.year.branch] || ''})`;
  const mp = `${pillars.month.stem}${pillars.month.branch}(${STEM_HANJA[pillars.month.stem] || ''}${BRANCH_HANJA[pillars.month.branch] || ''})`;
  const dp = `${pillars.day.stem}${pillars.day.branch}(${STEM_HANJA[pillars.day.stem] || ''}${BRANCH_HANJA[pillars.day.branch] || ''})`;
  const hp = pillars.hour ? `${pillars.hour.stem}${pillars.hour.branch}(${STEM_HANJA[pillars.hour.stem] || ''}${BRANCH_HANJA[pillars.hour.branch] || ''})` : '시주 미상';

  const dayMasterElement = STEM_ELEMENT_MAP[pillars.day.stem] || '토';
  const dayMaster = `${pillars.day.stem}${dayMasterElement}`;
  const dayMasterHanja = `${STEM_HANJA[pillars.day.stem] || '己'}${ELEMENT_HANJA_CHAR[dayMasterElement]}`;

  // 오행 개수·강약·용신은 회원 행운지수와 달력도 함께 쓰는 단일 규칙으로 정한다
  const balance = resolveYongshin({
    pillars,
    distribution: session?.fact?.five_elements?.distribution,
    dominantElement: session?.fact?.five_elements?.dominantElement,
    classification: session?.fact?.day_master_strength?.classification,
  });
  const { 목: woodCount, 화: fireCount, 토: earthCount, 금: metalCount, 수: waterCount } = balance.counts;

  const countEntries: Array<{ el: '목' | '화' | '토' | '금' | '수'; count: number }> = [
    { el: '목', count: woodCount },
    { el: '화', count: fireCount },
    { el: '토', count: earthCount },
    { el: '금', count: metalCount },
    { el: '수', count: waterCount },
  ];

  const sortedDesc = [...countEntries].sort((a, b) => b.count - a.count);
  const sortedAsc = [...countEntries].sort((a, b) => a.count - b.count);
  const domEl = balance.dominant;
  const defEl = balance.deficient;

  const isStrong = balance.strength === 'strong';
  const isWeak = balance.strength === 'weak';
  const shingangStatus = isStrong
    ? '신강(身强)'
    : isWeak
      ? '신약(身弱)'
      : '중화(中和)';

  const yongEl1 = balance.yongshin;
  const yongEl2 = balance.heeshin;
  // 용신은 하나만 적는다 (희신은 보조라서 따로 적는다)
  const yongshin = ELEMENT_FULL_LABEL[yongEl1];
  const heeshin = ELEMENT_FULL_LABEL[yongEl2];

  const missingElementCount = sortedAsc.filter(e => e.count === 0).length;
  const rsiScore = computeStabilityScore(session?.phase7Output?.rsi, missingElementCount);

  // 원국 지지 기반 충/합/원진/형 및 신살 동적 계산
  const pillarSlots: Array<{ label: string; stem: string; branch: string }> = [
    { label: '연지', stem: pillars.year.stem, branch: pillars.year.branch },
    { label: '월지', stem: pillars.month.stem, branch: pillars.month.branch },
    { label: '일지', stem: pillars.day.stem, branch: pillars.day.branch },
  ];
  if (pillars.hour) {
    pillarSlots.push({ label: '시지', stem: pillars.hour.stem, branch: pillars.hour.branch });
  }
  const natalBranches = pillarSlots.map(s => s.branch);

  const CLASH_LABEL: Record<string, Record<string, string>> = {
    자: { 오: '자오충(子午沖)' }, 오: { 자: '자오충(子午沖)' },
    축: { 미: '축미충(丑未沖)' }, 미: { 축: '축미충(丑未沖)' },
    인: { 신: '인신충(寅申沖)' }, 신: { 인: '인신충(寅申沖)' },
    묘: { 유: '묘유충(卯酉沖)' }, 유: { 묘: '묘유충(卯酉沖)' },
    진: { 술: '진술충(辰戌沖)' }, 술: { 진: '진술충(辰戌沖)' },
    사: { 해: '사해충(巳亥沖)' }, 해: { 사: '사해충(巳亥沖)' },
  };
  const HARMONY_LABEL: Record<string, Record<string, string>> = {
    자: { 축: '자축합(子丑合)' }, 축: { 자: '자축합(子丑合)' },
    인: { 해: '인해합(寅亥合)' }, 해: { 인: '인해합(寅亥合)' },
    묘: { 술: '묘술합(卯戌合)' }, 술: { 묘: '묘술합(卯戌合)' },
    진: { 유: '진유합(辰酉合)' }, 유: { 진: '진유합(辰酉合)' },
    사: { 신: '사신합(巳申合)' }, 신: { 사: '사신합(巳申合)' },
    오: { 미: '오미합(午未合)' }, 미: { 오: '오미합(午未合)' },
  };
  const WONJIN_LABEL: Record<string, Record<string, string>> = {
    자: { 미: '자미원진(子未怨嗔)' }, 미: { 자: '자미원진(子未怨嗔)' },
    축: { 오: '축오원진(丑午怨嗔)' }, 오: { 축: '축오원진(丑午怨嗔)' },
    인: { 유: '인유원진(寅酉怨嗔)' }, 유: { 인: '인유원진(寅酉怨嗔)' },
    묘: { 신: '묘신원진(卯申怨嗔)' }, 신: { 묘: '묘신원진(卯申怨嗔)' },
    진: { 해: '진해원진(辰亥怨嗔)' }, 해: { 진: '진해원진(辰亥怨嗔)' },
    사: { 술: '사술원진(巳戌怨嗔)' }, 술: { 사: '사술원진(巳戌怨嗔)' },
  };
  const DESTRUCTION_LABEL: Record<string, Record<string, string>> = {
    자: { 유: '자유파(子酉破)' }, 유: { 자: '자유파(子酉破)' },
    축: { 진: '축진파(丑辰破)' }, 진: { 축: '축진파(丑辰破)' },
    인: { 해: '인해파(寅亥破)' }, 해: { 인: '인해파(寅亥破)' },
    묘: { 오: '묘오파(卯午破)' }, 오: { 묘: '묘오파(卯午破)' },
    사: { 신: '사신파(巳申破)' }, 신: { 사: '사신파(巳申破)' },
    술: { 미: '술미파(戌未破)' }, 미: { 술: '술미파(戌未破)' },
  };
  const HARM_LABEL: Record<string, Record<string, string>> = {
    자: { 미: '자미해(子未害)' }, 미: { 자: '자미해(子未害)' },
    축: { 오: '축오해(丑午害)' }, 오: { 축: '축오해(丑午害)' },
    인: { 사: '인사해(寅巳害)' }, 사: { 인: '인사해(寅巳害)' },
    묘: { 진: '묘진해(卯辰害)' }, 진: { 묘: '묘진해(卯辰害)' },
    신: { 해: '신해해(申亥害)' }, 해: { 신: '신해해(申亥害)' },
    유: { 술: '유술해(酉戌害)' }, 술: { 유: '유술해(酉戌害)' },
  };

  const josaWaGwa = (word: string): string => {
    const ch = word.charCodeAt(word.length - 1);
    if (ch >= 0xac00 && ch <= 0xd7a3) {
      return (ch - 0xac00) % 28 !== 0 ? '과' : '와';
    }
    return '와';
  };

  const describeTargetBranch = (target: string): { tags: string[]; desc: string } => {
    const tags: string[] = [];
    for (const slot of pillarSlots) {
      const wa = josaWaGwa(slot.branch);
      const c = CLASH_LABEL[slot.branch]?.[target];
      if (c) tags.push(`${slot.label} ${slot.branch}${wa} ${c}`);
      const h = HARMONY_LABEL[slot.branch]?.[target];
      if (h) tags.push(`${slot.label} ${slot.branch}${wa} ${h}`);
      const w = WONJIN_LABEL[slot.branch]?.[target];
      if (w) tags.push(`${slot.label} ${slot.branch}${wa} ${w}`);
    }
    if (tags.length === 0) {
      const el = BRANCH_ELEMENT_MAP[target] || '토';
      return { tags: [`${target}(${el}) 기운 유입`], desc: `원국 지지와의 직접 충·원진 없이 ${ELEMENT_FULL_LABEL[el]} 기운이 완만하게 유입되는 흐름` };
    }
    return { tags, desc: tags.join(', ') + ' 작용' };
  };

  // 원국 내부 관계 요약 (충 · 원진 · 파 · 해 · 육합 동적 추출)
  const natalPairEntries: Array<{ tag: string; detail: string }> = [];
  for (let i = 0; i < pillarSlots.length; i++) {
    for (let j = i + 1; j < pillarSlots.length; j++) {
      const sA = pillarSlots[i];
      const sB = pillarSlots[j];
      const a = sA.branch;
      const b = sB.branch;
      const clash = CLASH_LABEL[a]?.[b];
      if (clash) natalPairEntries.push({ tag: clash, detail: `${sA.label} ${a}(${BRANCH_HANJA[a] || ''}) ↔ ${sB.label} ${b}(${BRANCH_HANJA[b] || ''}) 사이의 정면 변화·전환 역동` });
      const wonjin = WONJIN_LABEL[a]?.[b];
      if (wonjin) natalPairEntries.push({ tag: wonjin, detail: `${sA.label} ${a}(${BRANCH_HANJA[a] || ''}) ↔ ${sB.label} ${b}(${BRANCH_HANJA[b] || ''}) 사이의 심리적 예민함과 기준 조율 신호` });
      const destr = DESTRUCTION_LABEL[a]?.[b];
      if (destr) natalPairEntries.push({ tag: destr, detail: `${sA.label} ${a}(${BRANCH_HANJA[a] || ''}) ↔ ${sB.label} ${b}(${BRANCH_HANJA[b] || ''}) 사이의 기존 틀 수정 및 세부 재정비 신호` });
      const harm = HARM_LABEL[a]?.[b];
      if (harm) natalPairEntries.push({ tag: harm, detail: `${sA.label} ${a}(${BRANCH_HANJA[a] || ''}) ↔ ${sB.label} ${b}(${BRANCH_HANJA[b] || ''}) 사이의 속도와 의사소통 간극 조율 신호` });
      const harmo = HARMONY_LABEL[a]?.[b];
      if (harmo) natalPairEntries.push({ tag: harmo, detail: `${sA.label} ${a}(${BRANCH_HANJA[a] || ''}) ↔ ${sB.label} ${b}(${BRANCH_HANJA[b] || ''}) 사이의 결속력 및 협력 유대 작용` });
    }
  }
  const natalPairTags = natalPairEntries.map(e => e.tag);
  const natalRelationsSummary = natalPairTags.length > 0
    ? natalPairTags.join(' · ')
    : `${dp} 일주를 중심으로 큰 내부 충돌 없이 안정적 균형을 이루는 구조`;

  const primaryNatalRelTitle = natalPairEntries[0]?.tag || `${dp} 일주 중심 안정 구조`;
  const primaryNatalRelDesc = natalPairEntries[0]?.detail
    || `원국 내부에 급격한 충·파 없이 ${ELEMENT_FULL_LABEL[domEl]} 기운을 중심으로 일관된 생활 리듬을 유지하는 구조`;
  const secondaryNatalRelTitle = natalPairEntries[1]?.tag || `월지 ${pillars.month.branch}(${BRANCH_HANJA[pillars.month.branch] || ''}) · 일지 ${pillars.day.branch}(${BRANCH_HANJA[pillars.day.branch] || ''}) 역할 조율`;
  const secondaryNatalRelDesc = natalPairEntries[1]?.detail
    || `사회적 환경(월주 ${mp})과 개인의 내면 기반(일주 ${dp}) 사이에서 책임과 휴식의 균형을 조율하는 구조`;

  const dayBranchEl = BRANCH_ELEMENT_MAP[pillars.day.branch] || '토';
  const dayBranchLabel = `${pillars.day.branch}${dayBranchEl}(${BRANCH_HANJA[pillars.day.branch] || ''}${ELEMENT_HANJA_CHAR[dayBranchEl]})`;

  const describeTenGodGroup = (targetEl: '목' | '화' | '토' | '금' | '수'): string => {
    if (targetEl === dayMasterElement) return '비견·겁재(주체성·독립성·경쟁력)';
    if (GENERATES[dayMasterElement] === targetEl) return '식신·상관(표현력·전문기술·결과창출)';
    if (CONTROLS[dayMasterElement] === targetEl) return '편재·정재(재물관리·현실감각·성과수확)';
    if (CONTROLLED_BY[dayMasterElement] === targetEl) return '편관·정관(책임감·조직신뢰·명예와 원칙)';
    return '편인·정인(사고력·기획·자격과 보호)';
  };
  // 가장 강한 기운은 세기로 고르므로, 개수도 그 기운의 것을 적는다
  const secEl = sortedDesc.find(e => e.el !== domEl)?.el || defEl;
  const dominantCount = balance.counts[domEl];
  const secondaryCount = balance.counts[secEl];
  const deficientCount = balance.counts[defEl];
  const dominantTenGodGroup = describeTenGodGroup(domEl);
  const secondaryTenGodGroup = describeTenGodGroup(secEl);
  const deficientTenGodGroup = describeTenGodGroup(defEl);

  // 원국 실제 기둥 기반 십신 표 & 지지 관계 지도 동적 생성
  const tenGodEngine = new TenGodsEngine();
  const safeStemTenGod = (s: string): string => {
    try {
      return tenGodEngine.getTenGodForStem(pillars.day.stem as HeavenlyStem, s as HeavenlyStem);
    } catch {
      return '비견';
    }
  };
  const safeBranchTenGod = (b: string): string => {
    try {
      return tenGodEngine.getTenGodForBranchMain(pillars.day.stem as HeavenlyStem, b as EarthlyBranch);
    } catch {
      return '비견';
    }
  };

  const tenGodRows: string[] = [
    '| 위치 | 간지 글자 | 십신 |',
    '| :--- | :--- | :--- |',
    `| 연간 | ${pillars.year.stem}(${STEM_HANJA[pillars.year.stem] || ''}) | ${safeStemTenGod(pillars.year.stem)} |`,
    `| 연지 | ${pillars.year.branch}(${BRANCH_HANJA[pillars.year.branch] || ''}) | ${safeBranchTenGod(pillars.year.branch)} |`,
    `| 월간 | ${pillars.month.stem}(${STEM_HANJA[pillars.month.stem] || ''}) | ${safeStemTenGod(pillars.month.stem)} |`,
    `| 월지 | ${pillars.month.branch}(${BRANCH_HANJA[pillars.month.branch] || ''}) | ${safeBranchTenGod(pillars.month.branch)} |`,
    `| 일지 | ${pillars.day.branch}(${BRANCH_HANJA[pillars.day.branch] || ''}) | ${safeBranchTenGod(pillars.day.branch)} |`,
  ];
  if (pillars.hour) {
    tenGodRows.push(`| 시간 | ${pillars.hour.stem}(${STEM_HANJA[pillars.hour.stem] || ''}) | ${safeStemTenGod(pillars.hour.stem)} |`);
    tenGodRows.push(`| 시지 | ${pillars.hour.branch}(${BRANCH_HANJA[pillars.hour.branch] || ''}) | ${safeBranchTenGod(pillars.hour.branch)} |`);
  }
  const tenGodTableMarkdown = tenGodRows.join('\n');

  const pillarBranchRows: string[] = [
    '| 위치 | 지지 | 오행·십신 | 이번 분석에서의 영역 |',
    '| :--- | :--- | :--- | :--- |',
    `| 연지 | ${pillars.year.branch}(${BRANCH_HANJA[pillars.year.branch] || ''}) | ${ELEMENT_FULL_LABEL[BRANCH_ELEMENT_MAP[pillars.year.branch] || '목']} · ${safeBranchTenGod(pillars.year.branch)} | 외부 환경·초년 기반·사회적 배경 |`,
    `| 월지 | ${pillars.month.branch}(${BRANCH_HANJA[pillars.month.branch] || ''}) | ${ELEMENT_FULL_LABEL[BRANCH_ELEMENT_MAP[pillars.month.branch] || '목']} · ${safeBranchTenGod(pillars.month.branch)} | 직업·조직생활·사회적 활동 무대 |`,
    `| 일지 | ${pillars.day.branch}(${BRANCH_HANJA[pillars.day.branch] || ''}) | ${ELEMENT_FULL_LABEL[BRANCH_ELEMENT_MAP[pillars.day.branch] || '목']} · ${safeBranchTenGod(pillars.day.branch)} | 배우자궁·개인 생활 기반·내면 심리 |`,
  ];
  if (pillars.hour) {
    pillarBranchRows.push(
      `| 시지 | ${pillars.hour.branch}(${BRANCH_HANJA[pillars.hour.branch] || ''}) | ${ELEMENT_FULL_LABEL[BRANCH_ELEMENT_MAP[pillars.hour.branch] || '목']} · ${safeBranchTenGod(pillars.hour.branch)} | 미래 방향·말년 결실·자녀 및 확장 영역 |`
    );
  }
  const pillarBranchTableMarkdown = pillarBranchRows.join('\n');

  const r2026 = describeTargetBranch('오');
  const r2027 = describeTargetBranch('미');
  const r2028 = describeTargetBranch('신');

  const yearParams = (stem: string, branch: string, rel: { tags: string[] }): YearOutlookParams => ({
      stemElement: STEM_ELEMENT_MAP[stem],
      branchElement: BRANCH_ELEMENT_MAP[branch],
      yongshin: yongEl1,
      heeshin: yongEl2,
      dominant: domEl,
      relationTags: rel.tags,
  });
  const yearPoints: Record<number, number> = {
    2026: sumYearPoints(yearParams('병', '오', r2026)),
    2027: sumYearPoints(yearParams('정', '미', r2027)),
    2028: sumYearPoints(yearParams('무', '신', r2028)),
  };
  const outlook2026 = judgeYearOutlook(yearParams('병', '오', r2026));
  const outlook2027 = judgeYearOutlook(yearParams('정', '미', r2027));
  const yearScore2027 = scoreYearOutlook(yearParams('정', '미', r2027));
  const outlook2028 = judgeYearOutlook(yearParams('무', '신', r2028));

  const year2026Summary = `2026년 병오년(丙午年)은 화(火) 기운이 강해지며 **${r2026.desc}**이 나타납니다. ${YEAR_OUTLOOK_TEXT[outlook2026].short}`;
  const year2027Summary = `2027년 정미년(丁未年)은 화(火)·토(土) 기운이 들어오며 **${r2027.desc}**이 나타납니다. ${YEAR_OUTLOOK_TEXT[outlook2027].short}`;
  const year2028Summary = `2028년 무신년(戊申年)은 토(土)·금(金) 기운이 들어오며 **${r2028.desc}**이 나타납니다. ${YEAR_OUTLOOK_TEXT[outlook2028].short}`;

  // 타고난 살: 무료 마 진단과 같은 엔진·같은 순서를 쓴다
  const LOCATION_LABEL: Record<PillarLocation, string> = { year: '년주', month: '월주', day: '일주', hour: '시주' };
  const rankedSinsals = rankNatalSinsals(pillars as FourPillars);
  const toSinsalRow = (hit: SinsalCalculationResult) => ({
    id: hit.sinsalId,
    name: SINSAL_DEFINITIONS[hit.sinsalId]?.name || hit.name,
    location: (hit.natalLocations || []).map(l => LOCATION_LABEL[l]).join('·') || '원국 전체',
    meaning: SINSAL_GUIDES[hit.sinsalId]?.meaning || '',
  });
  const cautionRows = rankedSinsals.caution.map(toSinsalRow);
  const sinsalRows = [...cautionRows, ...rankedSinsals.helpful.map(toSinsalRow)];
  const primarySinsal = cautionRows[0] || { id: '', name: '뚜렷한 살 없음', location: '원국 전체', meaning: NO_SINSAL_GUIDE.meaning };
  const primarySinsalGuide = SINSAL_GUIDES[primarySinsal.id] || NO_SINSAL_GUIDE;
  const otherSinsals = sinsalRows.filter(r => r.id !== primarySinsal.id);
  const secondarySinsalMarkdown = otherSinsals.length > 0
    ? otherSinsals.map(r => `- **${r.name}** (${r.location}): ${r.meaning}`).join('\n')
    : '이 사주에는 함께 살펴야 할 다른 살이 없습니다. 살보다 오행 균형과 합·충의 흐름을 먼저 읽으시면 됩니다.';
  const sinsalTableMarkdown = [
    '| 살 | 있는 자리 | 뜻 |',
    '| :--- | :--- | :--- |',
    ...(sinsalRows.length > 0 ? sinsalRows : [primarySinsal]).map(r => `| ${r.name} | ${r.location} | ${r.meaning} |`),
  ].join('\n');

  // 2027 정미년 12개월 동적 흐름 (오호둔월법: 정/임년 1월=임인, 십신 + 원국 상호작용 + 실전 행동 지침 결합)
  const stems10 = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const monthBranches12 = ['인', '묘', '진', '사', '오', '미', '신', '유', '술', '해', '자', '축'];
  const tgActionMap: Record<string, string> = {
    비견: '주도권 확보 및 단독 성과 기록 유리, 동업·공동지출 선 긋기',
    겁재: '경쟁 돌파력 상승, 월초 현금 선(先) 잠금으로 충동 지출 방어',
    식신: '실무 생산성·콘텐츠·기획 산출물 호평 및 안정적 수익 연결',
    상관: '혁신 제안과 언변 부각, 계약 약관 검토 및 화법 수위 조절',
    편재: '외부 미팅·신규 거래·유동 수익 활기, 들어온 돈은 쓸 곳부터 정하기',
    정재: '고정 수입·정산·실속 자산 축적 안정, 새는 고정비 구조조정',
    편관: '중책 완수로 직위 상승, 무리한 레버리지 금지 및 체력 안배',
    정관: '승진·면접·공식 계약·명예 상승 길운, 원칙과 문서 신뢰 유지',
    편인: '자격 취득·전략 기획·전문 분석 집중, 검증된 데이터 기반 판단',
    정인: '윗사람 후원 및 문서·권리 계약 순풍, 장기 안전 자산 점검',
  };
  const monthly2027Entries = monthBranches12.map((b, i) => {
    const stem = stems10[(8 + i) % 10]; // 2027 정미년 -> 1월 임인(index 8)
    const sTg = safeStemTenGod(stem);
    const bTg = safeBranchTenGod(b);
    const rel = describeTargetBranch(b);
    const point = `${rel.tags.join(', ')} · 천간 ${sTg}/지지 ${bTg}`;
    const action = tgActionMap[sTg] || '용신 기준 완급 조절 및 서면 확인';
    return { period: getSolarPeriodLabel(2027, i + 1).replace('양력 ', ''), ganji: `${stem}${b}`, branch: b, sTg, bTg, point, action };
  });
  const monthly2027ListMarkdown = monthly2027Entries
    .map(
      m =>
        `- **${m.period} (${m.ganji}월 · ${m.sTg}/${m.bTg}):** ${m.point} — ${m.action}`
    )
    .join('\n');
  const monthly2027TableMarkdown = [
    '| 양력 기간 | 월운 간지 | 십신(천간/지지) | 원국 상호작용 | 핵심 행동 지침 |',
    '| :--- | :--- | :--- | :--- | :--- |',
    ...monthly2027Entries.map(
      m => `| ${m.period} | ${m.ganji}월 | ${m.sTg} / ${m.bTg} | ${m.point.split(' · ')[0]} | ${m.action} |`
    ),
  ].join('\n');

  // 격국 · 강약 점수 · 현재/다음 대운 동적 계산
  const monthBranchTenGod = safeBranchTenGod(pillars.month.branch);
  let geokgukName = monthBranchTenGod === '비견' ? '건록격' : monthBranchTenGod === '겁재' ? '월겁격' : `${monthBranchTenGod}격`;
  const rawStrengthObj = session?.fact?.day_master_strength as { totalScore?: number; score?: number } | undefined;
  const rawEngineStrengthScore = typeof rawStrengthObj?.totalScore === 'number'
    ? rawStrengthObj.totalScore
    : typeof rawStrengthObj?.score === 'number'
      ? rawStrengthObj.score
      : undefined;
  let strengthScore = typeof rawEngineStrengthScore === 'number'
    ? Math.round(rawEngineStrengthScore)
    : (isStrong ? 74 : isWeak ? 36 : 52);
  let currentDaewunTitle = `${mp} 흐름 대운`;
  let currentDaewunPeriod = '현재 10년 대운 구간';
  let currentDaewunAdvice = DAEWUN_ADVICE.평운;
  let currentDaewunSummary = `현재 대운에서는 ${ELEMENT_FULL_LABEL[domEl]} 중심의 기존 기반을 점검하면서 ${yongshin} 기운을 보완해 앞으로의 선택 기준을 세우는 흐름이 이어집니다.`;
  let nextDaewunTitle = '다음 전환 대운';
  let nextDaewunSummary = `${yongshin} 기운이 보강되는 다음 대운 전환기에는 기존 경험을 경제적 가치와 새로운 선택지로 연결하는 흐름이 강해집니다.`;
  try {
    const normalizedSolar = solarDate.replace(/\./g, '-');
    const wh = new LifeAnalysisWarehouseBuilder().buildWarehouse({
      birthYear: parseInt(normalizedSolar.split('-')[0], 10) || 1990,
      birthMonth: parseInt(normalizedSolar.split('-')[1], 10) || 2,
      birthDay: parseInt(normalizedSolar.split('-')[2], 10) || 25,
      birthTimeRaw: birthTime,
      gender: state.gender || UserSajuStore.getProfile()?.gender || 'female',
      // solarDate는 이미 양력이다
      calendarType: 'solar',
      // 대운 곡선 차트와 같은 용신으로 판정해야 글과 차트의 결론이 어긋나지 않는다
      yongshin: session?.fact?.four_pillars ? resolveYongshinFromFact(session.fact) : undefined,
    });
    if (!session?.fact?.four_pillars && wh.natalLayer.geokguk?.name) {
      geokgukName = wh.natalLayer.geokguk.name;
    } else if (wh.natalLayer.geokguk?.name && wh.natalLayer.dayMaster?.stem === pillars.day.stem) {
      geokgukName = wh.natalLayer.geokguk.name;
    }
    if (typeof wh.natalLayer.strength?.score === 'number' && typeof rawEngineStrengthScore !== 'number') {
      strengthScore = Math.round(wh.natalLayer.strength.score);
    }
    const recs = wh.daewoonLayer.records;
    const curIdx = recs.findIndex(r => r.isCurrent);
    const curRec = curIdx >= 0 ? recs[curIdx] : recs[Math.min(2, Math.max(0, recs.length - 1))];
    const nextRec = curIdx >= 0 && curIdx + 1 < recs.length ? recs[curIdx + 1] : recs[Math.min(3, Math.max(0, recs.length - 1))];
    if (curRec) {
      currentDaewunAdvice = DAEWUN_ADVICE[curRec.level] || DAEWUN_ADVICE.평운;
      const curHanja = `${STEM_HANJA[curRec.stem] || ''}${BRANCH_HANJA[curRec.branch] || ''}`;
      currentDaewunTitle = `${curRec.ganji}(${curHanja}) 대운`;
      currentDaewunPeriod = `${curRec.startYear}년 ~ ${curRec.endYear}년 (${curRec.startAge}~${curRec.endAge}세)`;
      currentDaewunSummary = `현재 **${currentDaewunTitle} (${currentDaewunPeriod})**에는 ${describeTenGodPair(curRec.stemTenGod, curRec.branchTenGod)}. ${DAEWUN_DIRECTION[curRec.level] || DAEWUN_DIRECTION.평운}`;
    }
    if (nextRec) {
      const nextHanja = `${STEM_HANJA[nextRec.stem] || ''}${BRANCH_HANJA[nextRec.branch] || ''}`;
      nextDaewunTitle = `${nextRec.ganji}(${nextHanja}) 대운`;
      nextDaewunSummary = `**${nextDaewunTitle} (${nextRec.startYear}년 전후 전환 · ${nextRec.startAge}~${nextRec.endAge}세)**에는 ${describeTenGodPair(nextRec.stemTenGod, nextRec.branchTenGod)}. ${DAEWUN_DIRECTION[nextRec.level] || DAEWUN_DIRECTION.평운}`;
    }
  } catch {
    // fallback above
  }

  return {
    birthText,
    solarDate,
    birthTime,
    genderKo,
    yearPillar: yp,
    monthPillar: mp,
    dayPillar: dp,
    hourPillar: hp,
    dayMaster,
    dayMasterHanja,
    dayMasterElement,
    dayBranchLabel,
    woodCount,
    fireCount,
    earthCount,
    metalCount,
    waterCount,
    dominantElement: ELEMENT_FULL_LABEL[domEl],
    dominantCount,
    secondaryElement: ELEMENT_FULL_LABEL[secEl],
    secondaryCount,
    deficientElement: ELEMENT_FULL_LABEL[defEl],
    deficientCount,
    dominantTenGodGroup,
    secondaryTenGodGroup,
    deficientTenGodGroup,
    yongshin,
    heeshin,
    geokgukName,
    strengthScore,
    shingangStatus,
    rsiScore,
    troubleText: state.userTroubleText || '앞으로 다가올 전환기에 일과 재물, 관계의 방향을 어떻게 잡아야 가장 유리할지 알고 싶습니다.',
    natalRelationsSummary,
    primaryNatalRelTitle,
    primaryNatalRelDesc,
    secondaryNatalRelTitle,
    secondaryNatalRelDesc,
    pillarBranchTableMarkdown,
    tenGodTableMarkdown,
    currentDaewunTitle,
    currentDaewunPeriod,
    currentDaewunSummary,
    nextDaewunTitle,
    year2026Summary,
    year2027Summary,
    year2028Summary,
    nextDaewunSummary,
    sinsalTableMarkdown,
    primarySinsalGuide,
    secondarySinsalMarkdown,
    outlook2026,
    outlook2027,
    outlook2028,
    yearScore2027,
    yearPoints,
    currentDaewunAdvice,
    primarySinsalName: primarySinsal.name,
    primarySinsalLocation: primarySinsal.location,
    monthly2027ListMarkdown,
    monthly2027TableMarkdown,
  };
}

const ARCHETYPE_BY_ELEMENT: Record<'목' | '화' | '토' | '금' | '수', { archetypeEn: string; heroCopy: string; keywords: string[] }> = {
  목: {
    archetypeEn: 'Verdant Wood Pioneer',
    heroCopy: '"곧게 뻗어 오르는 생명력과 새로운 길을 여는 개척의 기상"',
    keywords: ['#성장동력', '#기획력', '#추진력', '#자존심', '#개척정신'],
  },
  화: {
    archetypeEn: 'Radiant Flame Visionary',
    heroCopy: '"어둠을 밝히는 직관과 사람을 이끄는 뜨거운 열정의 기상"',
    keywords: ['#표현력', '#열정', '#리더십', '#직관력', '#명예'],
  },
  토: {
    archetypeEn: 'Golden Earth Archetype',
    heroCopy: '"기름진 땅 위에 뿌리내린 현실적 지혜와 신뢰의 기상"',
    keywords: ['#현실감각', '#지속력', '#관리능력', '#신중함', '#신뢰'],
  },
  금: {
    archetypeEn: 'Refined Metal Strategist',
    heroCopy: '"예리한 결단력과 흐트러짐 없는 원칙으로 결실을 맺는 기상"',
    keywords: ['#결단력', '#원칙주의', '#실행력', '#의리', '#정확성'],
  },
  수: {
    archetypeEn: 'Deep Water Philosopher',
    heroCopy: '"깊은 지혜와 유연한 흐름으로 어떤 환경도 품어내는 기상"',
    keywords: ['#지혜', '#유연함', '#통찰력', '#적응력', '#소통'],
  },
};

const ELEMENT_REMEDY: Record<'목' | '화' | '토' | '금' | '수', { habit: string; direction: string }> = {
  목: { habit: '아침 산책, 반려식물 돌보기, 그린 계열 포인트', direction: '동쪽(東)' },
  화: { habit: '햇볕 쬐기, 따뜻한 조명, 레드·코랄 계열 포인트', direction: '남쪽(南)' },
  토: { habit: '규칙적인 식사와 수면, 도자기 소품, 베이지·옐로 계열 포인트', direction: '집의 중심과 남서·북동쪽' },
  금: { habit: '메탈 시계나 실버 액세서리, 정리정돈과 기록 습관', direction: '서쪽(西)' },
  수: { habit: '물 자주 마시기, 호수·바다 산책, 네이비·블루 계열 포인트', direction: '북쪽(北)' },
};

export function buildDynamicVisualChartProps(
  ctx: ReportMetaContext,
  dayPillarTitle: string,
  overrideKeywords?: string[]
) {
  const arch = ARCHETYPE_BY_ELEMENT[ctx.dayMasterElement] || ARCHETYPE_BY_ELEMENT['토'];
  const essence = resolveDayMasterEssence(ctx.dayMaster);
  // 용신 다음에 희신 순서로 보완법을 고른다
  const remedyElements = (['목', '화', '토', '금', '수'] as const)
    .filter(el => [ctx.yongshin, ctx.heeshin].includes(ELEMENT_FULL_LABEL[el]))
    .sort((a, b) => Number(ctx.yongshin === ELEMENT_FULL_LABEL[b]) - Number(ctx.yongshin === ELEMENT_FULL_LABEL[a]));
  return {
    fiveElements: {
      wood: ctx.woodCount,
      fire: ctx.fireCount,
      earth: ctx.earthCount,
      metal: ctx.metalCount,
      water: ctx.waterCount,
      dominantElement: ctx.dominantElement,
      deficientElement: ctx.deficientElement,
      yongshin: ctx.yongshin,
      heeshin: ctx.heeshin,
      shingangStatus: ctx.shingangStatus,
      rsiScore: ctx.rsiScore,
    },
    dayMasterArchetype: {
      dayPillarTitle,
      archetypeEn: arch.archetypeEn,
      heroCopy: arch.heroCopy,
      keywords: overrideKeywords || arch.keywords,
      descriptionP1: `${dayPillarTitle}는 ${essence.metaphor}에 비유됩니다. 가장 큰 힘은 ${essence.coreDrive}입니다.`,
      descriptionP2: `다만 ${essence.blindSpot}이 있으니 이 부분만 의식해도 흐름이 한결 편해집니다.`,
      remedies: remedyElements.map(el => ({ elementLabel: ELEMENT_FULL_LABEL[el], text: ELEMENT_REMEDY[el].habit })),
      luckyDirection: remedyElements.map(el => ELEMENT_REMEDY[el].direction).join(' · '),
    },
  };
}

const STEM_HANJA_MAP: Record<string, string> = {
  갑: '甲', 을: '乙', 병: '丙', 정: '丁', 무: '戊', 기: '己', 경: '庚', 신: '辛', 임: '壬', 계: '癸',
};
const BRANCH_HANJA_MAP: Record<string, string> = {
  자: '子', 축: '丑', 인: '寅', 묘: '卯', 진: '辰', 사: '巳', 오: '午', 미: '未', 신: '申', 유: '酉', 술: '戌', 해: '亥',
};

function toGanjiHanja(stem: string, branch: string): string {
  return `${STEM_HANJA_MAP[stem] || ''}${BRANCH_HANJA_MAP[branch] || ''}`;
}

/**
 * 실제 만세력 대운 엔진(LifeAnalysisWarehouseBuilder) 결과를 VisualCharts 대운 차트 옵션으로 변환
 */
/** 보고 있는 사주의 대운 열 개. 용신은 리포트에 적힌 것과 같다 */
export function readDaewoonRecords(state: AppStateData, fallbackSolarDate: string): DaewoonWarehouseRecord[] {
  const saved = UserSajuStore.getProfile();
  const normalizedDate = resolveBirthDate(state, fallbackSolarDate).solarDate;
  const [yStr, mStr, dStr] = normalizedDate.split('-');
  const birthYear = parseInt(yStr, 10) || 1990;
  const birthMonth = parseInt(mStr, 10) || 2;
  const birthDay = parseInt(dStr, 10) || 25;
  const birthTime = resolveBirthTime(state);
  const gender = (state.gender || saved?.gender || 'female') as 'male' | 'female';

  return new LifeAnalysisWarehouseBuilder().buildWarehouse({
    birthYear,
    birthMonth,
    birthDay,
    birthTimeRaw: birthTime,
    gender,
    calendarType: 'solar',
    // 태어난 시간을 모르면 창고가 세운 사주가 리포트와 다를 수 있으므로, 리포트에 적힌 용신을 그대로 넘긴다
    yongshin: state.sessionState?.fact?.four_pillars ? resolveYongshinFromFact(state.sessionState.fact) : undefined,
  }).daewoonLayer.records;
}

export function buildDynamicDaewunProps(state: AppStateData): DaewunLifeCycleOptions {
  try {
    const records = readDaewoonRecords(state, '1990-02-25');
    if (records.length > 0) {
      let curIdx = records.findIndex(r => r.isCurrent);
      if (curIdx < 0) curIdx = Math.min(2, records.length - 1);

      // 현재 대운 전후 4개 구간 슬라이스
      let startIdx = Math.max(0, curIdx - 2);
      if (startIdx + 4 > records.length) {
        startIdx = Math.max(0, records.length - 4);
      }
      const slice = records.slice(startIdx, startIdx + 4);
      const curRec = records[curIdx];
      const toScore = (energy: number) => Math.max(46, Math.min(98, 66 + Math.round(energy * 0.62)));
      const curScore = toScore(curRec.energyScore);
      const ganjiHanja = toGanjiHanja(curRec.stem, curRec.branch);
      const stemEl = STEM_ELEMENT_MAP[curRec.stem] || '목';

      const levelDescMap: Record<string, string> = {
        대길: '원국의 부족한 기운을 강하게 채워주며 명예와 재물 운이 크게 열리는 황금 전환기입니다.',
        호운: '운의 흐름이 원국과 조화롭게 맞물려 추진하는 일에 안정적인 성과가 따르는 시기입니다.',
        평운: '큰 기복 없이 실력을 다지고 기반을 정비하며 다음 도약을 준비하기 좋은 10년입니다.',
        주의: '외부 변수와 변동성이 커질 수 있으므로 리스크 관리와 내실 다지기에 집중해야 하는 시기입니다.',
        위험: '무리한 확장보다 건강과 자산을 지키며 신중하게 방향을 조율해야 하는 10년입니다.',
      };

      const statusBadge = curRec.level === '대길' ? '현재 피크' : curRec.level === '호운' ? '상승 궤도' : `${curRec.level} 구간`;
      return {
        currentDaewun: `${curRec.ganji}(${ganjiHanja}) 대운`,
        ageRange: `AGE ${curRec.startAge} ~ ${curRec.endAge}`,
        score: curScore,
        statusBadge,
        description: `${describeTenGodPair(curRec.stemTenGod, curRec.branchTenGod)}. ${levelDescMap[curRec.level] || ''}`,
        nodes: slice.map(r => ({
          ageLabel: `${r.startAge}~${r.endAge}`,
          ganji: `${r.ganji}(${toGanjiHanja(r.stem, r.branch)})`,
          score: toScore(r.energyScore),
          isCurrent: r.order === curRec.order,
        })),
      };
    }
  } catch {
    // fallback below
  }

  const ctx = extractReportContext(state);
  return {
    currentDaewun: `${ctx.monthPillar} 흐름 대운`,
    ageRange: '현재 대운 구간',
    score: ctx.rsiScore,
    statusBadge: ctx.rsiScore >= 85 ? '상승 궤도' : '균형 조율',
    description: `${ctx.yongshin} 기운을 중심으로 원국의 균형을 맞추어 나가는 핵심 10년 주기입니다.`,
  };
}

const STEMS_ORDER = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
const MONTH_BRANCHES = ['인', '묘', '진', '사', '오', '미', '신', '유', '술', '해', '자', '축'];
const CLASH_PAIRS: Record<string, string> = {
  자: '오', 오: '자', 축: '미', 미: '축', 인: '신', 신: '인',
  묘: '유', 유: '묘', 진: '술', 술: '진', 사: '해', 해: '사',
};
const HARMONY_PAIRS: Record<string, string> = {
  자: '축', 축: '자', 인: '해', 해: '인', 묘: '술', 술: '묘',
  진: '유', 유: '진', 사: '신', 신: '사', 오: '미', 미: '오',
};

/** 열두 달을 행운달·마기달·평달로 나눈다. 해가 달라도 달의 아랫글자는 같아 결과가 같다 */
export function buildYearMonthKinds(state: AppStateData): YearMonthKinds | null {
  const pillars = state.sessionState?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
  if (!pillars) return null;
  const fact = state.sessionState?.fact;
  const { yongshin, gishin } = fact?.four_pillars ? resolveYongshinFromFact(fact) : resolveYongshin({ pillars });
  return classifyLuckMonths({ pillars, yongshin, gishin });
}

/**
 * 사주 원국 + 대상 연도(targetYear) 기반 12개월 월운 간지(오호둔월법) 및 동적 점수 산출
 * - 한 해 판정과 같은 기준을 쓴다: 용신 +9, 희신 +5, 이미 넘치는 오행 -5 (글자마다 하나만)
 * - 일지 육합 +8, 일지 충 -11, 그 밖의 지지 충 -6, 육합 +4
 * - 그해 판정이 좋으면 열두 달이 함께 오르고, 나쁘면 함께 내려간다
 * - 점수는 순서를 정하는 데만 쓴다. 가장 좋은 달은 행운달 안에서, 가장 조심할 달은 마기달 안에서 고른다
 */
export function buildDynamicMonthlyScores(state: AppStateData, targetYear: number): Array<MonthlyScorePoint & { periodLabel: string }> {
  const ctx = extractReportContext(state);
  // 1984년 = 갑자년 (index 0)
  const yearStemIdx = ((targetYear - 1984) % 10 + 10) % 10;
  // 오호둔월법(五虎遁月法): 갑기→병인(2), 을경→무인(4), 병신→경인(6), 정임→임인(8), 무계→갑인(0)
  const firstMonthStemIdx = ((yearStemIdx % 5) * 2 + 2) % 10;

  const pillars = state.sessionState?.fact?.four_pillars;
  const natalBranches = pillars
    ? [pillars.year.branch, pillars.month.branch, pillars.day.branch, pillars.hour?.branch || ''].filter(Boolean)
    : [];
  const dayBranch = pillars?.day?.branch || '';
  const yongshinEl = ctx.yongshin.charAt(0);
  const heeshinEl = ctx.heeshin.charAt(0);
  const elementPoints = (el: string): number =>
    el === yongshinEl ? 9 : el === heeshinEl ? 5 : ctx.dominantElement.startsWith(el) ? -5 : 0;
  const yearShift = Math.max(-8, Math.min(8, (ctx.yearPoints[targetYear] ?? 0) * 2));

  const rawPoints = MONTH_BRANCHES.map((branch, idx) => {
    const stem = STEMS_ORDER[(firstMonthStemIdx + idx) % 10];
    const stemEl = STEM_ELEMENT_MAP[stem];
    const branchEl = BRANCH_ELEMENT_MAP[branch];
    const ganjiHanja = toGanjiHanja(stem, branch);

    let branchPoints = elementPoints(branchEl);
    if (dayBranch && HARMONY_PAIRS[dayBranch] === branch) branchPoints += 8;
    if (dayBranch && CLASH_PAIRS[dayBranch] === branch) branchPoints -= 11;
    else if (natalBranches.some(b => CLASH_PAIRS[b] === branch)) branchPoints -= 6;
    else if (natalBranches.some(b => HARMONY_PAIRS[b] === branch)) branchPoints += 4;

    const raw = 73 + yearShift + elementPoints(stemEl) + branchPoints;
    return {
      month: idx + 1,
      stemBranch: ganjiHanja,
      score: Math.max(45, Math.min(97, raw)),
      raw,
      branchPoints,
    };
  });

  const kinds = buildYearMonthKinds(state)?.months.map(m => m.kind) ?? [];
  const everyMonth = rawPoints.map((_, i) => i);
  const monthsOf = (kind: MonthKind): number[] => {
    const found = everyMonth.filter(i => kinds[i] === kind);
    return found.length > 0 ? found : everyMonth;
  };
  // 합계가 같으면 그달의 바탕인 지지의 힘으로 가린다
  const compare = (a: number, b: number): number =>
    rawPoints[a].raw - rawPoints[b].raw || rawPoints[a].branchPoints - rawPoints[b].branchPoints;
  const peakIdx = monthsOf('lucky').reduce((best, i) => (compare(i, best) > 0 ? i : best));
  const dipIdx = monthsOf('magi').reduce((worst, i) => (compare(i, worst) < 0 ? i : worst));

  return rawPoints.map((p, i) => ({
    month: p.month,
    stemBranch: p.stemBranch,
    score: p.score,
    isPeak: i === peakIdx,
    isDip: i === dipIdx && i !== peakIdx,
    kind: kinds[i],
    periodLabel: getSolarPeriodLabel(targetYear, p.month),
  }));
}

// ============================================================================
// 1. 무료 사주 진단 마크다운 생성 (13개 섹션)
// ============================================================================
/** 강약에 따라 무엇부터 해야 하는지 (docs/saju-standard.md 3장: 강하면 덜고 약하면 채운다) */
function describeBalanceTask(ctx: ReportMetaContext): string {
  if (ctx.shingangStatus.includes('신강')) return '이미 강한 힘을 더 밀어붙이기보다';
  if (ctx.shingangStatus.includes('신약')) return '혼자 버티며 힘을 다 쓰기보다';
  return '한쪽으로 치우치지 않게 지금의 균형을 지키면서';
}

export function getFreeReportMarkdown(ctx: ReportMetaContext): string {
  const zeroList = [
    ctx.woodCount === 0 ? '목(木)' : '',
    ctx.fireCount === 0 ? '화(火)' : '',
    ctx.earthCount === 0 ? '토(土)' : '',
    ctx.metalCount === 0 ? '금(金)' : '',
    ctx.waterCount === 0 ? '수(水)' : '',
  ].filter(Boolean);
  const weakSummary = zeroList.length > 0
    ? `${zeroList.join('과 ')} 기운이 원국 표면에 드러나지 않아`
    : `${ctx.deficientElement} 기운이 상대적으로 부족하여`;

  return fixHanjaJosa(`# 무료 사주 진단

**${ctx.birthText}**

## 1. 한눈에 보는 나의 사주

**${ctx.yearPillar} · ${ctx.monthPillar} · ${ctx.dayPillar} · ${ctx.hourPillar}**

일간은 **${ctx.dayMaster}(${ctx.dayMasterHanja})**입니다.

이 명식은 **${ctx.dominantElement}** 기운이 가장 강하게 작용하며, 현재 일간 강약은 **${ctx.shingangStatus}** 흐름으로 나타납니다.

반면 **${weakSummary}**, 이미 잘 작동하는 강점에 비해 부족한 오행의 리듬을 의식적으로 보완해 균형을 맞추는 것이 중요합니다.

**핵심 키워드**

> ${ctx.dayMaster} 본질 · ${ctx.dominantElement} 주도 · ${ctx.shingangStatus} · ${ctx.yongshin} 보완

---

## 2. 오행으로 보는 나의 기본 구조

**목(木) ${ctx.woodCount} · 화(火) ${ctx.fireCount} · 토(土) ${ctx.earthCount} · 금(金) ${ctx.metalCount} · 수(水) ${ctx.waterCount}**

원국에서는 **${ctx.dominantElement}**이 가장 주도적인 자리를 차지하고 있고, **${ctx.deficientElement}** 기운이 가장 약하거나 비어 있는 구조입니다.

쉽게 말하면 **주도 오행(${ctx.dominantElement}) 쪽의 성향과 에너지는 강하게 발현되지만, ${ctx.deficientElement}${pickJosa(ctx.deficientElement, '이', '가')} 담당하는 균형감은 상대적으로 보완이 필요한 구조**입니다.

따라서 이 사주에서는 **${describeBalanceTask(ctx)}, 용신인 ${ctx.yongshin} 기운을 생활 속에서 채우며 균형을 잡는 것**이 중요합니다.

---

## 3. 내가 가진 가장 큰 장점

이 사주의 가장 큰 강점은 **${ctx.dayMaster}(${ctx.dayMasterHanja}) 고유의 일간 힘과 ${ctx.dominantElement}의 추진력**입니다.

${ctx.dayMaster} 일간을 중심으로 ${ctx.dominantElement} 에너지가 받쳐주기 때문에 자신의 기준과 리듬을 세워 꾸준히 결과를 만들어가는 데 강점이 있습니다.

한번 맡은 일은 쉽게 포기하지 않고 끝까지 책임지려는 성향도 강합니다.

그래서 주변에서는 **믿고 일을 맡길 수 있는 사람**으로 평가받기 쉽습니다.

---

## 4. 일과 직업

${buildBriefCareer(ctx)}

---

## 5. 돈을 다루는 방식

${buildBriefWealth(ctx)}

---

## 6. 연애와 인간관계

${buildBriefLove(ctx)}

---

## 7. 관계에서 나타나는 구조

원국 내부의 **${ctx.natalRelationsSummary}** 작용(${ctx.primaryNatalRelDesc})은 대인관계나 업무 환경에서 처음 기대했던 역할과 실제 상황 사이에 조정이 필요한 구간을 보여줍니다.

예를 들어,

> 처음에는 무난하다고 생각했던 관계나 역할이 시간이 지나면서 서로의 속도·기준 차이 때문에 조율이 필요해지는 상황

처럼 나타날 수 있습니다.

따라서 문제가 커진 뒤 한꺼번에 해결하기보다 **초기에 기준과 역할 범위를 확인하고 조율하는 방식**이 유리합니다.

---

## 8. 현재의 대운

${ctx.currentDaewunSummary}

지금까지 쌓아온 경험과 기반을 현실적으로 정리하면서 앞으로 무엇을 계속 가져갈 것인지 선택하는 10년 주기로 볼 수 있습니다.

따라서 현재의 중요한 선택에서는 단순히 "당장 편한가, 불편한가?"보다 **"이 선택이 앞으로의 10년에 어떤 기반을 남기는가?"**를 보는 것이 중요합니다.

---

## 9. 2026년 병오년

${ctx.year2026Summary}

${YEAR_OUTLOOK_TEXT[ctx.outlook2026].advice}

---

## 10. 2027년 정미년 핵심 전망

${ctx.year2027Summary}

세운의 변화가 들어올 때는 막연한 불안보다 **현재의 생활환경·재물 흐름·관계의 우선순위를 내 용신(${ctx.yongshin}) 중심으로 재편하는 기회**로 삼는 것이 정통 명리의 핵심 해법입니다.

${YEAR_OUTLOOK_TEXT[ctx.outlook2027].advice}

**정확히 몇 월에 기회가 열리고 몇 월에 방비해야 하는지는 12절기 월별 흐름과 함께 확인해야 합니다.**

---

## 11. 신살로 보는 주의점과 활용법

이 명식에서는 **${ctx.primarySinsalName}** (${ctx.primarySinsalLocation}) 신호가 주요하게 작동합니다.

신살을 막연한 길흉 사건으로 단정하기보다, 대인관계와 사회적 활동에서 내 에너지가 외부에 어떻게 비치고 증폭되는지 알려주는 센서로 활용하는 것이 정확합니다.

특히 감정이 올라온 상태에서 즉각 반응하기보다 **한 박자 정리한 뒤 명확한 기준으로 표현하는 습관**이 운의 격을 높여줍니다.

---

## 12. 이 사주에 필요한 변화

이 명식은 이미 **${ctx.dominantElement} 기반의 고유 추진력과 자기 기준**을 갖추고 있습니다.

그래서 무조건 에너지를 더 소진하기보다 아래 네 가지를 먼저 챙기는 것이 중요합니다.

- 내 몫이 아닌 불필요한 책임을 덜어내기
- 기준이 맞지 않는 소모적 관성을 정리하기
- 부족한 **${ctx.deficientElement}** 영역의 유연함을 채우기
- 중요한 결정을 혼자 떠안지 않고 문서와 시스템으로 분담하기

특히 용신인 **${ctx.yongshin}** 기운을 일상 환경과 의사결정 기준에서 의식적으로 보완할 때 운의 순환이 훨씬 매끄러워집니다.

---

## 13. 여기서부터 더 깊어집니다

입문 분석에서는 **${ctx.dayPillar} 일주** 원국의 핵심 구조와 현재 대운(${ctx.currentDaewunTitle})·세운의 큰 물줄기까지 확인했습니다.

하지만 실전 운명 설계에서는 단순히 "변화가 온다"에서 끝나지 않습니다.

**심층 분석 및 2027 신년 완결판에서 확인할 수 있는 것**

- 2027년 정미년 **열두 달의 도약월과 방비월 정밀 타이밍**
- 대운(${ctx.currentDaewunTitle})과 세운이 맞물릴 때 **재물·직업·인연 중 가장 먼저 열리는 승부처**
- 원국의 **${ctx.primaryNatalRelTitle}** 구조가 실제 인간관계·계약에서 작동하는 양상과 방비책
- 부족한 **${ctx.deficientElement}** 및 용신 **${ctx.yongshin}**을 채우는 맞춤 개운 행동 처방
- 지금 당장 유지할 자산·관계와 과감히 정리해야 할 손실 요인

### 한 문장으로 정리하면

> **${ctx.dayMaster}(${ctx.dayMasterHanja}) 일간의 고유한 강점을 지키되, ${ctx.yongshin}의 균형 감각으로 무엇을 남기고 무엇을 바꿀지 선택할 때 운명이 크게 열리는 사주입니다.**
`);
}

// ============================================================================
// 2. 유료 사주풀이 — 심층 분석 마크다운 생성 (18개 섹션)
// ============================================================================
export function getPaidReportMarkdown(ctx: ReportMetaContext): string {
  return fixHanjaJosa(`# 유료 사주풀이 — 심층 분석

### 출생정보 및 적용 기준

${ctx.birthText}

**적용 시간 기준:** 한국 표준시 및 서비스에서 정한 출생시간 보정 규칙을 적용하여 산출한 결과입니다.

---

## 1. 내 사주의 전체 구조

이 사주는 **${ctx.dayMaster}(${ctx.dayMasterHanja}) 일간**을 중심으로 **${ctx.dominantElement}**의 기운이 주도적으로 형성되어 있으며, 전체 세력은 **${ctx.shingangStatus}** 흐름을 보입니다.

### 오행 분포

- 목 ${ctx.woodCount}
- 화 ${ctx.fireCount}
- 토 ${ctx.earthCount}
- 금 ${ctx.metalCount}
- 수 ${ctx.waterCount}

원국에서 **${ctx.dominantElement}(${ctx.dominantCount}개)** 기운이 가장 두드러지고, 상대적으로 **${ctx.deficientElement}(${ctx.deficientCount}개)** 영역의 보완이 필요한 구조입니다.

따라서 현실에서는 ${ctx.dominantTenGodGroup} 영역의 강점이 뚜렷하게 발현되어, 자신이 맡은 영역에서 확실한 존재감과 추진력을 보여줄 수 있습니다.

반대로 이 주도 기운이 과열되면 **에너지를 한 방향으로만 과투입하거나 ${ctx.deficientTenGodGroup} 영역의 유연한 순환이 늦어지는 패턴**으로 이어질 수 있습니다.

이 명식의 핵심 과제는 ${describeBalanceTask(ctx)}, **용신인 ${ctx.yongshin} 기운을 통해 무엇에 집중하고 무엇을 덜어낼지 균형점을 세우는 것**입니다.

---

## 2. 오행과 십신으로 보는 기본 성향

${ctx.dayMaster}(${ctx.dayMasterHanja}) 일간 기준 원국의 주요 십신 배치는 다음과 같이 작동합니다.

${ctx.tenGodTableMarkdown}

원국에서 가장 힘이 실린 **${ctx.dominantElement}**은 **${ctx.dominantTenGodGroup}**에 해당하며, 이를 뒷받침하는 **${ctx.secondaryElement}**은 **${ctx.secondaryTenGodGroup}** 역할을 수행합니다.

> **${ctx.dayMaster} 고유의 중심축 + ${ctx.dominantTenGodGroup}의 주도력 + ${ctx.secondaryTenGodGroup}의 보조 동력이 함께 맞물려 돌아가는 구조입니다.**

순기능으로 발현되면 자기 기준을 잃지 않고 실질적인 성과를 축적하는 큰 무기가 되지만, 과부하가 걸리면 혼자 모든 결정을 감당하려 하거나 관성적인 방식을 고수하기 쉽습니다.

따라서 이 사주에서 운의 격을 가르는 핵심 역량은 **내 에너지의 경계와 우선순위를 정교하게 설계하는 능력**입니다.

---

## 3. 격국·강약·용신으로 보는 핵심

이 명식의 격국은 **${ctx.geokgukName}** 흐름으로 파악되며, 일간 세력은 **${ctx.shingangStatus} (${ctx.strengthScore}/100)** 수준입니다.

원국의 균형을 잡아주는 핵심 **용신은 ${ctx.yongshin}**, 이를 돕는 **희신은 ${ctx.heeshin}**이며, 지나치게 치우친 **${ctx.dominantElement}**의 과열을 조절하는 방향이 중요합니다.

현실 전략으로는 다음과 같이 연결됩니다.

- **핵심 용신(${ctx.yongshin}):** 의사결정 기준 정립, 효율적인 자원 배분, 막힌 흐름을 뚫어주는 실질적 출구
- **보조 희신(${ctx.heeshin}):** 장기적 지속성 확보, 심리적 여유와 협력 네트워크 보강
- **과열 주의(${ctx.dominantElement} 과다 경계):** 무리한 독주, 소모적 버팀, 검증 없는 고집이나 과부하 방지

따라서 앞으로 필요한 변화는 무조건 투입량을 늘리는 것이 아니라, **기준을 세우고(${ctx.yongshin}) → 선택지를 비교하고 → 유리한 판으로 움직이는 힘**을 키우는 것입니다.

---

## 4. 직업과 일

${buildCareerNarrative(ctx)}

---

## 5. 재물

${buildWealthNarrative(ctx)}

---

## 6. 연애·결혼

${buildLoveNarrative(ctx)}

---

## 7. 인간관계

${buildRelationshipNarrative(ctx)}

---

## 8. 가족·생활환경

${buildFamilyLivingNarrative(ctx)}

---

## 9. 건강과 생활관리

${buildHealthNarrative(ctx)}

---

## 10. 현재 대운 — ${ctx.currentDaewunTitle}

${ctx.currentDaewunSummary}

${ctx.currentDaewunAdvice}

---

## 11. 다음 대운 — ${ctx.nextDaewunTitle}

${ctx.nextDaewunSummary}

현재 대운에서 정리한 기준이 다음 10년의 흐름과 맞물릴 때, 이동·확장·새로운 수익원 및 더 넓은 사회적 무대와의 연결성이 한층 강해집니다.

---

## 12. 2026년 병오

${ctx.year2026Summary}

${YEAR_OUTLOOK_TEXT[ctx.outlook2026].advice}

---

## 13. 2027년 정미

${ctx.year2027Summary}

${YEAR_OUTLOOK_TEXT[ctx.outlook2027].advice}

---

## 14. 2027년 월별 흐름

※ 월운은 절기 기준으로 구분합니다.

${ctx.monthly2027ListMarkdown}

---

## 15. 2028년 무신

${ctx.year2028Summary}

${YEAR_OUTLOOK_TEXT[ctx.outlook2028].advice}

---

## 16. 환경 처방 — ${ctx.yongshin} 보완

${buildEnvironmentPrescription(ctx)}

---

## 17. 행동 처방

${buildActionPrescription(ctx)}

---

## 18. 어느 영역이 먼저 움직이는가

${buildClosingPriorityNarrative(ctx)}
`);
}

// ============================================================================
// 3. 상충·마·살 집중 분석 (심화) 마크다운 생성 (20개 섹션)
// ============================================================================
export function getConflictMalSalReportMarkdown(ctx: ReportMetaContext): string {
  return fixHanjaJosa(`# 상충·마·살 집중 분석

### ${ctx.birthText}

**이번 분석의 핵심 질문**

> “${ctx.troubleText}”

이 분석은 신살을 단순히 나열하지 않고, **원국의 상충·파·해 → 신살 → 현재 운 → 현재 고민 → 현실적인 대응**의 순서로 연결합니다.

---

## 1. 이번 분석에서 가장 중요한 구조

이 명식에서 주목할 핵심 축은 세 가지입니다.

**① 원국의 관계 구조**
- 핵심 축 1 : **${ctx.primaryNatalRelTitle}** (${ctx.primaryNatalRelDesc})
- 핵심 축 2 : **${ctx.secondaryNatalRelTitle}** (${ctx.secondaryNatalRelDesc})

**② 시간축에서 관계와 환경이 움직이는 구간**
- 2026년 병오 : ${ctx.year2026Summary}
- 2027년 정미 : ${ctx.year2027Summary}
- 2028년 무신 : ${ctx.year2028Summary}

**③ 신살 중 현재 고민과 직접 연결되는 신호**
- **${ctx.primarySinsalName}** (${ctx.primarySinsalLocation}) : 대인관계·평판·환경 변동에서의 핵심 체감 신호
- 원국 전체 신살 배치와 용신(**${ctx.yongshin}**) 균형도에 따른 보조 작동

따라서 중요한 것은 “신살이나 충이 있다”는 단편적 단정이 아니라, **원국 고유의 역동(${ctx.natalRelationsSummary})이 다가오는 세운에서 어떤 현실적 선택을 요구하는가**입니다.

---

## 2. 원국 관계 지도

${ctx.pillarBranchTableMarkdown}

**① ${ctx.primaryNatalRelTitle}**
${ctx.primaryNatalRelDesc}. 일상과 업무 환경에서 작은 기준 차이가 누적되지 않도록 초기 역할과 경계를 분명히 세울수록 오히려 큰 추진력으로 전환됩니다.

**② ${ctx.secondaryNatalRelTitle}**
${ctx.secondaryNatalRelDesc}. 외부의 요구와 내면의 리듬이 어긋날 때는 속도 조절과 문서화된 소통이 최선의 방패가 됩니다.

즉, **신호 감지 → 초기 조율 → 기준 명문화 → 내게 유리한 환경 선택**의 흐름을 잡는 것이 핵심입니다.

---

## 3. ${ctx.primaryNatalRelTitle} — “반복되는 마찰이 구조적 신호인가”

이 명식의 제1 관계 축인 **${ctx.primaryNatalRelTitle}** 구간에서는 다음 포인트를 점검하십시오.
- 역할과 책임의 기준이 애매한 채 관성적으로 이어지고 있지 않은가
- 상대방이나 조직의 요구가 일관되지 않아 에너지 누수가 반복되지 않는가
- 처음에는 감수할 만했지만 시간이 갈수록 피로도가 누적되고 있지 않은가
- 개인의 노력만으로 해결할 문제인지, 판과 조건 자체를 재설계할 문제인지 구분되었는가

따라서 현재 고민과 연결할 때는 **일시적 감정 충돌보다 반복되는 구조적 패턴**을 먼저 분리해 내는 것이 중요합니다.

---

## 4. ${ctx.secondaryNatalRelTitle} — “사람과 속도 차이에서 오는 피로 관리”

제2 조율 축인 **${ctx.secondaryNatalRelTitle}** 측면에서는 다음 양상을 살피십시오.
- 상대의 의도를 혼자 과도하게 추측하거나 배려하느라 내 타이밍을 놓치지 않는가
- 일 자체의 난이도보다 사람과의 조율·기다림에서 더 큰 소모가 발생하지 않는가
- 정면 갈등은 없더라도 은근히 신경 쓰이는 미해결 과제가 방치되어 있지 않은가

따라서 고민의 원인이 단순한 업무량인지, 아니면 **관계 방식·소통 구조·환경 적합성의 문제인지** 정확히 짚어내야 합니다.

---

## 5. 머무를 것인가, 판을 바꿀 것인가 — 큰 결단 전 원국 점검

이 명식의 상충과 마(魔) 신호만 보고 “무조건 지금 판을 엎고 떠나야 한다”고 단정하는 것은 위험합니다. 일·사업·재물·인연 어디에서 막힘이 왔든 아래 세 가지 기준부터 차분히 분리해 보십시오.

- **A. 특정 인물·관계에서 비롯된 마찰인가?** → 판 전체를 흔들기보다 역할의 경계와 소통 방식을 재정립하는 것이 우선입니다.
- **B. 환경·구조 자체가 내 용신(${ctx.yongshin})과 어긋나는가?** → 감정적으로 빠져나오기 전에, 다음 무대에서 반드시 확보해야 할 조건 3가지부터 문서로 정리하십시오.
- **C. 이미 체력과 일상의 평온까지 무너지고 있는가?** → 명리적 타이밍보다 몸과 마음의 회복 및 손실 차단이 최우선입니다.

---

## 6. 2026년 병오 — ${YEAR_OUTLOOK_TEXT[ctx.outlook2026].title}

${ctx.year2026Summary}
${YEAR_OUTLOOK_TEXT[ctx.outlook2026].signs.map(s => `- ${s}`).join('\n')}

${YEAR_OUTLOOK_TEXT[ctx.outlook2026].advice}

---

## 7. 2027년 정미 — ${YEAR_OUTLOOK_TEXT[ctx.outlook2027].title}

${ctx.year2027Summary}

${YEAR_OUTLOOK_TEXT[ctx.outlook2027].advice}

---

## 8. 2028년 무신 — ${YEAR_OUTLOOK_TEXT[ctx.outlook2028].title}

${ctx.year2028Summary}

${YEAR_OUTLOOK_TEXT[ctx.outlook2028].advice}

---

## 9. 관계 변화 흐름

> **원국:** ${ctx.natalRelationsSummary}
> 
> ↓
> 
> **2026 병오:** ${ctx.year2026Summary}
> 
> ↓
> 
> **2027 정미:** ${ctx.year2027Summary}
> 
> ↓
> 
> **2028 무신:** ${ctx.year2028Summary}

---

## 10. 신살 — 실제 발생 위치까지 확인

${ctx.sinsalTableMarkdown}

원국의 신살은 일방적인 길흉 단정보다 현재 상황과 대인관계의 신호를 읽는 보조 지표로 해석합니다.

---

## 11. ${ctx.primarySinsalName} — 이번 고민과 직접 연결되는 신살

**${ctx.primarySinsalName}**은 이 명식에서 **${ctx.primarySinsalLocation}**에 위치합니다.
${ctx.primarySinsalGuide.signs.map(s => `- ${s}`).join('\n')}

${ctx.primarySinsalGuide.advice}

---

## 12. 함께 살펴볼 보조 신살

${ctx.secondarySinsalMarkdown}

---

## 13. 마(魔)의 정체 — 결정적 문턱에서 판이 흔들리는 패턴

명리학에서 말하는 **마(魔)**는 외부의 막연한 저주가 아니라, 원국의 **${ctx.dominantElement}** 기운이 과열되고 **${ctx.deficientElement}** 순환이 막히며 만들어내는 **반복적인 에너지 누수 패턴**입니다.

> **작은 불편함과 경계 침범을 그때그때 정리하지 못한 채 누적시키다가, 결국 가장 중요한 승부처에서 감정적으로 판 전체를 흔들어버리는 흐름**

따라서 파마(破魔)의 핵심은 “모든 것을 한 번에 뒤엎을까?”가 아니라, **“지금 당장 손실을 일으키는 고리 1개를 먼저 끊고, ${ctx.yongshin} 기준으로 유리한 판을 선별하는 것”**입니다.

---

## 14. 4주 파마(破魔) 실행 로드맵

- **1주차 (원인 분리):** 최근 3개월간 내 기운과 재물을 가장 크게 소모시킨 요인을 ‘사람 · 일/수익 구조 · 생활 습관’ 세 가지로 나누어 적으십시오.
- **2주차 (경계 설정):** 억지로 떠안고 있던 불합리한 부탁·지출·역할 중 1가지를 정중하지만 분명하게 끊어내십시오.
- **3주차 (용신 보강):** 아래 16장의 **${ctx.yongshin}** 환경 처방과 17장의 행동 원칙을 일상 공간과 계약·결정에 적용하십시오.
- **4주차 (전환 결단):** 감정이 가라앉은 상태에서 현재 자리를 지킬 조건과 새 판으로 옮길 조건을 냉정히 비교해 다음 분기 방향을 확정하십시오.

| 점검 기준 | 현재 판 유지·정비 | 새로운 판으로 전환 |
| :--- | :--- | :--- |
| **수익·보상 구조** | 조건 조정 및 개선 가능 | 다음 무대의 수치·조건 사전 검증 |
| **핵심 관계** | 경계 설정으로 마찰 해소 가능 | 나를 돕는 귀인·협력 축 확보 |
| **기운 소모도** | 일상 리듬과 건강 유지 가능 | 장기 소모 구조에서 완전 이탈 |
| **용신(${ctx.yongshin}) 적합성** | 강점 발휘 여지 충분 | 기준과 자율성이 보장되는 환경 |

---

## 15. 마(魔)가 발동할 때 절대 피해야 할 5가지 금기

- **감정이 격해진 날에 큰 결단(계약·투자·관계 단절·거취 결정)을 즉석에서 내리지 마십시오.**
- **한 사람의 언행이나 한 번의 어긋남을 인생 전체의 불운으로 확대 해석하지 마십시오.**
- **손실을 한 번에 만회하려는 조급함으로 검증되지 않은 제안이나 무리한 차입에 손대지 마십시오.**
- **체면이나 미안함 때문에 감당할 수 없는 부탁·보증·역할을 즉답으로 떠안지 마십시오.**
- **“팔자가 원래 이래서 안 된다”며 스스로의 선택권과 주도권을 내려놓지 마십시오.**

---

## 16. 마(魔)를 차단하는 환경 처방 — ${ctx.yongshin} 결계

${buildEnvironmentPrescription(ctx)}

---

## 17. 가장 먼저 바꿔야 할 핵심 행동 원칙

${buildActionPrescription(ctx)}

---

## 18. 흔들리지 않는 5단계 파마(破魔) 의사결정 순서

> **① 막힘·불편 감지 → ② 감정과 사실 분리 → ③ 24시간 숨 고르기(즉답 금지) → ④ ${ctx.yongshin} 기준 3가지 대조 → ⑤ 손실 차단 후 유리한 선택 집행**

---

## 19. 파마(破魔) 최종 진단

원국의 **${ctx.natalRelationsSummary}** 역동과 **${ctx.primarySinsalName}** 신호 위에 2026~2028년 세운이 맞물리며, 의뢰인님은 지금 묵은 방식을 털어내고 한 단계 더 단단한 판으로 올라서는 전환기에 서 계십니다.
감정적 소모로 성급히 결론 내리기보다, 나의 주도 무기(**${ctx.dominantTenGodGroup}**)가 정당하게 빛나고 용신(**${ctx.yongshin}**)의 기준이 살아나는 환경을 차분히 선별하십시오.

---

## 20. 이번 파마(破魔) 해법의 핵심 5가지

1. **원국 제1축 (${ctx.primaryNatalRelTitle}):** 반복되는 마찰과 에너지 누수의 뿌리를 끊고 경계를 세우십시오.
2. **원국 제2축 (${ctx.secondaryNatalRelTitle}):** 관계와 속도 차이에서 오는 불필요한 감정 소모를 차단하십시오.
3. **핵심 신살 (${ctx.primarySinsalName}):** ${ctx.primarySinsalLocation} 구간의 민감도를 경계심이 아닌 예리한 분별력으로 전환하십시오.
4. **2027 정미년 승부처:** 가장 조심할 달에는 지키고, 가장 수월한 달에 꼭 필요한 일부터 움직이십시오.
5. **2028 무신년 안착:** 마(魔)를 걷어낸 자리에 검증된 자산과 귀한 인연을 단단히 굳히십시오.

### 마보살의 파마(破魔) 결론

> **의뢰인님의 팔자는 결코 막혀 있는 팔자가 아닙니다. 다만 운의 물길을 틀어막고 있던 작은 마(魔)의 매듭 하나를 이제야 정확히 보셨을 뿐입니다. 오늘 짚어드린 경계와 ${ctx.yongshin}의 기준을 손에 쥐고 걸어가시면, 막혔던 재물과 인연의 문이 스스로 열릴 것입니다.**
`);
}

// ============================================================================
// 4. 마보살 프리미엄 정밀 사주 진단 마크다운 생성 (29개 섹션)
// ============================================================================
export function getPremiumReportMarkdown(ctx: ReportMetaContext): string {
  return fixHanjaJosa(`# 마보살 프리미엄 정밀 사주 진단

## 이번 진단에서 확인하는 질문

**“${ctx.troubleText}”를 중심으로 살펴봅니다.**

---

## 1. 사주 한눈에

**${ctx.yearPillar} · ${ctx.monthPillar} · ${ctx.dayPillar} · ${ctx.hourPillar}**

- 일간: **${ctx.dayMaster}(${ctx.dayMasterHanja})**
- 오행: 목 ${ctx.woodCount} · 화 ${ctx.fireCount} · 토 ${ctx.earthCount} · 금 ${ctx.metalCount} · 수 ${ctx.waterCount}
- 전체적으로 **${ctx.dominantElement}** 기운이 주도하고 **${ctx.shingangStatus}** 세력을 이루는 명식입니다.

이 명식은 **${ctx.dominantTenGodGroup}**의 힘이 뚜렷하게 살아 있어 자기 중심과 추진력을 발휘하기 좋으나, 상대적으로 약한 **${ctx.deficientElement}(${ctx.deficientTenGodGroup})** 영역을 의식적으로 연결해 줄 때 노력이 온전한 결실과 자산으로 전환됩니다.

---

## 2. 오행 구조

### 주도하는 기운: ${ctx.dominantElement} (${ctx.dominantCount}개)
${ctx.dominantTenGodGroup} 성향으로 발현되어 삶의 중심 동력과 문제 돌파력을 형성합니다.

### 보조하는 기운: ${ctx.secondaryElement} (${ctx.secondaryCount}개)
${ctx.secondaryTenGodGroup} 영역에서 주도 기운을 뒷받침하고 현실 적응력을 높여줍니다.

### 보완할 기운: ${ctx.deficientElement} (${ctx.deficientCount}개) · 핵심 용신 ${ctx.yongshin}
${ctx.dayMaster} 일간에게 부족한 ${ctx.deficientTenGodGroup}의 순환 고리를 채워주어야 내부에 쌓인 역량이 막힘없이 표현·성과·경제적 가치로 이어집니다.

---

## 3. 십신 분석

${ctx.tenGodTableMarkdown}

원국의 십신 분포에서 **${ctx.dominantTenGodGroup}** 축과 **${ctx.secondaryTenGodGroup}** 축이 함께 작동하여, 내면의 분명한 기준과 대외적 역할 의식이 동시에 형성됩니다.

그래서 **“내 기준과 완성도를 지키면서도 현실 조직·관계의 요구를 조율해야 하는 과제”**가 주요 전환기마다 핵심 화두로 등장합니다.

---

## 4. 격국과 강약

- **격국:** ${ctx.geokgukName}
- **일간:** ${ctx.dayMaster}(${ctx.dayMasterHanja})
- **강약:** ${ctx.shingangStatus} (${ctx.strengthScore}/100)

강약 판단은 **월령(득령) · 일지 뿌리(득지) · 천간·지지 세력(득세)**을 종합해 산출되며, 이 명식의 핵심 해법은 무리한 에너지 소모가 아니라 **주도 기운(${ctx.dominantElement})을 용신인 ${ctx.yongshin} 방향의 실질적 결과와 가치로 전환하는 것**입니다.

---

## 5. 직업

${buildCareerNarrative(ctx)}

---

## 6. 재물

${buildWealthNarrative(ctx)}

---

## 7. 연애·결혼

${buildLoveNarrative(ctx)}

---

## 8. 가족·생활

${buildFamilyLivingNarrative(ctx)}

---

## 9. 건강·생활관리

${buildHealthNarrative(ctx)}

---

## 10. 원국 핵심 역동 ① — ${ctx.primaryNatalRelTitle}

${ctx.primaryNatalRelDesc}.
사회적 역할과 개인의 내면 리듬이 맞물리는 핵심 고리로, 초기 기준 설정이 명확할수록 갈등 대신 강력한 추진력과 문제 해결력으로 작동합니다.

---

## 11. 원국 핵심 역동 ② — ${ctx.secondaryNatalRelTitle}

${ctx.secondaryNatalRelDesc}.
외부의 요구와 나의 실행 속도 사이에 간극이 생길 때는 즉답을 피하고 한 박자 조율하는 여유가 필요합니다.

---

## 12. 현재 가장 중요한 질문

> **“${ctx.troubleText}”**

2026~2028년 세운의 흐름과 대운 전환기를 입체적으로 대조해 최적의 의사결정 타이밍을 짚어드립니다.

---

## 13. 현재 대운 — ${ctx.currentDaewunTitle}

**${ctx.currentDaewunPeriod}**

${ctx.currentDaewunSummary}

---

## 14. 다음 대운 전환 흐름

${ctx.nextDaewunSummary}

---

## 15. 2026년 병오

${ctx.year2026Summary}

---

## 16. 2027년 정미 — 월별 흐름

${ctx.monthly2027TableMarkdown}

---

## 17. 2028년 무신

${ctx.year2028Summary}

---

## 18. 2026~2028 핵심 흐름

- **2026:** ${YEAR_OUTLOOK_TEXT[ctx.outlook2026].title} — ${YEAR_OUTLOOK_TEXT[ctx.outlook2026].short}
- **2027:** ${YEAR_OUTLOOK_TEXT[ctx.outlook2027].title} — ${YEAR_OUTLOOK_TEXT[ctx.outlook2027].short}
- **2028:** ${YEAR_OUTLOOK_TEXT[ctx.outlook2028].title} — ${YEAR_OUTLOOK_TEXT[ctx.outlook2028].short}
- **다음 대운 전환:** ${ctx.nextDaewunSummary}

---

## 19. 신살

${ctx.sinsalTableMarkdown}

---

## 20. ${ctx.primarySinsalName} 집중 해석

**${ctx.primarySinsalName}**(${ctx.primarySinsalLocation})의 기운이 드러나는 모습은 다음과 같습니다.
${ctx.primarySinsalGuide.signs.map(s => `- ${s}`).join('\n')}

${ctx.primarySinsalGuide.advice}

---

## 21. 현재 문제의 핵심 구조

주도 오행인 **${ctx.dominantElement}**의 추진력에 비해 **${ctx.deficientElement}** 순환이 늦어지기 쉽고, 원국의 **${ctx.primaryNatalRelTitle}** 역동과 **${ctx.primarySinsalName}** 신호가 맞물려 있습니다. 핵심 처방은 혼자 더 참는 것이 아니라 **기록하고, 명확히 표현하고, ${ctx.yongshin} 기준으로 조건을 검증한 뒤 선택하는 것**입니다.

---

## 22. 머무를 것인가, 옮길 것인가

- **현재 자리를 지킬 조건:** 나의 **${ctx.dominantTenGodGroup}** 강점이 정당한 보상으로 이어지고, **${ctx.yongshin}** 기준이 통하는 환경일 때
- **새로운 판을 준비할 조건:** 권한 없이 책임만 누적되거나, 원국의 **${ctx.dominantElement}** 기운이 반복적으로 소모되기만 할 때

---

## 23. 4주 개운 실행 로드맵

- **1주차:** 나를 가장 크게 소모시키는 일·관계·습관 3가지를 적어 경계를 정합니다.
- **2주차:** 일상 공간과 일정에 **${ctx.yongshin}** 기운의 개운 루틴을 적용합니다.
- **3주차:** 중요한 결정·계약·인연의 기준을 3가지 원칙으로 문서화합니다.
- **4주차:** 한 달간의 기운 변화를 점검하고 다음 분기 핵심 승부처에 집중합니다.

---

## 24. 가장 먼저 바꿀 한 가지

${buildEnvironmentPrescription(ctx)}

---

## 25. 환경 처방

${buildEnvironmentPrescription(ctx)}

---

## 26. 행동 처방

${buildActionPrescription(ctx)}

---

## 27. 앞으로의 직업 선택 기준

1. 역할과 책임이 명확한가
2. 지시 체계가 일관적인가
3. 성과 기준이 문서화되어 있는가
4. 개인의 결과물이 평가에 반영되는가
5. 업무 경험이 다음 경력의 가치로 전환되는가
6. 책임만 주고 권한은 주지 않는 구조가 아닌가

---

## 28. 최종 진단

현재의 핵심 문제는 “버틸 힘이 부족해서”가 아니라 **너무 많이 버티면서 문제가 누적되는 구조**에 있습니다.

---

## 29. 최종 변화 방향

> **참는 사람에서 기록하는 사람으로,**
> **쌓아두는 사람에서 표현하는 사람으로,**
> **감정으로 결정하는 사람에서 조건을 확인하고 선택하는 사람으로.**
`);
}

function getSectionIcon(no: number): string {
  switch (no) {
    case 1: return 'auto_awesome';
    case 2: return 'psychology';
    case 3: return 'pie_chart';
    case 4: return 'local_fire_department';
    case 5: return 'water_drop';
    case 6: return 'help_outline';
    case 7: return 'insights';
    case 8: return 'record_voice_over';
    case 9: return 'warning';
    case 10: return 'timeline';
    case 11: return 'task_alt';
    case 12: return 'directions_walk';
    case 13: return 'verified';
    case 14: return 'monetization_on';
    case 15: return 'work';
    case 16: return 'favorite';
    case 17: return 'spa';
    case 18: return 'calendar_month';
    case 19: return 'shield';
    case 20: return 'balance';
    default: return 'auto_awesome';
  }
}

export interface ReportTocItem {
  no: number;
  title: string;
  targetId?: string;
}

/**
 * 마크다운 리포트에서 숫자 목차(1, 2, 3...) 항목 추출
 */
export function extractNarrativeTocItems(md: string): ReportTocItem[] {
  if (!md) return [];
  const items: ReportTocItem[] = [];
  let autoNo = 0;

  for (const rawLine of md.split('\n')) {
    const trimmed = rawLine.trim();
    if (!trimmed.startsWith('## ')) continue;
    const rawTitle = trimmed.substring(3).trim();
    const match = rawTitle.match(/^(\d+)\.\s*(.+)$/);
    if (match) {
      autoNo = parseInt(match[1], 10);
      items.push({ no: autoNo, title: match[2].trim(), targetId: `nsec-${autoNo}` });
    } else {
      // 첫 장보다 앞선 번호 없는 도입부는 0번(서막) — renderNarrativeReport와 같은 규칙
      autoNo = items.length === 0 ? 0 : autoNo + 1;
      items.push({ no: autoNo, title: rawTitle, targetId: `nsec-${autoNo}` });
    }
  }
  return items;
}

/**
 * 리포트 최상단 숫자 목차(TOC) 카드 렌더링
 */
export function renderReportTocBox(items: ReportTocItem[], headingLabel: string = '리포트 전체 목차'): string {
  if (!items || items.length === 0) return '';

  const listHtml = items.map(item => {
    const numStr = item.no > 0 ? String(item.no).padStart(2, '0') : '서막';
    const clickAttr = item.targetId
      ? `onclick="document.getElementById('${item.targetId}')?.scrollIntoView({behavior:'smooth',block:'start'})"`
      : '';
    return `
      <button type="button" ${clickAttr} class="report-toc-item" style="display:flex;align-items:flex-start;gap:0.55rem;padding:0.42rem 0.6rem;border-radius:8px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);text-align:left;cursor:${item.targetId ? 'pointer' : 'default'};color:#e2e8f0;font-size:0.82rem;line-height:1.4;transition:border-color 0.15s ease;" onmouseover="this.style.borderColor='rgba(242,202,80,0.45)'" onmouseout="this.style.borderColor='rgba(255,255,255,0.06)'">
        <span style="flex-shrink:0;min-width:24px;height:20px;display:inline-flex;align-items:center;justify-content:center;border-radius:5px;background:rgba(242,202,80,0.16);color:var(--primary);border:1px solid rgba(242,202,80,0.35);font-size:0.72rem;font-weight:800;font-variant-numeric:tabular-nums;">${numStr}</span>
        <span style="font-weight:600;word-break:keep-all;">${escapeHtml(item.title)}</span>
      </button>
    `;
  }).join('');

  return `
    <nav class="report-toc-box" aria-label="리포트 목차" style="background:var(--surface-container);border:1px solid rgba(242,202,80,0.28);border-radius:14px;padding:1.1rem 1.25rem;margin-bottom:1.5rem;box-shadow:0 4px 16px rgba(0,0,0,0.25);">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.75rem;padding-bottom:0.55rem;border-bottom:1px solid rgba(255,255,255,0.07);">
        <span style="font-size:0.85rem;font-weight:800;color:var(--primary);letter-spacing:0.02em;">INDEX · ${escapeHtml(headingLabel)}</span>
        <span style="font-size:0.76rem;color:var(--text-muted);font-weight:700;">총 ${items.length}개 항목</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:0.45rem 0.65rem;">
        ${listHtml}
      </div>
    </nav>
  `;
}

// ============================================================================
// 5. 마크다운 리포트를 프리미엄 UI 섹션 카드 HTML로 변환하는 파서
// ============================================================================
/** 보고서 마크다운에서 지정한 번호의 장만 순서대로 골라낸다 */
export function pickReportChapters(md: string, chapterNos: number[]): string {
  const wanted = new Set(chapterNos);
  return md
    .split(/^(?=## )/m)
    .filter(chapter => wanted.has(Number(chapter.match(/^## (\d+)\./)?.[1])))
    .join('');
}

export function renderNarrativeReport(
  md: string,
  options?: { omitFiveElementList?: boolean }
): string {
  if (!md) return '';

  const lines = md.split('\n');
  let outputHtml = '';

  let currentSectionNo = 0;
  let currentSectionTitle = '';
  let currentSectionLines: string[] = [];
  let headerHtml = '';

  const flushSection = () => {
    if (!currentSectionTitle && currentSectionLines.length === 0) return;

    if (currentSectionNo === 0 && !currentSectionTitle) {
      // 최상단 출생정보·제목 배너는 히어로 배너와 중복되므로 화면에서는 생략해 첫 장부터 깔끔하게 시작
      headerHtml = '';
    } else {
      const iconName = getSectionIcon(currentSectionNo);
      const chapterCutHtml = renderChapterMabosalCut(currentSectionNo, currentSectionTitle);
      const filteredLines = options?.omitFiveElementList
        ? stripRedundantFiveElementSection(currentSectionLines)
        : currentSectionLines;
      const tldrHtml = renderChapterTwoLineSummaryBox(
        extractChapterTwoLineSummary(currentSectionTitle, filteredLines)
      );
      outputHtml += `
        <div class="result-section-box narrative-section-card" id="nsec-${currentSectionNo}" style="margin-bottom: 1.5rem; background: var(--surface-container); border: 1px solid rgba(242, 202, 80, 0.22); border-radius: 16px; padding: 1.4rem 1.5rem; box-shadow: 0 4px 20px rgba(0,0,0,0.35); scroll-margin-top: 90px;">
          <div class="section-step-indicator" style="margin-bottom: 1rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 0.75rem;">
            <div style="display: flex; align-items: center; gap: 0.65rem;">
              <div style="width: 34px; height: 34px; border-radius: 8px; background: rgba(242, 202, 80, 0.15); display: flex; align-items: center; justify-content: center; color: var(--primary); border: 1px solid rgba(242, 202, 80, 0.35);">
                <span class="material-symbols-outlined" style="font-size: 20px;">${iconName}</span>
              </div>
              <div>
                <h3 class="section-heading" style="margin: 0; font-size: 1.2rem; font-weight: 700; color: #ffffff; font-family: var(--font-serif); letter-spacing: -0.01em;"><span style="color: var(--primary); font-weight: 800; margin-right: 0.4rem; font-variant-numeric: tabular-nums;">${currentSectionNo > 0 ? `${String(currentSectionNo).padStart(2, '0')}.` : ''}</span>${escapeHtml(currentSectionTitle)}</h3>
              </div>
            </div>
          </div>
          ${chapterCutHtml}
          ${tldrHtml}
          <div class="section-narrative-body" style="display: flex; flex-direction: column; gap: 0.55rem;">
            ${renderBlockLines(filteredLines)}
          </div>
        </div>
      `;
    }

    currentSectionLines = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('## ')) {
      flushSection();
      const rawTitle = trimmed.substring(3).trim();
      const match = rawTitle.match(/^(\d+)\.\s*(.+)$/);
      if (match) {
        currentSectionNo = parseInt(match[1], 10);
        currentSectionTitle = match[2];
      } else {
        // 번호 없는 도입부가 첫 장이면 0번(서막)으로 두어 본문 1장과 번호가 겹치지 않게 한다
        currentSectionNo = currentSectionNo === 0 && !outputHtml ? 0 : currentSectionNo + 1;
        currentSectionTitle = rawTitle;
      }
      continue;
    }

    currentSectionLines.push(rawLine);
  }

  flushSection();

  return headerHtml + outputHtml;
}

function stripRedundantFiveElementSection(lines: string[]): string[] {
  const out: string[] = [];
  let skipElList = false;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed === '### 오행 분포') {
      skipElList = true;
      continue;
    }
    if (skipElList) {
      if (!trimmed) continue;
      if (/^[-•*]\s*(목|화|토|금|수)(?:\([木火土金水]\))?\s*[:·]?\s*\d+\s*개?$/.test(trimmed)) {
        continue;
      }
      skipElList = false;
    }
    out.push(lines[i]);
  }
  return out;
}

/** 렌더링된 18장 본문 HTML을 지정된 챕터 경계(nsec-4, nsec-10, nsec-16)로 4조각 분할 */
export function splitRenderedNarrativeByChapters(
  fullHtml: string,
  splitChapterNos: number[]
): string[] {
  const parts: string[] = [];
  let cursor = 0;
  for (const chNo of splitChapterNos) {
    const marker = `<div class="result-section-box narrative-section-card" id="nsec-${chNo}"`;
    const idx = fullHtml.indexOf(marker, cursor);
    if (idx === -1) {
      parts.push('');
    } else {
      parts.push(fullHtml.slice(cursor, idx));
      cursor = idx;
    }
  }
  parts.push(fullHtml.slice(cursor));
  return parts;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function stripMarkdownSyntax(raw: string): string {
  return raw
    .replace(/^>\s*/, '')
    .replace(/^[-•*]\s*/, '')
    .replace(/^\d+\.\s*/, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/[*_`#]/g, '')
    .replace(/[“”"]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function shortenSummarySentence(text: string, maxLen = 88): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  // 첫 문장이 적당한 길이면 거기서 깔끔하게 끊는다
  const firstEnd = clean.search(/[.!?](?:\s|$)/);
  if (firstEnd >= 24 && firstEnd <= maxLen) {
    return clean.slice(0, firstEnd + 1).trim();
  }
  const sliced = clean.slice(0, maxLen).replace(/[\s,·:;]+[^\s,·:;]*$/, '').trim();
  return `${sliced || clean.slice(0, maxLen).trim()}…`;
}

function extractChapterTwoLineSummary(
  sectionTitle: string,
  lines: string[]
): { diagnosis: string; action: string } | null {
  const quotes: string[] = [];
  const paragraphs: string[] = [];
  const bullets: string[] = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (
      line.startsWith('#') ||
      line === '---' ||
      (line.startsWith('|') && line.endsWith('|')) ||
      line.startsWith('*(※') ||
      line.startsWith('(※')
    ) {
      continue;
    }

    const cleaned = stripMarkdownSyntax(line);
    if (cleaned.length < 14) continue;
    // 단순 목차/소제목성 짧은 라벨 제외
    if (/^[①②③④⑤]\s/.test(cleaned) && cleaned.length < 28) continue;

    if (line.startsWith('>')) {
      quotes.push(cleaned);
    } else if (/^([-•*]|\d+\.)\s/.test(line)) {
      bullets.push(cleaned);
    } else {
      paragraphs.push(cleaned);
    }
  }

  const allCandidates = [...paragraphs, ...quotes, ...bullets];
  const totalTextLen = allCandidates.join(' ').length;
  // 본문이 2~3줄로 짧은 장에는 바로 아래 문장과 똑같은 요약 박스를 중복 노출하지 않는다
  if (allCandidates.length < 3 || totalTextLen < 260) return null;

  // 1줄(핵심 진단): 본문 첫 문단 우선, 없으면 인용구/불릿
  const completeSentence = (s: string) => /(?:다\.|요\.|죠\.|까\?|세요\.|시오\.)$/.test(s);
  const diagRaw =
    paragraphs.find(completeSentence) ||
    paragraphs[0] ||
    quotes[0] ||
    bullets[0];
  const diagnosis = shortenSummarySentence(diagRaw, 88);

  // 2줄(행동 포인트): 인용구 > 조언/행동 키워드가 포함된 문장 > 불릿 > 마지막 문단
  const actionRegex =
    /(하십시오|보십시오|챙기|피하|줄이|지키|집중|분리|점검|조심|경계|기준|열쇠|방패|우선|전략|선택|정리|움직이|권합니다|좋습니다|중요합니다)/;

  const isDistinct = (cand: string) => {
    const normA = cand.slice(0, 22);
    const normB = diagRaw.slice(0, 22);
    return normA !== normB && cand !== diagRaw;
  };

  const actionPool = [
    ...quotes,
    ...paragraphs.filter(p => actionRegex.test(p)),
    ...bullets.filter(b => actionRegex.test(b)),
    ...bullets,
    ...paragraphs.slice(1).reverse(),
  ];

  const actRaw = actionPool.find(isDistinct);
  const action = actRaw
    ? shortenSummarySentence(actRaw, 88)
    : `${sectionTitle}의 핵심 흐름을 기준으로 무리한 확장보다 내 편이 되는 선택부터 챙겨 보십시오.`;

  return { diagnosis, action };
}

function renderChapterTwoLineSummaryBox(
  summary: { diagnosis: string; action: string } | null
): string {
  if (!summary) return '';
  return `
    <div class="msb-chapter-tldr-box">
      <div class="msb-tldr-head">✦ 마보살 2줄 핵심 요약</div>
      <div class="msb-tldr-row">
        <span class="msb-tldr-tag is-diag">핵심 진단</span>
        <p>${escapeHtml(summary.diagnosis)}</p>
      </div>
      <div class="msb-tldr-row">
        <span class="msb-tldr-tag is-act">행동 포인트</span>
        <p>${escapeHtml(summary.action)}</p>
      </div>
    </div>
  `;
}

function formatInline(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong class="msb-prose-strong">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em class="msb-prose-em">$1</em>');
}

function renderFiveElementCompactGrid(items: Array<{ el: string; count: number }>): string {
  const META: Record<string, { hanja: string; color: string; bg: string }> = {
    목: { hanja: '木', color: '#34d399', bg: 'rgba(52, 211, 153, 0.14)' },
    화: { hanja: '火', color: '#f87171', bg: 'rgba(248, 113, 113, 0.14)' },
    토: { hanja: '土', color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.14)' },
    금: { hanja: '金', color: '#e2e8f0', bg: 'rgba(226, 232, 240, 0.14)' },
    수: { hanja: '水', color: '#60a5fa', bg: 'rgba(96, 165, 250, 0.14)' },
  };
  const maxCount = Math.max(1, ...items.map(i => i.count));
  return `
    <div class="msb-five-el-grid">
      ${items
        .map(it => {
          const m = META[it.el] || META['토'];
          const pct = Math.round((it.count / maxCount) * 100);
          const isZero = it.count === 0;
          return `
            <div class="msb-five-el-cell ${isZero ? 'is-zero' : ''}" style="--el-color:${m.color}; --el-bg:${m.bg};">
              <span class="msb-five-el-hanja">${m.hanja}</span>
              <span class="msb-five-el-name">${it.el}</span>
              <strong class="msb-five-el-num">${it.count}<span>개</span></strong>
              <div class="msb-five-el-bar"><div style="width:${Math.max(isZero ? 0 : 18, pct)}%;"></div></div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderBlockLines(lines: string[]): string {
  let html = '';
  let listBuffer: string[] = [];
  let inOrderedList = false;
  let inTable = false;
  let inQuote = false;
  let quoteBuffer: string[] = [];
  let tableBuffer: string[] = [];

  const flushList = () => {
    if (listBuffer.length === 0) return;
    // 오행 5개 요약 리스트(- 목 2, - 화 2 ...)는 세로 5층 카드 대신 세련된 가로 5열 미니 대시보드로 변환
    if (listBuffer.length === 5) {
      const parsed = listBuffer.map(rawItem => {
        const clean = rawItem.replace(/\*\*/g, '').trim();
        const m = clean.match(/^(목|화|토|금|수)(?:\([木火土金水]\))?\s*[:·]?\s*(\d+)\s*개?$/);
        return m ? { el: m[1], count: Number(m[2]) } : null;
      });
      if (parsed.every(Boolean)) {
        html += renderFiveElementCompactGrid(parsed as Array<{ el: string; count: number }>);
        listBuffer = [];
        return;
      }
    }
    html += `<ul class="msb-prose-list">${listBuffer.map(item => `<li>${formatInline(item)}</li>`).join('')}</ul>`;
    listBuffer = [];
  };

  const flushTable = () => {
    if (!inTable || tableBuffer.length === 0) return;
    html += renderTableBlock(tableBuffer);
    tableBuffer = [];
    inTable = false;
  };

  const flushQuote = () => {
    if (!inQuote || quoteBuffer.length === 0) return;
    html += `
      <blockquote class="msb-prose-quote">
        <span class="msb-quote-eyebrow">마보살 핵심 판독</span>
        ${quoteBuffer.map(q => `<p>${formatInline(q)}</p>`).join('')}
      </blockquote>
    `;
    quoteBuffer = [];
    inQuote = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      flushList();
      if (inOrderedList) { html += '</ol>'; inOrderedList = false; }
      flushQuote();
      flushTable();
      continue;
    }

    // 헤더 레벨 1 (#)
    if (line.startsWith('# ')) {
      flushList(); flushQuote(); flushTable();
      const title = line.replace(/^#\s*/, '');
      html += `<h2 class="msb-prose-h1">${formatInline(title)}</h2>`;
      continue;
    }

    // 헤더 레벨 3 (###)
    if (line.startsWith('### ')) {
      flushList(); flushQuote(); flushTable();
      if (inOrderedList) { html += '</ol>'; inOrderedList = false; }
      const sub = line.replace(/^###\s*/, '');
      html += `<h4 class="msb-prose-sub">${formatInline(sub)}</h4>`;
      continue;
    }

    // 구분선 (---)
    if (line === '---') {
      flushList(); flushQuote(); flushTable();
      html += `<hr class="msb-prose-hr" />`;
      continue;
    }

    // 인용구 (>)
    if (line.startsWith('>')) {
      flushList();
      if (inOrderedList) { html += '</ol>'; inOrderedList = false; }
      flushTable();
      inQuote = true;
      const qText = line.replace(/^>\s*/, '');
      quoteBuffer.push(qText);
      continue;
    } else {
      flushQuote();
    }

    // 표 (|)
    if (line.startsWith('|') && line.endsWith('|')) {
      flushList();
      if (inOrderedList) { html += '</ol>'; inOrderedList = false; }
      inTable = true;
      tableBuffer.push(line);
      continue;
    } else {
      flushTable();
    }

    // 불릿 리스트 (- 또는 • 또는 *)
    if (line.startsWith('- ') || line.startsWith('• ') || line.startsWith('* ')) {
      if (inOrderedList) { html += '</ol>'; inOrderedList = false; }
      const item = line.replace(/^[-•*]\s*/, '');
      listBuffer.push(item);
      continue;
    }

    // 번호 리스트 (1. 2. 3.)
    const numMatch = line.match(/^(\d+)\.\s*(.+)$/);
    if (numMatch) {
      flushList();
      if (!inOrderedList) {
        html += '<ol class="msb-prose-olist">';
        inOrderedList = true;
      }
      html += `<li>${formatInline(numMatch[2])}</li>`;
      continue;
    }

    flushList();
    if (inOrderedList) { html += '</ol>'; inOrderedList = false; }

    // 일반 문단 (신규 모던 산세리프 통일)
    html += `<p class="msb-prose-p">${formatInline(line)}</p>`;
  }

  flushList();
  if (inOrderedList) html += '</ol>';
  flushQuote();
  flushTable();

  return html;
}

function renderTableBlock(lines: string[]): string {
  if (lines.length < 2) return '';

  const parseRow = (rowStr: string) => {
    return rowStr
      .split('|')
      .slice(1, -1)
      .map(c => c.trim());
  };

  const headerCells = parseRow(lines[0]);
  const bodyRows: string[][] = [];

  for (let i = 2; i < lines.length; i++) {
    bodyRows.push(parseRow(lines[i]));
  }

  return `
    <div style="overflow-x: auto; margin: 1rem 0; background: rgba(0, 0, 0, 0.25); border: 1px solid var(--border-subtle); border-radius: 6px;">
      <table style="width: 100%; border-collapse: collapse; font-size: 0.88rem; text-align: left;">
        <thead>
          <tr style="background: rgba(212, 175, 55, 0.1); border-bottom: 1px solid var(--border-subtle); color: var(--text-gold);">
            ${headerCells.map(h => `<th style="padding: 0.65rem 0.85rem; font-weight: 600; white-space: nowrap;">${formatInline(h)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${bodyRows.map(r => `
            <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.04);">
              ${r.map(c => `<td style="padding: 0.6rem 0.85rem; color: var(--text-secondary); line-height: 1.5;">${formatInline(c)}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// ============================================================================
// 6. 소장용 TXT 텍스트 파일 생성기 (정돈된 목차 및 제 01 장 ~ 제 13 장/18 장 체계)
// ============================================================================
export function generateDownloadableReportText(state: AppStateData): string {
  const savedProfile = UserSajuStore.getProfile();
  const userName = state.userName || savedProfile?.userName || '의뢰인';
  const currentGender = state.gender || savedProfile?.gender || 'female';
  const genderTag = currentGender === 'female' ? '곤명(坤命 · 陰)' : '건명(乾命 · 陽)';
  const birth = resolveBirthDate(state, '1995-04-12');
  const birthTimeStr = formatBirthTime(resolveBirthTime(state));
  const birthSummary = `${birth.birthDate} ${birthTimeStr} (${birth.calendarLabel})`;

  const session = state.sessionState;
  const pillars = session?.fact?.four_pillars || state.productOutputSet?.common?.pillars || {
    year: { stem: '무', branch: '인' },
    month: { stem: '병', branch: '진' },
    day: { stem: '기', branch: '축' },
    hour: { stem: '기', branch: '사' },
  };

  const activeTier = state.activeTierTab;
  const isPaid = state.isPaidUser || activeTier === 'PAID' || activeTier === 'PREMIUM' || (activeTier as string) === 'CONFLICT' || activeTier === 'CONFLICT_MALSAL';
  const reportCtx = extractReportContext(state);

  let rawMarkdown = '';
  let reportTypeName = '마보살 무료 핵심 진단서';

  if (activeTier === 'YEAR_2027') {
    rawMarkdown = getYear2027FullReportMarkdown(state);
    reportTypeName = '마보살 2027 정미년(丁未年) 신년운 이야기';
  } else if (activeTier === 'PREMIUM') {
    rawMarkdown = getPremiumReportMarkdown(reportCtx);
    reportTypeName = '마보살 프리미엄 정밀 사주 리포트 (VIP 29장 완결본)';
  } else if ((activeTier as string) === 'CONFLICT' || activeTier === 'CONFLICT_MALSAL') {
    rawMarkdown = getConflictMalSalReportMarkdown(reportCtx);
    reportTypeName = '마보살 상충·마·살 특화 분석서 (20장 완결본)';
  } else if (isPaid) {
    rawMarkdown = [getLifeStoryMarkdown(state), getPaidReportMarkdown(reportCtx)].filter(Boolean).join('\n\n');
    reportTypeName = '마보살 평생 총운 (자세한 풀이 18장 포함)';
  } else {
    rawMarkdown = getFreeReportMarkdown(reportCtx);
    reportTypeName = '마보살 무료 핵심 사주 진단서 (13장)';
  }

  // 마크다운 줄 파싱 및 장절 구조 정돈
  const lines = rawMarkdown.split('\n');
  const tocEntries: string[] = [];
  const chapters: { no: number; title: string; contentLines: string[] }[] = [];

  let curNo = 0;
  let curTitle = '';
  let curLines: string[] = [];

  const flushCurChapter = () => {
    if (curNo > 0 && curTitle) {
      chapters.push({
        no: curNo,
        title: curTitle,
        contentLines: [...curLines],
      });
    }
    curLines = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('## ')) {
      flushCurChapter();
      const rawTitle = trimmed.substring(3).trim();
      const match = rawTitle.match(/^(\d+)\.\s*(.+)$/);
      if (match) {
        curNo = parseInt(match[1], 10);
        curTitle = match[2];
      } else {
        curNo++;
        curTitle = rawTitle;
      }
      const padNo = curNo < 10 ? `0${curNo}` : `${curNo}`;
      tocEntries.push(`  [제 ${padNo} 장] ${curTitle}`);
      continue;
    }
    // 마크다운 장식 정리
    const cleanLine = line
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/^>\s*/, '  ※ ')
      .replace(/^###\s*/, '▶ ')
      .replace(/^-\s*/, '  • ');
    curLines.push(cleanLine);
  }
  flushCurChapter();

  // 최종 TXT 서식 조립
  const separator = '='.repeat(68);
  const subSeparator = '-'.repeat(68);

  let doc = '';
  doc += `${separator}\n`;
  doc += `              마보살 정통 사주 감명서 (평생 소장본)\n`;
  doc += `       천명(天命)을 읽고 삶의 주도권을 잡는 심층 명리 해설서\n`;
  doc += `${separator}\n\n`;

  doc += `[ 1. 의뢰인 명식 개요 ]\n`;
  doc += `• 이름 / 명식 : ${userName} (${genderTag})\n`;
  doc += `• 생년월일시  : ${birthSummary}\n`;
  doc += `• 사주원국    : ${pillars.hour ? `${pillars.hour.stem}${pillars.hour.branch}시` : '시주 미상'} ${pillars.day.stem}${pillars.day.branch}일 ${pillars.month.stem}${pillars.month.branch}월 ${pillars.year.stem}${pillars.year.branch}년\n`;
  doc += `• 오행 구성   : 목(木) ${reportCtx.woodCount} · 화(火) ${reportCtx.fireCount} · 토(土) ${reportCtx.earthCount} · 금(金) ${reportCtx.metalCount} · 수(水) ${reportCtx.waterCount}\n`;
  doc += `• 감정 등급   : ${reportTypeName}\n\n`;

  doc += `${subSeparator}\n`;
  doc += `[ 2. 전체 감명 목차 (Table of Contents) ]\n`;
  doc += `${subSeparator}\n`;
  doc += tocEntries.join('\n') + '\n\n';

  doc += `${separator}\n`;
  doc += `[ 3. 심층 감정 본문 ]\n`;
  doc += `${separator}\n\n`;

  for (const chap of chapters) {
    const padNo = chap.no < 10 ? `0${chap.no}` : `${chap.no}`;
    doc += `====================================================================\n`;
    doc += ` [제 ${padNo} 장] ${chap.title}\n`;
    doc += `====================================================================\n\n`;
    doc += chap.contentLines.join('\n').trim() + '\n\n\n';
  }

  doc += `${separator}\n`;
  doc += `                      마보살 감정 총평 및 결어\n`;
  doc += `${separator}\n`;
  doc += `운(運)은 정해진 굴레가 아니라 파도와 같은 흐름입니다.\n`;
  doc += `자신의 타고난 기운의 강약을 알고 때를 기다릴 줄 아는 사람에게,\n`;
  doc += `사주는 가장 강력한 인생의 전략 지도이자 지혜의 나침반이 됩니다.\n\n`;
  doc += `발행: 마보살 정통 명리 연구소 (天命院 동양 미래학 엔진)\n`;
  doc += `${separator}\n`;

  return doc;
}


