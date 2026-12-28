/**
 * 천기문 스타일 고전환 무료 진입 퍼널 뷰 (Phase 1)
 * - Stage 0 (intro): 희소성·등급 테스트 후킹 랜딩
 * - Stage 1 (step1~step4): 1화면 1질문 스텝 입력 (생년월일 → 시간/모름 → 성별 → 이름)
 * - Stage 2 (loading): 먹물 번짐 + 4주 8자 원국 부상 로딩 연출
 * - Stage 3 (webtoon): 희소성 등급 카드 + 능력치 바 + 5컷 마보살 웹툰 + 클리프행어 + 목차 미리보기 + 하단 안내 바
 */

import type { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import type { FiveElement } from '../../core/types.js';
import { renderMiniSajuPillarsCard } from '../components/common-components.js';
import { buildPaMaDiagnosisPacket } from '../modules/pama-bridge/PaMaDiagnosisBridge.js';
import { AuthService } from '../state/auth-service.js';
import {
  RARITY_SAMPLE_NOTE,
  getRarityBadgeText,
  getRarityGradeCode,
  getRarityTopPercent,
} from '../modules/rarity/rarity-distribution.js';

export type GradeFunnelStage =
  | 'intro'
  | 'step1'
  | 'step2'
  | 'step3'
  | 'step4'
  | 'loading'
  | 'webtoon';

export interface GradeFunnelFormState {
  calendarType: 'solar' | 'lunar';
  isLeapMonth: boolean;
  birthYear: string;
  birthMonth: string;
  birthDay: string;
  birthTime: string;
  isUnknownTime: boolean;
  gender: 'female' | 'male';
  userName: string;
}

export interface GradeAbilityItem {
  label: string;
  score: number;
  color: string;
}

export interface SajuGradeProfile {
  gradeCode: 'SSS' | 'SS' | 'S' | 'A+' | 'A';
  gradeTitle: string;
  gradeTagline: string;
  topPercent: number;
  dayPillarText: string;
  dayElementKor: string;
  strongestElementKor: string;
  weakestElementKor: string;
  strengthLabel: string;
  dominantMaName: string;
  cautionMaName: string;
  nobleActivated: boolean;
  abilities: GradeAbilityItem[];
  coreTraitHook: string;
  rareTalentHook: string;
  cautionHook: string;
}

const ELEMENT_KOR: Record<FiveElement, string> = {
  목: '목(木 · 성장)',
  화: '화(火 · 열정)',
  토: '토(土 · 중심)',
  금: '금(金 · 결단)',
  수: '수(水 · 지혜)',
};

const ELEMENT_SHORT: Record<FiveElement, string> = {
  목: '목(木)',
  화: '화(火)',
  토: '토(土)',
  금: '금(金)',
  수: '수(水)',
};

const ELEMENT_TRAIT: Record<FiveElement, { trait: string; talent: string }> = {
  목: {
    trait: '스스로 길을 뚫고 새 판을 여는 개척자 기질',
    talent: '무에서 유를 키워내는 기획·성장 설계력',
  },
  화: {
    trait: '사람의 시선을 단번에 사로잡는 직관과 추진력',
    talent: '판의 흐름을 읽고 승부를 뒤집는 돌파력',
  },
  토: {
    trait: '흔들리는 판에서도 중심을 잡아내는 묵직한 신용',
    talent: '흩어진 자원과 사람을 모아 큰 그릇을 만드는 통솔력',
  },
  금: {
    trait: '옳고 그름을 칼같이 가르는 냉철한 결단력',
    talent: '핵심만 꿰뚫어 성과를 수확하는 승부사 기질',
  },
  수: {
    trait: '겉은 유연하지만 속에는 깊은 수읽기를 품은 전략가 기질',
    talent: '남들이 보지 못하는 틈새와 기회를 읽는 통찰력',
  },
};

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * 원국 종합 점수: 오행 편중·합·충·귀인·주도 신호만으로 계산한다 (난수·해시 보정 없음)
 */
export function computeRarityScore(session: MabosalSessionState): number {
  const fact = session.fact;
  const imbalanceScore = Math.round(fact.five_elements?.imbalanceScore ?? 30);
  const harmoniesCount = fact.branch_harmonies?.length ?? 0;
  const clashesCount = fact.branch_clashes?.length ?? 0;
  const dominantCount = session.signalSet?.dominantSignals?.length ?? 0;
  const nobleActivated = Boolean(session.signalSet?.signals?.['ma_noble']?.activation?.isActivated);

  // 오행 극단 편중(imbalance >= 55) 또는 완전 균형(imbalance <= 18)에 가점
  const imbalanceRarity = imbalanceScore >= 55 || imbalanceScore <= 18 ? 7 : imbalanceScore >= 40 ? 3 : 0;
  const harmonyBonus = Math.min(harmoniesCount * 3, 9);
  const clashPenalty = clashesCount >= 2 ? -4 : clashesCount === 1 ? -1 : 2;
  const nobleBonus = nobleActivated ? 5 : 0;
  const dominantBonus = Math.min(dominantCount, 4) * 2;

  return 63 + imbalanceRarity + harmonyBonus + clashPenalty + nobleBonus + dominantBonus;
}

/**
 * 실제 마보살 만세력·오행·21마(Ma) 엔진 결과를 바탕으로
 * 원국 등급(SSS~A)과 실측 분포 기준 상위 %, 4대 핵심 능력치를 산출합니다.
 */
export function computeSajuGradeProfile(session: MabosalSessionState): SajuGradeProfile {
  const fact = session.fact;
  const pillars = fact.four_pillars;
  const dayPillarText = `${pillars.day.stem}${pillars.day.branch}`;
  const dayEl: FiveElement = fact.day_element || '목';

  // FiveElementsAnalysis 실제 필드(dominantElement, weakestElement, distribution[el].percentage) 직접 사용
  const fe = fact.five_elements;
  const strongestEl: FiveElement = fe?.dominantElement || dayEl;
  const weakestEl: FiveElement =
    (fe?.missingElements && fe.missingElements.length > 0 ? fe.missingElements[0] : fe?.weakestElement) || '수';
  const strongestPct = Math.round(fe?.distribution?.[strongestEl]?.percentage ?? 32);
  const weakestPct = Math.round(fe?.distribution?.[weakestEl]?.percentage ?? 5);
  const harmoniesCount = fact.branch_harmonies?.length ?? 0;
  const clashesCount = fact.branch_clashes?.length ?? 0;
  const dominantSignals = session.signalSet?.dominantSignals || [];
  const overburdenedSignals = session.signalSet?.overburdenedSignals || [];
  const activeSignals = session.signalSet?.activeSignals || [];
  const nobleSignal = session.signalSet?.signals?.['ma_noble'];
  const nobleActivated = Boolean(nobleSignal?.activation?.isActivated);

  const topPercent = getRarityTopPercent(computeRarityScore(session));
  const gradeCode = getRarityGradeCode(topPercent);

  const TITLE_BY_ELEMENT_GRADE: Record<FiveElement, Record<SajuGradeProfile['gradeCode'], string>> = {
    목: {
      SSS: '청룡등천격(靑龍登天格)',
      SS: '거목성림격(巨木成林格)',
      S: '동량지재격(棟梁之材格)',
      'A+': '춘풍화기격(春風和氣格)',
      A: '신목개화격(神木開花格)',
    },
    화: {
      SSS: '천을귀명(天乙貴命)',
      SS: '화룡점정격(畫龍點睛格)',
      S: '일출동방격(日出東方格)',
      'A+': '성화요원격(星火燎原格)',
      A: '온화조명격(溫和照明格)',
    },
    토: {
      SSS: '군왕지격(君王之格)',
      SS: '태산안정격(泰山安定格)',
      S: '후덕재물격(厚德載物格)',
      'A+': '중후신용격(重厚信用格)',
      A: '대기만성격(大器晩成格)',
    },
    금: {
      SSS: '제왕결단격(帝王決斷格)',
      SS: '백호위엄격(白虎威嚴格)',
      S: '정련명검격(精鍊名劍格)',
      'A+': '금석위개격(金石爲開格)',
      A: '견실수확격(堅實收穫格)',
    },
    수: {
      SSS: '창해용왕격(滄海龍王格)',
      SS: '지혜통달격(智慧通達格)',
      S: '윤하유통격(潤下流通格)',
      'A+': '청류심원격(淸流深遠格)',
      A: '유연지략격(柔軟智略格)',
    },
  };

  const GRADE_TAGLINE: Record<SajuGradeProfile['gradeCode'], string> = {
    SSS: '귀인과 판을 뒤집는 기운이 함께 깃든, 보기 드문 원국',
    SS: '남의 밑에 머물기보다 스스로 판을 설계해야 크게 터지는 희소 원국',
    S: '결정적 한 번의 전환점을 잡으면 그릇이 크게 자라는 상위 원국',
    'A+': '숨은 재능은 크지만 흐름을 막는 마기(魔氣)부터 걷어내야 하는 사주',
    A: '초반의 굴곡을 자산으로 바꾸어 중후반에 결실 맺는 실속형 사주',
  };

  const gradeTitle = TITLE_BY_ELEMENT_GRADE[dayEl]?.[gradeCode] || '청운지격(靑雲之格)';

  const reportStrength = session.userReport?.basicStructure?.dayMasterStrength;
  const strengthRaw = String(
    reportStrength?.classification ||
      (fact.day_master_strength as any)?.category ||
      (fact.day_master_strength as any)?.level ||
      ''
  );
  const strengthLabel = strengthRaw.includes('강') || strengthRaw.includes('STRONG')
    ? `${strengthRaw || '신강'} · 주도형`
    : strengthRaw.includes('약') || strengthRaw.includes('WEAK')
      ? `${strengthRaw || '신약'} · 전략·협력형`
      : `${strengthRaw || '중화'} · 균형형`;

  const dominantMaName = dominantSignals[0]?.koreanName || activeSignals[0]?.koreanName || '재물마(財物魔)';
  const cautionMaName =
    overburdenedSignals[0]?.koreanName ||
    (clashesCount > 0 ? '상충·변동마' : session.signalSet?.signals?.['ma_gossip']?.koreanName) ||
    dominantSignals[1]?.koreanName ||
    '구설·변동마';

  const makeAbility = (label: string, base: number, color: string): GradeAbilityItem => {
    return { label, score: clamp(Math.round(base), 65, 98), color };
  };

  const wealthActive = session.signalSet?.signals?.['ma_wealth']?.activation?.isActivated ? 9 : 0;
  const bizActive = session.signalSet?.signals?.['ma_business']?.activation?.isActivated ? 7 : 0;
  const careerActive = session.signalSet?.signals?.['ma_career']?.activation?.isActivated ? 6 : 0;
  const strengthBonus = Math.round(((reportStrength?.score ?? 50) - 50) * 0.18);

  const abilities: GradeAbilityItem[] = [
    makeAbility('결단·돌파력', 76 + strengthBonus + (strongestEl === '금' || strongestEl === '화' ? 8 : 3), '#f2ca50'),
    makeAbility('재물·사업 감각', 74 + wealthActive + bizActive + Math.round(strongestPct * 0.12), '#4ade80'),
    makeAbility('직관·판독력', 75 + (dayEl === '수' || dayEl === '목' ? 8 : 3) + careerActive, '#60a5fa'),
    makeAbility('귀인·인연복', 73 + (nobleActivated ? 12 : 3) + harmoniesCount * 4, '#c084fc'),
  ];

  const traitSet = ELEMENT_TRAIT[dayEl] || ELEMENT_TRAIT['목'];
  const dayMasterMeaning = session.userReport?.basicStructure?.dayMaster?.meaning;
  const flowHeadline = session.userReport?.flowSummary?.headline;
  const balanceStatus = session.userReport?.basicStructure?.fiveElementsDistribution?.balanceStatus;

  return {
    gradeCode,
    gradeTitle,
    gradeTagline: flowHeadline || GRADE_TAGLINE[gradeCode],
    topPercent,
    dayPillarText,
    dayElementKor: ELEMENT_KOR[dayEl],
    strongestElementKor: `${ELEMENT_SHORT[strongestEl]} ${strongestPct}%`,
    weakestElementKor: `${ELEMENT_SHORT[weakestEl]} ${weakestPct}%`,
    strengthLabel,
    dominantMaName,
    cautionMaName,
    nobleActivated,
    abilities,
    coreTraitHook: dayMasterMeaning || traitSet.trait,
    rareTalentHook: balanceStatus || traitSet.talent,
    cautionHook: `${cautionMaName}와 부족한 ${ELEMENT_SHORT[weakestEl]}(${weakestPct}%) 기운`,
  };
}

function renderIntroStage(): string {
  return `
    <section class="gf-stage gf-intro">
      <div class="gf-teaser-frame">
        <img src="/assets/webtoon/cut-01-greet.jpg" alt="마보살 도사" class="gf-teaser-img" loading="eager" />
        <div class="gf-teaser-overlay">
          <div class="gf-speech-bubble gf-bubble-preview">
            "좋은 말만 늘어놓지 않을게요. 2027년 정미년, 당신의 판이 뒤집히는 달과 꼭 버텨야 할 달을 솔직하게 짚어드릴게요."
          </div>
        </div>
      </div>

      <div class="gf-badge-pill">
        <span>✦</span>
        <span>2027 정미년 신년운세 · 뻔하지 않은 마보살 사주풀이</span>
      </div>

      <h1 class="gf-hero-title">
        2027년 정미년, 하늘이 점지한 사주를 찾습니다.<br/>
        <span class="gf-gold-text">당신의 신년 사주는 얼마나 희소할까요?</span>
      </h1>
      <p class="gf-hero-sub">
        뻔한 띠별 신년운세가 아닙니다. 생년월일시 여덟 글자와 21개 마(魔) 신호를 정밀 판독해<br/>
        마보살이 1:1 대화로 <strong>2027년 핵심 흐름과 원국 등급</strong>을 짚어드립니다.
      </p>

      <div class="gf-intro-metrics">
        <div class="gf-metric-chip">
          <strong>2027</strong>
          <span>정미년 신년 총운</span>
        </div>
        <div class="gf-metric-chip">
          <strong>5단계</strong>
          <span>원국 등급 산출</span>
        </div>
        <div class="gf-metric-chip">
          <strong>0원</strong>
          <span>1:1 무료 감정 체험</span>
        </div>
      </div>

      <button type="button" id="gf-btn-start" class="gf-primary-btn gf-pulse-btn">
        <span>✦</span>
        내 2027 신년운세 · 사주 등급 확인하기
      </button>

      <p class="gf-footnote">로그인 없이 30초 무료 확인 · 정통 만세력 엔진 즉시 산출</p>
    </section>
  `;
}

function renderStepHeader(stepNum: number, title: string, subtitle: string): string {
  const pct = (stepNum / 4) * 100;
  return `
    <div class="gf-step-top">
      <button type="button" id="gf-btn-prev" class="gf-back-btn" aria-label="이전 단계">
        <span class="material-symbols-outlined" style="font-size:18px;">arrow_back</span>
        이전
      </button>
      <span class="gf-step-counter">${stepNum} / 4</span>
    </div>
    <div class="gf-progress-track">
      <div class="gf-progress-fill" style="width:${pct}%;"></div>
    </div>
    <h2 class="gf-step-title">${title}</h2>
    <p class="gf-step-sub">${subtitle}</p>
  `;
}

function formatBirthDigitsDisplay(y: string, m: string, d: string): string {
  const digits = `${(y || '').padStart(4, '').slice(0, 4)}${m ? String(m).padStart(2, '0') : ''}${d ? String(d).padStart(2, '0') : ''}`.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)} . ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} . ${digits.slice(4, 6)} . ${digits.slice(6, 8)}`;
}

const SIJIN_OPTIONS: { code: string; name: string; hanja: string; range: string; sampleTime: string; startMin: number; endMin: number; note?: string }[] = [
  { code: 'joja', name: '조자시', hanja: '早子時', range: '새벽 00:00~00:59', sampleTime: '00:30', startMin: 0, endMin: 59, note: '입력하신 당일 일주로 계산됩니다.' },
  { code: 'chuk', name: '축시', hanja: '丑時', range: '01:00 ~ 02:59', sampleTime: '02:00', startMin: 1 * 60, endMin: 2 * 60 + 59 },
  { code: 'in', name: '인시', hanja: '寅時', range: '03:00 ~ 04:59', sampleTime: '04:00', startMin: 3 * 60, endMin: 4 * 60 + 59 },
  { code: 'myo', name: '묘시', hanja: '卯時', range: '05:00 ~ 06:59', sampleTime: '06:00', startMin: 5 * 60, endMin: 6 * 60 + 59 },
  { code: 'jin', name: '진시', hanja: '辰時', range: '07:00 ~ 08:59', sampleTime: '08:00', startMin: 7 * 60, endMin: 8 * 60 + 59 },
  { code: 'sa', name: '사시', hanja: '巳時', range: '09:00 ~ 10:59', sampleTime: '10:00', startMin: 9 * 60, endMin: 10 * 60 + 59 },
  { code: 'o', name: '오시', hanja: '午時', range: '11:00 ~ 12:59', sampleTime: '12:00', startMin: 11 * 60, endMin: 12 * 60 + 59 },
  { code: 'mi', name: '미시', hanja: '未時', range: '13:00 ~ 14:59', sampleTime: '14:00', startMin: 13 * 60, endMin: 14 * 60 + 59 },
  { code: 'sin', name: '신시', hanja: '申時', range: '15:00 ~ 16:59', sampleTime: '16:00', startMin: 15 * 60, endMin: 16 * 60 + 59 },
  { code: 'yu', name: '유시', hanja: '酉時', range: '17:00 ~ 18:59', sampleTime: '18:00', startMin: 17 * 60, endMin: 18 * 60 + 59 },
  { code: 'sul', name: '술시', hanja: '戌時', range: '19:00 ~ 20:59', sampleTime: '20:00', startMin: 19 * 60, endMin: 20 * 60 + 59 },
  { code: 'hae', name: '해시', hanja: '亥時', range: '21:00 ~ 22:59', sampleTime: '22:00', startMin: 21 * 60, endMin: 22 * 60 + 59 },
  { code: 'yaja', name: '야자시', hanja: '夜子時', range: '밤 23:00~23:59', sampleTime: '23:30', startMin: 23 * 60, endMin: 23 * 60 + 59, note: '정통 만세력 기준 다음 날 일주로 전환됩니다.' },
];

function detectActiveSijin(timeStr: string, isUnknown: boolean) {
  if (isUnknown || !/^\d{2}:\d{2}$/.test(timeStr)) return null;
  const [hh, mm] = timeStr.split(':').map(Number);
  const mins = hh * 60 + mm;
  return SIJIN_OPTIONS.find(s => mins >= s.startMin && mins <= s.endMin) || null;
}

function detectActiveSijinCode(timeStr: string, isUnknown: boolean): string {
  return detectActiveSijin(timeStr, isUnknown)?.code || '';
}

function renderStep1(form: GradeFunnelFormState): string {
  const formatted = formatBirthDigitsDisplay(form.birthYear, form.birthMonth, form.birthDay);
  return `
    <section class="gf-stage gf-step-card">
      ${renderStepHeader(1, '태어난 생년월일 8자리를 입력해 주세요', '숫자만 연속으로 입력하면 자동으로 정렬됩니다. (예: 19930815)')}

      <div class="gf-cal-toggle">
        <button type="button" class="gf-seg-btn ${form.calendarType === 'solar' ? 'active' : ''}" data-cal="solar">양력</button>
        <button type="button" class="gf-seg-btn ${form.calendarType === 'lunar' ? 'active' : ''}" data-cal="lunar">음력</button>
      </div>

      ${form.calendarType === 'lunar' ? `
        <label class="gf-leap-check">
          <input type="checkbox" id="gf-leap-month" ${form.isLeapMonth ? 'checked' : ''} />
          <span>윤달(閏月) 출생입니다</span>
        </label>
      ` : ''}

      <div class="gf-onebox-wrap">
        <label for="gf-birth-digits" class="gf-field-label">생년월일 8자리 (YYYYMMDD)</label>
        <input
          id="gf-birth-digits"
          type="text"
          inputmode="numeric"
          autocomplete="bday"
          maxlength="14"
          class="gf-big-digit-input"
          placeholder="예: 19930815"
          value="${escapeHtml(formatted)}"
        />
        <span class="gf-input-hint" id="gf-birth-hint">연도 4자리 + 월 2자리 + 일 2자리를 한 번에 입력하세요</span>
      </div>

      <div id="gf-step-error" class="gf-error-msg" style="display:none;"></div>

      <button type="button" id="gf-btn-next" class="gf-primary-btn">
        다음으로
        <span class="material-symbols-outlined" style="font-size:19px;">arrow_forward</span>
      </button>
    </section>
  `;
}

function renderStep2(form: GradeFunnelFormState): string {
  const activeObj = detectActiveSijin(form.birthTime, form.isUnknownTime);
  const activeSijin = activeObj?.code || '';
  const timeDisplay = form.isUnknownTime ? '' : (form.birthTime || '');
  const statusNote = form.isUnknownTime
    ? '시간 미상 선택됨 · 삼주(년·월·일주) 기준으로 정밀 판독합니다.'
    : activeObj
      ? `선택됨: ${activeObj.name}(${activeObj.hanja} · ${activeObj.range})${activeObj.note ? ` — ${activeObj.note}` : ''}`
      : '자시는 새벽(조자시 00시)과 밤(야자시 23시)에 따라 일주가 달라지므로 구분해 선택해 주세요.';
  return `
    <section class="gf-stage gf-step-card">
      ${renderStepHeader(2, '태어난 시간대를 선택해 주세요', '정확한 시각 4자리(예: 0030, 2330)를 적거나 아래 시진 버튼을 누른 뒤 [다음으로]를 눌러주세요.')}

      <div class="gf-time-inline">
        <label for="gf-time-digits" class="gf-field-label">정확한 시각 직접 입력 (24시간 4자리)</label>
        <input
          id="gf-time-digits"
          type="text"
          inputmode="numeric"
          maxlength="5"
          class="gf-time-digit-input"
          placeholder="예: 00:30 (새벽 자시) 또는 23:30 (밤 야자시)"
          value="${escapeHtml(timeDisplay)}"
        />
        <span class="gf-input-hint" id="gf-time-status-hint" style="display:block; margin-top:0.35rem; color:${activeObj ? '#f2ca50' : '#94a3b8'};">${escapeHtml(statusNote)}</span>
      </div>

      <div class="gf-sijin-grid">
        ${SIJIN_OPTIONS.map(
          s => `
          <button
            type="button"
            class="gf-sijin-card ${activeSijin === s.code ? 'active' : ''}"
            data-sijin-time="${s.sampleTime}"
          >
            <div class="gf-sijin-head">
              <strong>${s.name}</strong>
              <span>${s.hanja}</span>
            </div>
            <small>${s.range}</small>
          </button>
        `
        ).join('')}
      </div>

      <button type="button" id="gf-toggle-unknown-time" class="gf-unknown-btn ${form.isUnknownTime ? 'active' : ''}">
        <span class="material-symbols-outlined" style="font-size:18px;">help_outline</span>
        태어난 시간을 모르겠어요 (바로 다음 단계로)
      </button>

      <div id="gf-step-error" class="gf-error-msg" style="display:none;"></div>

      <button type="button" id="gf-btn-next" class="gf-primary-btn">
        다음으로
        <span class="material-symbols-outlined" style="font-size:19px;">arrow_forward</span>
      </button>
    </section>
  `;
}

function renderStep3(form: GradeFunnelFormState): string {
  return `
    <section class="gf-stage gf-step-card">
      ${renderStepHeader(3, '성별을 선택해 주세요', '선택하시면 바로 마지막 단계로 넘어갑니다.')}

      <div class="gf-gender-grid">
        <button type="button" class="gf-gender-card ${form.gender === 'female' ? 'active' : ''}" data-gender="female">
          <span class="gf-gender-hanja">坤命</span>
          <strong>여성</strong>
          <small>음(陰)의 흐름 판독</small>
        </button>
        <button type="button" class="gf-gender-card ${form.gender === 'male' ? 'active' : ''}" data-gender="male">
          <span class="gf-gender-hanja">乾命</span>
          <strong>남성</strong>
          <small>양(陽)의 흐름 판독</small>
        </button>
      </div>

      <button type="button" id="gf-btn-next" class="gf-primary-btn">
        다음으로
        <span class="material-symbols-outlined" style="font-size:19px;">arrow_forward</span>
      </button>
    </section>
  `;
}

function renderStep4(form: GradeFunnelFormState): string {
  return `
    <section class="gf-stage gf-step-card">
      ${renderStepHeader(4, '어떻게 불러드리면 될까요?', '마보살이 이름을 부르며 1:1 사주 풀이를 시작합니다.')}

      <div class="gf-input-box" style="margin-bottom: 1.25rem;">
        <label for="gf-user-name">이름 또는 닉네임</label>
        <input id="gf-user-name" type="text" maxlength="20" placeholder="예: 김마보" value="${escapeHtml(form.userName)}" />
      </div>

      <div id="gf-step-error" class="gf-error-msg" style="display:none;"></div>

      <button type="button" id="gf-btn-submit" class="gf-primary-btn gf-pulse-btn">
        <span>✦</span>
        내 2027 신년운세와 사주 등급 보기
      </button>
    </section>
  `;
}

function renderLoadingStage(userName: string, session: MabosalSessionState | null): string {
  const pillars = session?.fact?.four_pillars;
  const cols = pillars
    ? [
        { label: '시주', stem: pillars.hour?.stem || '—', branch: pillars.hour?.branch || '—' },
        { label: '일주', stem: pillars.day.stem, branch: pillars.day.branch, highlight: true },
        { label: '월주', stem: pillars.month.stem, branch: pillars.month.branch },
        { label: '년주', stem: pillars.year.stem, branch: pillars.year.branch },
      ]
    : [
        { label: '시주', stem: '時', branch: '柱' },
        { label: '일주', stem: '日', branch: '柱', highlight: true },
        { label: '월주', stem: '月', branch: '柱' },
        { label: '년주', stem: '年', branch: '柱' },
      ];

  return `
    <section class="gf-stage gf-loading-stage">
      <div class="gf-ink-ripple">
        <div class="gf-ink-ring r1"></div>
        <div class="gf-ink-ring r2"></div>
        <div class="gf-ink-core">
          <span class="material-symbols-outlined" style="font-size:34px;color:var(--primary);">brush</span>
        </div>
      </div>

      <h2 id="gf-loading-msg" class="gf-loading-title">
        ${escapeHtml(userName || '의뢰인')}님의 여덟 글자를 먹으로 적고 있어요...
      </h2>
      <p class="gf-loading-sub">정통 만세력 천간·지지 배열과 21개 마(魔) 신호를 정밀 대조 중입니다</p>

      <div class="gf-floating-pillars">
        ${cols
          .map(
            (c, idx) => `
          <div class="gf-pillar-tile ${c.highlight ? 'is-day' : ''}" style="animation-delay:${0.35 + idx * 0.28}s;">
            <span class="gf-pillar-lbl">${c.label}</span>
            <strong class="gf-pillar-char">${escapeHtml(c.stem)}</strong>
            <strong class="gf-pillar-char">${escapeHtml(c.branch)}</strong>
          </div>
        `
          )
          .join('')}
      </div>
    </section>
  `;
}

export type GradeFocusTopic = 'year2027' | 'wealth' | 'career' | 'love';

function renderWebtoonStage(
  userName: string,
  session: MabosalSessionState,
  focusTopic: GradeFocusTopic = 'year2027'
): string {
  const name = escapeHtml(userName || '의뢰인');
  const profile = computeSajuGradeProfile(session);
  const pillars = session.fact.four_pillars;
  const isAdmin = AuthService.getCurrentUser().role === 'admin';

  // 실제 엔진(MabosalFinalUserReport)의 개인화 해석 문장을 5컷에 직접 연결
  const report = session.userReport;
  const keyTendency = report?.flowSummary?.keyTendency || '';
  const rsiExplain = report?.flowSummary?.rsiBandStatus?.userExplanation || '';
  const topTheme = report?.themes?.[0];
  const cautionTheme = report?.themes?.find(t => t.actionableCaution) || report?.themes?.[1];
  const coreVerdict = report?.finalSynthesis?.coreStructureVerdict || '';

  const cuts = [
    {
      img: '/assets/webtoon/cut-01-greet.jpg',
      speaker: '마보살',
      mood: '첫인사',
      lines: [
        `${name}님, 잘 오셨어요. 년주 <strong>${escapeHtml(pillars.year.stem + pillars.year.branch)}</strong>·월주 <strong>${escapeHtml(pillars.month.stem + pillars.month.branch)}</strong>·일주 <strong>${escapeHtml(profile.dayPillarText)}</strong>의 여덟 글자가 또렷하게 펼쳐졌네요.`,
        `${keyTendency ? escapeHtml(keyTendency) : `원국을 보니 ${escapeHtml(profile.strengthLabel)} 기운에 주도 오행 ${escapeHtml(profile.strongestElementKor)}이 중심을 잡고 있어요.`}`,
      ],
    },
    {
      img: '/assets/webtoon/cut-02-read.jpg',
      speaker: '마보살',
      mood: '본성 간파',
      lines: [
        `타고난 본원은 <strong>${escapeHtml(profile.dayElementKor)}</strong> — <em>${escapeHtml(profile.coreTraitHook)}</em>의 기질이에요. 오행은 <strong>${escapeHtml(profile.strongestElementKor)}</strong>이 앞장서고, 반대로 <strong>${escapeHtml(profile.weakestElementKor)}</strong>이 비어 있는 구조네요.`,
        `${topTheme?.summary ? `특히 <strong>${escapeHtml(topTheme.title)}</strong> 영역에서 "${escapeHtml(topTheme.summary)}" 흐름이 아주 뚜렷하게 보여요.` : `그래서 남이 내 기준을 함부로 재단할 때 가장 답답함을 느끼는 편이세요.`}`,
      ],
    },
    {
      img: '/assets/webtoon/cut-03-surprise.jpg',
      speaker: '마보살',
      mood: '희소성 판독',
      lines: [
        profile.topPercent <= 30
          ? `잠깐만요… 원국 안쪽을 다시 보니 흔한 배치가 아니에요. 마보살 종합 점수로 <strong>상위 약 ${profile.topPercent}% (${profile.gradeCode} · ${escapeHtml(profile.gradeTitle)})</strong>에 드는 원국이네요.`
          : `잠깐만요… 원국 안쪽을 다시 봤어요. <strong>${profile.gradeCode} · ${escapeHtml(profile.gradeTitle)}</strong>이네요. 억지로 드문 사주라고 띄워드리진 않을게요. 이 원국은 희소함보다 때를 어떻게 쓰느냐에서 승부가 갈려요.`,
        `${coreVerdict ? escapeHtml(coreVerdict) : `${escapeHtml(profile.rareTalentHook)}이 원국 깊숙이 자리 잡고 있고, 지금 <strong>${escapeHtml(profile.dominantMaName)}</strong> 기운이 서서히 깨어나고 있어요.`}`,
      ],
    },
  ];

  const pamaPacket = buildPaMaDiagnosisPacket(session);
  const dipMonthLabel = `2027년 ${pamaPacket.dipMonth2027.month}월(${pamaPacket.dipMonth2027.ganji}월)`;

  const focusMetaMap: Record<
    GradeFocusTopic,
    {
      cut4Mood: string;
      cut4Lines: [string, string];
      cut5Mood: string;
      cut5Lines: [string, string];
      offerHook: string;
    }
  > = {
    year2027: {
      cut4Mood: `${pamaPacket.primarySinsalName} 경고 · ${pamaPacket.dipMonth2027.month}월 주의`,
      cut4Lines: [
        `그런데 솔직히 하나만 꼭 짚고 넘어갈게요. ${name}님의 ${escapeHtml(profile.dayPillarText)}에는 <strong>${escapeHtml(pamaPacket.strengthHeadline)}</strong>이라는 좋은 힘이 있는데, 원국 <strong>${escapeHtml(pamaPacket.primarySinsalLocationKor)}</strong>의 <strong>${escapeHtml(pamaPacket.primarySinsalName)}(${escapeHtml(pamaPacket.primarySinsalHanja)})</strong>이 발목을 잡고 있어요.`,
        `이 기운이 건드려지면 <strong>${escapeHtml(pamaPacket.naturalMaPhrase)}</strong>가 낀 상황으로 번지기 쉬워요. 특히 <strong>${escapeHtml(dipMonthLabel)}</strong>은 ${escapeHtml(pamaPacket.dipMonth2027.reason)}이니 큰 결정만큼은 꼭 피하셔야 해요.`,
      ],
      cut5Mood: '나머지 11개월 & 파마 해법',
      cut5Lines: [
        `무료 진단에서는 가장 조심해야 할 한 달(<strong>${escapeHtml(dipMonthLabel)}</strong>)만 먼저 알려드렸어요. <strong>나머지 11개월 중 승부를 걸 황금 달과 날짜별 행동법</strong>은… 아쉽지만 여기서부터는 본편이에요.`,
        `평생 사주 원국 풀이와 2027년 1~12월 전월 월력, <strong>${escapeHtml(pamaPacket.primarySinsalName)}</strong>을 내 무기로 뒤집는 비책까지 아래 <strong>마보살 운명 설계서</strong> 한 권에 다 챙겨 두었어요.`,
      ],
      offerHook: `${name}님, ${escapeHtml(dipMonthLabel)}을 안전하게 넘기는 방법부터 나머지 11개월의 길일·승부처, 평생 원국 풀이까지 한 권에 솔직하게 다 담아두었어요.`,
    },
    wealth: {
      cut4Mood: '마(魔)의 경고 · 재물 누수',
      cut4Lines: [
        `${name}님, 재물 매듭을 고르셨군요. <strong>${escapeHtml(profile.dayPillarText)} 원국에는 분명 큰돈을 담을 그릇이 있는데, 밑바닥의 작은 틈으로 현금이 새어 나가는 구조</strong>가 함께 보입니다.`,
        `부족한 <strong>${escapeHtml(profile.weakestElementKor)}</strong> 기운을 잠그지 않은 채 ${escapeHtml(profile.cautionHook)}이 흔들리는 달에 계약이나 투자를 밀어붙이면 애써 모은 목돈이 흩어지기 쉽습니다.`,
      ],
      cut5Mood: '재물 금고 & 수확 타이밍',
      cut5Lines: [
        `${name}님의 통장에 진짜 목돈이 고이는 <strong>고유 수익 통로와 2027년 금전운이 폭발하는 정확한 달, 절대 사인하면 안 되는 손재수 주의월</strong>은… 무료 감정에서는 여기까지만 열어드리겠습니다.`,
        `평생 재물 그릇 분석부터 2027년 1~12월 매달의 금전 길일·주의일까지 아래 <strong>단일 완결판 운명 설계서</strong>에서 지금 바로 봉인을 풀어 확인하십시오.`,
      ],
      offerHook: `${name}님, 내 사주에서 돈이 모이는 진짜 물길과 손재수 차단 원칙, 그리고 2027년 12개월 매달의 현금 흐름 타이밍까지 이 한 권으로 완전히 끝내드리겠습니다.`,
    },
    career: {
      cut4Mood: '마(魔)의 경고 · 거취 갈림길',
      cut4Lines: [
        `${name}님, 일과 거취의 매듭을 짚으셨군요. <strong>남의 짐까지 책임지느라 정작 내 몸값과 공로는 제값을 받지 못하는 피로</strong>가 원국의 <strong>${escapeHtml(profile.cautionHook)}</strong>에서 읽힙니다.`,
        `떠나야 할 달에 억지로 버티면 병이 되고, 뿌리내려야 할 달에 성급히 움직이면 손실이 됩니다. 지금 가장 경계할 것은 감정적인 즉흥 결단입니다.`,
      ],
      cut5Mood: '천직 & 이직·승부 골든타임',
      cut5Lines: [
        `${name}님이 가장 비싸게 인정받을 <strong>천직의 무대와 2027년 이직·계약·확장 도장을 찍어야 할 결정적 달</strong>이 원국 대운과 정확히 맞물려 있습니다… 무료 풀이는 여기까지 전해드립니다.`,
        `평생 직업·격국 18막 스토리와 2027년 12개월 커리어 승부 달력을 아래 <strong>마보살 운명 설계서 완결판</strong> 한 권에 모두 정리해 두었습니다.`,
      ],
      offerHook: `${name}님, 지금 자리를 지킬지 옮길지, 내 그릇이 가장 크게 빛나는 무대와 2027년 1~12월 계약·승진 길일까지 이 한 권에 명쾌한 답을 적어두었습니다.`,
    },
    love: {
      cut4Mood: '마(魔)의 경고 · 인연의 매듭',
      cut4Lines: [
        `${name}님, 사람과 인연의 매듭을 고르셨군요. <strong>마음을 쉽게 열지 않으면서도 한번 정을 주면 혼자 속앓이를 떠안는 ${escapeHtml(profile.dayPillarText)}의 결</strong>이 보입니다.`,
        `원국의 <strong>${escapeHtml(profile.cautionHook)}</strong>이 작동할 때는 내 에너지를 갉아먹는 인연이 귀인의 탈을 쓰고 다가오기 쉬우니 옥석을 가리는 눈이 절실합니다.`,
      ],
      cut5Mood: '결정적 귀인 & 인연 도래월',
      cut5Lines: [
        `다가오는 2027년 ${name}님의 부족한 <strong>${escapeHtml(profile.weakestElementKor)}</strong>을 채워줄 <strong>진짜 배필·귀인의 특징과 인연운이 만개하는 정확한 달</strong>은… 무료 감정에서는 여기까지만 말씀드리겠습니다.`,
        `배우자궁 심층 해독과 나를 살리는 귀인 식별법, 2027년 12개월 인연 캘린더를 아래 <strong>마보살 운명 설계서 완결판</strong>에서 직접 열어보십시오.`,
      ],
      offerHook: `${name}님, 평생 배우자궁의 인연 지도와 2027년 내 운을 단숨에 열어줄 결정적 귀인의 특징·만나는 시기까지 이 한 권에 소상히 담아두었습니다.`,
    },
  };

  const activeFocus = focusMetaMap[focusTopic] || focusMetaMap.year2027;
  cuts.push(
    {
      img: '/assets/webtoon/cut-04-warning.jpg',
      speaker: '마보살',
      mood: activeFocus.cut4Mood,
      lines: activeFocus.cut4Lines,
    },
    {
      img: '/assets/webtoon/cut-05-cliffhanger.jpg',
      speaker: '마보살',
      mood: activeFocus.cut5Mood,
      lines: activeFocus.cut5Lines,
    }
  );

  const renderCutCard = (cut: (typeof cuts)[number], idx: number) => `
    <article class="gf-cut-card ${idx === cuts.length - 1 ? 'is-cliffhanger' : ''}">
      <div class="gf-cut-media">
        <img src="${cut.img}" alt="마보살 사주 감정 - ${cut.mood}" loading="${idx === 0 ? 'eager' : 'lazy'}" />
        <span class="gf-cut-index">제${idx + 1}장 · ${cut.mood}</span>
      </div>
      <div class="gf-cut-dialogues">
        ${cut.lines
          .map(
            line => `
          <div class="gf-speech-bubble">
            <span class="gf-speaker-tag">${cut.speaker}</span>
            <p>${line}</p>
          </div>
        `
          )
          .join('')}
      </div>
    </article>
  `;

  return `
    <section class="gf-stage gf-webtoon-stage">
      <!-- 1. 제1장(첫인사) 직후 내 사주팔자 4주 8자 원국표 선공개 -> 제2장·제3장 판독 -->
      <div class="gf-webtoon-header">
        <span>✦</span>
        <span>2027 정미년 · 마보살 1:1 정밀 감정 풀이</span>
      </div>

      <div class="gf-webtoon-feed" style="margin-bottom: 1.25rem;">
        ${renderCutCard(cuts[0], 0)}
      </div>

      <div class="gf-natal-pillars-wrap" style="margin: 0 0 1.45rem;">
        ${renderMiniSajuPillarsCard({
          year: pillars.year,
          month: pillars.month,
          day: pillars.day,
          hour: pillars.hour,
        })}
      </div>

      <div class="gf-webtoon-feed" style="margin-bottom: 1.5rem;">
        ${cuts.slice(1, 3).map((cut, i) => renderCutCard(cut, i + 1)).join('')}
      </div>

      <!-- 2. 제3장(희소성 판독) 직후 희소성 등급 감정서 카드 극적 공개 -->
      <div class="gf-grade-card">
        <div class="gf-grade-top">
          <span class="gf-grade-eyebrow">${name}님의 마보살 사주 희소성 감정서</span>
          <span class="gf-grade-pill">${getRarityBadgeText(profile.topPercent)}</span>
        </div>

        <div class="gf-grade-main">
          <div class="gf-grade-emblem">
            <span class="gf-grade-code">${profile.gradeCode}</span>
            <small>등급</small>
          </div>
          <div class="gf-grade-info">
            <h2>${escapeHtml(profile.gradeTitle)}</h2>
            <p>${escapeHtml(profile.gradeTagline)}</p>
            <div class="gf-mini-pillars">
              <span>년주 <b>${escapeHtml(pillars.year.stem + pillars.year.branch)}</b></span>
              <span>월주 <b>${escapeHtml(pillars.month.stem + pillars.month.branch)}</b></span>
              <span class="is-day">일주 <b>${escapeHtml(pillars.day.stem + pillars.day.branch)}</b></span>
              <span>시주 <b>${pillars.hour ? escapeHtml(pillars.hour.stem + pillars.hour.branch) : '미상'}</b></span>
            </div>
          </div>
        </div>

        <!-- 4대 핵심 능력치 바 그래프 -->
        <div class="gf-ability-grid">
          ${profile.abilities
            .map(
              ab => `
            <div class="gf-ability-row">
              <div class="gf-ability-head">
                <span class="gf-ability-name">${ab.label}</span>
                <span class="gf-ability-score"><strong>${ab.score}점</strong></span>
              </div>
              <div class="gf-ability-track">
                <div class="gf-ability-bar" style="width:${ab.score}%; background:${ab.color};"></div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
        <p class="gf-grade-note">${RARITY_SAMPLE_NOTE}</p>
      </div>

      <!-- 3. 감정서 공개 직후 반전 경고 & 맞춤 해법 클리프행어 (제4장 ~ 제5장) -->
      <div class="gf-webtoon-feed" id="gf-dynamic-tail-cuts">
        ${cuts.slice(3).map((cut, i) => renderCutCard(cut, i + 3)).join('')}
      </div>

      <!-- 4. 유료 본편 (단일 완결판 34,900원 · 미니멀 구성) -->
      <div id="gf-upgrade-section" class="gf-upgrade-box">
        ${
          isAdmin
            ? `
          <div class="gf-admin-banner">
            <span><strong>관리자 프리패스</strong> — 결제 없이 운명 설계서 본편을 바로 확인할 수 있습니다.</span>
          </div>
        `
            : ''
        }
        <h3 class="gf-upgrade-title">
          ${name}님의 <span class="gf-gold-text">전체 운명 설계서</span>를 열어보세요
        </h3>

        <!-- 무료 vs 유료 한눈 비교표 -->
        <div class="gf-compare-card">
          <div class="gf-compare-col is-free">
            <span class="gf-compare-badge">방금 본 무료 진단</span>
            <ul>
              <li>4주 8자 원국표 &amp; 등급</li>
              <li>핵심 신살 1종 요약</li>
              <li>2027 가장 조심할 달 <strong>1개월</strong></li>
            </ul>
          </div>
          <div class="gf-compare-col is-paid">
            <span class="gf-compare-badge is-gold">운명 설계서 (전체 공개)</span>
            <ul>
              <li>평생 원국·재물·직업·인연 <strong>18장 전편</strong></li>
              <li>2027년 <strong>나머지 11개월 + 길일·주의일</strong></li>
              <li>봉인 비책 3선 + <strong>평생 호신 개운패</strong></li>
            </ul>
          </div>
        </div>

        <div class="gf-showcase-stack">
          <article class="gf-showcase-slide is-featured">
            <div class="gf-showcase-media">
              <img src="/assets/webtoon/scene-classic.jpg" alt="마보살 운명 설계서" loading="lazy" />
              <div class="gf-showcase-overlay">
                <h4>마보살 운명 설계서</h4>
                <div class="gf-price-anchor-row">
                  <span class="gf-price-origin">정가 69,000원</span>
                  <span class="gf-price-discount">49%↓</span>
                  <span class="gf-showcase-price">34,900원</span>
                </div>
              </div>
            </div>
            <div class="gf-showcase-body">
              <div class="gf-speech-bubble">
                <span class="gf-speaker-tag">마보살</span>
                <p>"${activeFocus.offerHook}"</p>
              </div>
              <ul class="gf-toc-list">
                <li><strong>평생 사주 원국:</strong> 타고난 기질 · 재물 · 직업 · 인연 · 10년 대운</li>
                <li><strong>2027 정미년 월력:</strong> 1~12월 월별 흐름 · 길일 · 주의일</li>
                <li><strong>맞춤 개운 비책:</strong> 용신 처방 · 봉인 비책 · 평생 호신 개운패</li>
              </ul>
              <details class="gf-toc-preview-accordion">
                <summary>✦ 18장 운명 설계서 전체 목차 미리보기</summary>
                <ol>
                  <li>01~04장: 사주 전체 구조 · 오행·십신 본성 · 격국·용신 핵심</li>
                  <li>05~09장: 천직·재물 물길·연애·대인관계·가족·건강 맞춤 풀이</li>
                  <li>10~15장: 10년 대운 흐름 · 2026~2028년 세운 · 신살 정밀 해독</li>
                  <li>16~18장: 용신 환경·행동 처방 · 2027 12개월 월력 · 봉인 비책 &amp; 개운패</li>
                </ol>
              </details>
              <div class="gf-plan-cta">
                ${
                  isAdmin
                    ? `<button type="button" class="gf-primary-btn gf-admin-preview-btn" data-admin-tier="PAID">관리자 바로 보기</button>`
                    : `<button type="button" class="gf-primary-btn btn-open-oneclick-checkout" data-product-id="prod-paid-saju-premium" data-title="마보살 운명 설계서" data-price="34900" style="width:100%; padding:1rem 1.2rem; font-weight:800; font-size:1rem; border-radius:12px;">전체 풀이 열기 · 34,900원</button>`
                }
              </div>
              <div class="gf-trust-pills">
                <span>✓ 로그인 없이 즉시 열람</span>
                <span>✓ 평생 소장 링크 + PDF</span>
                <span>✓ 각 장 2줄 핵심 요약</span>
              </div>
            </div>
          </article>
        </div>

        <div class="gf-secondary-actions">
          <button type="button" id="gf-btn-retry" class="gf-ghost-btn">
            다른 생년월일로 다시 보기
          </button>
        </div>
      </div>
    </section>
  `;
}

export function renderGradeFunnelView(params: {
  stage: GradeFunnelStage;
  form: GradeFunnelFormState;
  session: MabosalSessionState | null;
  focusTopic?: GradeFocusTopic;
}): string {
  const { stage, form, session, focusTopic = 'year2027' } = params;

  let bodyHtml = '';
  if (stage === 'intro') bodyHtml = renderIntroStage();
  else if (stage === 'step1') bodyHtml = renderStep1(form);
  else if (stage === 'step2') bodyHtml = renderStep2(form);
  else if (stage === 'step3') bodyHtml = renderStep3(form);
  else if (stage === 'step4') bodyHtml = renderStep4(form);
  else if (stage === 'loading') bodyHtml = renderLoadingStage(form.userName, session);
  else if (stage === 'webtoon' && session) bodyHtml = renderWebtoonStage(form.userName, session, focusTopic);
  else bodyHtml = renderIntroStage();

  return `
    <div class="grade-funnel-root" id="grade-funnel-root">
      ${bodyHtml}
    </div>
  `;
}
