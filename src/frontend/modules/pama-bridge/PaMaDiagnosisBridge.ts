/**
 * 정통 명리(25종 신살 + 원국 상충 + 2027 월운) → 일상 한국어 마(魔) 진단 브릿지
 *
 * - '귀인마 / 집마 / 평판길' 같은 억지 합성어를 일절 사용하지 않고,
 *   [① 타고난 강점 1개 → ② 실제 검출된 정통 살·상충 + 뜻 풀이 → ③ 자연스러운 일상 한국어 "마(魔)가 낀 상황" → ④ 2027년 꼭 조심할 1달]
 *   순서로 100% 개인화된 진단 패킷을 생성합니다.
 */

import type { MabosalSessionState } from '../../../modules/phase13/phase13-types.js';
import { SinsalCoreEngine } from '../../../modules/sinsal/sinsal-core-engine.js';
import { SINSAL_DEFINITIONS } from '../../../modules/sinsal/sinsal-db.js';
import type { PillarLocation, SinsalCalculationResult } from '../../../modules/sinsal/sinsal-types.js';

export interface PaMaDiagnosisPacket {
  dayPillarText: string;
  strengthHeadline: string;
  /** 10일간별 남들 앞 vs 속마음 현실 장면 찌르기 (청담 언니 구어체) */
  innerMindHook: string;
  /** 실제 검출된 신살별 현실에서 돈·운이 새는 구체적 생활 장면 */
  moneyLeakScene: string;
  /** AI 실시간 메모 실패/대기 시 즉시 폴백되는 청담 언니 4줄 팩트 메모 */
  fallbackFactMemoLines: [string, string, string, string];
  /** 실제 원국에서 검출된 핵심 문제 살(煞) 또는 상충 */
  primarySinsalId: string;
  primarySinsalName: string;
  primarySinsalHanja: string;
  primarySinsalLocationKor: string;
  /** 검색해도 일치하는 정통 명리 뜻 풀이 */
  traditionalMeaning: string;
  /** 현실에서 벌어지는 구체적 상황 */
  realWorldEvent: string;
  /** 억지 합성어 없는 자연스러운 일상 한국어 마(魔) 표현 */
  naturalMaPhrase: string;
  /** 구조를 알고 미리 막았을 때의 반전 활용법 */
  reversalBenefit: string;
  /** 2027년 꼭 조심해야 할 최대 방비월 1달 (무료 선공개용) */
  dipMonth2027: {
    month: number;
    ganji: string;
    reason: string;
  };
  /** 2027년 최고 승부월 (유료 예고용) */
  peakMonth2027: {
    month: number;
    ganji: string;
  };
  interferenceScore: number;
  urgencyBadge: string;
  metrics: Array<{ label: string; score: number; color: string }>;
}

const PILLAR_LOCATION_KOR: Record<PillarLocation, string> = {
  year: '년지(초년·가문 자리)',
  month: '월지(사회·직업 자리)',
  day: '일지(나 자신·배우자 자리)',
  hour: '시지(말년·결실 자리)',
};

const DAY_STRENGTH_HEADLINE: Record<string, string> = {
  갑: '한번 마음먹으면 새 판을 열어젖히는 강한 개척력과 자존심',
  을: '어떤 바람에도 끝내 살아남아 실속을 챙기는 끈질긴 적응력',
  병: '사람들의 시선과 에너지를 한 번에 끌어모으는 밝은 존재감',
  정: '남들이 놓치는 디테일을 끝까지 파고드는 예리한 집중력',
  무: '주변이 흔들려도 중심을 지켜내는 묵직한 신용과 그릇',
  기: '복잡한 상황을 꼼꼼히 정리해 현실로 만들어 내는 실무 감각',
  경: '옳고 그름을 단칼에 가르고 승부를 결정짓는 강한 결단력',
  신: '보석처럼 정교한 안목과 남다른 기준을 세우는 완성도',
  임: '큰 흐름을 한눈에 읽고 넓게 품어내는 스케일과 지혜',
  계: '사람의 속내와 빈틈을 조용히 꿰뚫어 보는 깊은 통찰력',
};

/** 10일간별 속마음 & 돈 새는 현실 장면 찌르기 (짧고 생생한 청담 언니 구어체) */
const DAY_INNER_MIND_HOOK: Record<string, string> = {
  갑: '남한테 아쉬운 소리 죽어도 못 해서, 결국 본인 지갑부터 먼저 열다가 손해 보는 타입이죠?',
  을: '겉으론 "괜찮아요, 제가 할게요" 웃어넘기면서, 밤에 통장 보며 혼자 속 끓이는 타입이죠?',
  병: '기분 좋을 땐 통 크게 쏘고 다 퍼주다가, 정작 내 통장 빈칸 보고 뒤늦게 아차 하는 스타일이죠?',
  정: '남들 일은 끝까지 챙겨주면서, 정작 내 몫 챙길 땐 미안해서 슬쩍 양보해 버리는 편이죠?',
  무: '한번 믿은 사람이나 자리는 끝까지 버텨주려다가, 돈과 시간 다 묶여본 적 있죠?',
  기: '작은 돈은 알뜰하게 아끼는데, 꼭 가까운 사람 부탁이나 체면 앞에서는 크게 한 번씩 새죠?',
  경: '옳다 싶으면 앞뒤 안 재고 밀어붙이다가, 계산기 늦게 두드려서 손해 본 기억 있죠?',
  신: '눈은 누구보다 높고 완벽하게 따지는데, 정작 결정적 타이밍에 망설이다 좋은 판을 놓치곤 하죠?',
  임: '머리는 남들보다 훨씬 빨리 돌아가는데, 판이 커질수록 정작 내 몫 묶어두는 걸 자꾸 놓치죠?',
  계: '속으로는 이미 다 꿰뚫어 보고 있으면서도, 좋게 넘어가려다 결국 내 기운과 돈만 깎이죠?',
};

/** 주요 신살별 현실에서 돈·기회가 새는 구체적 생활 장면 */
const SINSAL_MONEY_LEAK_SCENE: Record<string, string> = {
  mang_sin: '열심히 일해서 모아놓으면, 꼭 엉뚱한 사람 뒤치다꺼리나 체면 치레로 싹 빠져나가거든요.',
  geob_sal: '괜찮아 보여서 믿고 맡겼다가, 내 돈이랑 공로만 남한테 빼앗기는 일이 반복되거든요.',
  won_jin: '일 자체보다 사람 때문에 기가 빨려서, 정작 돈 되는 기회 앞에서 제 발로 접어버리기 쉽거든요.',
  gui_mun: '머릿속 생각이 꼬리를 물다 보니, 확신이 필요한 순간에 흔들려서 엉뚱한 선택을 하기 쉽거든요.',
  baek_ho: '평소엔 잘 버티다가 한 번 크게 터질 때 목돈이 한꺼번에 빠져나가는 패턴이 숨어 있거든요.',
  jae_sal: '아무 일 없다가도 예상 못 한 급전이나 계약 변수로 모아둔 돈이 묶이기 쉽거든요.',
  yuk_hae: '가장 믿었던 가까운 사람 말만 듣고 움직였다가, 뒷수습까지 혼자 떠안기 쉽거든요.',
  yang_in: '승부욕이 올라올 때 브레이크가 안 걸려서, 안 들어가도 될 판에 무리하게 돈을 태우기 쉽거든요.',
  wol_sal: '노력은 남들 두 배로 하는데, 결실 직전에서 자꾸 한 박자씩 밀리며 김이 빠지거든요.',
  cheon_sal: '내 힘으로 어쩌지 못하는 주변 환경 변수 때문에, 공들인 계획이 중간에 틀어지기 쉽거든요.',
  yeok_ma: '가만히 있으면 답답해서 자꾸 판을 옮기다 보니, 돈이 쌓일 틈 없이 여기저기 흩어지거든요.',
  gong_mang: '분명 내 손에 잡혔던 돈과 기회가, 막판에 허무하게 비어버리는 느낌이 반복되거든요.',
  dohwa: '사람은 잘 꼬이는데, 정작 실속 챙겨주는 귀인보다 내 시간과 돈만 빼가는 인연이 섞여 있거든요.',
  nyeon_sal: '분위기나 감정에 휩쓸려 충동적으로 지출하거나, 확인 없이 약속을 덜컥 잡기 쉽거든요.',
  goegang: '자존심이 세서 손해 보는 줄 알면서도 끝까지 혼자 떠안고 버티다가 체력과 돈이 같이 빠지거든요.',
  hong_yeom: '겉보기에 화려하거나 마음이 끌리는 제안에 약해서, 실속 없는 곳에 지갑이 열리기 쉽거든요.',
  hyeon_chim: '말 한마디나 사소한 계약 문구 때문에, 다 된 거래가 막판에 깨지는 틈이 숨어 있거든요.',
  hwa_gae: '혼자 파고드는 힘은 대단한데, 돈으로 연결하는 타이밍을 놓쳐 재능만 썩히기 쉽거든요.',
  ji_sal: '자리나 환경을 자주 흔들다 보니, 안정적인 현금 흐름이 뿌리내리기 전에 끊어지기 쉽거든요.',
};

/** 20개 내부 영역 키 -> 억지 합성어 없는 100% 자연스러운 일상 한국어 마(魔) 문장 */
const NATURAL_MA_BY_DOMAIN: Record<string, string> = {
  재물마: '돈이 들어오자마자 예상치 못한 곳으로 자꾸 새어 나가는 마(魔)',
  분쟁마: '쓸데없는 시비와 오해, 구설이 자꾸 따라붙는 마(魔)',
  인마: '사람 때문에 애쓴 일이 꼬이고 신뢰가 어긋나는 마(魔)',
  직장마: '실력은 충분한데 다 된 일이 막판에 자꾸 막히는 마(魔)',
  사업마: '기회는 자주 오는데 정작 내 손에 결실이 안 남는 마(魔)',
  연애마: '가까워질수록 사소한 말과 오해로 마음이 어긋나는 마(魔)',
  결혼마: '가장 가까운 인연과 자꾸 엇박자가 나는 마(魔)',
  이동마: '한 자리에 뿌리내리지 못하고 자꾸 흔들리며 옮겨 다니는 마(魔)',
  생활마: '별일 아닌데 기운이 빠지고 일상의 리듬이 자꾸 꺾이는 마(魔)',
  가족마: '가까운 식구와 터전 문제로 마음이 편치 않은 마(魔)',
};

/** 흉신/주의 살 우선순위 (길신인 천을·문창·천덕·월덕·반안 등은 제외하고 문제성 살을 우선 적출) */
const BENEVOLENT_SINSAL_IDS = new Set([
  'cheon_eul',
  'mun_chang',
  'cheon_deok',
  'wol_deok',
  'ban_an',
  'jang_seong',
]);

const CAUTION_PRIORITY_ORDER = [
  'mang_sin',
  'geob_sal',
  'won_jin',
  'gui_mun',
  'baek_ho',
  'jae_sal',
  'yuk_hae',
  'yang_in',
  'wol_sal',
  'cheon_sal',
  'yeok_ma',
  'gong_mang',
  'dohwa',
  'nyeon_sal',
  'goegang',
  'hong_yeom',
  'hyeon_chim',
  'hwa_gae',
  'ji_sal',
];

const MONTHS_2027: Array<{ month: number; stem: string; branch: string; ganji: string; el: '목' | '화' | '토' | '금' | '수' }> = [
  { month: 1, stem: '임', branch: '인', ganji: '壬寅', el: '목' },
  { month: 2, stem: '계', branch: '묘', ganji: '癸卯', el: '목' },
  { month: 3, stem: '갑', branch: '진', ganji: '甲辰', el: '토' },
  { month: 4, stem: '을', branch: '사', ganji: '乙巳', el: '화' },
  { month: 5, stem: '병', branch: '오', ganji: '丙午', el: '화' },
  { month: 6, stem: '정', branch: '미', ganji: '丁未', el: '토' },
  { month: 7, stem: '무', branch: '신', ganji: '戊申', el: '금' },
  { month: 8, stem: '기', branch: '유', ganji: '己酉', el: '금' },
  { month: 9, stem: '경', branch: '술', ganji: '庚戌', el: '토' },
  { month: 10, stem: '신', branch: '해', ganji: '辛亥', el: '수' },
  { month: 11, stem: '임', branch: '자', ganji: '壬子', el: '수' },
  { month: 12, stem: '계', branch: '축', ganji: '癸丑', el: '토' },
];

const CLASH_PAIRS: Record<string, string> = {
  자: '오', 오: '자', 축: '미', 미: '축', 인: '신', 신: '인',
  묘: '유', 유: '묘', 진: '술', 술: '진', 사: '해', 해: '사',
};

const HARMONY_PAIRS: Record<string, string> = {
  자: '축', 축: '자', 인: '해', 해: '인', 묘: '술', 술: '묘',
  진: '유', 유: '진', 사: '신', 신: '사', 오: '미', 미: '오',
};

function toKoreanEl(raw: string): '목' | '화' | '토' | '금' | '수' {
  if (raw === '목' || raw === 'wood') return '목';
  if (raw === '화' || raw === 'fire') return '화';
  if (raw === '토' || raw === 'earth') return '토';
  if (raw === '금' || raw === 'metal') return '금';
  return '수';
}

function compute2027PeakAndDip(session: MabosalSessionState): {
  dip: { month: number; ganji: string; reason: string };
  peak: { month: number; ganji: string };
} {
  const pillars = session.fact.four_pillars;
  const dayBranch = pillars.day.branch;
  const monthBranch = pillars.month.branch;
  const rawFive = session.fact.five_elements as any;
  const distObj: Record<string, number> =
    rawFive && typeof rawFive === 'object' && rawFive.distribution && typeof rawFive.distribution === 'object'
      ? rawFive.distribution
      : rawFive || {};
  const FIVE_KEYS: Array<'목' | '화' | '토' | '금' | '수'> = ['목', '화', '토', '금', '수'];
  const countsMap: Record<'목' | '화' | '토' | '금' | '수', number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  for (const [k, v] of Object.entries(distObj)) {
    const key = toKoreanEl(k);
    if (FIVE_KEYS.includes(key) && typeof v === 'number' && Number.isFinite(v)) {
      countsMap[key] = v;
    }
  }
  const entries = FIVE_KEYS
    .map(k => [k, countsMap[k]] as ['목' | '화' | '토' | '금' | '수', number])
    .sort((a, b) => b[1] - a[1]);
  const dominantEl = entries[0]?.[0] || '토';
  const defCand = entries[entries.length - 1]?.[0];
  const deficientEl = defCand && defCand !== dominantEl ? defCand : (FIVE_KEYS.find(k => k !== dominantEl) || '수');

  let bestMonth = MONTHS_2027[8];
  let bestScore = -999;
  let worstMonth = MONTHS_2027[1];
  let worstScore = 999;
  let worstReason = '원국 기운이 과열되며 판단이 흔들리기 쉬운 달';

  for (const m of MONTHS_2027) {
    let score = 70;
    let reason = `원국의 과열된 ${dominantEl} 기운이 자극받아 소모가 커지는 달`;
    if (CLASH_PAIRS[dayBranch] === m.branch) {
      score -= 22;
      reason = `내 중심 자리인 일지(${dayBranch})와 월지(${m.branch})가 정면으로 부딪혀(충) 계획과 관계가 흔들리기 쉬운 달`;
    } else if (CLASH_PAIRS[monthBranch] === m.branch) {
      score -= 15;
      reason = `사회·일 자리인 월지(${monthBranch})와 월지(${m.branch})가 부딪혀 일터와 거래에서 변수가 생기기 쉬운 달`;
    }
    if (HARMONY_PAIRS[dayBranch] === m.branch) score += 16;
    if (HARMONY_PAIRS[monthBranch] === m.branch) score += 10;
    if (m.el === deficientEl) score += 12;
    if (m.el === dominantEl) score -= 9;

    if (score > bestScore) {
      bestScore = score;
      bestMonth = m;
    }
    if (score < worstScore) {
      worstScore = score;
      worstMonth = m;
      worstReason = reason;
    }
  }

  return {
    dip: { month: worstMonth.month, ganji: worstMonth.ganji, reason: worstReason },
    peak: { month: bestMonth.month, ganji: bestMonth.ganji },
  };
}

export function buildPaMaDiagnosisPacket(session: MabosalSessionState): PaMaDiagnosisPacket {
  const pillars = session.fact.four_pillars;
  const dayStem = pillars.day.stem;
  const dayBranch = pillars.day.branch;

  // 1. 실제 25종 정통 신살 엔진 실행
  const sinsalEngine = new SinsalCoreEngine();
  const natalSinsals: SinsalCalculationResult[] = sinsalEngine.calculateNatalSinsals(pillars, true);
  const cautionHits = natalSinsals.filter(
    s => s.presentInNatal && !BENEVOLENT_SINSAL_IDS.has(s.sinsalId)
  );

  // 우선순위 정렬: 흉신 우선순위 + riskScore
  cautionHits.sort((a, b) => {
    const idxA = CAUTION_PRIORITY_ORDER.indexOf(a.sinsalId);
    const idxB = CAUTION_PRIORITY_ORDER.indexOf(b.sinsalId);
    const rankA = idxA === -1 ? 99 : idxA;
    const rankB = idxB === -1 ? 99 : idxB;
    if (rankA !== rankB) return rankA - rankB;
    return (b.riskScore || 0) - (a.riskScore || 0);
  });

  const picked = cautionHits[0];
  const def = picked ? SINSAL_DEFINITIONS[picked.sinsalId] : undefined;

  // 만약 신살 히트가 하나도 없는 희귀 원국이면 일지 충/오행 과열 기준으로 정통 안전 폴백
  const primarySinsalId = picked?.sinsalId || 'wol_sal';
  const primarySinsalName = def?.name || picked?.name || '월살';
  const primarySinsalHanja = def?.aliases?.[0] || '月煞';
  const loc = picked?.natalLocations?.[0] || 'day';
  const primarySinsalLocationKor = PILLAR_LOCATION_KOR[loc] || '일지(나 자신·배우자 자리)';

  const traditionalMeaning =
    def?.traditionalMeaning ||
    '노력에 비해 결실이 한 박자 늦어지고 답답함이 쌓이기 쉬운 기운';
  const realWorldEvent =
    def?.unfavorableContext ||
    '중요한 순간에 흐름이 정체되거나 예상치 못한 변수로 기운이 소진되는 상황';
  const reversalBenefit =
    def?.favorableContext ||
    '구조를 미리 알고 대비하면 숨은 조력자와 새로운 돌파구를 여는 무기';

  // domainMapping 1위 영역 -> 억지 합성어 없는 자연스러운 한국어 마(魔) 문장
  const domainEntries = Object.entries(def?.domainMapping || { 생활마: 50 }).sort((a, b) => b[1] - a[1]);
  const topDomainKey = domainEntries[0]?.[0] || '생활마';
  const naturalMaPhrase =
    NATURAL_MA_BY_DOMAIN[topDomainKey] ||
    '애쓴 만큼 풀리지 않고 결정적 문턱에서 자꾸 막히는 마(魔)';

  // 2027년 개인별 최대 방비월 1달 & 최고 승부월
  const { dip, peak } = compute2027PeakAndDip(session);

  const interferenceScore = Math.min(
    94,
    Math.max(66, Math.round(68 + cautionHits.length * 4 + (picked?.riskScore ? picked.riskScore * 0.15 : 8)))
  );
  const urgencyBadge =
    interferenceScore >= 82
      ? '긴급 파마(破魔) 권고'
      : interferenceScore >= 74
        ? '주의 · 선제 차단 필요'
        : '잠재 마(魔) 예방 권고';

  const clamp = (n: number) => Math.max(58, Math.min(96, Math.round(n)));
  const dayPillarText = `${dayStem}${dayBranch} 일주`;
  const innerMindHook =
    DAY_INNER_MIND_HOOK[dayStem] ||
    '겉으론 괜찮은 척 웃어넘기면서, 밤에 통장 보며 혼자 한숨 쉬는 타입이죠?';
  const moneyLeakScene =
    SINSAL_MONEY_LEAK_SCENE[primarySinsalId] ||
    '열심히 벌어서 모아놓으면, 꼭 예상 못 한 지출이나 남의 부탁으로 싹 빠져나가거든요.';
  const fallbackFactMemoLines: [string, string, string, string] = [
    innerMindHook,
    `${dayPillarText}에 ${primarySinsalLocationKor} ${primarySinsalName}이 걸려서, ${moneyLeakScene}`,
    `다른 달은 몰라도 2027년 ${dip.month}월(${dip.ganji}월)엔 큰 지출·계약·투자 무조건 멈추세요.`,
    `돈 못 버는 팔자가 아니라 구멍만 막으면 되는 사주예요. 이번엔 진짜 내 편 하나 생겼다고 생각해요.`,
  ];

  return {
    dayPillarText,
    strengthHeadline: DAY_STRENGTH_HEADLINE[dayStem] || '쉽게 흔들리지 않는 단단한 중심과 저력',
    innerMindHook,
    moneyLeakScene,
    fallbackFactMemoLines,
    primarySinsalId,
    primarySinsalName,
    primarySinsalHanja,
    primarySinsalLocationKor,
    traditionalMeaning,
    realWorldEvent,
    naturalMaPhrase,
    reversalBenefit,
    dipMonth2027: dip,
    peakMonth2027: peak,
    interferenceScore,
    urgencyBadge,
    metrics: [
      { label: `${primarySinsalName} 작용 강도`, score: interferenceScore, color: '#f87171' },
      { label: '재물·계약 누수 경계', score: clamp(interferenceScore - 3), color: '#fbbf24' },
      { label: '인간관계·구설 민감도', score: clamp(interferenceScore - 5), color: '#c084fc' },
      { label: '파마(破魔) 시 반등 잠재력', score: clamp(84 + Math.min(10, cautionHits.length * 2)), color: '#34d399' },
    ],
  };
}
