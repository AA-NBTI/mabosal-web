/**
 * 2027 정미년(丁未年) 신년운세 완결판 (29,900원) 전용 8막 스토리텔링 & 12개월 정밀 명리 엔진
 *
 * - 일간(10천간) × 일지/원국(12지지) × 용신 × 대운 × 2027 정미(丁未) 상호작용 100% 동적 산출
 * - 8막 마보살 단독 출연 (바이트 단위 중복 이미지 0%, 정중하고 위엄 있는 도사 경어체 통일)
 * - [① 명리 근거 박스 → ② 현실·심리 심층 풀이 → ③ 실전 행동 처방] 3단 구조 (즉시 렌더링 약 2만 자 이상)
 * - 1월(壬寅월)~12월(癸丑월) 전월(全月) 재물·직장·인연·길일/주의일 완비
 * - 상단 고정 탭 · 5대 신년 능력치 점수 바 · 터치형 봉인 해제 비책 4종 · 호신 개운패 카드 · AI 초장문 확장 연동
 */

import { resolveBirthDate } from '../modules/birth-date/index.js';
import { formatBirthTime } from '../modules/birth-time/index.js';
import { AppStateData } from '../state/app-state.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { AuthService } from '../state/auth-service.js';
import { TenGodsEngine } from '../../modules/saju-core/ten-gods.js';
import { getYearlyDayPicks, type DayPick } from '../../modules/daily-fortune/auspicious-day-engine.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem, TenGod } from '../../core/types.js';
import {
  buildDynamicDaewunProps,
  buildDynamicMonthlyScores,
  extractReportContext,
  YEAR_OUTLOOK_TEXT,
  type ReportMetaContext,
} from '../components/tier-templates.js';
import type { MonthlyScorePoint } from '../components/VisualCharts.js';
import { renderSplineMonthlyChart, renderGoldProgressRing } from '../components/VisualCharts.js';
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

/** 2027 천간 정화(丁火)가 의뢰인의 일간과 만날 때 발현되는 십신별 신년 테마 */
const JEONG_FIRE_TENGOD_GUIDE: Record<
  TenGod,
  {
    keyword: string;
    yearHeadline: string;
    overviewDeep: string;
    wealthDeep: string;
    careerDeep: string;
    loveDeep: string;
  }
> = {
  비견: {
    keyword: '주체성 확립 · 독자 브랜드 · 정면 승부',
    yearHeadline: '남의 기준이 아닌 나의 이름과 주관을 세워 판을 주도하는 해',
    overviewDeep:
      '2027년 천간 정화(丁火)는 의뢰인님과 같은 결의 비견(比肩) 기운으로 들어옵니다. 외부 환경에 휩쓸리던 흐름을 끊고 스스로의 주체성과 독립적 입지를 단단히 세우는 해입니다. 동료나 경쟁자가 동시에 늘어날 수 있으나, 그만큼 내 실력과 정체성이 또렷하게 부각됩니다.',
    wealthDeep:
      '재물에서는 공동 투자나 애매한 수익 배분보다 내 지분과 통제권이 명확한 단독 파이프라인이 유리합니다. 지인과의 금전 거래나 동업 제안이 들어올 때는 정(情)이 아닌 문서화된 지분율을 앞세워야 손재수를 막고 내 몫을 온전히 지킵니다.',
    careerDeep:
      '직장과 사업에서는 "대체 불가능한 나만의 전문 영역"을 선포할 최적기입니다. 팀 내에서도 내 성과가 누구의 공로인지 명확히 기록으로 남기십시오. 프리랜서·1인 기업·독립 프로젝트를 준비해 오셨다면 하반기에 실질적인 독립 발판이 마련됩니다.',
    loveDeep:
      '인연에서는 대등한 존중이 핵심입니다. 한쪽이 일방적으로 맞추는 관계는 자존심 마찰로 이어지기 쉬우며, 서로의 일과 독립된 시간을 인정해 주는 성숙한 파트너와 깊은 신뢰가 쌓입니다.',
  },
  겁재: {
    keyword: '승부수 · 경쟁 돌파 · 손재 방어',
    yearHeadline: '치열한 경쟁 한복판에서 승부수를 띄우되 지갑의 자물쇠를 단단히 채울 해',
    overviewDeep:
      '2027년 정화(丁火)는 의뢰인님께 겁재(劫財)로 작용합니다. 평소보다 추진력과 승부욕이 강하게 타오르며, 남들이 주저하는 판에서 과감히 기회를 낚아채는 폭발력이 생깁니다. 다만 과열된 경쟁심이 충동적 지출이나 무리수로 번지지 않도록 냉정한 브레이크를 함께 두어야 합니다.',
    wealthDeep:
      '겁재의 해에는 돈이 크게 들어오는 만큼 빠져나갈 구멍도 함께 열립니다. 현금이 통장에 머물면 주변의 부탁이나 충동 지출로 흩어지기 쉬우니, 수입이 생기는 즉시 쉽게 깨지 못하는 우량 자산·적립 계좌·실물 가치로 먼저 묶어두는 "선(先) 잠금 전략"이 최고의 비책입니다.',
    careerDeep:
      '경쟁 입찰, 승진 경합, 시장 점유율 싸움에서 강한 투지가 발휘됩니다. 정면 충돌로 적을 만들기보다 경쟁자를 전략적 제휴 파트너로 끌어들이는 유연함을 발휘하면 예상보다 훨씬 큰 파이를 가져올 수 있습니다.',
    loveDeep:
      '매력과 존재감이 강해져 주변에 사람이 모이지만, 삼각 구도나 자존심 기싸움에는 주의가 필요합니다. 연인·배우자에게 이기려 들기보다 먼저 한 걸음 양보하는 아량이 관계의 복을 지킵니다.',
  },
  식신: {
    keyword: '재능 만개 · 생산성 폭발 · 의식주 풍요',
    yearHeadline: '오래 갈고닦은 실력이 세상에 드러나며 밥그릇과 수익원이 넓어지는 해',
    overviewDeep:
      '2027년 정화(丁火)는 의뢰인님께 길신(吉神)인 식신(食神)의 등불을 밝혀줍니다. 머릿속에만 머물던 구상과 기술이 구체적인 상품, 콘텐츠, 실무 성과로 쏟아져 나오는 풍요로운 생산의 해입니다. 막혔던 숨통이 트이고 일상의 활력이 되살아납니다.',
    wealthDeep:
      '식신생재(食神生財), 즉 내 손끝의 전문성과 성실한 산출물이 곧장 현금 흐름으로 연결되는 정직하고 탄탄한 재물운입니다. 단기 투기보다 본업의 단가를 높이거나 꾸준히 현금이 유입되는 반복 수익 모델을 구축할 때 통장 잔고가 가장 빠르게 불어납니다.',
    careerDeep:
      '연구, 기획, 교육, 콘텐츠, 기술 개발, 서비스 고도화 등 직접 가치를 만들어내는 직무에서 압도적 호평을 받습니다. 새로운 먹거리 프로젝트를 제안하거나 포트폴리오를 세상에 공개하기에 더없이 좋은 타이밍입니다.',
    loveDeep:
      '다정하고 베푸는 에너지가 자연스럽게 흘러나와 주변 사람들이 편안하게 다가옵니다. 맛있는 식사와 소소한 일상을 함께 나눌 수 있는 따뜻하고 안정감 있는 인연이 깊어집니다.',
  },
  상관: {
    keyword: '혁신 돌파 · 탁월한 언변 · 기존 틀 타파',
    yearHeadline: '낡은 관성을 깨는 번뜩이는 감각으로 판의 규칙을 새로 쓰는 해',
    overviewDeep:
      '2027년 정화(丁火)는 의뢰인님께 상관(傷官)의 예리한 스포트라이트를 비춥니다. 남들이 보지 못하는 허점을 꿰뚫어 보고, 독보적인 기획력·언변·트렌드 감각으로 주목받는 해입니다. 다만 빛이 강한 만큼 말 한마디의 파장도 커지므로 세련된 수위 조절이 명예를 지켜줍니다.',
    wealthDeep:
      '기존의 뻔한 방식이 아니라 남다른 아이디어, 마케팅, 중개, 브랜딩, 신시장 개척에서 고수익 기회가 열립니다. 다만 기존 계약이나 법적 절차를 가볍게 여기면 위약금·구설 비용이 나갈 수 있으니 약관 검토만은 철저히 하십시오.',
    careerDeep:
      '경직된 관료적 지시 체계에 답답함을 크게 느낄 수 있습니다. 윗사람의 틀린 점을 공개 석상에서 지적하기보다 "대안 중심의 기획안"으로 포장해 제시하면, 반골이 아닌 핵심 혁신 인재로 단숨에 도약합니다.',
    loveDeep:
      '매력과 표현력이 극대화되어 강렬한 설렘을 주고받기 쉽습니다. 다만 가까운 사이일수록 날 선 직언이나 감정적 비판을 삼가고 칭찬을 앞세워야 소중한 인연에 상처를 남기지 않습니다.',
  },
  편재: {
    keyword: '무대 확장 · 유동 자산 · 큰 물줄기 포착',
    yearHeadline: '시야와 활동 반경이 넓어지며 유동 자금과 새로운 사업 기회가 밀려드는 해',
    overviewDeep:
      '2027년 정화(丁火)는 의뢰인님께 편재(偏財)의 역동적인 시장 에너지를 불어넣습니다. 한 자리에 고여 있기보다 더 넓은 시장, 새로운 고객층, 다양한 수익 채널과 연결되며 스케일이 커지는 해입니다. 타이밍 포착력과 공간 지각력이 눈에 띄게 예리해집니다.',
    wealthDeep:
      '고정 급여 외에 부수입, 인센티브, 사업 매출, 자산 매매 등 유동적인 재물 흐름이 활발해집니다. 기회 포착력이 좋으나 욕심이 과해지면 고점 추격이나 과잉 확장에 빠질 수 있으므로, 목표 수익률 도달 시 절반은 반드시 현금화해 확정 짓는 원칙을 세우십시오.',
    careerDeep:
      '영업, 무역, 유통, 플랫폼, 신규 사업 개발, 외근 및 네트워크 확장 업무에서 발군의 성적을 거둡니다. 책상 앞만 지키기보다 현장의 흐름과 외부 의사결정권자들을 직접 만날수록 큰 계약이 성사됩니다.',
    loveDeep:
      '활동 무대가 넓어지며 다채로운 매력을 지닌 이성·인연과의 만남이 활발해집니다. 솔로에게는 선택지가 넓어지는 호기이나, 기혼·연애 중이라면 에너지가 밖으로 분산되어 서운함을 사지 않도록 세심한 배려가 필요합니다.',
  },
  정재: {
    keyword: '알짜 결실 · 현금 축적 · 안정된 기반',
    yearHeadline: '헛된 거품을 걷어내고 내 통장에 찍히는 확실한 실속과 자산을 굳히는 해',
    overviewDeep:
      '2027년 정화(丁火)는 의뢰인님께 정재(正財)의 반듯하고 실속 있는 결실 기운으로 찾아옵니다. 뜬구름 잡는 이야기보다 숫자와 결과, 예측 가능한 안정성이 삶을 단단하게 지탱해 주는 해입니다. 성실히 뿌려둔 노력이 어김없이 정당한 대가로 회수됩니다.',
    wealthDeep:
      '재물 흐름의 예측 가능성과 저축·순자산 증가율이 매우 우수합니다. 새는 고정비를 정밀하게 구조조정하고, 검증된 현금 흐름 자산과 우량 포트폴리오를 차곡차곡 쌓아 올리기에 최적의 1년입니다. 일확천금 유혹만 멀리하면 연말에 가장 두둑한 결산을 맞이합니다.',
    careerDeep:
      '재무, 회계, 운영 관리, 데이터 검증, 프로젝트 완결 등 치밀함과 신뢰가 요구되는 영역에서 최고 점수를 받습니다. 화려한 구호보다 손익분기점과 실적을 숫자로 증명해 보일 때 연봉 협상과 승진에서 확실한 우위를 점합니다.',
    loveDeep:
      '가볍게 스쳐 가는 만남보다 결혼, 동반 성장, 가정의 안정처럼 현실과 미래를 함께 설계할 수 있는 진중하고 성실한 인연운이 강하게 들어옵니다.',
  },
  편관: {
    keyword: '중책 부여 · 카리스마 · 난제 돌파',
    yearHeadline: '무거운 책임과 도전을 정면으로 제압하여 더 높은 직위와 권위를 쟁취하는 해',
    overviewDeep:
      '2027년 정화(丁火)는 의뢰인님께 편관(偏官)의 강렬한 사명감과 승부 과제를 안겨줍니다. 결코 만만하고 한가한 해는 아니지만, 남들이 피하는 어려운 과제를 맡아 해결함으로써 단숨에 리더의 권위와 평판을 거머쥐는 도약의 해입니다.',
    wealthDeep:
      '돈을 좇기보다 명예와 직책, 대형 프로젝트의 성공을 먼저 잡으면 그 뒤를 따라 큰 규모의 보상이 따라오는 구조입니다. 무리한 레버리지나 과시성 지출은 철저히 금하고, 세금·법규·계약 리스크를 빈틈없이 관리해야 자산을 지킵니다.',
    careerDeep:
      '승진, 팀장·총괄 보직 발탁, 대형 클라이언트 수주, 공공·대기업 프로젝트 등 무게감 있는 감투운이 열립니다. 업무 강도가 높아질 수 있으니 모든 실무를 직접 짊어지지 말고 권한 위임과 시스템화로 체력을 방어하십시오.',
    loveDeep:
      '책임감 있고 카리스마 넘치는 인연과 강하게 끌릴 수 있습니다. 다만 일의 긴장감을 가정이나 연인에게 그대로 가져오면 관계가 경직되므로, 퇴근 후에는 의식적으로 무장을 내려놓는 부드러움이 필요합니다.',
  },
  정관: {
    keyword: '명예 상승 · 공식 인증 · 반듯한 승진',
    yearHeadline: '사회적 신뢰와 평판이 정점에 달하며 정식 직함과 안정된 궤도에 오르는 해',
    overviewDeep:
      '2027년 정화(丁火)는 의뢰인님께 정관(正官)의 품격 있는 명예와 질서를 부여합니다. 그동안 묵묵히 지켜온 원칙과 성실함이 조직과 사회로부터 공식적인 인정·합격·승진·계약으로 보답받는 반듯한 상승의 해입니다.',
    wealthDeep:
      '안정적인 급여 인상, 정식 계약 수익, 우량 기관과의 장기 거래 등 품격 있고 깨끗한 재물운이 따릅니다. 편법이나 단기 테마주보다는 정석적인 자산 배분과 신용도 관리가 더 큰 금융 혜택과 기회를 불러옵니다.',
    careerDeep:
      '취업, 이직 성공, 승진, 자격 취득, 기관 인증, 브랜드 공신력 확보에 최상의 기운이 작동합니다. 평판 조회(레퍼런스)에서 훌륭한 평가를 받게 되므로 예의와 약속 이행을 철저히 할수록 귀인이 윗자리로 끌어올려 줍니다.',
    loveDeep:
      '예의 바르고 생활 기반이 건실하며 주변에 당당히 소개할 수 있는 좋은 배필·파트너 인연이 들어옵니다. 기존 연인이라면 상견례, 약혼, 결혼 논의가 순조롭게 진전되기 좋은 해입니다.',
  },
  편인: {
    keyword: '특수 전문성 · 직관적 통찰 · 독보적 라이선스',
    yearHeadline: '남들이 따라올 수 없는 깊은 통찰과 특수 기술로 판도를 뒤집는 지략의 해',
    overviewDeep:
      '2027년 정화(丁火)는 의뢰인님께 편인(偏印)의 깊은 직관과 독창적 학문·기획 에너지를 열어줍니다. 평범한 대중 노선보다 AI, 데이터, 전략 기획, 전문 자격, 니치 마켓 등 고도의 노하우가 필요한 영역에서 남다른 해답을 찾아내는 해입니다.',
    wealthDeep:
      '육체적 노동을 갈아 넣는 돈벌이가 아니라 특허, 저작권, 전문 자문료, 기술 라이선스, 정밀 분석에 기반한 가치 투자에서 실속이 나옵니다. 다만 생각이 너무 많아져 결정 타이밍을 놓칠 수 있으니 검증 기준표를 미리 정해 두십시오.',
    careerDeep:
      '전략 기획, R&D, 컨설팅, 전문 기술직, 크리에이티브 디렉팅 및 고난도 자격 취득에 탁월한 집중력이 발휘됩니다. 주류 방식에 억지로 맞추기보다 나만의 특화 솔루션을 구축할 때 몸값이 크게 뜁니다.',
    loveDeep:
      '외적인 화려함보다 정신적 교감과 깊이 있는 대화가 통하는 상대에게 마음이 열립니다. 혼자만의 생각에 빠져 상대의 마음을 지레짐작하기보다 솔직한 감정 표현을 한 스푼 더하면 오해가 사라집니다.',
  },
  정인: {
    keyword: '문서·계약 대길 · 윗사람 후원 · 학위·자격',
    yearHeadline: '든든한 후원자와 귀한 문서운이 맞물려 삶의 안전망과 품격이 높아지는 해',
    overviewDeep:
      '2027년 정화(丁火)는 의뢰인님께 정인(正印)의 따스한 보호막과 문서의 복을 내려줍니다. 윗사람, 스승, 기관, 유력 고객의 신뢰와 후원이 따르며, 내 이름으로 된 계약서·자격증·부동산·권리 문서를 손에 쥐기 좋은 길운의 해입니다.',
    wealthDeep:
      '단기 현금 회전보다 부동산, 전월세 계약, 핵심 영업권, 장기 우량 자산 등 "문서로 남는 자산"에서 큰 이득과 안정이 따릅니다. 급하게 현금을 굴리기보다 권리 관계가 깨끗한 알짜 문서를 선점하는 전략이 유효합니다.',
    careerDeep:
      '상사나 의사결정권자의 신임을 얻어 핵심 보직이나 좋은 조건의 스카우트 제안을 받기 쉽습니다. 승진 시험, 학위, 공인 자격증, 정부 지원 사업 선정 등 공식 심사를 통과하는 운이 매우 강합니다.',
    loveDeep:
      '나를 아껴주고 정서적으로 포용해 주는 따뜻한 인연운이 흐릅니다. 가족과 주변의 축복 속에 안정적인 관계를 다지기에 좋으며, 받은 배려에 감사를 표현할수록 복이 배가됩니다.',
  },
};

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
        ? '배우자궁·생활 기반(丑)을 정미년 미토(未)가 두드려 묵은 껍질을 깨고 새 판을 여는 해'
        : '원국의 축토(丑) 창고가 미토(未)와 맞부딪히며 잠자던 자산과 환경이 역동적으로 재편되는 해',
      mechanism:
        '축미충(丑未沖)은 차가운 습토(丑)와 뜨거운 조토(未)가 만나 잠겨 있던 지장간 창고를 여는 개고(開庫) 작용을 겸합니다. 막혀 있던 현안이나 오래 미뤄둔 이사·이직·역할 정리가 한꺼번에 속도를 내며 표면화됩니다.',
      cautionPoint:
        '변화 에너지가 강한 달(특히 정미월·계축월)에 감정적으로 판을 엎으면 불필요한 마찰 비용이 생깁니다.',
      remedyAction:
        `수동적으로 밀려나지 말고 내가 먼저 공간 정돈·계약 리모델링·업무 재편을 선제적으로 주도하면 충(沖)의 충격이 오히려 막대한 개고(開庫) 발복으로 전환됩니다. 핵심 조율 열쇠는 ${yongshin}입니다.`,
    };
  }
  if (hasO) {
    return {
      badge: '오미합(午未合) · 귀인 결속과 화토 융합',
      headline: '원국의 오화(午)와 정미년 미토(未)가 육합(六合)을 이루어 협력자와 안정된 무대가 결속되는 해',
      mechanism:
        '오미합(午未合)은 태양과 대지가 맞닿듯 뜨거운 열정을 현실적 결과물과 끈끈한 파트너십으로 안착시키는 작용입니다. 혼자 고군분투하던 일에 든든한 조력자나 합이 맞는 조직이 붙습니다.',
      cautionPoint:
        '화·토 열기가 지나치게 응집되면 정에 이끌려 거절하지 못하거나 과열·번아웃이 올 수 있습니다.',
      remedyAction:
        `좋은 인연과 제휴 기회를 적극 활용하되, 공사 구분과 ${yongshin} 중심의 냉철한 손익 기준을 계약서에 명시하십시오.`,
    };
  }
  if (hasHaeMyo) {
    const hasBoth = natalBranches.includes('해') && natalBranches.includes('묘');
    return {
      badge: hasBoth ? '해묘미(亥卯未) 목국 삼합 완성' : '해묘미(亥卯未) 반합 · 성장 동맹',
      headline: hasBoth
        ? '원국의 해·묘가 2027 미토(未)를 만나 해묘미 삼합 대운국(大運局)을 완성하는 대도약의 해'
        : '원국 지지와 미토(未)가 반합을 이루어 기획·성장·확장 프로젝트가 거대한 연합군을 얻는 해',
      mechanism:
        '미토(未)는 목(木)의 창고(木庫)로서 해수·묘목과 결합할 때 장기적인 비전, 대형 협업, 신규 브랜드와 조직 확장에 강력한 상승 기류를 만듭니다.',
      cautionPoint:
        '판이 커지는 속도에 비해 세부 현금 흐름 점검이 늦어지면 외화내빈이 될 수 있습니다.',
      remedyAction:
        `연합·제휴·팀 빌딩을 통해 레버리지를 극대화하되, 단계별 수익 회수 주기를 ${yongshin} 원칙으로 짧게 관리하십시오.`,
    };
  }
  if (hasJa) {
    return {
      badge: '자미원진·천(子未怨嗔) · 디테일과 심리 관리',
      headline: '원국의 자수(子)와 정미년 미토(未)가 예리한 감수성을 깨워 정밀 검증력이 빛나는 해',
      mechanism:
        '자미(子未) 작용은 남들이 놓치는 계약의 허점과 사람의 속내를 기민하게 읽어내는 초정밀 레이더 역할을 합니다. 감사, 분석, 리스크 검증, 치밀한 협상에서 오히려 강점이 됩니다.',
      cautionPoint:
        '가까운 사람에게 서운함이 쌓이거나 확인되지 않은 추측으로 대인 피로도가 높아질 수 있습니다.',
      remedyAction:
        `예민한 직관은 업무와 계약 검증에 쏟고, 인간관계에서는 즉각적이고 담백한 소통과 ${yongshin} 휴식 루틴으로 마음의 여유를 확보하십시오.`,
    };
  }
  if (hasSul) {
    return {
      badge: '술미형·파(戌未刑破) · 전문성 제련과 구조조정',
      headline: '원국의 술토(戌)와 정미년 미토(未)가 불필요한 군더더기를 깎아내어 핵심 경쟁력만 남기는 해',
      mechanism:
        '건조한 두 토(戌·未)가 만나 낡은 관행, 비효율적 비용, 애매한 관계를 깔끔하게 수술·정비하는 프로페셔널한 조정력이 발휘됩니다.',
      cautionPoint:
        '자존심 대결이나 완벽주의 강박으로 스스로와 주변을 몰아세우면 소화기·수면 피로가 올 수 있습니다.',
      remedyAction:
        `권한과 책임을 명확히 구조조정하되, 촉촉한 유연함을 더해주는 ${yongshin} 기운으로 완급을 조절하십시오.`,
    };
  }
  return {
    badge: '정미(丁未) 화·조토 평온 유입 · 순항 조율',
    headline: '원국 지지와 급격한 충돌 없이 정미년의 온기와 현실 기반 에너지가 안정적으로 스며드는 해',
    mechanism:
      '정미년(丁未年)의 정화(촛불·집중 조명)와 미토(결실의 대지)가 원국을 무리하게 흔들지 않고, 의뢰인님이 계획한 순서대로 차분히 성과를 쌓아 올릴 수 있도록 뒷받침합니다.',
    cautionPoint:
      '큰 외부 충격이 없는 대신 안주하거나 결단을 미루면 좋은 상승 타이밍을 평범하게 흘려보낼 수 있습니다.',
    remedyAction:
      `스스로 상반기 목표 시한과 하반기 수확 지표를 명확히 걸고, ${yongshin} 기운을 적극 가동해 먼저 기회를 선점하십시오.`,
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
  stemTenGod: TenGod;
  branchTenGod: TenGod;
  roleBadge: string;
  roleTone: 'gold' | 'green' | 'blue' | 'amber';
  natalNote: string;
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

  return monthlyScores.map((pt, idx) => {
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
    if (dayBranch === clashTarget) {
      natalNote = `일지 ${dayBranch}(${BRANCH_HANJA[dayBranch] || ''})과 ${branchKor}${dayBranch}충 작용 — 환경·일정 급변 대비 및 속도 조절 필수`;
    } else if (dayBranch === harmoTarget) {
      natalNote = `일지 ${dayBranch}(${BRANCH_HANJA[dayBranch] || ''})과 ${branchKor}${dayBranch} 육합 결속 — 계약·협력·인연 성사력 급상승`;
    } else if (natalBranches.includes(clashTarget)) {
      natalNote = `원국 ${clashTarget}(${BRANCH_HANJA[clashTarget] || ''}) 지지와 충(沖) 자극 — 묵은 과제 정리 및 선제적 리스크 점검`;
    } else if (natalBranches.includes(harmoTarget)) {
      natalNote = `원국 ${harmoTarget}(${BRANCH_HANJA[harmoTarget] || ''}) 지지와 합(合) 조화 — 주변 조력과 순조로운 합의 도출`;
    }

    let roleBadge = '내실·균형 유지월';
    let roleTone: 'gold' | 'green' | 'blue' | 'amber' = 'blue';
    if (pt.isPeak) {
      roleBadge = '★ 2027 최고 승부월';
      roleTone = 'gold';
    } else if (pt.isDip) {
      roleBadge = '! 리스크 집중 방비월';
      roleTone = 'amber';
    } else if (pt.score >= 82) {
      roleBadge = '도약·수확 길월';
      roleTone = 'green';
    } else if (pt.score <= 66) {
      roleBadge = '완급·점검 조정월';
      roleTone = 'amber';
    }

    const { periodLabel, luckyDays, cautionDays } = dayPicks[idx];
    const joinDates = (days: DayPick[]): string => days.map(d => d.label).join('·');

    const oneLineAction = pt.isPeak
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
      stemTenGod,
      branchTenGod,
      roleBadge,
      roleTone,
      natalNote,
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
  '여기서 1월~12월은 양력 달이 아니라 절기로 나눈 명리의 달입니다. 달마다 실제 양력 기간을 함께 적었고, 길일과 주의일은 모두 양력 날짜입니다.';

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
  const guide = JEONG_FIRE_TENGOD_GUIDE[jeongTenGod];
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
        `### ${m.month}월 (${m.ganjiHanja}월 · ${m.solarTerm}) — ${m.score}점 [${m.roleBadge}]\n` +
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
        `### ${m.month}월 (${m.ganjiHanja}월 · ${m.solarTerm}) — ${m.score}점 [${m.roleBadge}]\n` +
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

  return `# 2027 정미년(丁未年) 신년운세 완결판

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

- **수익 극대화 달:** ${peakM.month}월 (${peakM.ganjiHanja}월, ${peakM.score}점 · ${peakM.periodLabel}) 전후로 핵심 가치 회수 및 조건 협상 추진
- **현금 방어 달:** ${dipM.month}월 (${dipM.ganjiHanja}월, ${dipM.score}점 · ${dipM.periodLabel})에는 신규 레버리지·구두 대여·충동 계약 보류
- **용신(${ctx.yongshin}) 자산 원칙:** 내 에너지가 과열되기 쉬운 ${ctx.dominantElement}식 무리수를 줄이고 ${ctx.yongshin} 기반의 문서·숫자 검증을 거친 뒤 집행하십시오.

## 3. 제3막 · 2027 직장 · 이직 · 사업 확장 승부처

${guide.careerDeep}

현재 **${ctx.geokgukName} (${ctx.shingangStatus})** 구조와 **${ctx.currentDaewunTitle}** 흐름 위에서 2027년 정미년은 "${miRel.headline}"의 전환점을 만듭니다. 감정적 이탈이 아니라 내 몸값과 R&R이 명확히 문서화되는 조건으로 판을 옮기거나 재협상하십시오.

## 4. 제4막 · 2027 연애 · 결혼 · 결정적 귀인과 인연 지도

${guide.loveDeep}

- **2027년 나를 살리는 결정적 귀인:** ${talisman.nobleTrait}
- **관계 방비 포인트:** ${miRel.cautionPoint}

## 5. 제5막 · 2027 상반기 (1월~6월) 절기별 정밀 월력

> ${MONTH_BASIS_NOTE}

${firstHalfMd}

## 6. 제6막 · 2027 하반기 (7월~12월) 절기별 정밀 월력

${secondHalfMd}

## 7. 제7막 · 2027 주의할 마(魔) 신호와 액운 차단 처방

- **원국 핵심 신호:** ${ctx.primarySinsalName} (${ctx.primarySinsalLocation}) 및 ${ctx.primaryNatalRelTitle}
- **정미년 주의 메커니즘:** ${miRel.cautionPoint}
- **액운 차단 3대 수칙:** 즉답 보류 및 서면 확인 · ${dipM.month}월 전후 무리한 보증/확장 금지 · ${ctx.yongshin} 루틴으로 과열 냉각

## 8. 제8막 · 2027 정미년 마보살 호신 개운패 (護身 開運牌)

- **수호 용신 오행:** ${ctx.yongshin} (희신: ${ctx.heeshin})
- **행운의 색상:** ${talisman.colorLabel}
- **길방(유리한 방위):** ${talisman.direction}
- **행운의 숫자:** ${talisman.numbers}
- **최고 승부월 / 집중 방비월:** ${peakM.month}월 (${peakM.ganjiHanja}월) / ${dipM.month}월 (${dipM.ganjiHanja}월)
- **공간 개운 처방:** ${talisman.spaceItem}
`;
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

function renderMonthCard(m: Year2027MonthDetail): string {
  const tonePalette = {
    gold: { border: 'rgba(242,202,80,0.65)', bg: 'rgba(242,202,80,0.08)', badgeBg: 'rgba(242,202,80,0.22)', badgeColor: '#f2ca50', scoreColor: '#f2ca50' },
    green: { border: 'rgba(52,211,153,0.42)', bg: 'rgba(16,185,129,0.05)', badgeBg: 'rgba(52,211,153,0.16)', badgeColor: '#6ee7b7', scoreColor: '#34d399' },
    blue: { border: 'rgba(148,163,184,0.26)', bg: 'rgba(15,23,42,0.72)', badgeBg: 'rgba(148,163,184,0.16)', badgeColor: '#cbd5e1', scoreColor: '#e2e8f0' },
    amber: { border: 'rgba(251,146,60,0.48)', bg: 'rgba(249,115,22,0.06)', badgeBg: 'rgba(251,146,60,0.18)', badgeColor: '#fdba74', scoreColor: '#fb923c' },
  }[m.roleTone];

  return `
    <article class="y27-month-card" style="background:${tonePalette.bg}; border:1px solid ${tonePalette.border}; border-radius:14px; padding:1.1rem 1.15rem; display:flex; flex-direction:column; gap:0.75rem;">
      <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:0.65rem; flex-wrap:wrap; padding-bottom:0.65rem; border-bottom:1px solid rgba(255,255,255,0.07);">
        <div>
          <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
            <h4 style="margin:0; font-size:1.06rem; font-weight:800; color:#ffffff;">${m.month}월 (${m.ganjiHanja}월)</h4>
            <span style="padding:0.15rem 0.55rem; border-radius:999px; background:${tonePalette.badgeBg}; color:${tonePalette.badgeColor}; font-size:0.73rem; font-weight:800;">
              ${escapeHtml(m.roleBadge)}
            </span>
          </div>
          <div style="font-size:0.78rem; color:#94a3b8; margin-top:0.2rem;">
            <strong style="color:#cbd5e1;">${escapeHtml(m.periodLabel)}</strong> · ${escapeHtml(m.solarTerm)} · 천간 <strong>${m.stemKor}(${m.stemTenGod})</strong> / 지지 <strong>${m.branchKor}(${m.branchTenGod})</strong>
          </div>
        </div>
        <div style="text-align:right;">
          <span style="font-size:1.35rem; font-weight:900; color:${tonePalette.scoreColor}; font-variant-numeric:tabular-nums;">${m.score}</span>
          <span style="font-size:0.76rem; color:#94a3b8; font-weight:700;">점</span>
        </div>
      </div>

      <div style="font-size:0.82rem; color:#fde68a; background:rgba(0,0,0,0.24); border-radius:8px; padding:0.5rem 0.7rem; line-height:1.5;">
        <strong>원국 작용:</strong> ${escapeHtml(m.natalNote)}
      </div>

      <div style="display:grid; grid-template-columns:1fr; gap:0.5rem; font-size:0.86rem; line-height:1.62; color:#e2e8f0;">
        <div><strong style="color:#f2ca50;">✦ 재물·현금:</strong> ${escapeHtml(m.wealthNote)}</div>
        <div><strong style="color:#93c5fd;">✦ 직장·사업:</strong> ${escapeHtml(m.careerNote)}</div>
        <div><strong style="color:#f9a8d4;">✦ 인연·관계:</strong> ${escapeHtml(m.loveNote)}</div>
      </div>

      <div style="display:grid; gap:0.4rem; font-size:0.8rem; line-height:1.55; padding-top:0.55rem; border-top:1px dashed rgba(255,255,255,0.08);">
        ${m.luckyDays
          .map(d => `<div style="color:#cbd5e1;"><strong style="color:#6ee7b7;">길일 ${escapeHtml(d.label)}</strong> ${escapeHtml(d.ganji)}일 · ${escapeHtml(d.reasons.join(', '))}</div>`)
          .join('')}
        ${m.cautionDays
          .map(d => `<div style="color:#cbd5e1;"><strong style="color:#fdba74;">주의일 ${escapeHtml(d.label)}</strong> ${escapeHtml(d.ganji)}일 · ${escapeHtml(d.reasons.join(', '))}</div>`)
          .join('')}
      </div>

      <div style="background:rgba(242,202,80,0.07); border-left:2.5px solid var(--primary); padding:0.55rem 0.75rem; border-radius:0 8px 8px 0; font-size:0.84rem; color:#f8fafc; line-height:1.58;">
        <strong>마보살 당부:</strong> ${escapeHtml(m.oneLineAction)}
      </div>
    </article>
  `;
}

function formatSimpleMarkdownToHtml(md: string): string {
  if (!md) return '';
  return md
    .split('\n')
    .map(raw => {
      const line = raw.trim();
      if (!line) return '';
      if (line.startsWith('### ')) {
        return `<h4 style="margin:1.1rem 0 0.45rem; font-family:var(--font-serif); font-size:1.05rem; font-weight:800; color:#f2ca50;">${escapeHtml(line.slice(4))}</h4>`;
      }
      if (line.startsWith('## ')) {
        return `<h3 style="margin:1.25rem 0 0.55rem; font-family:var(--font-serif); font-size:1.14rem; font-weight:800; color:#fff;">${escapeHtml(line.slice(3))}</h3>`;
      }
      if (line.startsWith('- ') || line.startsWith('* ')) {
        const clean = escapeHtml(line.slice(2)).replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fde68a;">$1</strong>');
        return `<div style="padding-left:0.85rem; position:relative; margin-bottom:0.35rem; font-size:0.92rem; line-height:1.72; color:#e2e8f0;"><span style="position:absolute; left:0; color:#f2ca50;">✦</span>${clean}</div>`;
      }
      const clean = escapeHtml(line).replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fde68a;">$1</strong>');
      return `<p style="margin:0 0 0.65rem; font-size:0.93rem; line-height:1.78; color:#e2e8f0; word-break:keep-all;">${clean}</p>`;
    })
    .filter(Boolean)
    .join('\n');
}

export function renderYear2027TwelveMonthAlmanacSection(state: AppStateData): string {
  const session = state.sessionState;
  const pillars = session?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
  if (!pillars) return '';
  const reportCtx = extractReportContext(state);
  const monthly2027 = buildDynamicMonthlyScores(state, 2027);
  const monthDetails = buildYear2027MonthDetails(state, reportCtx, monthly2027);

  const renderMonthWithHighlightCut = (item: Year2027MonthDetail): string => {
    let highlightCut = '';
    if (item.isPeak) {
      highlightCut = `
        <div class="msb-mobile-chapter-stage msb-sector-webtoon-stage tone-gold no-print" style="margin:0.4rem 0 0.35rem;">
          <div class="msb-mobile-media-frame">
            <img src="/assets/webtoon/scene-wealth.jpg" alt="2027 최고 승부월 ${item.month}월 마보살" class="msb-portrait-img" loading="lazy" decoding="async" />
            <div class="msb-mobile-media-top">
              <span class="msb-act-pill">2027 최고 승부월 · ${item.month}월(${escapeHtml(item.ganjiHanja)}월)</span>
            </div>
          </div>
          <div class="msb-mobile-dialogue-stack">
            <div class="gf-speech-bubble">
              <span class="gf-speaker-tag">마보살</span>
              <p>"올해 열두 달 가운데 기운이 가장 크게 열리는 정점이 바로 <strong>${item.month}월(${escapeHtml(item.ganjiHanja)}월)</strong>입니다. 미뤄두었던 계약·승부·도약을 이 달에 집중하십시오."</p>
            </div>
          </div>
        </div>
      `;
    } else if (item.isDip) {
      highlightCut = `
        <div class="msb-mobile-chapter-stage msb-sector-webtoon-stage tone-crimson no-print" style="margin:0.4rem 0 0.35rem;">
          <div class="msb-mobile-media-frame">
            <img src="/assets/webtoon/cut-04-warning.jpg" alt="2027 최대 방비월 ${item.month}월 마보살" class="msb-portrait-img" loading="lazy" decoding="async" />
            <div class="msb-mobile-media-top">
              <span class="msb-act-pill">2027 최대 방비월 · ${item.month}월(${escapeHtml(item.ganjiHanja)}월)</span>
            </div>
          </div>
          <div class="msb-mobile-dialogue-stack">
            <div class="gf-speech-bubble">
              <span class="gf-speaker-tag">마보살</span>
              <p>"반드시 기억해 두십시오. <strong>${item.month}월(${escapeHtml(item.ganjiHanja)}월)</strong>은 성급한 확장보다 내 것을 지키는 방비가 최선인 달입니다. 이 한 달만 차분히 넘기면 흐름이 다시 열립니다."</p>
            </div>
          </div>
        </div>
      `;
    }
    return `${highlightCut}${renderMonthCard(item)}`;
  };

  const quarters = [
    { label: '1분기 · 1~3월 (봄 · 판을 여는 시기)', slice: monthDetails.slice(0, 3) },
    { label: '2분기 · 4~6월 (여름 · 흐름을 키우는 시기)', slice: monthDetails.slice(3, 6) },
    { label: '3분기 · 7~9월 (가을 · 결실을 거두는 시기)', slice: monthDetails.slice(6, 9) },
    { label: '4분기 · 10~12월 (겨울 · 자산을 굳히는 시기)', slice: monthDetails.slice(9, 12) },
  ];

  return `
    <section id="pr-almanac-2027" class="paid-almanac-2027-section" style="scroll-margin-top:112px; margin:2rem 0;">
      <div style="background:linear-gradient(155deg, rgba(242,202,80,0.12), rgba(13,17,28,0.96)); border:1.5px solid rgba(242,202,80,0.38); border-radius:18px; padding:1.35rem 1.25rem; margin-bottom:1.15rem;">
        <span style="display:inline-block; padding:0.2rem 0.65rem; border-radius:999px; background:rgba(242,202,80,0.18); border:1px solid rgba(242,202,80,0.5); color:#f2ca50; font-size:0.74rem; font-weight:800; margin-bottom:0.4rem;">
          ✦ 2027 정미년(丁未年) 12절기 정밀 월력
        </span>
        <h3 style="margin:0; font-family:var(--font-serif); font-size:1.25rem; font-weight:800; color:#ffffff; line-height:1.35;">
          1월(壬寅월)부터 12월(癸丑월)까지 매달의 재물·일·인연·황금 길일
        </h3>
        <p style="margin:0.35rem 0 0; font-size:0.85rem; color:#cbd5e1; line-height:1.55;">
          ${escapeHtml(reportCtx.dayPillar)} 일주와 용신(${escapeHtml(reportCtx.yongshin)}) 기준의 2027년 4분기 행동 달력입니다. 특히 개인별 고점(승부월)과 저점(방비월) 앞의 마보살 지침을 꼭 챙겨보십시오.
        </p>
      </div>

      ${quarters
        .map(
          q => `
        <div style="margin-bottom:1.45rem;">
          <div style="font-size:0.84rem; font-weight:800; color:#f2ca50; margin-bottom:0.65rem; padding:0.45rem 0.75rem; border-radius:10px; background:rgba(242,202,80,0.08); border-left:3px solid #f2ca50;">
            ✦ ${q.label}
          </div>
          <div style="display:flex; flex-direction:column; gap:0.85rem;">
            ${q.slice.map(renderMonthWithHighlightCut).join('')}
          </div>
        </div>
      `
        )
        .join('')}
    </section>
  `;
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

  // 고유 스냅샷 토큰 자동 보장 (영구 링크 복사 및 AI 심층 초장문 저장용 — /r/:token 진입 시 2027 8막 화면 직결)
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
  const aiSections = latestSnap.llmSections || {};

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

  const guide = JEONG_FIRE_TENGOD_GUIDE[jeongTenGod];
  const miRel = analyzeMiEarthInteraction(natalBranches, dayBranch, reportCtx.yongshin);
  const monthly2027 = buildDynamicMonthlyScores(state, 2027);
  const monthDetails = buildYear2027MonthDetails(state, reportCtx, monthly2027);
  const daewunProps = buildDynamicDaewunProps(state);

  const avgScore2027 = Math.round(monthly2027.reduce((s, m) => s + m.score, 0) / monthly2027.length);
  const peakM = monthDetails.find(m => m.isPeak) || monthDetails[5];
  const dipM = monthDetails.find(m => m.isDip) || monthDetails[3];
  const secondBestM = [...monthDetails].filter(m => m.month !== peakM.month).sort((a, b) => b.score - a.score)[0] || monthDetails[8];

  const yongEl = resolvePrimaryYongshinEl(reportCtx.yongshin, reportCtx.dayMasterElement);
  const talisman = ELEMENT_TALISMAN_GUIDE[yongEl];

  // 5대 신년 능력치 점수 산출
  const clampScore = (n: number) => Math.max(64, Math.min(97, Math.round(n)));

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

  const outlook2027 = YEAR_OUTLOOK_TEXT[reportCtx.outlook2027];

  const navTabs = [
    { target: 'y27-dashboard', label: '종합 지수' },
    { target: 'y27-act-1', label: '1막 총운' },
    { target: 'y27-act-2', label: '2막 재물' },
    { target: 'y27-act-3', label: '3막 직장·사업' },
    { target: 'y27-act-4', label: '4막 인연·귀인' },
    { target: 'y27-act-5', label: '5막 1~6월' },
    { target: 'y27-act-6', label: '6막 7~12월' },
    { target: 'y27-act-7', label: '7막 액운방비' },
    { target: 'y27-act-8', label: '8막 호신개운패' },
  ];

  const renderAiDeepBlock = (partKey: 'y27_part1' | 'y27_part2' | 'y27_part3' | 'y27_part4', title: string) => {
    const savedMd = aiSections[partKey] || '';
    const modelName = latestSnap.generationMeta?.modelsUsed?.[partKey] || '';
    return `
      <div class="y27-ai-slot" data-y27-ai-slot="${partKey}" style="margin-top:1.1rem; border-radius:13px; border:1px solid rgba(96,165,250,0.32); background:rgba(15,23,42,0.78); padding:1rem 1.15rem;">
        <div class="no-print" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.55rem;">
          <div style="font-size:0.81rem; color:#dbeafe;">
            <strong style="color:#93c5fd;">✦ 마보살 AI 초장문 맞춤 첨삭 · ${escapeHtml(title)}</strong>
            ${
              savedMd
                ? `<span style="margin-left:0.4rem; color:#6ee7b7; font-size:0.75rem;">(적용 완료${modelName ? ` · ${escapeHtml(modelName)}` : ''})</span>`
                : `<div style="color:#94a3b8; font-size:0.77rem; margin-top:0.15rem;">원국 데이터를 바탕으로 마보살이 약 3,000~5,000자 분량의 개인화 심층 해설을 즉석에서 추가 집필합니다.</div>`
            }
          </div>
          <button
            type="button"
            class="btn-y27-ai-generate"
            data-y27-token="${escapeHtml(latestSnap.token)}"
            data-y27-part="${partKey}"
            style="padding:0.48rem 0.9rem; border-radius:8px; border:1px solid rgba(242,202,80,0.55); background:rgba(242,202,80,0.16); color:#f2ca50; font-size:0.79rem; font-weight:800; cursor:pointer;"
          >
            ${savedMd ? '심층 첨삭 다시 받기 ↻' : '마보살 심층 첨삭 펼치기 →'}
          </button>
        </div>
        <div class="y27-ai-output" id="y27-ai-out-${partKey}" style="${savedMd ? 'margin-top:0.9rem; padding-top:0.9rem; border-top:1px solid rgba(255,255,255,0.08);' : 'display:none;'}">
          ${savedMd ? formatSimpleMarkdownToHtml(savedMd) : ''}
        </div>
      </div>
    `;
  };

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

      ${renderSplineMonthlyChart({
        yearTitle: '2027 정미년(丁未年)',
        subTitle: '1월(壬寅)~12월(癸丑) 12절기 에너지 파동 곡선 · 1월은 양력 2월 초에 시작합니다',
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
            <div>✦ <strong>최고 승부 타이밍:</strong> 에너지가 정점에 달하는 <strong>${peakM.month}월 (${peakM.ganjiHanja}월, ${peakM.score}점 · ${peakM.periodLabel})</strong>과 보조 상승기인 <strong>${secondBestM.month}월 (${secondBestM.ganjiHanja}월, ${secondBestM.score}점 · ${secondBestM.periodLabel})</strong>에 핵심 결단을 배치하십시오.</div>
            <div>✦ <strong>최우선 수비 구간:</strong> <strong>${dipM.month}월 (${dipM.ganjiHanja}월, ${dipM.score}점 · ${dipM.periodLabel})</strong>에는 무리한 확장 대신 기존 성과를 잠그고 컨디션을 정비하십시오.</div>
          </div>
        </div>

        ${renderAiDeepBlock('y27_part1', '제1막 2027 총운 & 대운 교차 정밀 풀이')}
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
          `<strong>수익 보존 핵심 용신:</strong> <strong>${escapeHtml(reportCtx.yongshin)}</strong> 원칙(숫자 검증·분할 운용·문서화)을 지킬 때 순자산 축적률이 최고조에 달합니다.`,
        ])}

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">1. 2027년 돈이 붙는 고유 수익 파이프라인</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.9rem; word-break:keep-all;">
          ${escapeHtml(guide.wealthDeep)}
        </p>

        <h3 style="font-family:var(--font-serif); font-size:1.12rem; color:#f2ca50; margin:1rem 0 0.5rem;">2. 상·하반기 자금 운용 리듬</h3>
        <p style="font-size:0.93rem; line-height:1.8; color:#e2e8f0; margin:0 0 0.5rem; word-break:keep-all;">
          상반기에는 기존 고정비 누수와 수익성이 낮은 일감을 과감히 덜어내어 현금 체력을 비축하고, <strong>${peakM.month}월(${peakM.ganjiHanja}월)</strong>과 <strong>${secondBestM.month}월(${secondBestM.ganjiHanja}월)</strong>의 상승 파도에서 단가 인상·핵심 계약·자산 재배치를 실행하는 2단 호흡이 가장 안전하고 강력합니다.
        </p>

        ${renderSealRevealCard(
          'wealth-vault',
          '봉인 비책 01 · 재물 금고',
          `${userName}님의 2027 통장 누수 차단 3원칙 & 금전 길월 열기`,
          '충동 지출·지인 거래·투자 타이밍에서 반드시 지켜야 할 시크릿 룰',
          `
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><strong style="color:#f2ca50;">1. 선(先) 잠금 계좌 분리:</strong> 수입이 들어온 당일 30% 이상을 손대기 어려운 별도 자산 계좌(${escapeHtml(reportCtx.yongshin)} 용신 기준 안전·우량 자산)로 즉시 이체해 유동 현금 착시를 없애십시오.</div>
              <div><strong style="color:#f2ca50;">2. ${dipM.month}월 (${dipM.ganjiHanja}월) 금전 주의보:</strong> 이 달에는 지인의 금전 대여 요청, 공동 투자 권유, 급한 레버리지 베팅에 절대 서명하지 마십시오. "이미 정기 자산에 묶여 있다"는 한마디가 수천만 원을 지킵니다.</div>
              <div><strong style="color:#f2ca50;">3. 수확 확정 시점:</strong> <strong>${peakM.month}월 (${peakM.ganjiHanja}월)</strong>에는 미수금 회수, 연봉·단가 인상 협상, 수익 실현에 적극 나서십시오.</div>
            </div>
          `
        )}

        ${renderAiDeepBlock('y27_part2', '제2·3막 2027 재물·투자 & 커리어 승부처 심층 풀이')}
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
              <div><strong style="color:#34d399;">✦ 전진·협상 최적기:</strong> <strong>${peakM.month}월 (${peakM.ganjiHanja}월)</strong> 및 <strong>${secondBestM.month}월 (${secondBestM.ganjiHanja}월)</strong>에는 이력서 오픈, 스카우트 응대, 신규 계약 체결, 프로젝트 런칭의 성사율이 가장 높습니다.</div>
              <div><strong style="color:#fb923c;">✦ 감정적 퇴사 금지기:</strong> <strong>${dipM.month}월 (${dipM.ganjiHanja}월)</strong>에 올라오는 피로감으로 당일 사직이나 계약 파기를 선언하면 불리한 조건으로 옮기게 됩니다. 최소 3주만 호흡을 늦추고 대안을 먼저 손에 쥔 뒤 움직이십시오.</div>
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
              <div><strong style="color:#f472b6;">✦ 인연이 깊어지는 시기:</strong> 인간관계의 합과 매력이 살아나는 <strong>${peakM.month}월 (${peakM.ganjiHanja}월)</strong>과 <strong>${secondBestM.month}월 (${secondBestM.ganjiHanja}월)</strong>의 만남과 제안을 눈여겨보십시오.</div>
              <div><strong style="color:#94a3b8;">✦ 거리를 둘 인연:</strong> 구체적 근거 없이 급박함만 조성하며 감정적 동조나 금전·보증을 요구하는 사람은 초기에 정중히 선을 그으십시오.</div>
            </div>
          `
        )}

        ${renderAiDeepBlock('y27_part3', '제4막 2027 연애·결혼·귀인 인연법 심층 풀이')}
      </div>
    </section>

    <!-- ==================== 제5막: 상반기 1~6월 월력 ==================== -->
    <section class="y27-act-card" style="margin-bottom:2rem;">
      ${renderActStageHeader({
        actNo: 5,
        actId: 'y27-act-5',
        image: '/assets/chapters/ch-03.jpg',
        badge: '상반기 정밀 월력 · 1월~6월 (壬寅~丁未)',
        title: `2027 상반기 6개월, 판을 깔고 상승 기류를 선점하라`,
        subtitle: `입춘(1월 임인월)부터 소서(6월 정미월)까지 매달의 재물·일·인연·길일`,
        dialogue1: `한 해의 성패는 상반기 여섯 달에 어떤 씨앗을 심고 어느 달에 속도를 높이느냐에서 절반 이상 결정됩니다.`,
        dialogue2: `1월부터 6월까지 단 한 달도 빠짐없이 길일과 주의일, 행동 지침을 적어두었으니 매달 초 반드시 펼쳐보십시오.`,
      })}
      <p style="margin:0 0 0.9rem; padding:0.6rem 0.8rem; border-radius:10px; background:rgba(96,165,250,0.08); border:1px solid rgba(96,165,250,0.28); font-size:0.82rem; line-height:1.6; color:#cbd5e1; word-break:keep-all;">${MONTH_BASIS_NOTE}</p>
      <div style="display:flex; flex-direction:column; gap:0.9rem;">
        ${monthDetails.slice(0, 6).map(renderMonthCard).join('')}
      </div>
    </section>

    <!-- ==================== 제6막: 하반기 7~12월 월력 ==================== -->
    <section class="y27-act-card" style="margin-bottom:2rem;">
      ${renderActStageHeader({
        actNo: 6,
        actId: 'y27-act-6',
        image: '/assets/chapters/ch-22.jpg',
        badge: '하반기 정밀 월력 · 7월~12월 (戊申~癸丑)',
        title: `2027 하반기 6개월, 결실을 거두고 내년의 성벽을 쌓다`,
        subtitle: `입추(7월 무신월)부터 소한(12월 계축월)까지 수확과 리스크 방비 캘린더`,
        dialogue1: `하반기는 금(金)·수(水) 절기로 넘어가며 상반기에 벌여둔 일들이 실제 숫자와 계약, 결실로 판가름 나는 시기입니다.`,
        dialogue2: `7월부터 12월까지 어느 달에 수확을 확정 짓고 어느 달에 몸을 낮춰야 하는지 세밀하게 짚어드리겠습니다.`,
      })}
      <p style="margin:0 0 0.9rem; padding:0.6rem 0.8rem; border-radius:10px; background:rgba(96,165,250,0.08); border:1px solid rgba(96,165,250,0.28); font-size:0.82rem; line-height:1.6; color:#cbd5e1; word-break:keep-all;">${MONTH_BASIS_NOTE}</p>
      <div style="display:flex; flex-direction:column; gap:0.9rem;">
        ${monthDetails.slice(6, 12).map(renderMonthCard).join('')}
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
          화·토 기운이 겹치는 여름철(양력 5~7월)과 에너지 저점인 <strong>${dipM.month}월</strong>에는 수면의 질 저하, 소화기 피로, 긴장성 두통이 오기 쉽습니다. 심야 스마트폰 노출을 줄이고 <strong>${escapeHtml(reportCtx.yongshin)}</strong> 기운을 채우는 수분 섭취·가벼운 산책·호흡 이완을 일상 루틴으로 고정하십시오. <small style="color:#94a3b8;">(※ 신체 증상이나 질환이 있을 때는 반드시 전문 의료진의 진료를 우선하시기 바랍니다.)</small>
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
              <div><strong style="color:#f2ca50;">3. 용신(${escapeHtml(reportCtx.yongshin)}) 스위치 가동:</strong> ${escapeHtml(talisman.spaceItem)}을(를) 가까이 두어 일상의 오행 밸런스를 맞추십시오.</div>
            </div>
          `
        )}

        ${renderAiDeepBlock('y27_part4', '제5~8막 하반기 승부수 & 정미년 마(魔) 방비 최종 비책')}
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
            2027 핵심 기류: <strong style="color:#f2ca50;">${escapeHtml(guide.keyword)}</strong> · 열두 달 평균 ${avgScore2027}점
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
            <div style="font-size:0.73rem; color:#94a3b8; margin-bottom:0.2rem;">최고 승부월 / 집중 방비월</div>
            <div style="font-size:0.88rem; font-weight:800;">
              <span style="color:#34d399;">${peakM.month}월(${peakM.ganjiHanja})</span>
              <span style="color:#64748b;"> / </span>
              <span style="color:#fb923c;">${dipM.month}월(${dipM.ganjiHanja})</span>
            </div>
          </div>
        </div>

        <div style="background:rgba(242,202,80,0.09); border:1px solid rgba(242,202,80,0.35); border-radius:12px; padding:0.95rem 1rem; text-align:center;">
          <div style="font-size:0.74rem; font-weight:800; color:#f2ca50; margin-bottom:0.3rem;">✦ 2027 마보살 수호 비결 (守護 秘訣) ✦</div>
          <p style="margin:0; font-family:var(--font-serif); font-size:0.96rem; font-weight:700; color:#ffffff; line-height:1.62; word-break:keep-all;">
            "${escapeHtml(guide.yearHeadline)}. ${dipM.month}월에는 욕심을 덜어 내실을 잠그고, ${peakM.month}월의 상승 파도에 ${escapeHtml(reportCtx.yongshin)}의 기준으로 과감히 승부하십시오."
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
