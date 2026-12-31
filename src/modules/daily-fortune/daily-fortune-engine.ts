/**
 * Daily Fortune Engine (오늘의 판정과 금전·애정·활력 풀이)
 * 
 * 마보살 엔진 원칙:
 * 1. 기존 명리 원천 계산(Phase 1~13)은 일체 변경하지 않고 보존한다.
 * 2. SajuCore(일간, 오행, 용신), SignalEngine(5대 축, 재성/관성/식상 신호), RelationshipEngine(합/충)을
 *    당일 일진(오늘의 간지)과 명리학적으로 결합하여,
 *    날의 판정은 길일 엔진(auspicious-day-engine의 judgeDay)에서 나오며 점수는 없다.
 *    금전·애정·활력은 점수를 따로 매기지 않고 그날의 근거 문장만 보여 준다.
 * 3. 사주 미입력 시에는 당일 천기 기본 기운을 산출하되, 사주 입력 시 1:1 맞춤 정밀 지수로 동적 전환된다.
 */

import { getIpchun } from '../calendar/solar-term-engine.js';
import { convertSolarToLunar } from '../phase17_25/lunar-calendar.js';
import { YearBoundaryEngine } from '../pillar/year-boundary-engine.js';
import { BRANCH_ELEMENT_OF, ELEMENT_CONTROLLED_BY, ELEMENT_CONTROLS, ELEMENT_PRODUCED_BY, ELEMENT_PRODUCES, STEM_ELEMENT_OF } from '../saju-core/lookup.js';
import { readSajuPerson, type SajuPerson } from '../saju-core/person.js';
import { CLASH_OF, UNION_OF } from '../saju-ledger/relations.js';
import { SajuCoreOutput } from '../saju-core/saju-core-engine.js';
import { SignalOutput } from '../signal/signal-engine.js';
import { RelationshipOutput } from '../relationship/relationship-engine.js';
import { DAY_VERDICT_LABEL, judgeDay, type DayVerdict } from './auspicious-day-engine.js';

export interface DailyFortuneInput {
  sajuCore?: SajuCoreOutput;
  signal?: SignalOutput;
  relationship?: RelationshipOutput;
  userName?: string;
  gender?: 'male' | 'female';
  targetDate?: Date;
}

export interface DailyFortuneScores {
  // 1. 그날의 판정
  verdict: DayVerdict;
  /** 판정의 까닭 (길일 엔진의 근거) */
  reasons: string[];
  gradeBadge: string;
  summaryTitle: string;
  summaryDesc: string;

  // 2. 영역별 근거 문장 (점수는 따로 매기지 않는다)
  moneyDesc: string;
  loveDesc: string;
  vitalityDesc: string;

  // 3. 당일 천기 달력 맥락
  todayStem: string;
  todayBranch: string;
  todayPillarName: string;
  ganjiDateStr: string;
  lunarDateStr: string;
  isPersonalized: boolean; // 개인 사주 결합 여부
}

const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

const STEM_ELEMENTS = STEM_ELEMENT_OF;
const BRANCH_ELEMENTS = BRANCH_ELEMENT_OF;

/** 그날이 속한 해의 간지. 입춘 전이면 앞 해로 본다 */
function sajuYearPillar(year: number, month: number, day: number): { yearStem: string; yearBranch: string } {
  const { kst } = getIpchun(year);
  const isBeforeIpchun = month < kst.month || (month === kst.month && day < kst.day);
  const { yearPillar } = new YearBoundaryEngine().calculate(isBeforeIpchun ? year - 1 : year, '', isBeforeIpchun);
  return { yearStem: yearPillar.stem, yearBranch: yearPillar.branch };
}

export class DailyFortuneEngine {
  /**
   * 기준 날짜의 천간/지지(일진) 및 음력 일자 산출
   */
  public static getDailyPillar(targetDate: Date = new Date()): {
    stem: string;
    branch: string;
    pillarName: string;
    ganjiDateStr: string;
    lunarDateStr: string;
    yearStem: string;
    yearBranch: string;
  } {
    const now = targetDate;
    const utcNow = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const anchorUtc = Date.UTC(2000, 0, 1); // 2000-01-01은 경진(庚辰)일 (index 54)
    const diffDays = Math.round((utcNow - anchorUtc) / 86400000);
    const dayGanjiIdx = ((54 + (diffDays % 60)) % 60 + 60) % 60;
    const stem = STEMS[dayGanjiIdx % 10];
    const branch = BRANCHES[dayGanjiIdx % 12];
    const pillarName = `${stem}${branch}`;

    // 해는 입춘에 바뀐다
    const year = now.getFullYear();
    const { yearStem, yearBranch } = sajuYearPillar(year, now.getMonth() + 1, now.getDate());
    const ganjiDateStr = `${yearStem}${yearBranch}년 ${pillarName}일`;
    const lunar = convertSolarToLunar(year, now.getMonth() + 1, now.getDate());
    const lunarDateStr = `음력 ${lunar.isLeapMonth ? '윤' : ''}${lunar.lunarMonth}월 ${lunar.lunarDay}일`;

    return { stem, branch, pillarName, ganjiDateStr, lunarDateStr, yearStem, yearBranch };
  }

  /**
   * 오늘의 판정과 세 가지 풀이
   */
  public static calculate(input: DailyFortuneInput): DailyFortuneScores {
    const today = this.getDailyPillar(input.targetDate || new Date());
    const todayStemEl = STEM_ELEMENTS[today.stem] || '화';
    const todayBranchEl = BRANCH_ELEMENTS[today.branch] || '화';

    // 사주 원국 정보가 있는 경우: 1:1 맞춤 명리 정밀 연산
    const person = readSajuPerson(input.sajuCore);
    if (person) {
      return this.calculatePersonalized(input, person, today, todayStemEl, todayBranchEl);
    }

    // 사주 정보가 아직 없는 경우: 당일 천기 기본 기운 산출
    return this.calculateDefault(today, todayStemEl, todayBranchEl);
  }

  /**
   * 1:1 맞춤 개인화 명리 지수 산출 (마보살 엔진 원천 데이터 결합)
   */
  private static calculatePersonalized(
    input: DailyFortuneInput,
    person: SajuPerson,
    today: ReturnType<typeof DailyFortuneEngine.getDailyPillar>,
    todayStemEl: '목' | '화' | '토' | '금' | '수',
    todayBranchEl: '목' | '화' | '토' | '금' | '수'
  ): DailyFortuneScores {
    const { dayBranch, dayElement } = person;

    // 1. [그날의 판정] 길일 엔진 그대로. 용신은 엔진이 정한 값이다
    const { verdict, reasons } = judgeDay(input.targetDate || new Date(), person);
    const isHarmonious = UNION_OF[dayBranch] === today.branch;
    const isClashing = CLASH_OF[dayBranch] === today.branch;

    const gradeBadge = DAY_VERDICT_LABEL[verdict];
    let summaryTitle = '순리와 안정을 도모하는 평온한 하루';
    let summaryDesc = '무리한 확장보다는 현재의 흐름을 단정히 점검하고 내실을 다지기에 적합한 시간입니다.';

    if (verdict === 'good') {
      summaryTitle = isHarmonious ? '손 맞잡을 사람이 생기기 쉬운 좋은 날' : '미뤄 둔 일을 움직이기 좋은 날';
      summaryDesc = `${reasons.join(', ')}이 드는 날입니다. 공들였던 일을 꺼내 놓기에 좋습니다.`;
    } else if (verdict === 'rest') {
      summaryTitle = '일지와 충돌하니 서두름을 경계하고 한 템포 쉬어갈 때';
      summaryDesc = '새로운 계약이나 감정적인 즉흥 대응을 삼가고, 확실히 검증된 일에만 집중하는 것이 현명합니다.';
    }

    // 2. [금전운 지수 계산]
    // 명리 근거: 재성 구조점수(structureScore) + 식상생재(sikSangProduceJae) - 비겁분산(biGeopDispersion)
    let moneyDesc = '평이한 자금 흐름';
    // 오늘 일진이 재성(내가 극하는 오행) 또는 식상(재물을 낳는 오행)인지 대조
    const myWealthEl = ELEMENT_CONTROLS[dayElement];
    const myOutputEl = ELEMENT_PRODUCES[dayElement];

    if (todayStemEl === myWealthEl || todayBranchEl === myWealthEl) {
      moneyDesc = '현금성 결실과 이익 기회 포착';
    } else if (todayStemEl === myOutputEl || todayBranchEl === myOutputEl) {
      moneyDesc = '재능과 실행력이 재물로 연결';
    } else if (isClashing) {
      moneyDesc = '충동 지출 및 미검증 투자 주의';
    }

    // 3. [애정운 지수 계산]
    // 명리 근거: 일지(배우자궁) 안정도 + 오늘 일진과의 합/충 + 성별 인연 기운
    let loveDesc = '온화하고 무탈한 관계';
    if (isHarmonious) {
      loveDesc = '일지 육합 작용, 애정운 급상승';
    } else if (isClashing) {
      loveDesc = '감정 마찰 및 사소한 언쟁 주의';
    } else {
      // 남자는 재성, 여자는 관성이 올 때 인연 기운 상승
      const myOfficerEl = ELEMENT_CONTROLLED_BY[dayElement];
      const isLoveStarDay = input.gender === 'female'
        ? (todayStemEl === myOfficerEl || todayBranchEl === myOfficerEl)
        : (todayStemEl === myWealthEl || todayBranchEl === myWealthEl);
      if (isLoveStarDay) {
        loveDesc = '호감과 공감대가 깊어지는 흐름';
      }
    }

    // 4. [활력도 지수 계산]
    // 명리 근거: 일간 감당력(dayMasterCapacity) + 추진력(executionDrive) + 신강약 안정성
    let vitalityDesc = '균형 잡힌 생체 리듬';
    // 오늘 일진이 일간을 생조(인성/비겁)하는 기운이면 활력 보충
    const myResourceEl = ELEMENT_PRODUCED_BY[dayElement];
    if (todayStemEl === myResourceEl || todayBranchEl === myResourceEl || todayStemEl === dayElement) {
      vitalityDesc = '기운을 북돋는 원기 충전일';
    } else if (isClashing) {
      vitalityDesc = '과로 경계 및 충분한 수면 필요';
    }

    return {
      verdict,
      reasons,
      gradeBadge,
      summaryTitle,
      summaryDesc,
      moneyDesc,
      loveDesc,
      vitalityDesc,
      todayStem: today.stem,
      todayBranch: today.branch,
      todayPillarName: today.pillarName,
      ganjiDateStr: today.ganjiDateStr,
      lunarDateStr: today.lunarDateStr,
      isPersonalized: true,
    };
  }

  /**
   * 사주 미입력 시 당일 천기 기본 기운 산출
   */
  private static calculateDefault(
    today: ReturnType<typeof DailyFortuneEngine.getDailyPillar>,
    todayStemEl: '목' | '화' | '토' | '금' | '수',
    todayBranchEl: '목' | '화' | '토' | '금' | '수'
  ): DailyFortuneScores {
    // 내 글자를 모르면 더하거나 뺄 것이 없어 가운데 점수다
    const isBranchHelpStem = ELEMENT_PRODUCES[todayBranchEl] === todayStemEl;

    const gradeBadge = DAY_VERDICT_LABEL.plain;
    const summaryTitle = isBranchHelpStem
      ? `${today.pillarName}일 지지가 천간을 생하는 길조의 기운`
      : `${today.pillarName}일 맑고 차분하게 정돈되는 천기의 흐름`;
    const summaryDesc = '천간과 지지가 빚어내는 자연의 조화 속에 중요한 결정을 내리기 유익한 시간입니다.';

    return {
      verdict: 'plain',
      reasons: [],
      gradeBadge,
      summaryTitle,
      summaryDesc,
      moneyDesc: '실속 있는 관리 흐름',
      loveDesc: '원만한 유대감 형성',
      vitalityDesc: '안정적인 생체 리듬',
      todayStem: today.stem,
      todayBranch: today.branch,
      todayPillarName: today.pillarName,
      ganjiDateStr: today.ganjiDateStr,
      lunarDateStr: today.lunarDateStr,
      isPersonalized: false,
    };
  }
}
