/**
 * 2027 정미년(丁未年) 신년운세 완결판 (29,900원) 전용 8막 스토리텔링 & 12개월 정밀 명리 엔진
 *
 * - 일간(10천간) × 일지/원국(12지지) × 용신 × 대운 × 2027 정미(丁未) 상호작용 100% 동적 산출
 * - 8막 마보살 단독 출연 (바이트 단위 중복 이미지 0%, 정중하고 위엄 있는 도사 경어체 통일)
 * - [① 명리 근거 박스 → ② 현실·심리 심층 풀이 → ③ 실전 행동 처방] 3단 구조 (즉시 렌더링 약 2만 자 이상)
 * - 1월(壬寅월)~12월(癸丑월) 전월(全月) 재물·직장·인연·길일/주의일 완비
 * - 상단 고정 탭 · 5대 신년 능력치 점수 바 · 터치형 봉인 해제 비책 4종 · 호신 개운패 카드
 */

import { renderSavedDeepReading } from '../components/PaidReportEnhancementSuite.js';
import { resolveBirthDate } from '../modules/birth-date/index.js';
import { formatBirthTime } from '../modules/birth-time/index.js';
import { AppStateData } from '../state/app-state.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { AuthService } from '../state/auth-service.js';
import { TenGodsEngine } from '../../modules/saju-core/ten-gods.js';
import type { MonthKind } from '../../modules/luck/month-kind-engine.js';
import { WONJIN_PAIRS } from '../../modules/relationship/branch-harm-destruction.js';
import { fixHanjaJosa, pickJosa } from '../modules/text/josa.js';
import { formatLuckMonth, getYearlyDayPicks, type DayPick } from '../../modules/daily-fortune/auspicious-day-engine.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem, TenGod } from '../../core/types.js';
import {
  buildDynamicDaewunProps,
  buildDynamicMonthlyScores,
  buildYearMonthKinds,
  extractReportContext,
  YEAR_OUTLOOK_TEXT,
  type ReportMetaContext,
} from '../components/tier-templates.js';
import { buildYearGuide } from '../modules/year-2027/year-guide.js';
import { buildTwelveMonthsStory, renderMonthStoryCard, renderTwelveMonthsSection } from '../modules/story-packs/months-view.js';
import type { MonthTouch } from '../../modules/story-engine/index.js';
import type { MonthlyScorePoint } from '../components/VisualCharts.js';
import { renderSelfIntro } from '../modules/month-flow/self-intro.js';
import { citeMonthKind, explainMonthKind, formatKindCounts } from '../modules/month-flow/index.js';
import { renderYearFlowChart, renderGoldProgressRing } from '../components/VisualCharts.js';
import { renderMiniSajuPillarsCard, renderAffiliatePromoBanner } from '../components/common-components.js';
import { resolvePrimaryYongshinEl } from '../components/PaidReportEnhancementSuite.js';
import { renderPdfReportCover } from '../components/PdfPrintCover.js';
import { createDestinySnapshot, getDestinySnapshot } from '../modules/report-snapshot/report-snapshot-store.js';

const STEM_HANJA: Record<string, string> = {
  갑: '甲', 을: '乙', 병: '丙', 정: '丁', 무: '戊',
  기: '己', 경: '庚', 신: '辛', 임: '壬', 계: '癸',
};

const BRANCH_HANJA: Record<string, string> = {
  자: '子', 축: '丑', 인: '寅', 묘: '卯', 진: '辰', 사: '巳',
  오: '午', 미: '未', 신: '申', 유: '酉', 술: '戌', 해: '亥',
};

const STEM_EL: Record<string, FiveElement> = {
  갑: '목', 을: '목', 병: '화', 정: '화', 무: '토',
  기: '토', 경: '금', 신: '금', 임: '수', 계: '수',
};

const BRANCH_EL: Record<string, FiveElement> = {
  인: '목', 묘: '목', 사: '화', 오: '화',
  진: '토', 술: '토', 축: '토', 미: '토',
  신: '금', 유: '금', 해: '수', 자: '수',
};

const SOLAR_TERMS_12 = [
  '입춘(立春) 절기 · 초봄의 개시',
  '경칩(驚蟄) 절기 · 생동의 확산',
  '청명(淸明) 절기 · 기반의 정돈',
  '입하(立夏) 절기 · 열기의 점화',
  '망종(芒種) 절기 · 정점의 분주함',
  '소서(小暑) 절기 · 정미 본기 결집',
  '입추(立秋) 절기 · 결실의 전환',
  '백로(白露) 절기 · 수확과 정밀함',
  '한로(寒露) 절기 · 비축과 재편',
  '입동(立冬) 절기 · 지혜의 응축',
  '대설(大雪) 절기 · 내실과 전략',
  '소한(小寒) 절기 · 해넘이 갈무리',
];

const MONTH_KOR_STEMS = ['임', '계', '갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
const MONTH_KOR_BRANCHES = ['인', '묘', '진', '사', '오', '미', '신', '유', '술', '해', '자', '축'];

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface NatalBranch2027Interaction {
  badge: string;
  headline: string;
  mechanism: string;
  cautionPoint: string;
  remedyAction: string;
}

function analyzeMiEarthInteraction(natalBranches: string[], dayBranch: string, yongshin: string): NatalBranch2027Interaction {
  // 정통 명리 원칙: 일지(배우자궁·자아 기반) 직접 작용을 최우선 판독한 뒤 년·월·시지 작용을 판독
  const hasChuk = dayBranch === '축' || (!['오', '해', '묘', '자', '술'].includes(dayBranch) && natalBranches.includes('축'));
  const hasO = dayBranch === '오' || (!['축', '해', '묘', '자', '술'].includes(dayBranch) && natalBranches.includes('오'));
  const hasHaeMyo =
    dayBranch === '해' ||
    dayBranch === '묘' ||
    (!['축', '오', '자', '술'].includes(dayBranch) && (natalBranches.includes('해') || natalBranches.includes('묘')));
  const hasJa = dayBranch === '자' || (!['축', '오', '해', '묘', '술'].includes(dayBranch) && natalBranches.includes('자'));
  const hasSul = dayBranch === '술' || (!['축', '오', '해', '묘', '자'].includes(dayBranch) && natalBranches.includes('술'));

  if (hasChuk) {
    const isDay = dayBranch === '축';
    return {
      badge: isDay ? '일지 축미충(丑未沖) · 핵심 전환점' : '원국 축미충(丑未沖) · 판의 재편',
      headline: isDay
        ? '내 자리(丑)와 정미년 미토(未)가 정면으로 부딪혀 생활 기반이 흔들리기 쉬움'
        : '원국의 축토(丑)와 미토(未)가 부딪혀 주변 환경이 바뀌기 쉬움',
      mechanism:
        '축미충(丑未沖)은 차가운 흙(丑)과 뜨거운 흙(未)이 부딪히는 관계입니다. 미뤄 둔 이사, 이직, 역할 정리 같은 일이 한꺼번에 올라오기 쉽습니다.',
      cautionPoint:
        '변화 에너지가 강한 달(특히 정미월·계축월)에 감정적으로 판을 엎으면 불필요한 마찰 비용이 생깁니다.',
      remedyAction:
        `한꺼번에 바꾸지 말고 집 정리, 계약 확인, 맡은 일 나누기처럼 순서를 정해 하나씩 먼저 손대십시오. 균형을 잡는 기운은 ${yongshin}입니다.`,
    };
  }
  if (hasO) {
    return {
      badge: '오미합(午未合) · 귀인 결속과 화토 융합',
      headline: '원국의 오화(午)와 정미년 미토(未)가 손을 잡아 함께할 사람이 생기기 쉬움',
      mechanism:
        '오미합(午未合)은 서로 끌어당기는 관계입니다. 혼자 하던 일에 함께할 사람이나 맞는 자리가 나타나기 쉽습니다.',
      cautionPoint:
        '화·토 열기가 지나치게 응집되면 정에 이끌려 거절하지 못하거나 과열·번아웃이 올 수 있습니다.',
      remedyAction:
        `가까워질수록 돈과 역할은 글로 적어 두십시오. 균형을 잡는 기운은 ${yongshin}입니다.`,
    };
  }
  if (hasHaeMyo) {
    const hasBoth = natalBranches.includes('해') && natalBranches.includes('묘');
    return {
      badge: hasBoth ? '해묘미(亥卯未) 목국 삼합 완성' : '해묘미(亥卯未) 반합 · 성장 동맹',
      headline: hasBoth
        ? '원국의 해·묘가 미토(未)를 만나 나무 기운으로 뭉침(해묘미 삼합)'
        : '원국 지지와 미토(未)가 만나 나무 기운이 자라기 쉬움(반합)',
      mechanism:
        '미토(未)는 나무 기운을 담는 창고라서 해수·묘목과 만나면 함께 자라려는 힘이 생깁니다. 여럿이 하는 일이나 오래 준비한 계획이 커지기 쉽습니다.',
      cautionPoint:
        '판이 커지는 속도에 비해 세부 현금 흐름 점검이 늦어지면 외화내빈이 될 수 있습니다.',
      remedyAction:
        `여럿이 할 때는 언제 얼마를 나눌지 먼저 정하고, 중간에 자주 확인하십시오. 균형을 잡는 기운은 ${yongshin}입니다.`,
    };
  }
  if (hasJa) {
    return {
      badge: '자미원진·천(子未怨嗔) · 디테일과 심리 관리',
      headline: '원국의 자수(子)와 정미년 미토(未)가 불편하게 만나 예민해지기 쉬움',
      mechanism:
        '자미(子未)는 서로 편하지 않은 관계입니다. 작은 말에도 신경이 쓰이기 쉽지만, 꼼꼼히 살피는 일에서는 그 예민함이 도움이 됩니다.',
      cautionPoint:
        '가까운 사람에게 서운함이 쌓이거나 확인되지 않은 추측으로 대인 피로도가 높아질 수 있습니다.',
      remedyAction:
        `예민한 직관은 업무와 계약 검증에 쏟고, 인간관계에서는 즉각적이고 담백한 소통과 ${yongshin} 휴식 루틴으로 마음의 여유를 확보하십시오.`,
    };
  }
  if (hasSul) {
    return {
      badge: '술미형·파(戌未刑破) · 전문성 제련과 구조조정',
      headline: '원국의 술토(戌)와 정미년 미토(未)가 마른 흙끼리 부딪혀 정리할 일이 생기기 쉬움',
      mechanism:
        '마른 흙(戌·未) 둘이 만나 서로 깎아 내는 관계입니다. 오래된 방식이나 애매한 관계를 정리할 일이 생기기 쉽습니다.',
      cautionPoint:
        '자존심 대결이나 완벽주의 강박으로 스스로와 주변을 몰아세우면 소화기·수면 피로가 올 수 있습니다.',
      remedyAction:
        `무엇을 남기고 무엇을 뺄지 먼저 적은 뒤 하나씩 정리하십시오. 균형을 잡는 기운은 ${yongshin}입니다.`,
    };
  }
  return {
    badge: '정미(丁未) 화·조토 평온 유입 · 순항 조율',
    headline: '원국 지지와 크게 부딪히거나 묶이는 곳이 없음',
    mechanism:
      '정미년의 미토(未)가 원국의 지지를 직접 건드리지 않습니다. 갑작스러운 환경 변화보다 하던 일이 이어지기 쉽습니다.',
    cautionPoint:
      '큰 외부 충격이 없는 대신 안주하거나 결단을 미루면 할 일이 계속 미뤄질 수 있습니다.',
    remedyAction:
      `변화가 적은 만큼 스스로 날짜를 정해 두어야 일이 미뤄지지 않습니다. 균형을 잡는 기운은 ${yongshin}입니다.`,
  };
}

export interface Year2027MonthDetail {
  month: number;
  stemKor: string;
  branchKor: string;
  ganjiHanja: string;
  solarTerm: string;
  score: number;
  isPeak?: boolean;
  isDip?: boolean;
  /** 행운달·마기달·평달 (month-kind-engine) */
  kind?: MonthKind;
  /** 왜 행운달·마기달인지: 손님이 읽는 문장과 근거 칸에 적는 용어 */
  kindWhy?: string;
  kindEvidence?: string;
  stemTenGod: TenGod;
  branchTenGod: TenGod;
  roleBadge: string;
  roleTone: 'gold' | 'green' | 'blue' | 'amber';
  natalNote: string;
  /** 원국을 건드리는 방식 (self-* 는 일지를 직접 건드림) */
  natalTouch: MonthTouch;
  wealthNote: string;
  careerNote: string;
  loveNote: string;
  /** 이 달의 실제 양력 기간. 예: '양력 2월 4일 ~ 3월 5일' */
  periodLabel: string;
  luckyDays: DayPick[];
  cautionDays: DayPick[];
  oneLineAction: string;
}

const CLASH_MAP: Record<string, string> = {
  자: '오', 오: '자', 축: '미', 미: '축', 인: '신', 신: '인',
  묘: '유', 유: '묘', 진: '술', 술: '진', 사: '해', 해: '사',
};
const HARMONY_MAP: Record<string, string> = {
  자: '축', 축: '자', 인: '해', 해: '인', 묘: '술', 술: '묘',
  진: '유', 유: '진', 사: '신', 신: '사', 오: '미', 미: '오',
};

const TENGOD_MONTH_WEALTH: Record<TenGod, string> = {
  비견: '주체적 지출 통제가 필요한 달입니다. 공동 구매·동업성 지출보다 내 명의의 핵심 저축 비중을 높이십시오.',
  겁재: '예상치 못한 경조사·모임·충동 비용이 나갈 수 있으니 월초에 비상금을 제외한 여유 현금을 먼저 잠가 두십시오.',
  식신: '성실히 일한 대가와 부가 수익이 자연스럽게 유입됩니다. 실무 생산성을 높일 도구에 투자하면 수익으로 돌아옵니다.',
  상관: '새로운 수익 아이디어나 단기 성과급 기회가 보입니다. 다만 계약서 세부 조항과 환불·위약 조건을 꼼꼼히 살피십시오.',
  편재: '현금 회전과 거래 규모가 커지는 달입니다. 들어온 돈은 쓸 곳을 먼저 정하고, 남는 몫은 따로 떼어 두십시오.',
  정재: '고정 수입과 알짜 현금 흐름이 가장 안정적으로 쌓입니다. 새는 구독료·고정비를 정리하면 체감 흑자가 커집니다.',
  편관: '세금·공과금·의무 지출 등 빠져나갈 몫을 먼저 제해 두어야 마음이 편합니다. 무리한 신용·레버리지는 금물입니다.',
  정관: '공식 계약, 연봉·단가 재협상, 기관 거래를 통해 품격 있고 안정적인 재물 파이프라인이 다져집니다.',
  편인: '정보력과 틈새 분석이 돈을 지켜줍니다. 남들이 다 아는 유행성 투자처는 피하고 검증된 데이터만 믿으십시오.',
  정인: '문서·권리·보증금·장기 자산과 관련된 길운이 작동합니다. 중요한 자산 계약이나 금융 조건 재조정에 유리합니다.',
};

const TENGOD_MONTH_CAREER: Record<TenGod, string> = {
  비견: '내 전문 영역과 담당 범위를 또렷하게 선 긋고 독자적인 주도권을 확보할 때 업무 효율이 극대화됩니다.',
  겁재: '경쟁 구도가 치열해지나 정면 대립보다 전략적 협업 제안을 먼저 건네면 주도권과 명분을 동시에 쥡니다.',
  식신: '기획안 발표, 신제품·콘텐츠 출시, 실무 결과물 도출에서 막힘없는 몰입도와 호평이 이어집니다.',
  상관: '기존의 비효율을 개선하는 과감한 제안이 빛을 발합니다. 단, 상급자·고객의 체면을 세워주는 화법을 곁들이십시오.',
  편재: '외부 미팅, 신규 거래처 발굴, 현장 네트워킹에서 뜻밖의 큰 비즈니스 연결고리가 만들어집니다.',
  정재: '마감 준수, 데이터 정합성, 손익 관리 등 기본기를 빈틈없이 증명해 조직 내 두터운 신임을 얻습니다.',
  편관: '난도 높은 중책이나 긴급 과제가 주어질 수 있으나, 이를 완수한 직후 직위와 발언권이 한 단계 격상됩니다.',
  정관: '승진 평가, 공식 면접, 대외 인증, 정식 협약 체결 등 명예와 직함이 반듯하게 빛나는 시기입니다.',
  편인: '자격 공부, 심층 리서치, AI·전문 툴 도입 등 나만의 지적 무기를 벼리기에 더없이 훌륭한 달입니다.',
  정인: '윗사람이나 유력 멘토의 후원과 결재 승인이 순조롭게 떨어집니다. 조언을 구하면 막힌 문이 열립니다.',
};

const TENGOD_MONTH_LOVE: Record<TenGod, string> = {
  비견: '친구처럼 편안하고 대등한 소통이 길합니다. 내 방식을 강요하기보다 서로의 독립된 취향을 존중하십시오.',
  겁재: '사소한 자존심 대결만 피하면 열정적인 교감이 가능합니다. 먼저 따뜻한 말 한마디를 건네는 쪽이 이깁니다.',
  식신: '미식·여행·산책 등 오감이 즐거운 데이트와 모임에서 호감도와 친밀감이 자연스럽게 깊어집니다.',
  상관: '매력이 돋보여 시선을 끄는 달이나, 가까운 사람에게 던지는 농담 섞인 직설만 한 템포 줄이십시오.',
  편재: '모임과 소개 자리에서 활기찬 인연운이 열립니다. 기존 연인에게는 깜짝 선물이나 새로운 장소가 활력소가 됩니다.',
  정재: '진지하고 성실한 신뢰가 쌓이는 달입니다. 미래 계획이나 현실적인 약속을 차분히 나누기에 좋습니다.',
  편관: '바쁜 일정 속에서도 연락 빈도를 일정하게 유지해 상대가 소외감을 느끼지 않도록 배려하십시오.',
  정관: '예의 바르고 반듯한 인연과 좋은 흐름이 이어집니다. 가족 모임이나 공식적인 소개 자리에 길운이 있습니다.',
  편인: '조용하고 깊이 있는 1:1 대화가 마음을 잇습니다. 상대의 침묵을 부정적으로 넘겨짚지 말고 부드럽게 물어보십시오.',
  정인: '포근한 정서적 지지와 위로가 오가는 달입니다. 어른이나 지인의 소개로 검증된 인연을 만나기도 좋습니다.',
};

export function buildYear2027MonthDetails(state: AppStateData, ctx: ReportMetaContext, monthlyScores: MonthlyScorePoint[]): Year2027MonthDetail[] {
  const pillars = state.sessionState?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
  const dayStem = (pillars?.day?.stem || '기') as HeavenlyStem;
  const dayBranch = pillars?.day?.branch || '축';
  const natalBranches = pillars
    ? [pillars.year.branch, pillars.month.branch, pillars.day.branch, pillars.hour?.branch || ''].filter(Boolean)
    : [];
  const tgEngine = new TenGodsEngine();
  const dayPicks = getYearlyDayPicks(2027, {
    dayStem,
    dayBranch: dayBranch as EarthlyBranch,
    otherBranches: (pillars ? [pillars.year.branch, pillars.month.branch, pillars.hour?.branch] : []).filter(Boolean) as EarthlyBranch[],
    yongshin: resolvePrimaryYongshinEl(ctx.yongshin, ctx.dayMasterElement),
    heeshin: resolvePrimaryYongshinEl(ctx.heeshin, ctx.dayMasterElement),
  });

  const yearKinds = buildYearMonthKinds(state);

  return monthlyScores.map((pt, idx) => {
    const kindMonth = yearKinds?.months[idx];
    const stemKor = MONTH_KOR_STEMS[idx];
    const branchKor = MONTH_KOR_BRANCHES[idx];
    let stemTenGod: TenGod = '비견';
    let branchTenGod: TenGod = '비견';
    try {
      stemTenGod = tgEngine.getTenGodForStem(dayStem, stemKor as HeavenlyStem);
      branchTenGod = tgEngine.getTenGodForBranchMain(dayStem, branchKor as EarthlyBranch);
    } catch {
      // default safe
    }

    const clashTarget = CLASH_MAP[branchKor];
    const harmoTarget = HARMONY_MAP[branchKor];
    let natalNote = `월운 ${stemKor}${branchKor}(${pt.stemBranch})의 ${STEM_EL[stemKor]}·${BRANCH_EL[branchKor]} 기운이 원국에 안정적으로 유입`;
    let natalTouch: MonthTouch = 'none';
    if (dayBranch === clashTarget) {
      natalNote = `일지 ${dayBranch}(${BRANCH_HANJA[dayBranch] || ''})과 ${branchKor}${dayBranch}충 작용 — 환경·일정 급변 대비 및 속도 조절 필수`;
      natalTouch = 'self-shake';
    } else if (dayBranch === harmoTarget) {
      natalNote = `일지 ${dayBranch}(${BRANCH_HANJA[dayBranch] || ''})과 ${branchKor}${dayBranch} 육합 결속 — 계약·협력·인연 성사력 급상승`;
      natalTouch = 'self-bond';
    } else if (natalBranches.includes(clashTarget)) {
      natalNote = `원국 ${clashTarget}(${BRANCH_HANJA[clashTarget] || ''}) 지지와 충(沖) 자극 — 묵은 과제 정리 및 선제적 리스크 점검`;
      natalTouch = 'shake';
    } else if (natalBranches.includes(harmoTarget)) {
      natalNote = `원국 ${harmoTarget}(${BRANCH_HANJA[harmoTarget] || ''}) 지지와 합(合) 조화 — 주변 조력과 순조로운 합의 도출`;
      natalTouch = 'bond';
    }

    // 대표 작용에 가려진 충·원진도 빠뜨리지 않고 함께 적는다
    const alsoNotes: string[] = [];
    if (dayBranch !== clashTarget && natalTouch !== 'shake') {
      const slots: Array<[string, string | undefined]> = [
        ['태어난 달', pillars?.month.branch], ['태어난 해', pillars?.year.branch], ['태어난 시간', pillars?.hour?.branch],
      ];
      for (const [label, branch] of slots) {
        if (branch === clashTarget) alsoNotes.push(`${label}의 ${branch}(${BRANCH_HANJA[branch] || ''})과는 충(沖)이라 약속과 일정은 한 번 더 확인`);
      }
    }
    if (WONJIN_PAIRS[dayBranch as EarthlyBranch]?.partner === branchKor) {
      alsoNotes.push(`일지 ${dayBranch}(${BRANCH_HANJA[dayBranch] || ''})과는 원진(怨嗔)이라 가까운 사람과 말조심`);
    }
    if (alsoNotes.length > 0) natalNote = `${natalNote.replace('에 안정적으로 유입', '에 들어옴')}. ${alsoNotes.join('. ')}`;

    let roleBadge = '평달';
    let roleTone: 'gold' | 'green' | 'blue' | 'amber' = 'blue';
    if (pt.isPeak) {
      roleBadge = ctx.outlook2027 === 'caution' ? '★ 2027 가장 수월한 달' : '★ 2027 가장 힘이 실리는 달';
      roleTone = 'gold';
    } else if (pt.isDip) {
      roleBadge = '! 2027 가장 조심할 달';
      roleTone = 'amber';
    } else if (pt.kind === 'lucky') {
      roleBadge = '행운달';
      roleTone = 'green';
    } else if (pt.kind === 'magi') {
      roleBadge = '마기달';
      roleTone = 'amber';
    }

    const { periodLabel, luckyDays, cautionDays } = dayPicks[idx];
    const joinDates = (days: DayPick[]): string => days.map(d => d.label).join('·');

    const oneLineAction = pt.isPeak && ctx.outlook2027 === 'caution'
      ? `지키는 해 가운데 가장 수월한 달입니다. 미뤄 둔 일 하나만 골라 ${joinDates(luckyDays)}에 맞춰 움직이십시오.`
      : pt.isPeak
      ? `올해 가장 강한 상승 파도가 들어오는 달입니다. 미뤄둔 핵심 제안·계약·승부수를 ${joinDates(luckyDays)}에 맞춰 과감히 실행하십시오.`
      : pt.isDip
        ? `에너지를 아끼고 수비에 집중할 달입니다. 구두 약속이나 성급한 확장을 멈추고 ${ctx.yongshin} 기운으로 컨디션과 현금을 지키십시오.`
        : `${stemTenGod}의 장점을 살려 실무 성과를 차분히 확정 짓고, 일지와 충이 드는 ${joinDates(cautionDays)}에는 일정을 한 템포 늦추십시오.`;

    return {
      month: pt.month,
      stemKor,
      branchKor,
      ganjiHanja: pt.stemBranch,
      solarTerm: SOLAR_TERMS_12[idx],
      score: pt.score,
      isPeak: pt.isPeak,
      isDip: pt.isDip,
      kind: pt.kind,
      ...(kindMonth ? { kindWhy: explainMonthKind(kindMonth), kindEvidence: citeMonthKind(kindMonth) } : {}),
      stemTenGod,
      branchTenGod,
      roleBadge,
      roleTone,
      natalNote,
      natalTouch,
      wealthNote: TENGOD_MONTH_WEALTH[branchTenGod],
      careerNote: TENGOD_MONTH_CAREER[stemTenGod],
      loveNote: TENGOD_MONTH_LOVE[branchTenGod],
      periodLabel,
      luckyDays,
      cautionDays,
      oneLineAction,
    };
  });
}

const ELEMENT_TALISMAN_GUIDE: Record<
  '목' | '화' | '토' | '금' | '수',
  {
    colorLabel: string;
    colorHex: string;
    direction: string;
    numbers: string;
    spaceItem: string;
    nobleTrait: string;
  }
> = {
  목: {
    colorLabel: '비취 청록 · 포레스트 그린',
    colorHex: '#34d399',
    direction: '동쪽(東) · 아침 햇살이 드는 창가',
    numbers: '3 · 8',
    spaceItem: '생기 있는 반려식물, 원목 데스크 소품, 새벽 독서·산책 루틴',
    nobleTrait: '새로운 기획과 성장을 주도하며 추진력이 빠르고 배움을 즐기는 개척형 인물',
  },
  화: {
    colorLabel: '주작 코랄 · 웜 버건디 골드',
    colorHex: '#f97316',
    direction: '남쪽(南) · 밝은 조명이 비치는 공간',
    numbers: '2 · 7',
    spaceItem: '따뜻한 간접 조명, 시야가 트인 정돈된 거실, 명확한 프레젠테이션 노트',
    nobleTrait: '표현력이 분명하고 네트워크가 넓으며 내 강점을 대외 무대에 소개해 주는 확성기형 인물',
  },
  토: {
    colorLabel: '황금 오커 · 샌드 베이지',
    colorHex: '#f2ca50',
    direction: '중앙 · 남서/북동 안정된 중심축',
    numbers: '5 · 10',
    spaceItem: '도자기·세라믹 오브제, 흔들림 없는 루틴 플래너, 부동산·기반 문서 파일링',
    nobleTrait: '입이 무겁고 신용이 두터우며 양쪽의 이해관계를 묵직하게 중재해 주는 터줏대감형 인물',
  },
  금: {
    colorLabel: '백호 실버 · 아이보리 화이트',
    colorHex: '#e2e8f0',
    direction: '서쪽(西) · 군더더기 없이 비워낸 정돈 공간',
    numbers: '4 · 9',
    spaceItem: '메탈 시계·만년필, 미니멀 데스크 정리함, 숫자·계약 체크리스트',
    nobleTrait: '원칙과 공사 구분이 칼같고 손익과 법적·계약적 기준을 명확히 짚어주는 전략가형 인물',
  },
  수: {
    colorLabel: '현무 딥네이비 · 미드나잇 블루',
    colorHex: '#60a5fa',
    direction: '북쪽(北) · 조용히 몰입 가능한 서재·수변',
    numbers: '1 · 6',
    spaceItem: '충분한 수분 섭취용 텀블러, 고요한 심야 메모 시간, 해외·신기술 정보 아카이브',
    nobleTrait: '통찰이 깊고 경청에 능하며 막힌 문제에 유연한 우회로와 고급 정보를 건네는 지략가형 인물',
  },
};

/** 날짜·일진·근거를 함께 적어 의뢰인이 달력으로 직접 확인할 수 있게 한다 */
function formatDayPick(d: DayPick): string {
  return `${d.label} ${d.ganji}일 — ${d.reasons.join(', ')}`;
}

const MONTH_BASIS_NOTE =
  '명리의 한 달은 양력 1일이 아니라 절기에 시작합니다. 그래서 달 이름 대신 실제 양력 기간을 적었고, 길일과 주의일도 모두 양력 날짜입니다.';

/** 소장용 TXT 다운로드 및 외부 내보내기용 2027 완결 마크다운 생성기 (약 1.8만~2만 자 분량) */
export function getYear2027FullReportMarkdown(state: AppStateData): string {
  const ctx = extractReportContext(state);
  const pillars = state.sessionState?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
  const dayStem = (pillars?.day?.stem || '기') as HeavenlyStem;
  const dayBranch = pillars?.day?.branch || '축';
  const natalBranches = pillars
    ? [pillars.year.branch, pillars.month.branch, pillars.day.branch, pillars.hour?.branch || ''].filter(Boolean)
    : [];
  const tgEngine = new TenGodsEngine();
  let jeongTenGod: TenGod = '편인';
  let miTenGod: TenGod = '비견';
  try {
    jeongTenGod = tgEngine.getTenGodForStem(dayStem, '정');
    miTenGod = tgEngine.getTenGodForBranchMain(dayStem, '미');
  } catch {
    // default
  }
  const guide = buildYearGuide(jeongTenGod, ctx);
  const miRel = analyzeMiEarthInteraction(natalBranches, dayBranch, ctx.yongshin);
  const monthly2027 = buildDynamicMonthlyScores(state, 2027);
  const monthDetails = buildYear2027MonthDetails(state, ctx, monthly2027);
  const yongEl = resolvePrimaryYongshinEl(ctx.yongshin, ctx.dayMasterElement);
  const talisman = ELEMENT_TALISMAN_GUIDE[yongEl];
  const peakM = monthDetails.find(m => m.isPeak) || monthDetails[0];
  const dipM = monthDetails.find(m => m.isDip) || monthDetails[1];

  const firstHalfMd = monthDetails
    .slice(0, 6)
    .map(
      m =>
        `### ${formatLuckMonth(m.periodLabel, m.ganjiHanja)} · ${m.solarTerm} — ${m.roleBadge}\n` +
        `- **해당 기간:** ${m.periodLabel}\n` +
        `- **명리 근거:** 천간 ${m.stemKor}(${m.stemTenGod}) · 지지 ${m.branchKor}(${m.branchTenGod}) / ${m.natalNote}\n` +
        `- **재물·현금:** ${m.wealthNote}\n` +
        `- **직장·사업:** ${m.careerNote}\n` +
        `- **인연·관계:** ${m.loveNote}\n` +
        `- **길일:** ${m.luckyDays.map(formatDayPick).join(' / ')}\n` +
        `- **주의일:** ${m.cautionDays.map(formatDayPick).join(' / ')}\n` +
        `- **마보살 행동 지침:** ${m.oneLineAction}`
    )
    .join('\n\n');

  const secondHalfMd = monthDetails
    .slice(6, 12)
    .map(
      m =>
        `### ${formatLuckMonth(m.periodLabel, m.ganjiHanja)} · ${m.solarTerm} — ${m.roleBadge}\n` +
        `- **해당 기간:** ${m.periodLabel}\n` +
        `- **명리 근거:** 천간 ${m.stemKor}(${m.stemTenGod}) · 지지 ${m.branchKor}(${m.branchTenGod}) / ${m.natalNote}\n` +
        `- **재물·현금:** ${m.wealthNote}\n` +
        `- **직장·사업:** ${m.careerNote}\n` +
        `- **인연·관계:** ${m.loveNote}\n` +
        `- **길일:** ${m.luckyDays.map(formatDayPick).join(' / ')}\n` +
        `- **주의일:** ${m.cautionDays.map(formatDayPick).join(' / ')}\n` +
        `- **마보살 행동 지침:** ${m.oneLineAction}`
    )
    .join('\n\n');

  return fixHanjaJosa(`# 2027 정미년(丁未年) 신년운세 완결판

**${ctx.birthText}**

## 1. 제1막 · 2027 정미년 천명 총운 (${guide.keyword})

- **원국 4주 8자:** ${ctx.yearPillar} · ${ctx.monthPillar} · ${ctx.dayPillar} · ${ctx.hourPillar}
- **2027 세운 작용:** 천간 정화(丁火) = **${jeongTenGod}** / 지지 미토(未土) = **${miTenGod}** (${miRel.badge})
- **현재 대운 및 용신:** ${ctx.currentDaewunTitle} (${ctx.currentDaewunPeriod}) / 핵심 용신 **${ctx.yongshin}**

> **${guide.yearHeadline}**

${guide.overviewDeep}

${miRel.mechanism} ${miRel.remedyAction}

## 2. 제2막 · 2027 재물 · 투자 · 현금흐름 비책

${guide.wealthDeep}

- **수익 극대화 달:** ${formatLuckMonth(peakM.periodLabel, peakM.ganjiHanja)} 전후로 핵심 가치 회수 및 조건 협상 추진
- **현금 방어 달:** ${formatLuckMonth(dipM.periodLabel, dipM.ganjiHanja)}에는 신규 레버리지·구두 대여·충동 계약 보류
- **용신(${ctx.yongshin}) 자산 원칙:** 내 에너지가 과열되기 쉬운 ${ctx.dominantElement}식 무리수를 줄이고 ${ctx.yongshin} 기반의 문서·숫자 검증을 거친 뒤 집행하십시오.

## 3. 제3막 · 2027 직장 · 이직 · 사업 확장 승부처

${guide.careerDeep}

현재 **${ctx.geokgukName} (${ctx.shingangStatus})** 구조와 **${ctx.currentDaewunTitle}** 흐름 위에 있고, 정미년과 원국의 관계는 "${miRel.headline}"입니다. 감정적 이탈이 아니라 내 몸값과 R&R이 명확히 문서화되는 조건으로 판을 옮기거나 재협상하십시오.

## 4. 제4막 · 2027 연애 · 결혼 · 결정적 귀인과 인연 지도

${guide.loveDeep}

- **2027년 나를 살리는 결정적 귀인:** ${talisman.nobleTrait}
- **관계 방비 포인트:** ${miRel.cautionPoint}

## 5. 제5막 · 2027 상반기 (2월 초~8월 초) 절기별 정밀 월력

> ${MONTH_BASIS_NOTE}

${firstHalfMd}

## 6. 제6막 · 2027 하반기 (8월 초~이듬해 2월 초) 절기별 정밀 월력

${secondHalfMd}

## 7. 제7막 · 2027 주의할 마(魔) 신호와 액운 차단 처방

- **원국 핵심 신호:** ${ctx.primarySinsalName} (${ctx.primarySinsalLocation}) 및 ${ctx.primaryNatalRelTitle}
- **정미년 주의 메커니즘:** ${miRel.cautionPoint}
- **액운 차단 3대 수칙:** 즉답 보류 및 서면 확인 · ${dipM.periodLabel.replace('양력 ', '')} 전후 무리한 보증/확장 금지 · ${ctx.yongshin} 루틴으로 과열 냉각

## 8. 제8막 · 2027 정미년 마보살 호신 개운패 (護身 開運牌)

- **수호 용신 오행:** ${ctx.yongshin} (희신: ${ctx.heeshin})
- **행운의 색상:** ${talisman.colorLabel}
- **길방(유리한 방위):** ${talisman.direction}
- **행운의 숫자:** ${talisman.numbers}
- **가장 수월한 달 / 가장 조심할 달:** ${formatLuckMonth(peakM.periodLabel, peakM.ganjiHanja)} / ${formatLuckMonth(dipM.periodLabel, dipM.ganjiHanja)}
- **공간 개운 처방:** ${talisman.spaceItem}
`);
}

function renderActStageHeader(params: {
  actNo: number;
  actId: string;
  image: string;
  badge: string;
  title: string;
  subtitle: string;
  dialogue1: string;
  dialogue2: string;
  eager?: boolean;
}): string {
  const numStr = String(params.actNo).padStart(2, '0');
  return `
    <header class="y27-act-stage no-print" id="${params.actId}" style="scroll-margin-top: 112px;">
      <div class="msb-story-media" style="aspect-ratio: 4 / 3; border-radius: 16px 16px 0 0; overflow: hidden; position: relative; background: #0b0f19;">
        <img
          src="${escapeHtml(params.image)}"
          alt="${escapeHtml(params.title)}"
          class="msb-portrait-img drv-kenburns-img"
          loading="${params.eager ? 'eager' : 'lazy'}"
          decoding="async"
          style="width:100%; height:100% !important; object-fit:cover; object-position:center 15% !important; filter:brightness(1.08) contrast(1.03); display:block;"
        />
        <div class="msb-story-grad" style="position:absolute; inset:auto 0 0 0; padding:2.4rem 1.25rem 1rem; background:linear-gradient(180deg, rgba(10,13,22,0) 0%, rgba(10,13,22,0.82) 58%, rgba(10,13,22,0.97) 100%);">
          <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap; margin-bottom:0.35rem;">
            <span style="display:inline-flex; align-items:center; padding:0.18rem 0.55rem; border-radius:999px; background:rgba(242,202,80,0.2); border:1px solid rgba(242,202,80,0.55); color:#f2ca50; font-size:0.72rem; font-weight:800; letter-spacing:0.04em;">제${numStr}막</span>
            <span style="font-size:0.75rem; color:#cbd5e1; font-weight:700;">${escapeHtml(params.badge)}</span>
          </div>
          <h2 style="margin:0; font-family:var(--font-serif); font-size:1.38rem; font-weight:800; color:#ffffff; line-height:1.32; word-break:keep-all;">
            ${escapeHtml(params.title)}
          </h2>
          <p style="margin:0.28rem 0 0; font-size:0.83rem; color:#cbd5e1; line-height:1.45; word-break:keep-all;">
            ${escapeHtml(params.subtitle)}
          </p>
        </div>
      </div>
      <div style="background:rgba(17, 22, 35, 0.96); border:1px solid rgba(242,202,80,0.26); border-top:none; border-radius:0 0 16px 16px; padding:1rem 1.15rem; display:flex; flex-direction:column; gap:0.55rem; margin-bottom:1rem;">
        <div class="gf-speech-bubble" style="margin:0;">
          <span class="gf-speaker-tag">마보살</span>
          <p style="margin:0; font-size:0.92rem; line-height:1.65; color:#f1f5f9; word-break:keep-all;">"${escapeHtml(params.dialogue1)}"</p>
        </div>
        <div class="gf-speech-bubble" style="margin:0; background:rgba(242,202,80,0.06); border-color:rgba(242,202,80,0.28);">
          <span class="gf-speaker-tag">마보살</span>
          <p style="margin:0; font-size:0.9rem; line-height:1.65; color:#fde68a; word-break:keep-all;">"${escapeHtml(params.dialogue2)}"</p>
        </div>
      </div>
    </header>
  `;
}

function renderMyeongriEvidenceBox(title: string, bullets: string[]): string {
  return `
    <div class="y27-evidence-box" style="background:rgba(242,202,80,0.06); border:1px solid rgba(242,202,80,0.3); border-left:3.5px solid var(--primary); border-radius:12px; padding:0.95rem 1.1rem; margin-bottom:1rem;">
      <div style="font-size:0.78rem; font-weight:800; color:var(--primary); letter-spacing:0.03em; margin-bottom:0.45rem;">
        ✦ 정통 명리 판독 근거 · ${escapeHtml(title)}
      </div>
      <ul style="margin:0; padding-left:1.1rem; color:#e2e8f0; font-size:0.86rem; line-height:1.68;">
        ${bullets.map(b => `<li style="margin-bottom:0.2rem;">${b}</li>`).join('')}
      </ul>
    </div>
  `;
}

function renderSealRevealCard(sealId: string, label: string, title: string, hint: string, secretHtml: string): string {
  return `
    <div class="y27-seal-card" style="margin-top:1.15rem; border-radius:14px; border:1.5px solid rgba(242,202,80,0.42); background:linear-gradient(145deg, rgba(25,20,10,0.92), rgba(14,18,29,0.96)); overflow:hidden; box-shadow:0 8px 24px rgba(0,0,0,0.35);">
      <button
        type="button"
        class="y27-seal-trigger"
        data-y27-seal="${escapeHtml(sealId)}"
        aria-expanded="false"
        style="width:100%; background:transparent; border:none; padding:1rem 1.15rem; display:flex; align-items:center; justify-content:space-between; gap:0.8rem; text-align:left; cursor:pointer; color:#fff;"
      >
        <div style="display:flex; flex-direction:column; gap:0.22rem;">
          <span style="display:inline-flex; align-items:center; gap:0.3rem; font-size:0.73rem; font-weight:800; color:#f2ca50; letter-spacing:0.04em;">
            ✦ ${escapeHtml(label)} · 눌러서 봉인 해제
          </span>
          <strong style="font-size:0.98rem; font-weight:800; color:#ffffff; line-height:1.38; word-break:keep-all;">${escapeHtml(title)}</strong>
          <small style="font-size:0.8rem; color:#94a3b8; word-break:keep-all;">${escapeHtml(hint)}</small>
        </div>
        <span class="y27-seal-cta-pill" style="flex-shrink:0; padding:0.42rem 0.78rem; border-radius:999px; background:rgba(242,202,80,0.18); border:1px solid rgba(242,202,80,0.5); color:#f2ca50; font-size:0.76rem; font-weight:800;">
          열기 ▾
        </span>
      </button>
      <div class="y27-seal-body" id="y27-seal-${escapeHtml(sealId)}" style="display:none; padding:1rem 1.15rem 1.15rem; border-top:1px dashed rgba(242,202,80,0.3); background:rgba(10,14,23,0.72); color:#e2e8f0; font-size:0.9rem; line-height:1.75;">
        ${secretHtml}
      </div>
    </div>
  `;
}

/** 유료 보고서의 열두 달. 문장은 이야기 팩(story-packs/months-pack)에서 만든다 */
export function renderYear2027TwelveMonthAlmanacSection(state: AppStateData): string {
  const pillars = state.sessionState?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
  if (!pillars) return '';
  const reportCtx = extractReportContext(state);
  const monthDetails = buildYear2027MonthDetails(state, reportCtx, buildDynamicMonthlyScores(state, 2027));
  return renderTwelveMonthsSection(buildTwelveMonthsStory(state, reportCtx, monthDetails), renderSelfIntro(state.sessionState?.fact));
}

export function renderYear2027MasterpieceView(state: AppStateData): string {
  const session = state.sessionState;
  const pillars = session?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
  if (!pillars) return '';

  const reportCtx = extractReportContext(state);
  const savedProf = UserSajuStore.getProfile();
  const user = AuthService.getCurrentUser();
  const userName = state.userName || savedProf?.userName || (user.role !== 'guest' ? user.name : '의뢰인');
  const curGender = (state.gender || savedProf?.gender || 'female') as 'female' | 'male';
  const genderTag = curGender === 'female' ? '坤命 · 여성' : '乾命 · 남성';
  const birth = resolveBirthDate(state, reportCtx.solarDate);
  const bTime = reportCtx.birthTime;
  const birthSummary = `${birth.birthDate} ${formatBirthTime(bTime)} · ${birth.calendarLabel}`;

  // 고유 스냅샷 토큰 자동 보장 (영구 링크 복사용 — /r/:token 진입 시 2027 8막 화면 직결)
  const snapshot = createDestinySnapshot({
    userName,
    gender: curGender,
    calendarType: birth.calendarType,
    isLeapMonth: birth.isLeapMonth,
    birthDate: birth.birthDate,
    birthTime: bTime || null,
    personaId: 'mabosal_2027',
    tier: 'YEAR_2027',
  });
  const latestSnap = getDestinySnapshot(snapshot.token) || snapshot;

  const dayStem = pillars.day.stem as HeavenlyStem;
  const dayBranch = pillars.day.branch;
  const dayPillarKor = `${dayStem}${dayBranch}일주`;
  const natalBranches = [pillars.year.branch, pillars.month.branch, pillars.day.branch, pillars.hour?.branch || ''].filter(Boolean);

  const tgEngine = new TenGodsEngine();
  let jeongTenGod: TenGod = '편인';
  let miTenGod: TenGod = '비견';
  try {
    jeongTenGod = tgEngine.getTenGodForStem(dayStem, '정');
    miTenGod = tgEngine.getTenGodForBranchMain(dayStem, '미');
  } catch {
    // default
  }

  const guide = buildYearGuide(jeongTenGod, reportCtx);
  const miRel = analyzeMiEarthInteraction(natalBranches, dayBranch, reportCtx.yongshin);
  const yearKinds = buildYearMonthKinds(state);
  const monthly2027 = buildDynamicMonthlyScores(state, 2027);
  const monthDetails = buildYear2027MonthDetails(state, reportCtx, monthly2027);
  const monthCards = buildTwelveMonthsStory(state, reportCtx, monthDetails)
    .seasons.flatMap(season => season.months)
    .map(renderMonthStoryCard);
  const daewunProps = buildDynamicDaewunProps(state);

  const avgScore2027 = Math.round(monthly2027.reduce((s, m) => s + m.score, 0) / monthly2027.length);
  const peakM = monthDetails.find(m => m.isPeak) || monthDetails[5];
  const dipM = monthDetails.find(m => m.isDip) || monthDetails[3];
  const secondBestM = [...monthDetails].filter(m => m.month !== peakM.month && m.kind === peakM.kind).sort((a, b) => b.score - a.score)[0] || monthDetails[8];

  const yongEl = resolvePrimaryYongshinEl(reportCtx.yongshin, reportCtx.dayMasterElement);
  const talisman = ELEMENT_TALISMAN_GUIDE[yongEl];

  // 5대 신년 능력치 점수 산출
  const clampScore = (n: number) => Math.max(45, Math.min(97, Math.round(n)));

  const wealthAxis = clampScore(
    avgScore2027 + (['식신', '편재', '정재'].includes(jeongTenGod) ? 8 : ['상관', '정관'].includes(jeongTenGod) ? 5 : 2)
  );
  const careerAxis = clampScore(
    avgScore2027 + (['정관', '편관', '식신', '정인'].includes(jeongTenGod) ? 9 : 4)
  );
  const contractAxis = clampScore(
    avgScore2027 + (['정인', '편인', '정재', '정관'].includes(jeongTenGod) ? 8 : 3) + (natalBranches.includes('오') ? 4 : 0)
  );
  const nobleAxis = clampScore(
    avgScore2027 + (natalBranches.includes('오') || natalBranches.includes('해') || natalBranches.includes('묘') ? 9 : 4)
  );
  const defenseAxis = clampScore(
    avgScore2027 + (natalBranches.includes('축') ? 3 : 7)
  );

  const kpiAxes = [
    { label: '재물 증식 · 현금 수확력', score: wealthAxis, color: '#f2ca50' },
    { label: '직장 · 사업 도약 추진력', score: careerAxis, color: '#34d399' },
    { label: '문서 · 계약 · 자격 성사운', score: contractAxis, color: '#60a5fa' },
    { label: '귀인 조력 · 인연 결속도', score: nobleAxis, color: '#f472b6' },
    { label: '위기 관리 · 마(魔) 방어력', score: defenseAxis, color: '#a78bfa' },
  ];

  const isCautionYear = reportCtx.outlook2027 === 'caution';
  const outlook2027 = YEAR_OUTLOOK_TEXT[reportCtx.outlook2027];

  const navTabs = [
    { target: 'y27-dashboard', label: '종합 지수' },
    { target: 'y27-act-1', label: '1막 총운' },
    { target: 'y27-act-2', label: '2막 재물' },
    { target: 'y27-act-3', label: '3막 직장·사업' },
    { target: 'y27-act-4', label: '4막 인연·귀인' },
    { target: 'y27-act-5', label: '5막 상반기' },
    { target: 'y27-act-6', label: '6막 하반기' },
    { target: 'y27-act-7', label: '7막 액운방비' },
    { target: 'y27-act-8', label: '8막 호신개운패' },
  ];

  const renderSavedBlock = (partKey: 'y27_part1' | 'y27_part2' | 'y27_part3' | 'y27_part4', title: string) =>
    renderSavedDeepReading(latestSnap.llmSections?.[partKey], title);

  return `
  <div class="result-view-container single-product-view y27-masterpiece-view" data-y27-token="${escapeHtml(latestSnap.token)}" style="max-width: 640px; margin: 0 auto; padding: 1rem 1rem 4.5rem; font-family: var(--font-body);">
    ${renderPdfReportCover({
      tierLabel: '2027 정미년(丁未年) 신년운세 완결판 · 8막 12절기',
      reportTitle: `${userName}님의 2027 정미년 운명 설계서`,
      reportSubtitle: '정통 4주 8자 원국 × 2027 정미(丁未) 천간·지지 화학 반응, 재물·직장·인연 승부처 및 1~12월 전월 정밀 월력 완결본입니다.',
      userName,
      genderTag,
      birthSummary,
      dayPillar: `${dayStem}${dayBranch} 일주`,
      chapterCount: 20,
    })}

    <!-- 상단 헤더 & 영구 보관 액션 바 -->
    <div class="no-print" style="margin-bottom: 1rem;">
      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.55rem;">
        <span style="display:inline-flex; align-items:center; gap:0.3rem; font-size:0.77rem; font-weight:800; padding:0.24rem 0.7rem; border-radius:999px; background:rgba(242,202,80,0.16); border:1px solid rgba(242,202,80,0.45); color:var(--primary);">
          ✦ 2027 정미년(丁未年) 신년운세 완결판 · 29,900원 정본
        </span>
        <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
          <button type="button" class="btn-y27-copy-link" data-y27-token="${escapeHtml(latestSnap.token)}" style="padding:0.38rem 0.72rem; font-size:0.76rem; font-weight:700; border-radius:8px; background:rgba(255,255,255,0.07); border:1px solid rgba(255,255,255,0.2); color:#e2e8f0; cursor:pointer;">
            고유 링크 복사
          </button>
          <button type="button" class="btn-cta-secondary btn-download-txt" style="padding:0.38rem 0.72rem; font-size:0.76rem; font-weight:700; border-radius:8px; background:rgba(242,202,80,0.12); border:1px solid rgba(242,202,80,0.4); color:var(--primary); cursor:pointer;">
            TXT 소장본
          </button>
          <button type="button" class="btn-cta-secondary btn-download-pdf" style="padding:0.38rem 0.72rem; font-size:0.76rem; font-weight:700; border-radius:8px; background:rgba(242,202,80,0.12); border:1px solid rgba(242,202,80,0.4); color:var(--primary); cursor:pointer;">
            PDF 인쇄
          </button>
        </div>
      </div>
      <h1 style="font-family:var(--font-serif); font-size:1.58rem; font-weight:800; color:#ffffff; margin:0 0 0.35rem; line-height:1.32; word-break:keep-all;">
        ${escapeHtml(userName)}님의 2027 정미년(丁未年) 신년 천명 설계서
      </h1>
      <p style="margin:0; font-size:0.86rem; color:#94a3b8; line-height:1.55;">
        ${escapeHtml(birthSummary)} · <strong style="color:#f2ca50;">${escapeHtml(dayPillarKor)}</strong> (${escapeHtml(reportCtx.geokgukName)} · ${escapeHtml(reportCtx.shingangStatus)}) 맞춤 감정
      </p>
    </div>

    <!-- 8막 바로가기 (화면을 따라다니지 않음) -->
    <nav class="y27-sticky-nav no-print" aria-label="2027 신년운세 막별 이동" style="background:rgba(11,15,25,0.94); border:1px solid rgba(242,202,80,0.25); border-radius:12px; padding:0.45rem 0.55rem; margin-bottom:1.25rem; display:flex; gap:0.4rem; overflow-x:auto; scrollbar-width:none;">
      ${navTabs
        .map(
          (t, i) => `
        <button
          type="button"
          class="y27-nav-pill"
          data-y27-scroll="${t.target}"
          style="flex-shrink:0; padding:0.38rem 0.72rem; border-radius:999px; border:1px solid ${i === 0 ? 'rgba(242,202,80,0.65)' : 'rgba(255,255,255,0.12)'}; background:${i === 0 ? 'rgba(242,202,80,0.2)' : 'rgba(255,255,255,0.04)'}; color:${i === 0 ? '#f2ca50' : '#cbd5e1'}; font-size:0.76rem; font-weight:700; cursor:pointer; white-space:nowrap;"
        >
          ${escapeHtml(t.label)}
        </button>
      `
        )
        .join('')}
    </nav>

    <!-- 상단 종합 운명 대시보드 -->
    <section id="y27-dashboard" style="scroll-margin-top:112px; margin-bottom:1.75rem;">
      ${renderGoldProgressRing(reportCtx.yearScore2027, '2027 흐름', outlook2027.badge, outlook2027.title, outlook2027.short)}

      ${renderMiniSajuPillarsCard({
        year: pillars.year,
        month: pillars.month,
        day: pillars.day,
        hour: pillars.hour,
        dayMasterDesc: `${dayPillarKor} × 2027 정미(丁未) [${jeongTenGod}·${miTenGod}] · ${miRel.badge}`,
      })}

      <!-- 천기문 스타일 5대 신년 능력치 점수 바 그래프 -->
      <div style="background:rgba(16,21,34,0.92); border:1px solid rgba(242,202,80,0.26); border-radius:16px; padding:1.2rem 1.25rem; margin:1.15rem 0;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:0.9rem;">
          <span style="font-size:0.86rem; font-weight:800; color:var(--primary);">✦ 2027 정미년 5대 운세 지수</span>
          <span style="font-size:0.75rem; color:#94a3b8;">용신 ${escapeHtml(reportCtx.yongshin)} 기준</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:0.78rem;">
          ${kpiAxes
            .map(
              ax => `
            <div>
              <div style="display:flex; justify-content:space-between; align-items:baseline; font-size:0.83rem; margin-bottom:0.28rem;">
                <strong style="color:#f1f5f9;">${escapeHtml(ax.label)}</strong>
                <span style="font-variant-numeric:tabular-nums;">
                  <strong style="color:${ax.color}; font-size:0.92rem;">${ax.score}점</strong>
                </span>
              </div>
              <div style="height:8px; border-radius:999px; background:rgba(255,255,255,0.08); overflow:hidden;">
                <div style="width:${ax.score}%; height:100%; border-radius:999px; background:linear-gradient(90deg, rgba(242,202,80,0.45), ${ax.color});"></div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      ${renderYearFlowChart({
        yearTitle: '2027 정미년(丁未年)',
        data: monthly2027,
      })}
    </section>

    <!-- ==================== 제1막: 2027 총운 ==================== -->
    <section class="y27-act-card" style="margin-bottom:2rem;">
      ${renderActStageHeader({
        actNo: 1,
        actId: 'y27-act-1',
        image: '/assets/webtoon/scene-classic.jpg',
        badge: `총운 개시 · ${guide.keyword}`,
        title: `2027 정미년(丁未年), ${userName}님께 열리는 천명의 큰 물줄기`,
        subtitle: guide.yearHeadline,
        dialogue1: `${userName}님, 2027년은 붉은 등불을 품은 양의 해, 정미년(丁未年)입니다. 의뢰인님의 ${dayPillarKor} 원국에 정화(丁火)는 '${jeongTenGod}', 미토(未土)는 '${miTenGod}'의 기운으로 들어옵니다.`,
        dialogue2: `막연히 운이 좋다 나쁘다 말하지 않겠습니다. 왜 올해 판이 움직이는지 명리 근거부터 짚어드린 뒤, 올해 반드시 잡아야 할 주도권을 열어드리겠습니다.`,
        eager: true,
      })}
      <div style="background:var(--surface-container); border:1px solid rgba(242,202,80,0.22); border-radius:16px; padding:1.25rem 1.25rem;">
        ${renderMyeongriEvidenceBox('2027 세운 × 원국 × 대운 삼중 교차 판독', [
          `<strong>일간 기준 세운 십신:</strong> ${escapeHtml(reportCtx.dayMaster)}(${escapeHtml(reportCtx.dayMasterHanja)}) 일간에게 2027 천간 정화(丁火)는 <strong>${jeongTenGod}</strong>, 지지 미토(未土)는 <strong>${miTenGod}</strong>으로 작동합니다.`,
          `<strong>원국 지지 상호작용:</strong> <strong>${escapeHtml(miRel.badge)}</strong> — ${escapeHtml(miRel.headline)}`,
          `<strong>대운 및 용신 조율축:</strong> 현재 <strong>${escapeHtml(daewunProps.currentDaewun || reportCtx.currentDaewunTitle)}</strong> 흐름 위에서 부족한 <strong>${escapeHtml(reportCtx.yongshin)}</strong> 기운을 세우는 것이 한 해 성패의 핵심 열쇠입니다.`,
        ])}

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">1. 2027년 전체 기류: ${escapeHtml(guide.yearHeadline)}</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.9rem; word-break:keep-all;">
          ${escapeHtml(guide.overviewDeep)}
        </p>

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">2. 지지 미토(未土)가 흔들어 깨우는 현실 환경 변화</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.9rem; word-break:keep-all;">
          ${escapeHtml(miRel.mechanism)} ${escapeHtml(miRel.remedyAction)}
        </p>

        <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); border-radius:12px; padding:0.95rem 1.05rem;">
          <div style="font-size:0.84rem; font-weight:800; color:#f2ca50; margin-bottom:0.45rem;">✦ 제1막 핵심 행동 강령</div>
          <div style="font-size:0.88rem; line-height:1.72; color:#e2e8f0;">
            <div>✦ <strong>올해 가장 수월한 때:</strong> <strong>${formatLuckMonth(peakM.periodLabel, peakM.ganjiHanja)}</strong>과 그다음으로 수월한 <strong>${formatLuckMonth(secondBestM.periodLabel, secondBestM.ganjiHanja)}</strong>${isCautionYear ? '에 꼭 해야 할 일 하나만 움직이십시오.' : '에 중요한 결정을 배치하십시오.'}</div>
            <div>✦ <strong>최우선 수비 구간:</strong> <strong>${formatLuckMonth(dipM.periodLabel, dipM.ganjiHanja)}</strong>에는 무리한 확장 대신 기존 성과를 잠그고 컨디션을 정비하십시오.</div>
          </div>
        </div>

        ${renderSavedBlock('y27_part1', '제1막 2027 총운 & 대운 교차 정밀 풀이')}
      </div>
    </section>

    <!-- ==================== 제2막: 재물·투자 ==================== -->
    <section class="y27-act-card" style="margin-bottom:2rem;">
      ${renderActStageHeader({
        actNo: 2,
        actId: 'y27-act-2',
        image: '/assets/webtoon/scene-wealth.jpg',
        badge: '재물 · 현금흐름 · 투자 금고',
        title: `2027년 돈이 모이는 길목과 새어 나가는 구멍을 잠그다`,
        subtitle: `${jeongTenGod}·${miTenGod} 재물 파이프라인 및 손재수 차단 전략`,
        dialogue1: `재물운은 단순히 '돈이 들어온다'보다 '어떤 통로로 들어와서 어디서 새는가'를 아는 사람이 결국 부를 쥡니다.`,
        dialogue2: `2027년 정미년에 ${userName}님의 통장 잔고를 실질적으로 불려줄 수익 통로와 절대 피해야 할 금전 함정을 짚어드리겠습니다.`,
      })}
      <div style="background:var(--surface-container); border:1px solid rgba(242,202,80,0.22); border-radius:16px; padding:1.25rem 1.25rem;">
        ${renderMyeongriEvidenceBox('원국 재성(財星) 구조 × 정미년 금고 판독', [
          `<strong>주도 에너지와 재물 성향:</strong> 원국의 <strong>${escapeHtml(reportCtx.dominantElement)}</strong> 주도 구조 위에 정미년 <strong>${jeongTenGod}</strong> 기운이 더해져 재물 회전 방식이 뚜렷해집니다.`,
          `<strong>수익 보존 핵심 용신:</strong> <strong>${escapeHtml(reportCtx.yongshin)}</strong> 원칙(숫자 검증·분할 운용·문서화)을 지키면 들어온 돈을 남기기 쉽습니다.`,
        ])}

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">1. 2027년 돈이 붙는 고유 수익 파이프라인</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.9rem; word-break:keep-all;">
          ${escapeHtml(guide.wealthDeep)}
        </p>

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">2. 상·하반기 자금 운용 리듬</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.5rem; word-break:keep-all;">
          상반기에는 기존 고정비 누수와 수익성이 낮은 일감을 과감히 덜어내어 현금 체력을 비축하고, <strong>${formatLuckMonth(peakM.periodLabel, peakM.ganjiHanja)}</strong>과 <strong>${formatLuckMonth(secondBestM.periodLabel, secondBestM.ganjiHanja)}</strong>${isCautionYear ? '에도 새로 벌이기보다 받을 돈을 챙기고 조건을 다시 확인하는 데 힘을 쓰십시오.' : '에 단가 이야기나 중요한 계약을 꺼내는 편이 수월합니다.'}
        </p>

        ${renderSealRevealCard(
          'wealth-vault',
          '봉인 비책 01 · 재물 금고',
          `${userName}님의 2027 통장 누수 차단 3원칙 & 금전 길월 열기`,
          '충동 지출·지인 거래·투자 타이밍에서 반드시 지켜야 할 시크릿 룰',
          `
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><strong style="color:#f2ca50;">1. 선(先) 잠금 계좌 분리:</strong> 수입이 들어온 당일 30% 이상을 손대기 어려운 별도 자산 계좌(${escapeHtml(reportCtx.yongshin)} 용신 기준 안전·우량 자산)로 즉시 이체해 유동 현금 착시를 없애십시오.</div>
              <div><strong style="color:#f2ca50;">2. ${formatLuckMonth(dipM.periodLabel, dipM.ganjiHanja)} 금전 주의보:</strong> 이 달에는 지인의 금전 대여 요청, 공동 투자 권유, 급한 레버리지 베팅에 절대 서명하지 마십시오. "이미 정기 자산에 묶여 있다"고 말하면 거절하기가 한결 쉽습니다.</div>
              <div><strong style="color:#f2ca50;">3. 수확 확정 시점:</strong> <strong>${formatLuckMonth(peakM.periodLabel, peakM.ganjiHanja)}</strong>${isCautionYear ? '에는 받을 돈을 확인하고 밀린 정산부터 마무리하십시오.' : '에는 미수금 회수와 연봉·단가 협상을 먼저 꺼내 보십시오.'}</div>
            </div>
          `
        )}

        ${renderSavedBlock('y27_part2', '제2·3막 2027 재물·투자 & 커리어 승부처 심층 풀이')}
      </div>
    </section>

    <!-- ==================== 제3막: 직장·사업 ==================== -->
    <section class="y27-act-card" style="margin-bottom:2rem;">
      ${renderActStageHeader({
        actNo: 3,
        actId: 'y27-act-3',
        image: '/assets/webtoon/scene-entry.jpg',
        badge: '직장 · 이직 · 사업 승부처',
        title: `남을 것인가 움직일 것인가, 2027 커리어 결단의 나침반`,
        subtitle: `${reportCtx.geokgukName} 원국의 사회적 도약과 직위·확장 타이밍`,
        dialogue1: `자리를 옮겨야 할 때 버티면 병이 되고, 뿌리내려야 할 때 움직이면 손실이 됩니다.`,
        dialogue2: `2027년 ${userName}님의 일터와 사업장에 들어오는 변화를 읽고, 몸값과 명예를 가장 높게 인정받는 시점을 알려드리겠습니다.`,
      })}
      <div style="background:var(--surface-container); border:1px solid rgba(242,202,80,0.22); border-radius:16px; padding:1.25rem 1.25rem;">
        ${renderMyeongriEvidenceBox('월주 사회궁 × 격국 × 2027 관성·식상 판독', [
          `<strong>사회궁·격국 기반:</strong> 월주 <strong>${escapeHtml(reportCtx.monthPillar)}</strong>를 중심으로 <strong>${escapeHtml(reportCtx.geokgukName)} (${escapeHtml(reportCtx.shingangStatus)})</strong>의 직업적 무기가 형성되어 있습니다.`,
          `<strong>2027 커리어 엔진:</strong> 정화(丁火) <strong>${jeongTenGod}</strong> 에너지가 점화되어 내 역할과 성과 기준을 재정의할 요구가 강해집니다.`,
        ])}

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">1. 직장·전문직·사업 무대에서의 핵심 승부수</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.9rem; word-break:keep-all;">
          ${escapeHtml(guide.careerDeep)}
        </p>

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">2. 권한과 책임(R&R)의 재설계</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.5rem; word-break:keep-all;">
          원국의 <strong>${escapeHtml(reportCtx.primaryNatalRelTitle)}</strong> 역동이 2027년 <strong>${escapeHtml(miRel.badge)}</strong>와 맞물리므로, 구두 지시나 막연한 의리로 떠안던 업무를 명확한 수치와 문서 기준으로 정리할수록 평가와 보상이 동시에 따라옵니다.
        </p>

        ${renderSealRevealCard(
          'career-decision',
          '봉인 비책 02 · 거취 결단',
          `2027년 이직·계약 도장을 찍어도 좋은 달 vs 보류할 달 확인`,
          '사직서·이직 협상·신규 창업/확장 시 반드시 대조해야 할 타임라인',
          `
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><strong style="color:#34d399;">✦ 전진·협상 최적기:</strong> <strong>${formatLuckMonth(peakM.periodLabel, peakM.ganjiHanja)}</strong> 및 <strong>${formatLuckMonth(secondBestM.periodLabel, secondBestM.ganjiHanja)}</strong>${isCautionYear ? '은 올해 가운데 그나마 움직이기 수월한 때입니다. 옮길 자리가 정해졌을 때만 움직이십시오.' : '은 이력서를 내고 제안을 받고 계약을 이야기하기 수월한 때입니다.'}</div>
              <div><strong style="color:#fb923c;">✦ 감정적 퇴사 금지기:</strong> <strong>${formatLuckMonth(dipM.periodLabel, dipM.ganjiHanja)}</strong>에 올라오는 피로감으로 당일 사직이나 계약 파기를 선언하면 불리한 조건으로 옮기게 됩니다. 최소 3주만 호흡을 늦추고 대안을 먼저 손에 쥔 뒤 움직이십시오.</div>
              <div><strong style="color:#93c5fd;">✦ 필수 확인 조건:</strong> 새 판으로 움직일 때는 연봉 총액뿐 아니라 '의사결정 결재선'과 '업무 범위 명문화 여부'를 반드시 확인하십시오.</div>
            </div>
          `
        )}
      </div>
    </section>

    <!-- ==================== 제4막: 인연·귀인 ==================== -->
    <section class="y27-act-card" style="margin-bottom:2rem;">
      ${renderActStageHeader({
        actNo: 4,
        actId: 'y27-act-4',
        image: '/assets/webtoon/scene-love.jpg',
        badge: '연애 · 결혼 · 결정적 귀인',
        title: `2027년 나를 살리는 귀인(貴人)과 거리를 두어야 할 인연`,
        subtitle: `배우자궁 ${reportCtx.dayBranchLabel}의 흐름과 사람으로 열리는 운`,
        dialogue1: `운은 결국 사람의 얼굴을 하고 찾아옵니다. 귀인 한 사람을 제대로 알아보면 3년 걸릴 일이 석 달 만에 풀리기도 하지요.`,
        dialogue2: `2027년 ${userName}님 곁으로 다가올 소중한 인연의 특징과, 에너지를 갉아먹는 관계의 신호를 명확히 가려드리겠습니다.`,
      })}
      <div style="background:var(--surface-container); border:1px solid rgba(242,202,80,0.22); border-radius:16px; padding:1.25rem 1.25rem;">
        ${renderMyeongriEvidenceBox('일지 배우자궁 × 2027 인연·귀인 기류', [
          `<strong>배우자궁·내면 기반:</strong> 일지 <strong>${escapeHtml(reportCtx.dayBranchLabel)}</strong>을 중심으로 정미년 미토(未土)와의 관계 조율이 인간관계의 온도를 결정합니다.`,
          `<strong>수호 귀인 오행:</strong> 부족한 기운을 채워주는 <strong>${escapeHtml(reportCtx.yongshin)}</strong> 성향의 인물이 2027년 최고의 조력자가 됩니다.`,
        ])}

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">1. 연애·결혼·파트너십의 흐름</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.9rem; word-break:keep-all;">
          ${escapeHtml(guide.loveDeep)}
        </p>

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">2. 대인관계 에너지 보존의 기술</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.5rem; word-break:keep-all;">
          ${escapeHtml(miRel.cautionPoint)} 모든 사람에게 좋은 사람이 되려 하기보다, 약속과 경계를 존중하는 핵심 인연 3~5명에게 정성을 집중할 때 관계의 만족도와 사회적 기운이 함께 상승합니다.
        </p>

        ${renderSealRevealCard(
          'noble-person',
          '봉인 비책 03 · 귀인 식별법',
          `2027년 ${userName}님께 복을 가져올 결정적 귀인의 특징 열기`,
          '어떤 성향·환경에서 귀인을 만나고 어떤 사람을 경계해야 하는지 확인',
          `
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><strong style="color:#f2ca50;">✦ 결정적 귀인의 초상:</strong> <strong>${escapeHtml(talisman.nobleTrait)}</strong>입니다. 특히 <strong>${escapeHtml(reportCtx.yongshin)}</strong> 관련 분야(체계적 실무 모임, 전문 교육·세미나, 검증된 비즈니스 소개)에서 연결될 확률이 높습니다.</div>
              <div><strong style="color:#f472b6;">✦ 인연이 깊어지는 시기:</strong> 인간관계의 합과 매력이 살아나는 <strong>${formatLuckMonth(peakM.periodLabel, peakM.ganjiHanja)}</strong>과 <strong>${formatLuckMonth(secondBestM.periodLabel, secondBestM.ganjiHanja)}</strong>의 만남과 제안을 눈여겨보십시오.</div>
              <div><strong style="color:#94a3b8;">✦ 거리를 둘 인연:</strong> 구체적 근거 없이 급박함만 조성하며 감정적 동조나 금전·보증을 요구하는 사람은 초기에 정중히 선을 그으십시오.</div>
            </div>
          `
        )}

        ${renderSavedBlock('y27_part3', '제4막 2027 연애·결혼·귀인 인연법 심층 풀이')}
      </div>
    </section>

    <!-- ==================== 제5막: 상반기 1~6월 월력 ==================== -->
    <section class="y27-act-card" style="margin-bottom:2rem;">
      ${renderActStageHeader({
        actNo: 5,
        actId: 'y27-act-5',
        image: '/assets/chapters/ch-03.jpg',
        badge: '상반기 정밀 월력 · 2월 초~8월 초',
        title: `2027 상반기 6개월, 판을 깔고 상승 기류를 선점하라`,
        subtitle: `입춘(1월 임인월)부터 소서(6월 정미월)까지 매달의 재물·일·인연·길일`,
        dialogue1: `한 해의 성패는 상반기 여섯 달에 어떤 씨앗을 심고 어느 달에 속도를 높이느냐에서 절반 이상 결정됩니다.`,
        dialogue2: `1월부터 6월까지 단 한 달도 빠짐없이 길일과 주의일, 행동 지침을 적어두었으니 매달 초 반드시 펼쳐보십시오.`,
      })}
      <p style="margin:0 0 0.9rem; padding:0.6rem 0.8rem; border-radius:10px; background:rgba(96,165,250,0.08); border:1px solid rgba(96,165,250,0.28); font-size:0.82rem; line-height:1.6; color:#cbd5e1; word-break:keep-all;">${MONTH_BASIS_NOTE}</p>
      <div style="display:flex; flex-direction:column; gap:0.9rem;">
        ${renderSelfIntro(session?.fact)}
        ${monthCards.slice(0, 6).join('')}
      </div>
    </section>

    <!-- ==================== 제6막: 하반기 7~12월 월력 ==================== -->
    <section class="y27-act-card" style="margin-bottom:2rem;">
      ${renderActStageHeader({
        actNo: 6,
        actId: 'y27-act-6',
        image: '/assets/chapters/ch-22.jpg',
        badge: '하반기 정밀 월력 · 8월 초~이듬해 2월 초',
        title: `2027 하반기 6개월, 결실을 거두고 내년의 성벽을 쌓다`,
        subtitle: `입추(7월 무신월)부터 소한(12월 계축월)까지 수확과 리스크 방비 캘린더`,
        dialogue1: `하반기는 금(金)·수(水) 절기로 넘어가며 상반기에 벌여둔 일들이 실제 숫자와 계약, 결실로 판가름 나는 시기입니다.`,
        dialogue2: `7월부터 12월까지 어느 달에 수확을 확정 짓고 어느 달에 몸을 낮춰야 하는지 세밀하게 짚어드리겠습니다.`,
      })}
      <p style="margin:0 0 0.9rem; padding:0.6rem 0.8rem; border-radius:10px; background:rgba(96,165,250,0.08); border:1px solid rgba(96,165,250,0.28); font-size:0.82rem; line-height:1.6; color:#cbd5e1; word-break:keep-all;">${MONTH_BASIS_NOTE}</p>
      <div style="display:flex; flex-direction:column; gap:0.9rem;">
        ${monthCards.slice(6, 12).join('')}
      </div>
    </section>

    <!-- ==================== 제7막: 주의할 마(魔) & 액운 방비 ==================== -->
    <section class="y27-act-card" style="margin-bottom:2rem;">
      ${renderActStageHeader({
        actNo: 7,
        actId: 'y27-act-7',
        image: '/assets/chapters/ch-19.jpg',
        badge: '마(魔) 방비 · 신살 · 건강 처방',
        title: `2027년 미리 알고 피하면 흉이 변해 복이 되는 방비 비책`,
        subtitle: `${reportCtx.primarySinsalName} 신호 다스리기 및 정미년 과열(火·燥土) 냉각법`,
        dialogue1: `비 오는 날을 미리 알면 우산을 챙기면 그만입니다. 사주에서 흉살과 충을 보는 이유도 겁을 내기 위함이 아니라 대비하기 위함입니다.`,
        dialogue2: `2027년 정미년의 뜨거운 조토(燥土) 기운 속에서 ${userName}님이 조심해야 할 과부하 신호와 컨디션 수호법을 일러드리겠습니다.`,
      })}
      <div style="background:var(--surface-container); border:1px solid rgba(242,202,80,0.22); border-radius:16px; padding:1.25rem 1.25rem;">
        ${renderMyeongriEvidenceBox('원국 주의 신살 & 오행 과열 방비 진단', [
          `<strong>주요 민감 신호:</strong> <strong>${escapeHtml(reportCtx.primarySinsalName)}</strong> (${escapeHtml(reportCtx.primarySinsalLocation)}) 및 <strong>${escapeHtml(reportCtx.primaryNatalRelTitle)}</strong>`,
          `<strong>정미년 기후 특성:</strong> 2027 정미(丁未)는 불기운을 머금은 마른 대지(燥土)이므로, 원국의 <strong>${escapeHtml(reportCtx.deficientElement)}</strong> 순환이 마르지 않게 관리하는 것이 핵심입니다.`,
        ])}

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">1. 구설·판단 착오·관계 피로를 막는 브레이크</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.9rem; word-break:keep-all;">
          2027년 가장 경계할 마(魔)는 외부의 적보다 <strong>"조급함으로 인한 즉답과 과열"</strong>입니다. <strong>${escapeHtml(reportCtx.primarySinsalName)}</strong> 신호가 자극받는 달에는 내 의도와 다르게 말이나 문서가 확대 해석될 수 있으므로, 중요한 합의일수록 하루 밤을 재운 뒤 서면으로 회신하는 습관이 모든 구설을 잠재웁니다.
        </p>

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">2. 체력 · 수면 · 멘탈 리듬 관리</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.5rem; word-break:keep-all;">
          화·토 기운이 겹치는 여름철(양력 5~7월)과 에너지 저점인 <strong>${dipM.periodLabel.replace('양력 ', '')}</strong>에는 수면의 질 저하, 소화기 피로, 긴장성 두통이 오기 쉽습니다. 심야 스마트폰 노출을 줄이고 <strong>${escapeHtml(reportCtx.yongshin)}</strong> 기운을 채우는 수분 섭취·가벼운 산책·호흡 이완을 일상 루틴으로 고정하십시오. <small style="color:#94a3b8;">(※ 신체 증상이나 질환이 있을 때는 반드시 전문 의료진의 진료를 우선하시기 바랍니다.)</small>
        </p>

        ${renderSealRevealCard(
          'magi-shield',
          '봉인 비책 04 · 액운 차단',
          `일이 꼬이거나 답답할 때 즉시 흐름을 바꾸는 정미년 개운 루틴 3가지`,
          '운의 정체기를 가장 빠르게 환기시키는 마보살의 현실 개운 처방',
          `
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><strong style="color:#f2ca50;">1. 공간의 묵은 토(土) 비우기:</strong> 현관과 책상 위 6개월 이상 쓰지 않은 서류·상자·고장 난 물건을 비우면 정체된 조토(燥土)의 탁기가 빠지고 새 운이 돌기 시작합니다.</div>
              <div><strong style="color:#f2ca50;">2. 24시간 보류 법칙:</strong> 감정이 흔들리거나 급한 재촉을 받을 때는 "일정과 자료를 확인한 뒤 내일 오전까지 회신드리겠습니다"라는 문장 하나가 성급한 결정을 막아 줍니다.</div>
              <div><strong style="color:#f2ca50;">3. 용신(${escapeHtml(reportCtx.yongshin)}) 스위치 가동:</strong> ${escapeHtml(talisman.spaceItem)}${pickJosa(talisman.spaceItem, '을', '를')} 가까이 두어 일상의 오행 밸런스를 맞추십시오.</div>
            </div>
          `
        )}

        ${renderSavedBlock('y27_part4', '제5~8막 하반기 승부수 & 정미년 마(魔) 방비 최종 비책')}
      </div>
    </section>

    <!-- ==================== 제8막: 마보살 호신 개운패 ==================== -->
    <section class="y27-act-card" style="margin-bottom:2rem;">
      ${renderActStageHeader({
        actNo: 8,
        actId: 'y27-act-8',
        image: '/assets/webtoon/cut-02-read.jpg',
        badge: '최종 갈무리 · 소장용 호신 개운패',
        title: `${userName}님을 지키는 2027 정미년 호신 개운패(護身 開運牌)`,
        subtitle: `캡처하거나 저장해 두고 중요한 순간마다 꺼내 보는 2027 천명 요약 인장`,
        dialogue1: `긴 운명 설계서를 끝까지 함께 읽어 내려오셨군요. 운은 아는 것에서 그치지 않고 삶에서 써먹을 때 비로소 내 것이 됩니다.`,
        dialogue2: `아래 호신 개운패에 2027년 ${userName}님을 지켜줄 핵심 기운을 응축해 새겨두었습니다. 휴대폰에 간직하시고 흔들릴 때마다 나침반으로 삼으십시오.`,
      })}

      <!-- 소장·캡처용 금빛 호신 개운패 카드 -->
      <div class="y27-talisman-card" style="background:radial-gradient(circle at 50% 0%, rgba(242,202,80,0.18), rgba(11,15,25,0.98) 68%); border:2px solid rgba(242,202,80,0.62); border-radius:18px; padding:1.5rem 1.3rem; box-shadow:0 16px 42px rgba(0,0,0,0.55), inset 0 0 24px rgba(242,202,80,0.08); position:relative;">
        <div style="text-align:center; border-bottom:1px solid rgba(242,202,80,0.28); padding-bottom:1rem; margin-bottom:1.1rem;">
          <div style="display:inline-block; padding:0.2rem 0.75rem; border-radius:999px; border:1px solid rgba(242,202,80,0.55); background:rgba(242,202,80,0.14); color:#f2ca50; font-size:0.73rem; font-weight:800; letter-spacing:0.08em; margin-bottom:0.45rem;">
            丁未年 護身開運牌 · 마보살 봉인 정본
          </div>
          <h3 style="margin:0; font-family:var(--font-serif); font-size:1.35rem; font-weight:800; color:#ffffff;">
            ${escapeHtml(userName)}님 (${escapeHtml(dayPillarKor)})
          </h3>
          <div style="font-size:0.82rem; color:#cbd5e1; margin-top:0.25rem;">
            2027 핵심 기류: <strong style="color:#f2ca50;">${escapeHtml(guide.keyword)}</strong>${yearKinds ? ` · ${formatKindCounts(yearKinds)}` : ''}
          </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:0.7rem; margin-bottom:1.1rem;">
          <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:0.8rem;">
            <div style="font-size:0.73rem; color:#94a3b8; margin-bottom:0.2rem;">수호 용신 오행</div>
            <div style="font-size:0.95rem; font-weight:800; color:#f2ca50;">${escapeHtml(reportCtx.yongshin)}</div>
          </div>
          <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:0.8rem;">
            <div style="font-size:0.73rem; color:#94a3b8; margin-bottom:0.2rem;">행운의 수호 색상</div>
            <div style="font-size:0.9rem; font-weight:800; color:${talisman.colorHex}; display:flex; align-items:center; gap:0.35rem;">
              <span style="width:10px; height:10px; border-radius:50%; background:${talisman.colorHex}; display:inline-block;"></span>
              ${escapeHtml(talisman.colorLabel)}
            </div>
          </div>
          <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:0.8rem;">
            <div style="font-size:0.73rem; color:#94a3b8; margin-bottom:0.2rem;">길방(유리한 방향) · 숫자</div>
            <div style="font-size:0.88rem; font-weight:800; color:#f8fafc;">${escapeHtml(talisman.direction.split(' · ')[0])} · 숫자 ${escapeHtml(talisman.numbers)}</div>
          </div>
          <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:0.8rem;">
            <div style="font-size:0.73rem; color:#94a3b8; margin-bottom:0.2rem;">가장 수월한 달 / 가장 조심할 달</div>
            <div style="font-size:0.82rem; font-weight:800; line-height:1.5; word-break:keep-all;">
              <div style="color:#34d399;">${formatLuckMonth(peakM.periodLabel, peakM.ganjiHanja)}</div>
              <div style="color:#fb923c;">${formatLuckMonth(dipM.periodLabel, dipM.ganjiHanja)}</div>
            </div>
          </div>
        </div>

        <div style="background:rgba(242,202,80,0.09); border:1px solid rgba(242,202,80,0.35); border-radius:12px; padding:0.95rem 1rem; text-align:center;">
          <div style="font-size:0.74rem; font-weight:800; color:#f2ca50; margin-bottom:0.3rem;">✦ 2027 마보살 수호 비결 (守護 秘訣) ✦</div>
          <p style="margin:0; font-family:var(--font-serif); font-size:0.96rem; font-weight:700; color:#ffffff; line-height:1.62; word-break:keep-all;">
            "${escapeHtml(guide.yearHeadline)}. ${dipM.periodLabel.replace('양력 ', '')}에는 욕심을 덜어 내실을 잠그고, ${peakM.periodLabel.replace('양력 ', '')}에는 ${isCautionYear ? '꼭 필요한 일 하나만 움직이십시오.' : '미뤄 둔 일을 먼저 꺼내십시오.'}"
          </p>
        </div>
      </div>
    </section>

    <!-- 하단 소장 및 재열람 바 -->
    <div class="single-product-download-action-bar no-print" style="background:var(--surface-container); border:1px solid rgba(242,202,80,0.3); border-radius:14px; padding:1.25rem 1.25rem; margin:1.5rem 0 1rem; display:flex; flex-direction:column; gap:0.85rem;">
      <div>
        <div style="font-size:0.78rem; font-weight:800; color:var(--primary); margin-bottom:0.2rem;">
          ✦ 평생 소장 &amp; 언제든 다시 열람하기
        </div>
        <div style="font-size:0.94rem; font-weight:800; color:#fff; line-height:1.45;">
          ${escapeHtml(userName)}님의 2027 정미년 운명 설계서를 파일이나 고유 링크로 보관하십시오
        </div>
      </div>
      <div style="display:flex; gap:0.55rem; flex-wrap:wrap;">
        <button type="button" class="btn-y27-copy-link" data-y27-token="${escapeHtml(latestSnap.token)}" style="flex:1; min-width:140px; padding:0.72rem 1rem; font-size:0.84rem; font-weight:800; border-radius:10px; background:var(--primary); color:#1a1300; border:none; cursor:pointer;">
          고유 결과 링크 복사
        </button>
        <button type="button" class="btn-cta-secondary btn-download-txt" style="flex:1; min-width:130px; padding:0.72rem 1rem; font-size:0.84rem; font-weight:700; border-radius:10px; cursor:pointer;">
          TXT 전문 다운로드
        </button>
        <button type="button" class="btn-cta-secondary btn-download-pdf" style="flex:1; min-width:130px; padding:0.72rem 1rem; font-size:0.84rem; font-weight:700; border-radius:10px; cursor:pointer;">
          PDF 리포트 저장
        </button>
      </div>
    </div>

    ${renderAffiliatePromoBanner()}
  </div>
  `;
}
