/**
 * 2027 정미년(丁未年) 달마다의 계산과 유료 보고서에 들어가는 열두 달
 * 신년운 본문은 YearStoryView.ts가 맡는다
 */

import { AppStateData } from '../state/app-state.js';
import { TenGodsEngine } from '../../modules/saju-core/ten-gods.js';
import type { MonthKind } from '../../modules/luck/month-kind-engine.js';
import { WONJIN_PAIRS } from '../../modules/relationship/branch-harm-destruction.js';
import { getYearlyDayPicks, type DayPick } from '../../modules/daily-fortune/auspicious-day-engine.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem, TenGod } from '../../core/types.js';
import {
  buildDynamicMonthlyScores,
  buildYearMonthKinds,
  extractReportContext,
  type ReportMetaContext,
} from '../components/tier-templates.js';
import { buildTwelveMonthsStory, renderTwelveMonthsSection } from '../modules/story-packs/months-view.js';
import type { MonthTouch } from '../../modules/story-engine/index.js';
import type { MonthlyScorePoint } from '../components/VisualCharts.js';
import { renderSelfIntro } from '../modules/month-flow/self-intro.js';
import { citeMonthKind, explainMonthKind } from '../modules/month-flow/index.js';
import { resolvePrimaryYongshinEl } from '../components/PaidReportEnhancementSuite.js';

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

/** 유료 보고서의 열두 달. 문장은 이야기 팩(story-packs/months-pack)에서 만든다 */
export function renderYear2027TwelveMonthAlmanacSection(state: AppStateData): string {
  const pillars = state.sessionState?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
  if (!pillars) return '';
  const reportCtx = extractReportContext(state);
  const monthDetails = buildYear2027MonthDetails(state, reportCtx, buildDynamicMonthlyScores(state, 2027));
  return renderTwelveMonthsSection(buildTwelveMonthsStory(state, reportCtx, monthDetails), renderSelfIntro(state.sessionState?.fact));
}
