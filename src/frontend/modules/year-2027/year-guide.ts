/**
 * 2027 정미년 총운 문장
 * - 제목과 본문은 반드시 그해 판정(YearOutlook)을 따른다. 십신만 보고 좋은 말을 고르지 않는다.
 * - 순서: 들어오는 기운 → 내 사주에서의 쓰임 → 생기기 쉬운 일 → 그래서 할 일
 * - 결과를 약속하지 않는다.
 */

import type { ReportMetaContext, YearOutlook } from '../../components/tier-templates.js';

export type YearGuideTenGod =
  | '비견' | '겁재' | '식신' | '상관' | '편재' | '정재' | '편관' | '정관' | '편인' | '정인';

interface GuideSource {
  keyword: string;
  /** 정화(丁火)가 나에게 어떤 기운인가 */
  energy: string;
  /** 그래서 생기기 쉬운 일 */
  happens: string;
  headline: Record<YearOutlook, string>;
  wealth: string;
  career: string;
  love: string;
}

export interface YearGuide {
  keyword: string;
  yearHeadline: string;
  overviewDeep: string;
  wealthDeep: string;
  careerDeep: string;
  loveDeep: string;
}

const SOURCE: Record<YearGuideTenGod, GuideSource> = {
  비견: {
    keyword: '내 주관 · 동료와 경쟁자 · 몫 나누기',
    energy: '2027년의 정화(丁火)는 나와 같은 기운, 비견(比肩)으로 들어옵니다.',
    happens: '내 뜻대로 하고 싶은 마음이 커지고, 비슷한 일을 하는 동료와 경쟁자도 함께 늘어나기 쉽습니다.',
    headline: {
      good: '내 이름을 걸고 움직이기 좋은 해',
      steady: '내 방식을 차분히 다져 가는 해',
      caution: '고집을 줄이고 내 몫부터 지키는 해',
    },
    wealth: '나눌 사람이 많아지는 해라 몫을 분명히 해야 합니다. 공동 투자나 동업 제안에는 지분과 역할을 먼저 글로 적으십시오.',
    career: '내 일과 남의 일이 섞이기 쉽습니다. 맡은 범위와 결과를 기록해 두면 평가받을 때 근거가 됩니다.',
    love: '서로 자존심을 세우기 쉽습니다. 각자의 일과 시간을 인정해 주는 관계가 편안합니다.',
  },
  겁재: {
    keyword: '승부욕 · 경쟁 · 지출 관리',
    energy: '2027년의 정화(丁火)는 나와 닮았지만 몫을 다투는 기운, 겁재(劫財)로 들어옵니다.',
    happens: '이기고 싶은 마음이 커져 추진력이 붙는 한편, 돈과 사람을 두고 부딪치는 일도 생기기 쉽습니다.',
    headline: {
      good: '경쟁 속에서 한 걸음 치고 나가기 좋은 해',
      steady: '경쟁은 고르고, 지출은 살피며 가는 해',
      caution: '다툼을 피하고 지갑을 먼저 닫아 둘 해',
    },
    wealth: '들어온 돈이 부탁이나 충동 지출로 나가기 쉽습니다. 받은 날 남길 몫부터 따로 옮겨 두십시오.',
    career: '경합하는 자리가 늘어납니다. 모든 싸움에 나서지 말고 꼭 필요한 하나만 고르는 편이 낫습니다.',
    love: '이기려는 말투가 다툼이 되기 쉽습니다. 결론을 내기 전에 상대 말을 한 번 더 들어 보십시오.',
  },
  식신: {
    keyword: '솜씨 · 만들기 · 생활의 여유',
    energy: '2027년의 정화(丁火)는 내가 만들어 내는 기운, 식신(食神)으로 들어옵니다.',
    happens: '생각만 하던 것을 손으로 만들고 싶어지고, 먹고 쉬는 일상에도 관심이 가기 쉽습니다.',
    headline: {
      good: '갈고닦은 솜씨를 밖에 내놓기 좋은 해',
      steady: '하던 일을 꾸준히 만들어 쌓는 해',
      caution: '일을 줄이고 하나만 끝까지 만드는 해',
    },
    wealth: '새로운 투자보다 내가 잘하는 일에서 돈이 이어지기 쉽습니다. 본업의 단가와 반복되는 일감을 먼저 살피십시오.',
    career: '기획, 교육, 제작처럼 결과물이 남는 일이 잘 맞습니다. 만든 것을 모아 보여 줄 수 있게 정리해 두십시오.',
    love: '함께 먹고 쉬는 시간이 관계를 편하게 합니다. 특별한 이벤트보다 자주 보는 쪽이 낫습니다.',
  },
  상관: {
    keyword: '표현 · 새로운 방식 · 말조심',
    energy: '2027년의 정화(丁火)는 속에 있던 것을 꺼내는 기운, 상관(傷官)으로 들어옵니다.',
    happens: '답답한 규칙이 눈에 띄고 하고 싶은 말이 많아집니다. 눈길을 끄는 만큼 말 때문에 부딪치기도 쉽습니다.',
    headline: {
      good: '내 생각을 꺼내 새 방식을 시도하기 좋은 해',
      steady: '하고 싶은 말을 다듬어 내놓는 해',
      caution: '말은 아끼고 글로 남겨 두는 해',
    },
    wealth: '아이디어나 홍보, 소개에서 수입이 생기기 쉽습니다. 다만 계약과 약관을 가볍게 넘기면 나가는 돈이 생깁니다.',
    career: '틀린 점을 바로 지적하기보다 대안을 붙여 제안하십시오. 같은 말도 받아들여지는 정도가 달라집니다.',
    love: '표현이 풍부해져 가까워지기 쉽지만 날 선 말도 함께 나갑니다. 고칠 점보다 고마운 점을 먼저 말하십시오.',
  },
  편재: {
    keyword: '넓은 무대 · 오가는 돈 · 새로운 만남',
    energy: '2027년의 정화(丁火)는 밖에서 움직이는 재물의 기운, 편재(偏財)로 들어옵니다.',
    happens: '만나는 사람과 오가는 돈의 폭이 넓어지기 쉽습니다. 기회가 많아 보이는 만큼 벌이는 일도 늘어납니다.',
    headline: {
      good: '활동 무대를 넓혀 보기 좋은 해',
      steady: '기회를 하나씩 확인하며 넓히는 해',
      caution: '벌이는 일보다 거두는 일을 먼저 할 해',
    },
    wealth: '고정 수입 밖의 돈이 들어오기도 나가기도 쉽습니다. 얼마가 되면 멈출지 금액을 먼저 정해 두십시오.',
    career: '영업, 유통, 외부 협력처럼 사람을 만나는 일이 늘어납니다. 책상 앞보다 현장에서 답을 얻기 쉽습니다.',
    love: '새로운 사람을 만날 자리가 많아집니다. 이미 만나는 사람이 있다면 함께 보낼 시간을 먼저 비워 두십시오.',
  },
  정재: {
    keyword: '꾸준한 수입 · 정리 · 현실적인 계획',
    energy: '2027년의 정화(丁火)는 성실히 쌓는 재물의 기운, 정재(正財)로 들어옵니다.',
    happens: '숫자와 생활을 정리하고 싶어지고, 확실한 것을 찾는 마음이 커지기 쉽습니다.',
    headline: {
      good: '노력한 몫을 차곡차곡 모으기 좋은 해',
      steady: '생활과 돈을 반듯하게 정리하는 해',
      caution: '늘리기보다 새는 곳을 막는 해',
    },
    wealth: '큰 한 방보다 매달 남기는 돈에 맞는 해입니다. 고정비를 하나씩 줄이고 자동으로 모이게 해 두십시오.',
    career: '마감, 숫자, 운영처럼 꼼꼼함이 드러나는 일에서 믿음을 얻기 쉽습니다. 실적은 숫자로 정리해 두십시오.',
    love: '설렘보다 생활이 맞는 사람에게 마음이 갑니다. 돈과 시간에 대한 생각을 솔직하게 나눠 보십시오.',
  },
  편관: {
    keyword: '책임 · 압박 · 체력 관리',
    energy: '2027년의 정화(丁火)는 나를 다그치는 기운, 편관(偏官)으로 들어옵니다.',
    happens: '맡는 일이 무거워지고 갑자기 해결할 일이 생기기 쉽습니다. 그만큼 긴장과 피로도 쌓입니다.',
    headline: {
      good: '어려운 일을 맡아 실력을 보이기 좋은 해',
      steady: '맡은 책임을 하나씩 풀어 가는 해',
      caution: '짐을 덜어 내고 몸부터 챙길 해',
    },
    wealth: '갑작스러운 지출에 대비할 여윳돈이 필요합니다. 무리한 대출과 보증은 피하고 세금과 계약 날짜를 먼저 확인하십시오.',
    career: '책임이 큰 일이 들어오기 쉽습니다. 맡기 전에 권한과 기한을 함께 확인하고, 나눌 수 있는 일은 나누십시오.',
    love: '일의 긴장이 가까운 사람에게 옮겨 가기 쉽습니다. 집에 오면 일 이야기를 잠시 내려놓으십시오.',
  },
  정관: {
    keyword: '규칙 · 평판 · 공식적인 자리',
    energy: '2027년의 정화(丁火)는 질서와 이름의 기운, 정관(正官)으로 들어옵니다.',
    happens: '공식적인 자리와 지켜야 할 약속이 늘고, 남의 평가에 신경이 쓰이기 쉽습니다.',
    headline: {
      good: '쌓아 온 믿음으로 자리를 구하기 좋은 해',
      steady: '약속을 지키며 평판을 쌓는 해',
      caution: '남의 기준에 맞추느라 지치지 않게 할 해',
    },
    wealth: '정해진 급여와 정식 계약처럼 분명한 돈이 잘 맞습니다. 편법으로 아끼려다 나중에 더 낼 수 있으니 주의하십시오.',
    career: '지원, 심사, 자격, 승진처럼 평가받는 일이 생기기 쉽습니다. 서류와 약속 시간을 먼저 챙기십시오.',
    love: '예의를 지키는 관계가 오래갑니다. 결혼이나 가족 이야기가 나오면 서로의 속도를 먼저 확인하십시오.',
  },
  편인: {
    keyword: '깊은 생각 · 특별한 기술 · 결정 미루기',
    energy: '2027년의 정화(丁火)는 혼자 깊이 파고드는 기운, 편인(偏印)으로 들어옵니다.',
    happens: '남다른 분야에 끌리고 생각이 깊어집니다. 그러다 결정을 미루거나 혼자 있으려 하기도 쉽습니다.',
    headline: {
      good: '남다른 기술을 깊이 익히기 좋은 해',
      steady: '생각을 정리하며 전문성을 쌓는 해',
      caution: '생각을 줄이고 작은 것부터 해 보는 해',
    },
    wealth: '생각하다 때를 놓치거나, 잘 모르는 것에 끌려 돈을 쓰기 쉽습니다. 살 기준과 그만둘 기준을 미리 적어 두십시오.',
    career: '연구, 기획, 분석, 자격 공부처럼 깊이 파는 일이 맞습니다. 완벽해지기 전에 중간 결과를 한 번 보여 주십시오.',
    love: '혼자 짐작하다 오해가 생기기 쉽습니다. 궁금한 것은 속으로 답하지 말고 물어보십시오.',
  },
  정인: {
    keyword: '배움 · 문서 · 도움받기',
    energy: '2027년의 정화(丁火)는 나를 돌보고 가르치는 기운, 정인(正印)으로 들어옵니다.',
    happens: '배우고 쉬고 싶은 마음이 커지고, 윗사람이나 문서와 얽히는 일이 생기기 쉽습니다.',
    headline: {
      good: '도움을 받아 배움과 문서를 갖추기 좋은 해',
      steady: '배우고 준비하며 속을 채우는 해',
      caution: '기대는 마음을 줄이고 문서를 꼼꼼히 볼 해',
    },
    wealth: '당장 도는 돈보다 집, 계약, 자격처럼 문서로 남는 일에 마음이 갑니다. 도장을 찍기 전에 권리 관계를 확인하십시오.',
    career: '공부, 자격, 교육, 지원 사업처럼 준비해서 통과하는 일과 맞습니다. 도움을 줄 선배에게 먼저 연락해 보십시오.',
    love: '챙겨 주는 사람에게 마음이 갑니다. 받기만 하지 말고 고맙다는 말을 자주 하십시오.',
  },
};

/** 그해 판정에 따라 분야마다 덧붙이는 한 문장 */
const TOPIC_LINE: Record<YearOutlook, { wealth: string; career: string; love: string }> = {
  good: {
    wealth: '올해는 필요한 기운이 들어오니 미뤄 둔 단가나 연봉 이야기를 먼저 꺼내 볼 만합니다.',
    career: '올해는 필요한 기운이 들어오니 하고 싶던 일에 먼저 지원하고 제안해 볼 만합니다.',
    love: '올해는 필요한 기운이 들어오니 먼저 연락하고 만나자고 말해 볼 만합니다.',
  },
  steady: {
    wealth: '올해는 크게 밀어주지도 막지도 않으니, 한꺼번에 바꾸기보다 작게 해 보고 늘리십시오.',
    career: '올해는 크게 밀어주지도 막지도 않으니, 옮기더라도 다음 자리를 정한 뒤에 움직이십시오.',
    love: '올해는 크게 밀어주지도 막지도 않으니, 서두르지 말고 만나는 횟수부터 천천히 늘리십시오.',
  },
  caution: {
    wealth: '올해는 지키는 쪽이 유리하니 큰 투자와 새 대출은 뒤로 미루고 나가는 돈부터 줄이십시오.',
    career: '올해는 지키는 쪽이 유리하니 홧김에 그만두지 말고, 맡은 일 가운데 가장 무거운 것 하나부터 덜어 내십시오.',
    love: '올해는 지키는 쪽이 유리하니 관계의 결론을 서둘러 내지 말고, 쉬고 난 뒤에 다시 이야기하십시오.',
  },
};

const OVERVIEW_LINE: Record<YearOutlook, string> = {
  good: '그래서 2027년은 준비만 거듭하기보다, 가장 하고 싶은 일 하나를 먼저 움직여 보기 좋은 해입니다.',
  steady: '그래서 2027년은 큰 승부보다, 이미 하고 있는 일을 꾸준히 이어 갈 때 남는 것이 많은 해입니다.',
  caution: '그래서 2027년은 새로 벌이기보다, 나를 지치게 하는 것 하나를 먼저 줄이는 편이 유리한 해입니다.',
};

type NeedContext = Pick<ReportMetaContext, 'yongshin' | 'heeshin' | 'dominantElement' | 'outlook2027'> & Partial<Pick<ReportMetaContext, 'luckBasis'>>;

function describeNeed(element: '화' | '토', ctx: NeedContext): string {
  if (ctx.yongshin.startsWith(element)) return '내게 가장 필요한 기운(용신)';
  if (ctx.heeshin.startsWith(element)) return '필요한 기운을 거드는 기운(희신)';
  // 셋째 기준에서는 판정에 쓴 값과 같은 말을 한다
  const worth = ctx.luckBasis?.worth?.[element];
  const many = ctx.dominantElement.startsWith(element);
  if (worth !== undefined && worth > 0) return many ? '내 사주에 많으면서도 나를 돕는 기운' : '나를 돕는 기운';
  if (many) return '내 사주에 이미 많은 기운';
  if (worth !== undefined && worth < 0) return '나에게 짐이 되기 쉬운 기운';
  return '내 사주에 크게 보태지도 덜지도 않는 기운';
}

/** 2027년의 두 기운이 내 사주에서 어떤 몫인지 */
export function explainYearNeed(ctx: NeedContext): string {
  return `2027년에는 화(火)와 토(土)가 들어옵니다. 화는 ${describeNeed('화', ctx)}이고, 토는 ${describeNeed('토', ctx)}입니다.`;
}

export function buildYearGuide(tenGod: YearGuideTenGod, ctx: NeedContext): YearGuide {
  const source = SOURCE[tenGod];
  const outlook = ctx.outlook2027;
  const line = TOPIC_LINE[outlook];
  return {
    keyword: source.keyword,
    yearHeadline: source.headline[outlook],
    overviewDeep: `${source.energy} ${explainYearNeed(ctx)} ${source.happens} ${OVERVIEW_LINE[outlook]}`,
    wealthDeep: `${source.wealth} ${line.wealth}`,
    careerDeep: `${source.career} ${line.career}`,
    loveDeep: `${source.love} ${line.love}`,
  };
}
