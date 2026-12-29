/**
 * 마보살 정통 명리 동적 심층 서사 엔진 (DynamicMabosalNarrativeEngine)
 *
 * - 고정 일반론 텍스트를 완전히 대체하여, 주도 십신 5그룹(비겁·식상·재성·관성·인성) ×
 *   5오행(목·화·토·금·수) × 10일간(갑~계) × 신강/신약 × 용신 조합에 따라
 *   직업·재물·연애·인간관계·가족·건강·개운 처방이 실제로 완전히 다르게 생성됩니다.
 * - 전 구간 품격 있는 마보살 도사 경어체(~입니다 / ~하십시오 / ~짚어드리겠습니다)로 통일합니다.
 */

import { pickJosa } from '../modules/text/josa.js';
import type { ReportMetaContext } from './tier-templates.js';

export type TenGodKey = '비겁' | '식상' | '재성' | '관성' | '인성';
export type ElementKey = '목' | '화' | '토' | '금' | '수';

function resolveTenGodKey(label: string): TenGodKey {
  if (label.includes('식상') || label.includes('식신') || label.includes('상관')) return '식상';
  if (label.includes('재성') || label.includes('편재') || label.includes('정재')) return '재성';
  if (label.includes('관성') || label.includes('편관') || label.includes('정관')) return '관성';
  if (label.includes('인성') || label.includes('편인') || label.includes('정인')) return '인성';
  return '비겁';
}

function resolveElementKey(label: string, fallback: ElementKey = '토'): ElementKey {
  const m = String(label || '').match(/[목화토금수]/);
  return m ? (m[0] as ElementKey) : fallback;
}

const DAY_MASTER_ESSENCE: Record<string, { metaphor: string; coreDrive: string; blindSpot: string }> = {
  갑: {
    metaphor: '하늘을 향해 곧게 뻗어 오르는 거목(巨木)',
    coreDrive: '새로운 판을 열고 앞장서서 이끄는 개척 정신과 자존심',
    blindSpot: '한번 고집을 세우면 유연하게 꺾지 못해 돌아갈 길을 스스로 막는 경향',
  },
  을: {
    metaphor: '바람에 흔들리되 결코 부러지지 않는 덩굴과 난초(草木)',
    coreDrive: '상황의 결을 읽고 끈질기게 뿌리를 내리는 현실 적응력과 외유내강',
    blindSpot: '겉으로 양보하며 속으로 서운함을 쌓다가 어느 날 갑자기 마음을 닫는 패턴',
  },
  병: {
    metaphor: '온 세상을 환히 비추는 정오의 태양(太陽)',
    coreDrive: '숨김없는 열정, 존재감, 사람들의 시선을 모으는 직관적 리더십',
    blindSpot: '초반 화력을 지나치게 쏟아부은 뒤 마무리가 지치거나 감정이 얼굴에 그대로 드러나는 점',
  },
  정: {
    metaphor: '어둠 속을 정교하게 밝히는 촛불과 용광로의 불꽃(燭火)',
    coreDrive: '한 분야를 깊게 파고드는 집중력, 섬세한 감수성, 따뜻한 헌신',
    blindSpot: '마음속 불씨가 예민하게 흔들릴 때 스스로를 태우며 과도하게 염려하는 경향',
  },
  무: {
    metaphor: '비바람에도 흔들리지 않는 웅장한 태산(泰山)',
    coreDrive: '사람과 자산을 품어내는 묵직한 신용, 중심을 잡는 중재력',
    blindSpot: '변화가 필요한 시점에도 관성을 지키려다 좋은 타이밍을 한 박자 늦추는 점',
  },
  기: {
    metaphor: '만물을 길러내는 비옥한 논밭과 정원의 흙(田園土)',
    coreDrive: '실속을 챙기는 세밀한 관리력, 다정하면서도 현실적인 조율 능력',
    blindSpot: '타인의 시선과 걱정을 대신 떠안느라 정작 본인의 실속을 뒤로 미루는 습관',
  },
  경: {
    metaphor: '단단히 단련되어 승부를 가르는 강철과 원석(鋼鐵)',
    coreDrive: '옳고 그름을 단칼에 가르는 결단력, 의리, 위기 속 돌파력',
    blindSpot: '기준이 너무 선명해 주변의 사소한 어긋남을 참지 못하고 직설적으로 부딪히는 점',
  },
  신: {
    metaphor: '정밀하게 세공되어 빛나는 보석과 명검(寶石)',
    coreDrive: '남들이 못 보는 결점을 짚어내는 예리한 안목, 완벽주의, 자존감',
    blindSpot: '스스로에게 지나치게 가혹한 잣대를 들이대어 완벽하지 않으면 시작을 미루는 경향',
  },
  임: {
    metaphor: '모든 강물을 받아들이며 유유히 흐르는 큰 바다(大海)',
    coreDrive: '스케일이 큰 구상력, 유연한 포용력, 시대의 흐름을 읽는 지혜',
    blindSpot: '생각의 폭이 너무 넓어 실행의 물꼬를 하나로 모으지 못하고 에너지가 흩어지는 점',
  },
  계: {
    metaphor: '대지를 조용히 적시며 스며드는 봄비와 이슬(甘露水)',
    coreDrive: '사람의 속내와 빈틈을 꿰뚫는 깊은 통찰력, 기획력, 섬세한 전략',
    blindSpot: '머릿속 시뮬레이션이 지나치게 많아져 행동으로 옮기기 전에 스스로 지쳐버리는 패턴',
  },
};

/** dayMaster 는 '갑목'처럼 오행이 붙어 들어오므로 첫 글자(천간)로 찾는다 */
export function resolveDayMasterEssence(dayMaster: string): { metaphor: string; coreDrive: string; blindSpot: string } {
  const essence = DAY_MASTER_ESSENCE[String(dayMaster || '').charAt(0)];
  if (!essence) throw new Error(`알 수 없는 일간입니다: ${dayMaster}`);
  return essence;
}

const CAREER_BY_TENGOD: Record<
  TenGodKey,
  {
    stage: string;
    strength: string;
    pitfall: string;
    strategy: string;
    fields: string;
  }
> = {
  비겁: {
    stage: '누군가의 지시를 그대로 따르기보다 스스로 판의 주도권을 쥐고 승부하는 무대',
    strength: '독립적인 추진력과 경쟁 상황에서 오히려 집중력이 살아나는 승부사 기질이 뚜렷합니다. 남이 만들어 둔 틀 안에 머물기보다 자기 이름과 브랜드를 걸고 결과를 낼 때 가장 크게 성장합니다.',
    pitfall: '주변과 공을 나누거나 역할을 위임하는 데 서툴러, 중요한 일일수록 혼자 다 떠안고 지쳐버리는 흐름이 반복되기 쉽습니다. 또한 자존심이 건드려지면 실익이 남는 판도 단번에 접어버릴 위험이 있습니다.',
    strategy: '직접 모든 실무를 끌어안기보다 핵심 의사결정과 대외 주도권은 본인이 쥐되, 반복 실무는 파트너나 시스템에 나누어 맡기십시오. 내 이름이 곧 신뢰가 되는 전문 영역을 좁혀 깊게 파는 것이 가장 유리합니다.',
    fields: '1인 전문 브랜드 · 창업 및 독립 사업 · 프리랜서 전문직 · 영업·협상 총괄 · 스포츠/퍼포먼스 · 프로젝트 디렉팅',
  },
  식상: {
    stage: '고정된 매뉴얼을 반복하는 자리보다 내 감각·언어·기술로 새로운 가치를 빚어내는 무대',
    strength: '남들이 보지 못하는 포인트를 짚어내고 말·글·콘텐츠·기술로 풀어내는 표현력과 기획력이 탁월합니다. 틀에 박힌 업무에서는 금세 생기를 잃지만, 창의성과 자율성이 주어지면 압도적인 결과물을 만들어냅니다.',
    pitfall: '아이디어와 시작은 화려하지만 뒷심이 떨어지거나, 불합리한 권위와 규칙을 참지 못해 직설적인 한마디로 공들여 쌓은 평판을 깎아먹는 순간을 각별히 경계하셔야 합니다.',
    strategy: '재능을 사방으로 흩뿌리지 말고, 시장이 기꺼이 돈을 지불하는 대표 상품·콘텐츠·기술 1~2가지로 정교하게 다듬어 반복 수익 구조를 만드십시오. 표현하기 전 한 박자만 걸러내면 귀인의 후원까지 따릅니다.',
    fields: '콘텐츠·미디어·브랜딩 · 디자인·기획 · 교육·강의·컨설팅 · IT 개발·서비스 제작 · 외식·라이프스타일 창업',
  },
  재성: {
    stage: '추상적 명분보다 숫자와 성과, 자원의 흐름이 선명하게 손에 잡히는 현실의 무대',
    strength: '돈과 시장의 흐름을 읽는 감각이 빠르고, 흩어져 있는 자원·사람·기회를 엮어 실질적인 결과물로 전환하는 실행력이 돋보입니다. 목표가 분명해지면 누구보다 민첩하고 현실적으로 움직입니다.',
    pitfall: '눈앞의 기회와 이익에 시선이 분산되어 여러 일을 동시에 벌였다가 체력과 자금이 쪼개지는 패턴이 생기기 쉽습니다. 또한 결과에 지나치게 매달리면 가까운 사람과의 신뢰를 놓칠 수 있습니다.',
    strategy: '판의 개수를 늘리기보다 수익률과 지속성이 검증된 핵심 수익원 2개 이내에 화력을 집중하십시오. 큰 계약이나 확장 앞에서는 반드시 객관적인 손익표와 회수 기간을 먼저 점검하는 습관이 거부가 되는 열쇠입니다.',
    fields: '비즈니스 개발·유통·무역 · 금융·투자·자산관리 · 부동산·개발 · 커머스 운영 · 사업 총괄 및 수익화 전략',
  },
  관성: {
    stage: '책임과 권한, 명예와 신뢰가 차곡차곡 쌓여 큰 조직이나 시스템을 움직이는 무대',
    strength: '약속과 원칙을 지키는 신뢰감이 두텁고, 복잡한 상황에서도 질서를 세우고 조직을 안정적으로 이끄는 관리·운영 역량이 뛰어납니다. 시간이 흐를수록 직함과 평판이 곧 강력한 자산이 됩니다.',
    pitfall: '책임감이 지나치게 강해 남의 몫까지 떠안고 스스로를 압박하거나, 체면과 평가에 묶여 이미 맞지 않는 자리에서 너무 오래 버티며 기운을 소진하는 함정에 빠지기 쉽습니다.',
    strategy: '단순히 성실하게 버티는 사람을 넘어, 기준을 설계하고 권한을 위임받는 리더의 자리로 올라서십시오. 내 노력이 정당한 직위·보상·명예로 환산되는 무대인지 주기적으로 냉정히 점검해야 합니다.',
    fields: '대기업·공공기관 핵심 관리 · 법무·세무·회계·감사 · 조직 운영·인사·전략 · 의료·전문 자격직 · 브랜드 총괄',
  },
  인성: {
    stage: '깊은 통찰과 지식, 축적된 노하우로 사람의 마음을 읽고 해답을 제시하는 무대',
    strength: '배움의 속도가 빠르고 복잡한 정보를 구조화해 본질을 꿰뚫어 보는 지혜가 깊습니다. 단기 유행에 휩쓸리지 않고 자격·학위·저작·전문 노하우를 쌓아 올릴수록 대체 불가능한 권위가 생깁니다.',
    pitfall: '완벽한 준비를 갖추려다 정작 세상에 내놓는 실행 시기를 놓치거나, 머릿속 고민이 꼬리를 물어 현장의 감각과 멀어지는 현상을 가장 조심하셔야 합니다.',
    strategy: '70%만 준비되어도 먼저 시장과 사람 앞에 꺼내어 검증받으십시오. 머릿속의 지식을 문서·강의·자문·디지털 자산으로 바깥에 꺼내는 순간부터 명예와 재물이 동시에 열립니다.',
    fields: '연구·전략·데이터 분석 · 교육·출판·코칭 · 심리·상담·힐링 · 전문 자격·학술 · 지식 IP 및 아카이브 비즈니스',
  },
};

const WEALTH_BY_TENGOD: Record<
  TenGodKey,
  {
    flow: string;
    accumulation: string;
    leakage: string;
    rule: string;
  }
> = {
  비겁: {
    flow: '재물이 남의 손에서 떨어지는 구조가 아니라, 본인의 실력과 추진력으로 직접 시장을 뚫어 가져오는 자수성가형 물길입니다.',
    accumulation: '고정 월급 하나에만 안주하기보다 성과 인센티브, 독립 사업, 본인 명의의 전문 기술·지분처럼 노력과 결과가 정비례하는 통로에서 큰돈이 열립니다.',
    leakage: '지인 보증, 체면 치레용 과지출, 검증 없는 공동 투자나 동업 분쟁으로 모은 돈이 한 번에 빠져나가는 군겁쟁재(群劫爭財)의 틈을 반드시 막아야 합니다.',
    rule: '현금을 손에 쥐고 있으면 주변 부탁이나 충동으로 새기 쉬우므로, 수익이 들어오는 즉시 본인 단독 명의의 부동산·장기 적립·안전 자산으로 묶어두는 구조가 가장 유리합니다.',
  },
  식상: {
    flow: '재물이 가만히 쌓이기보다 나의 아이디어·말·기술·콘텐츠가 세상으로 흘러나갈 때 그 대가로 되돌아오는 생재(生財)의 물길입니다.',
    accumulation: '단발성 노동 소득보다 한 번 잘 만들어 둔 상품·콘텐츠·브랜드·기술이 반복해서 수익을 불러오는 구조로 전환할 때 자산이 가파르게 불어납니다.',
    leakage: '기분 전환용 소비, 준비되지 않은 신규 프로젝트에 대한 과잉 선투자, 그리고 수익 정산과 세무·계약 관리를 느슨하게 두는 데서 누수가 발생합니다.',
    rule: '창작과 실행은 본인이 주도하되, 수익이 발생하면 최소 30% 이상은 건드리지 않는 별도 계좌로 자동 분리하십시오. “잘 버는 재주”에 “단단히 묶는 그릇”만 더하면 큰 부를 이룹니다.',
  },
  재성: {
    flow: '돈의 냄새와 기회의 틈을 본능적으로 포착하는 타고난 상재(商財)의 물길로, 자산의 순환 속도가 빠른 편입니다.',
    accumulation: '거래·유통·투자·사업 확장처럼 자본을 굴려 더 큰 가치를 만드는 판에서 강점을 발휘합니다. 정보력과 인맥이 곧 현금 흐름으로 직결됩니다.',
    leakage: '확신이 과해져 무리한 레버리지(대출·신용)를 쓰거나, 한 번에 크게 만회하려는 조급함 때문에 변동성이 큰 곳에 자금을 몰아넣는 실수를 경계해야 합니다.',
    rule: '전체 자산을 ‘절대 잃지 않을 방어 자산(60%)’과 ‘기회를 노리는 공격 자산(40%)’으로 명확히 나누십시오. 욕심을 한 뼘만 줄이면 들어온 재물이 평생의 반석으로 굳어집니다.',
  },
  관성: {
    flow: '신용과 직위, 안정적인 제도권 기반을 통해 꾸준하고 예측 가능하게 쌓여가는 정재·명예 연계형 물길입니다.',
    accumulation: '단기 투기나 일확천금과는 결이 맞지 않으며, 전문 커리어의 몸값 상승, 장기 우량 자산, 계약과 신뢰가 축적된 안정 수익원에서 가장 큰 부가 완성됩니다.',
    leakage: '지위 유지와 품위 유지를 위한 고정비 비대화, 거절하지 못해 떠안는 가족·주변의 경제적 부담이 은근히 자산을 갉아먹기 쉽습니다.',
    rule: '불확실한 단타보다 연봉·사업 단가를 올리는 본업 경쟁력과 세금·계약이 투명한 우량 자산에 집중하십시오. 신용이 곧 현금이 되는 사주이므로 작은 약속도 어기지 않는 것이 최고의 재테크입니다.',
  },
  인성: {
    flow: '몸으로 뛰는 돈보다 문서·계약·지식·부동산·권리금처럼 ‘이름과 권리’가 담긴 자산에서 크게 열리는 문서 재물형 물길입니다.',
    accumulation: '부동산 등기, 자격증, 저작권, 브랜드 상표, 장기 배당·이자처럼 시간이 지날수록 가치가 무르익는 자산과 궁합이 아주 깊습니다.',
    leakage: '현실 감각이 느슨해져 시세를 꼼꼼히 따지지 않고 감정이나 지인의 말만 믿고 계약하거나, 지나친 신중함 때문에 좋은 매수 기회를 눈앞에서 놓치는 아쉬움이 따릅니다.',
    rule: '큰돈이 오가는 문서와 계약은 반드시 제3자의 객관적 데이터로 두 번 검증하십시오. 머릿속의 기획을 실제 계약서와 자산 명의로 옮길 때 재물운이 비로소 활짝 열립니다.',
  },
};

const LOVE_BY_TENGOD: Record<
  TenGodKey,
  {
    pattern: string;
    idealPartner: string;
    friction: string;
    advice: string;
  }
> = {
  비겁: {
    pattern: '사랑에서도 주관이 뚜렷해 스스로 마음이 움직여야 시작하며, 한번 내 사람이라 여긴 상대에게는 의리와 보호 본능이 강하게 작동합니다.',
    idealPartner: '서로의 독립적인 영역과 자존심을 존중해 주면서도, 대화가 통하고 나란히 어깨를 맞대고 성장할 수 있는 당당한 파트너와 가장 오래 갑니다.',
    friction: '서로 주도권을 쥐려다 사소한 말싸움이 자존심 대결로 번지거나, 내 방식대로 상대를 이끌려다 답답함을 줄 수 있습니다.',
    advice: '이기는 논리보다 마음을 여는 한마디가 관계를 지킵니다. 가까운 사람에게만큼은 승부욕을 내려놓고 약한 속내도 솔직히 나누어 보십시오.',
  },
  식상: {
    pattern: '감정 표현이 솔직하고 다정하며, 함께 웃고 대화하고 새로운 경험을 나누는 설렘이 살아 있어야 사랑의 온도가 유지됩니다.',
    idealPartner: '나의 말과 감성을 귀 기울여 들어주고, 꽉 막힌 통제보다 여유와 유머로 품어줄 수 있는 따뜻한 성품의 인연이 복을 부릅니다.',
    friction: '서운함이 쌓였을 때 날카로운 말로 상대의 허점을 찔러 상처를 주거나, 권태가 찾아오면 마음이 빠르게 식어버리는 패턴을 조심해야 합니다.',
    advice: '감정이 뜨거울 때 바로 말로 쏟아내기보다 하루만 숨을 고르십시오. 다정한 표현력은 이미 충분하니, 일관된 믿음과 안정감만 더하면 평생의 귀인을 얻습니다.',
  },
  재성: {
    pattern: '상대방의 현실적인 감각, 센스, 생활력을 세심하게 살피며, 말뿐인 로맨스보다 실제 행동과 배려로 사랑을 확인하려는 성향이 강합니다.',
    idealPartner: '생활 리듬이 안정적이고 경제·현실 감각이 균형 잡혀 있으며, 서로의 일과 목표를 든든히 응원해 주는 성숙한 인연과 깊은 결실을 맺습니다.',
    friction: '바쁜 일과 현실 문제에 치여 정서적 대화가 줄어들거나, 상대를 챙긴다는 명분으로 과도하게 간섭하며 서로 지치는 흐름을 경계하셔야 합니다.',
    advice: '조건과 효율을 따지는 계산기를 사랑 앞에서는 잠시 내려놓으십시오. 함께 보내는 소소한 시간과 진심 어린 칭찬이 인연의 수명을 두 배로 늘립니다.',
  },
  관성: {
    pattern: '가벼운 만남보다 책임감 있고 신뢰할 수 있는 관계를 지향하며, 한번 인연을 맺으면 쉽게 흔들리지 않고 끝까지 지키려는 성실함이 돋보입니다.',
    idealPartner: '약속을 가볍게 여기지 않고 품격과 예의를 갖추었으며, 삶의 방향성이 분명해 서로에게 든든한 울타리가 되어주는 인연과 잘 맞습니다.',
    friction: '상대에게 기대하는 기준이 높아 속으로 실망을 쌓거나, 마음을 표현하는 데 서툴러 무뚝뚝하고 차갑다는 오해를 사기 쉽습니다.',
    advice: '완벽한 모범 답안처럼 대하기보다 때로는 빈틈과 다정함을 드러내십시오. 내 마음을 말로 표현해 주는 순간 관계의 긴장이 눈 녹듯 풀립니다.',
  },
  인성: {
    pattern: '겉모습보다 마음의 깊이와 정신적 교감을 가장 중시하며, 상대의 말투와 눈빛만 보아도 속내를 알아차리는 섬세한 공감력을 지녔습니다.',
    idealPartner: '불안한 마음을 차분히 안아주고, 나의 생각과 내면 세계를 깊이 이해해 주며 현실적인 추진력까지 보태주는 든든한 인연이 천생연분입니다.',
    friction: '상대의 작은 변화에도 혼자서 수십 가지 시나리오를 떠올리며 오해하거나, 먼저 다가가기보다 상대가 알아주기를 기다리다 인연을 놓치기 쉽습니다.',
    advice: '혼자 짐작하며 마음을 닫기 전에 부드럽게 직접 물어보십시오. 내가 먼저 따뜻한 손을 내밀 때, 원국에 숨어 있던 귀한 인연이 현실로 성큼 다가옵니다.',
  },
};

const ELEMENT_HEALTH_GUIDE: Record<
  ElementKey,
  {
    overheated: string;
    deficientNeed: string;
    routine: string;
    spaceTip: string;
    color: string;
    direction: string;
  }
> = {
  목: {
    overheated: '간·담의 피로, 눈의 건조함, 근육 긴장과 과도한 신경 흥분으로 쉽게 예민해질 수 있습니다.',
    deficientNeed: '생기와 순환을 깨우는 아침 햇살, 가벼운 스트레칭, 초록 식물과 산책의 기운이 필요합니다.',
    routine: '잠들기 전 10분 어깨·목 이완과 아침 기상 직후 환기를 꾸준히 이어가십시오.',
    spaceTip: '창가나 책상 한쪽에 생기 있는 반려식물이나 원목 소품을 두고 동쪽 방향의 채광을 살리십시오.',
    color: '비취 청록 · 포레스트 그린',
    direction: '동쪽(東)',
  },
  화: {
    overheated: '심혈관의 열감, 수면의 얕음, 가슴 답답함과 급격한 에너지 소진(번아웃)을 경계해야 합니다.',
    deficientNeed: '몸과 마음을 덥혀주는 따뜻한 차, 적당한 유산소 운동, 밝고 생기 있는 조명과 대화가 필요합니다.',
    routine: '오후 늦은 카페인을 줄이고, 심박을 차분히 낮추는 심호흡과 규칙적인 취침 시각을 지키십시오.',
    spaceTip: '거실과 서재에 은은한 웜톤 간접 조명을 두고, 어둡고 습한 구석을 깔끔히 정리하십시오.',
    color: '웜 코랄 · 버건디 골드',
    direction: '남쪽(南)',
  },
  토: {
    overheated: '소화기·위장의 더부룩함, 생각 과다로 인한 무기력과 몸이 무거워지는 정체를 주의해야 합니다.',
    deficientNeed: '규칙적인 식사 리듬, 코어 근력 강화, 생활의 중심을 잡아주는 일정 관리가 필요합니다.',
    routine: '식사 시간을 일정하게 지키고, 식후 15분 가벼운 산책으로 몸과 생각의 정체를 풀어주십시오.',
    spaceTip: '도자기·세라믹 소품과 정돈된 수납함으로 생활 공간의 중심을 단정하게 비워두십시오.',
    color: '황금 오커 · 샌드 베이지',
    direction: '중앙 · 남서/북동',
  },
  금: {
    overheated: '호흡기·기관지 건조, 피부 예민함, 지나친 완벽주의로 인한 긴장성 두통을 살펴야 합니다.',
    deficientNeed: '깊은 복식 호흡, 불필요한 일정·물건 정리, 맑은 공기와 선명한 경계 설정이 필요합니다.',
    routine: '실내 습도를 45~55%로 유지하고, 하루 한 번 깊은 호흡으로 가슴과 어깨의 힘을 빼십시오.',
    spaceTip: '책상 위 불필요한 서류와 잡동사니를 과감히 비우고, 메탈·화이트 톤으로 정갈하게 정돈하십시오.',
    color: '백호 실버 · 아이보리 화이트',
    direction: '서쪽(西)',
  },
  수: {
    overheated: '하체·손발의 냉증, 신장·방광의 피로, 밤늦은 과도한 생각으로 인한 수면 리듬 붕괴를 경계해야 합니다.',
    deficientNeed: '충분한 수분 섭취, 반신욕·족욕을 통한 깊은 이완, 조용한 휴식과 회복의 시간이 필요합니다.',
    routine: '미지근한 물을 자주 마시고, 잠들기 1시간 전 스마트폰을 내려놓아 뇌의 열기를 식혀주십시오.',
    spaceTip: '침실과 서재를 깊고 차분한 네이비·블루 톤 소품으로 정돈해 고요한 회복 공간을 만드십시오.',
    color: '현무 딥네이비 · 미드나잇 블루',
    direction: '북쪽(北)',
  },
};

/** 입문 결과용 짧은 풀이. 정밀 결과와 같은 표를 써서 두 상품의 말이 어긋나지 않게 한다 */
export function buildBriefCareer(ctx: ReportMetaContext): string {
  const c = CAREER_BY_TENGOD[resolveTenGodKey(ctx.dominantTenGodGroup)];
  return `가장 실력이 빛나는 자리는 **${c.stage}**입니다.\n\n${c.strength}\n\n${c.pitfall}\n\n**어울리는 일:** ${c.fields}`;
}

export function buildBriefWealth(ctx: ReportMetaContext): string {
  const w = WEALTH_BY_TENGOD[resolveTenGodKey(ctx.dominantTenGodGroup)];
  return `${w.flow}\n\n${w.leakage}\n\n> **${w.rule}**`;
}

export function buildBriefLove(ctx: ReportMetaContext): string {
  const lv = LOVE_BY_TENGOD[resolveTenGodKey(ctx.dominantTenGodGroup)];
  return `${lv.pattern}\n\n${lv.friction}\n\n${lv.advice}`;
}

export function buildCareerNarrative(ctx: ReportMetaContext): string {
  const tg = resolveTenGodKey(ctx.dominantTenGodGroup);
  const dm = resolveDayMasterEssence(ctx.dayMaster);
  const c = CAREER_BY_TENGOD[tg];
  const isStrong = ctx.shingangStatus.includes('신강');

  return `### 마보살이 먼저 짚어보는 원국 근거 — ${ctx.dayMaster}(${ctx.dayMasterHanja}) 일간 × ${ctx.dominantTenGodGroup} 주도

이 사주는 **${dm.metaphor}**의 본성을 품은 **${ctx.dayMaster} 일간**이 중심을 잡고 있고, 일과 사회적 무대에서는 **${ctx.dominantTenGodGroup}**과 **${ctx.geokgukName}**의 기운이 가장 강하게 움직입니다. ${
    isStrong
      ? '일간 세력이 단단한 신강(身强) 구조라 남의 그늘 아래 눈치 보며 머물기보다, 본인이 직접 판을 짜고 주도권을 쥘 때 역량이 두 배로 살아납니다.'
      : '일간의 기운을 아껴서 영리하게 써야 하는 구조라, 혼자 모든 짐을 떠안기보다 좋은 팀·제도·도구의 힘을 빌려 판을 키울 때 훨씬 편하고 크게 성장합니다.'
  }

### 타고난 천직과 빛나는 무대

가장 숨통이 트이고 실력이 빛나는 자리는 **${c.stage}**입니다.

${c.strength}

특히 **${dm.coreDrive}**${pickJosa(dm.coreDrive, '이', '가')} 현장에서 제대로 쓰이기 시작하면, 억지로 애쓰지 않아도 주변에서 먼저 찾는 독보적인 자리가 자연스럽게 열립니다.

### 여기서만큼은 꼭 조심해야 할 함정

${c.pitfall} 솔직히 말씀드리면, 본원 기질상 **${dm.blindSpot}** 때문에 스스로 좋은 기회를 좁히기 쉬우니 이 부분만은 꼭 챙겨 두셔야 합니다.

### 마보살의 현실 진로 전략

> **“지금 이 자리가 나의 ${ctx.dominantTenGodGroup} 무기를 키워주고 있는가, 아니면 기운만 빼먹고 있는가?”**

${c.strategy}

- **어울리는 핵심 무대:** ${c.fields}
- **성과를 키우는 용신 열쇠:** **${ctx.yongshin}** 기운을 살리는 방향(명확한 기준과 내게 유리한 환경 선택)으로 움직이실 때 승진·매출·평판이 한꺼번에 따라옵니다.`;
}

export function buildWealthNarrative(ctx: ReportMetaContext): string {
  const tg = resolveTenGodKey(ctx.dominantTenGodGroup);
  const w = WEALTH_BY_TENGOD[tg];
  const isStrong = ctx.shingangStatus.includes('신강');

  return `### 마보살이 짚어보는 재물 구조 — ${ctx.dominantElement} 주도 × ${ctx.yongshin} 용신

돈은 무작정 아끼거나 쫓는다고 모이는 게 아니라, 타고난 물길을 정확히 알아야 손에 남습니다. 이 사주는 **${ctx.dominantTenGodGroup}**이 돈을 벌어들이는 엔진 역할을 하고, **${ctx.yongshin}** 기운이 들어올 때 비로소 돈이 새지 않고 내 자산으로 굳어지는 구조입니다.

### 돈이 들어오고 쌓이는 고유한 물길

${w.flow}

${w.accumulation} ${
    isStrong
      ? '감당할 수 있는 그릇이 큰 편이라, 충분히 검증된 기회가 왔을 때 망설이지 않고 결단하면 단기간에도 자산의 체급을 한 단계 끌어올릴 수 있습니다.'
      : '한 번에 큰 모험을 걸기보다 안정적인 현금 흐름부터 단단히 깔아두고 차근차근 불려 나갈 때 가장 마음 편하게 부가 쌓입니다.'
  }

### 돈이 자꾸 새어 나가는 누수 지점

${w.leakage} 특히 원국에서 **${ctx.deficientElement}** 기운이 상대적으로 비어 있어, 기분에 휩쓸린 즉흥 지출이나 확인 없는 구두 약속만큼은 단호히 끊어내셔야 합니다.

### 마보살의 축재 지침

> **${w.rule}**

한 가지 통로에만 기대지 마시고, 타고난 강점(**${ctx.dominantTenGodGroup}**)에 **${ctx.yongshin}**의 기준을 더해 시간이 지날수록 내 편이 되어주는 자산부터 차분히 묶어 두십시오.`;
}

export function buildLoveNarrative(ctx: ReportMetaContext): string {
  const tg = resolveTenGodKey(ctx.dominantTenGodGroup);
  const lv = LOVE_BY_TENGOD[tg];

  return `### 마보살이 보는 인연의 자리 — 배우자궁 ${ctx.dayBranchLabel} × ${ctx.dominantTenGodGroup}

인연과 배우자복의 중심은 일지(日支) **${ctx.dayBranchLabel}**에 놓여 있습니다. **${ctx.dominantTenGodGroup}**의 기질이 사랑과 관계에도 그대로 묻어나기 때문에, 마음이 끌리는 상대와 오래가는 인연의 결이 아주 분명하게 드러납니다.

### 사랑의 패턴과 내 편이 되는 인연

${lv.pattern}

실제로 오래 곁을 지키며 복을 불러오는 인연은 **${lv.idealPartner}**

### 관계에서 반복되기 쉬운 마찰 지점

${lv.friction} 원국 안의 **${ctx.natalRelationsSummary}** 기운이 건드려지는 시기에는 사소한 오해도 크게 번지기 쉬우니, 감정이 올라올수록 하루만 숨을 고르고 이야기하시는 편이 훨씬 유리합니다.

### 마보살의 인연 조언

> **${lv.advice}**

### 3개년 인연·관계 흐름

- **2026년 병오년:** ${ctx.year2026Summary}
- **2027년 정미년:** ${ctx.year2027Summary}
- **2028년 무신년:** ${ctx.year2028Summary}`;
}

export function buildRelationshipNarrative(ctx: ReportMetaContext): string {
  const dm = resolveDayMasterEssence(ctx.dayMaster);
  const defEl = resolveElementKey(ctx.deficientElement, '수');
  const yongEl = resolveElementKey(ctx.yongshin, '금');

  return `### 마보살이 짚어보는 관계 신호 — ${ctx.natalRelationsSummary} & ${ctx.primarySinsalName}

사람 사이의 인연과 거리감은 원국의 합·충·형·파·해(**${ctx.natalRelationsSummary}**)와 신살(**${ctx.primarySinsalName}**)이 어디서 움직이는지를 보면 한눈에 보입니다.

### 대인관계의 강점과 피로 패턴

타고난 **${dm.coreDrive}** 덕분에 처음 만나는 자리에서도 분명한 인상을 남기고 신뢰를 얻는 편입니다. 다만 **${ctx.primaryNatalRelTitle}**의 기운이 작동할 때는 크게 싸우기보다 *“내가 조금만 더 참지 뭐”* 하다가 속으로 피로가 쌓이는 미묘한 어긋남이 생기기 쉽습니다.

${ctx.primaryNatalRelDesc ? `> **원국 핵심 신호:** ${ctx.primaryNatalRelDesc}` : ''}

### 귀인을 부르고 악연을 거르는 기준

- **가까이해야 할 귀인:** ${yongEl === defEl ? `부족한 **${ctx.yongshin}**` : `필요한 **${ctx.yongshin}**${pickJosa(ctx.yongshin, '과', '와')} 부족한 **${ctx.deficientElement}**`}의 기운을 채워주며, 말과 행동이 같고 감정 기복이 적은 사람입니다.
- **거리를 두어야 할 인연:** 일방적으로 감정과 책임을 떠넘기거나, 급하게 결정을 재촉하며 내 선을 넘는 사람과는 정중하되 분명하게 선을 그으십시오.

모두에게 좋은 사람으로 남으려 애쓰지 마십시오. **내 기운을 지켜주는 소수의 귀인에게 마음을 쓰는 것**이 결국 운의 격을 지키는 가장 빠른 길입니다.`;
}

export function buildFamilyLivingNarrative(ctx: ReportMetaContext): string {
  const yongEl = resolveElementKey(ctx.yongshin, '금');
  const guide = ELEMENT_HEALTH_GUIDE[yongEl];
  const dm = resolveDayMasterEssence(ctx.dayMaster);

  return `### 가족과 삶의 터전에 흐르는 기운

이 사주에서 집과 가족은 단순한 휴식처가 아니라, 바깥에서 소진한 기운을 다시 채우는 가장 단단한 뿌리입니다. **${dm.metaphor}**의 기질을 타고난 만큼, 안쪽 울타리가 편안해야 바깥의 큰 승부에서도 흔들리지 않는 결단력이 나옵니다.

### 생활 공간과 관계의 균형점

원국에서 **${ctx.dominantElement}** 기운이 강하게 자리한 반면 **${ctx.deficientElement}** 기운이 비어 있으므로, 집안에서도 기존 방식을 너무 고집하거나 가족의 짐을 혼자 짊어지려 하면 오히려 가까울수록 대화가 무거워질 수 있습니다. 서로의 역할을 솔직히 나누고, 생활 공간 안에 **${ctx.yongshin}**의 기운을 자연스럽게 들여놓으십시오.

### 터전을 밝히는 공간 개운 처방

- **공간 배치:** ${guide.spaceTip}
- **개운 컬러 & 방위:** 일상 소품·침구·포인트 컬러에 **${guide.color}** 계열을 활용하시고, 중요한 책상이나 휴식 공간은 **${guide.direction}** 방위의 흐름을 살려 두십시오.
- **생활 리듬:** 바깥의 일과 집 안의 휴식 경계를 분명히 나누어, 집에 들어오는 순간부터 마음이 온전히 쉴 수 있는 여백을 확보하십시오.`;
}

export function buildHealthNarrative(ctx: ReportMetaContext): string {
  const domEl = resolveElementKey(ctx.dominantElement, '토');
  const defEl = resolveElementKey(ctx.deficientElement, '수');
  const yongEl = resolveElementKey(ctx.yongshin, '금');
  const domGuide = ELEMENT_HEALTH_GUIDE[domEl];
  const defGuide = ELEMENT_HEALTH_GUIDE[defEl];
  const yongGuide = ELEMENT_HEALTH_GUIDE[yongEl];

  return `### 오행 체질 진단 — ${ctx.dominantElement} 과열 경계 · ${ctx.deficientElement} 순환 보강

명리학에서 건강은 넘치는 기운을 식히고 비어 있는 기운을 부드럽게 채워 순환시키는 데서 시작합니다. 이 원국은 **${ctx.dominantElement}** 기운이 강하고 **${ctx.deficientElement}** 기운이 약한 편이라, 피로가 쌓이면 아래 신호가 가장 먼저 올라오기 쉽습니다.

- **과열 주의 신호 (${ctx.dominantElement}):** ${domGuide.overheated}
- **보강해야 할 순환 (${ctx.deficientElement}):** ${defGuide.deficientNeed}

### 마보살의 기운 회복 루틴 (${ctx.yongshin} 중심)

> **${yongGuide.routine}**

큰 운이 들어오는 해일수록 몸과 마음의 그릇이 버텨줘야 복을 온전히 받아낼 수 있습니다. 무리하게 버티다 쓰러지지 마시고, 매일 15분이라도 내 기운을 식히고 회복하는 루틴을 꼭 챙겨 두십시오.

*(※ 명리학적 체질 풀이는 생활 관리 참고용이며, 실제 신체 증상이나 질환에 대한 진단과 치료는 반드시 의료 전문가의 진료를 우선하시기 바랍니다.)*`;
}

export function buildEnvironmentPrescription(ctx: ReportMetaContext): string {
  const yongEl = resolveElementKey(ctx.yongshin, '금');
  const domEl = resolveElementKey(ctx.dominantElement, '토');
  const yongGuide = ELEMENT_HEALTH_GUIDE[yongEl];
  const domGuide = ELEMENT_HEALTH_GUIDE[domEl];

  return `의지만으로 흐름을 바꾸려 애쓰기보다, 매일 머무는 공간과 환경에 부족한 **${ctx.yongshin}** 기운을 채워 두면 운이 훨씬 수월하게 내 편으로 돌아섭니다.

- **핵심 개운 컬러:** **${yongGuide.color}** (지갑, 휴대폰 케이스, 노트, 옷의 포인트 소품에 자연스럽게 배치하십시오.)
- **기운이 열리는 방위:** **${yongGuide.direction}** (중요한 미팅 자리, 책상 배치, 여행·산책 방향에 참고하시면 좋습니다.)
- **공간 정비 지침:** ${yongGuide.spaceTip}
- **과열된 ${ctx.dominantElement} 기운 덜어내기:** ${domGuide.overheated.replace('경계해야 합니다.', '덜어내는 것이 중요합니다.')} 불필요한 소모와 과부하를 줄이고 여유 공간을 확보하십시오.`;
}

export function buildActionPrescription(ctx: ReportMetaContext): string {
  const tg = resolveTenGodKey(ctx.dominantTenGodGroup);
  const isStrong = ctx.shingangStatus.includes('신강');

  const firstRuleMap: Record<TenGodKey, string> = {
    비겁: '**혼자 다 짊어지려는 습관을 내려놓으십시오:** 핵심 주도권만 본인이 쥐고, 나머지는 믿을 수 있는 사람과 시스템에 과감히 나누어야 그릇이 커집니다.',
    식상: '**재능을 한 곳으로 모으십시오:** 떠오르는 아이디어를 다 벌이지 말고, 가장 반응이 좋은 1~2가지에 끝까지 집중해 완성품으로 남기십시오.',
    재성: '**속도보다 검증을 앞세우십시오:** 좋은 기회가 보일수록 하루만 더 조건과 손익을 따져본 뒤 움직이시면 손재가 사라지고 큰 이익만 남습니다.',
    관성: '**책임의 선을 분명히 그으십시오:** 내 몫이 아닌 부담까지 떠안지 말고, 정당한 권한과 보상이 따르는 일에 에너지를 집중하십시오.',
    인성: '**완벽보다 실행을 먼저 택하십시오:** 70%만 준비되어도 세상에 먼저 꺼내어 움직일 때 비로소 머릿속의 지혜가 현실의 복으로 바뀝니다.',
  };

  return `운을 단숨에 끌어올리는 힘은 무작정 더 참고 버티는 데 있지 않습니다. **${ctx.dominantTenGodGroup}** 주도 · **${ctx.shingangStatus}** 구조에 딱 맞춘 네 가지 행동 원칙부터 오늘 바로 챙겨 보십시오.

1. ${firstRuleMap[tg]}
2. **중요한 결정 앞에서는 즉답을 피하십시오:** 마음이 급할수록 실수가 따릅니다. “하루만 살펴보고 말씀드리겠습니다”라는 한 마디가 수많은 손실과 악연을 막아줍니다.
3. **${ctx.yongshin} 기운으로 기준을 세우십시오:** 새로운 제안·인연·투자가 들어올 때마다 감정이 아니라 내가 세운 3가지 원칙에 맞는지 먼저 대조하십시오.
4. **${isStrong ? '힘을 빼고 유연함을 더하십시오:' : '나를 돕는 귀인과 도구를 적극 활용하십시오:'}** ${
    isStrong
      ? '이미 추진력은 충분하니 주변의 조언을 한 번 더 듣는 여유가 대성(大成)의 마지막 퍼즐입니다.'
      : '혼자 애쓰기보다 잘 맞는 조력자와 검증된 환경 속에 몸을 둘 때 운이 몇 배로 빠르게 열립니다.'
  }`;
}

export function buildClosingPriorityNarrative(ctx: ReportMetaContext): string {
  const tg = resolveTenGodKey(ctx.dominantTenGodGroup);
  const dm = resolveDayMasterEssence(ctx.dayMaster);

  const orderMap: Record<TenGodKey, [string, string, string]> = {
    비겁: [
      '1순위 — 역할과 경계 재정립: 혼자 떠안던 짐을 덜어내고 내 전문 영역의 주도권을 세우는 것',
      '2순위 — 귀인·파트너 연결: 경쟁보다 협업으로 판을 키울 동반자를 가려내는 것',
      '3순위 — 단독 자산 축적: 높아진 몸값과 수익을 본인 명의의 단단한 자산으로 묶는 것',
    ],
    식상: [
      '1순위 — 핵심 무기 집중: 흩어진 관심사를 정리해 대표 콘텐츠·기술·상품 1~2개로 압축하는 것',
      '2순위 — 표현의 절제와 신뢰: 날카로운 직설을 부드럽게 다듬어 평판과 후원을 넓히는 것',
      '3순위 — 반복 수익 구조화: 재능이 일회성으로 끝나지 않고 꾸준히 현금을 부르게 만드는 것',
    ],
    재성: [
      '1순위 — 선택과 집중: 분산된 일과 자금 중 수익성이 확실한 핵심 2가지만 남기는 것',
      '2순위 — 방어선 구축: 무리한 확장과 충동 지출을 막고 안전 자산 비율을 먼저 채우는 것',
      '3순위 — 인연과 신뢰의 조화: 성과에 쫓겨 놓치기 쉬운 가까운 사람들과의 온기를 지키는 것',
    ],
    관성: [
      '1순위 — 불필요한 부담 정리: 체면과 책임감 때문에 억지로 버티던 비효율적 역할을 정리하는 것',
      '2순위 — 권한과 위상 격상: 실무 소모에서 벗어나 기준을 세우고 평가받는 자리로 이동하는 것',
      '3순위 — 장기 신용 자산 완성: 안정된 커리어와 평판을 바탕으로 우량 자산을 굳히는 것',
    ],
    인성: [
      '1순위 — 생각에서 실행으로: 머릿속 구상과 준비를 실제 결과물·문서·도전으로 꺼내는 것',
      '2순위 — 현실 감각과 환경 환기: 고립된 고민에서 벗어나 나를 이끌어 줄 실전 무대와 연결되는 것',
      '3순위 — 문서·권리 자산 확보: 축적된 전문성과 지혜를 평생의 자산과 명예로 정착시키는 것',
    ],
  };

  const [p1, p2, p3] = orderMap[tg];

  return `전체 원국(**${ctx.dayMaster} 일간 · ${ctx.geokgukName}**)과 **${ctx.currentDaewunTitle}** 및 2026~2028년 세운의 흐름을 하나로 꿰어 보면, 지금 가장 먼저 움직이셔야 할 순서는 분명합니다.

- **${p1}**
- **${p2}**
- **${p3}**

### 마보살의 마지막 당부

> **“당신은 ${dm.metaphor}의 기운을 품고 태어났습니다. 운은 정해진 굴레가 아니라 바람의 방향을 알고 돛을 올리는 사람의 편에 섭니다. ${ctx.yongshin}의 기준을 품고, 이제는 스스로를 아끼면서 당당히 걸어가십시오.”**`;
}
