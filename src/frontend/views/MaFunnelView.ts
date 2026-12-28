/**
 * B안 A/B 테스트 전용: 마보살 정통 파마(破魔) 진단 웹툰 퍼널 (/ma · 44,900원)
 * - 현재 A안(희소성·운명 설계서 34,900원, /)은 그대로 유지하고,
 *   마보살 본래 컨셉인 "막힘의 원인인 마(魔) 진단 및 파마(破魔) 해법"으로 100% 일관된 세계관을 제공
 * - 무료 5컷 모두 파마/해독/결계 전용 고유 원화(ch-19, ch-20, ch-10, ch-21, ch-26) 사용
 */

import type { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import { renderMiniSajuPillarsCard } from '../components/common-components.js';
import { AuthService } from '../state/auth-service.js';
import type { GradeFunnelFormState, GradeFunnelStage } from './GradeFunnelView.js';
import { buildPaMaDiagnosisPacket } from '../modules/pama-bridge/PaMaDiagnosisBridge.js';

type ElKey = '목' | '화' | '토' | '금' | '수';

function toElKey(raw: string): ElKey {
  if (raw === '목' || raw === 'wood') return '목';
  if (raw === '화' || raw === 'fire') return '화';
  if (raw === '토' || raw === 'earth') return '토';
  if (raw === '금' || raw === 'metal') return '금';
  if (raw === '수' || raw === 'water') return '수';
  return '토';
}

export interface MaDiagnosisProfile {
  maTypeName: string;
  maSubtitle: string;
  interferenceScore: number;
  urgencyBadge: string;
  dayPillarText: string;
  dayElementKor: string;
  dominantEl: string;
  deficientEl: string;
  conflictSummary: string;
  sinsalKeyword: string;
  metrics: Array<{ label: string; score: number; color: string }>;
}

const ELEMENT_KOR: Record<ElKey, string> = {
  목: '목(木)',
  화: '화(火)',
  토: '토(土)',
  금: '금(金)',
  수: '수(水)',
};

const STEM_ELEMENT: Record<string, ElKey> = {
  갑: '목', 을: '목',
  병: '화', 정: '화',
  무: '토', 기: '토',
  경: '금', 신: '금',
  임: '수', 계: '수',
};

const MA_TYPE_BY_DOMINANT: Record<
  ElKey,
  { name: string; sub: string; warning: string; breakPoint: string }
> = {
  목: {
    name: '독주·조급마(焦急魔)',
    sub: '밀어붙이는 기운이 과열되어 결정적 문턱에서 마찰이 생기는 막힘',
    warning: '남들보다 먼저 움직이고도 마지막 조율에서 판이 어그러지거나, 혼자 짊어지다 기운이 꺾이는 흐름이 반복됩니다.',
    breakPoint: '성급한 확장과 직설적 충돌을 멈추고, 결실을 지키는 금(金)·토(土)의 경계를 세워야 마가 풀립니다.',
  },
  화: {
    name: '소진·구설마(口舌魔)',
    sub: '화력이 한쪽으로 치솟아 감정 소모와 말실수·오해로 운이 새는 막힘',
    warning: '열심히 베풀고도 오해를 사거나, 초반에 힘을 다 쏟아부은 뒤 정작 수확기에 지쳐 기회를 놓치는 패턴이 강합니다.',
    breakPoint: '감정이 뜨거워지는 순간 즉답을 피하고, 수(水)의 냉정함으로 조건과 관계를 걸러내야 마가 꺾입니다.',
  },
  토: {
    name: '정체·고착마(固着魔)',
    sub: '익숙한 자리를 지키려다 변화의 타이밍을 놓쳐 답답함이 쌓이는 막힘',
    warning: '참고 버티는 힘이 오히려 독이 되어, 이미 기운이 다한 자리나 관계에서 너무 오래 머물며 손해를 보는 흐름이 큽니다.',
    breakPoint: '관성적으로 버티던 짐을 내려놓고, 목(木)·금(金)의 결단으로 묵은 매듭 하나를 끊어야 새 물길이 열립니다.',
  },
  금: {
    name: '긴장·단절마(斷絶魔)',
    sub: '기준이 너무 날카로워 가까운 인연과 협력의 문이 닫히는 막힘',
    warning: '옳은 판단을 하고도 주변과 각이 서거나, 완벽을 기다리다 정작 눈앞의 실속 있는 기회를 흘려보내기 쉽습니다.',
    breakPoint: '날을 세우는 대신 화(火)·수(水)의 유연함을 더해 귀인이 다가올 여백을 열어야 운이 풀립니다.',
  },
  수: {
    name: '분산·유실마(流失魔)',
    sub: '생각과 에너지가 사방으로 흩어져 재물과 성과가 손에 안 남는 막힘',
    warning: '아이디어와 감각은 뛰어나나 실행이 분산되거나, 들어온 재물이 예상치 못한 지출로 빠져나가는 손재의 틈이 생깁니다.',
    breakPoint: '흩어진 물길을 토(土)의 둑으로 막아 핵심 1~2가지에 화력을 묶어두어야 비로소 큰 자산이 고입니다.',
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

export function computeMaDiagnosisProfile(session: MabosalSessionState): MaDiagnosisProfile {
  const pillars = session.fact.four_pillars;
  const rawFive = session.fact.five_elements as any;
  const distObj: Record<string, number> =
    rawFive && typeof rawFive === 'object' && rawFive.distribution && typeof rawFive.distribution === 'object'
      ? rawFive.distribution
      : rawFive || {};
  const dayStem = pillars.day.stem;
  const dayBranch = pillars.day.branch;
  const dayEl: ElKey = STEM_ELEMENT[dayStem] || '토';

  const FIVE_KEYS: ElKey[] = ['목', '화', '토', '금', '수'];
  const countsMap: Record<ElKey, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  for (const [k, v] of Object.entries(distObj)) {
    const key = toElKey(k);
    if (FIVE_KEYS.includes(key) && typeof v === 'number' && Number.isFinite(v)) {
      countsMap[key] = v;
    }
  }
  const entries = FIVE_KEYS
    .map(k => [k, countsMap[k]] as [ElKey, number])
    .sort((a, b) => b[1] - a[1]);
  const dominantElKey: ElKey = entries[0]?.[0] || dayEl;
  const deficientCandidate = entries[entries.length - 1]?.[0];
  const deficientElKey: ElKey =
    deficientCandidate && deficientCandidate !== dominantElKey
      ? deficientCandidate
      : FIVE_KEYS.find(k => k !== dominantElKey) || '수';
  const maxVal = entries[0]?.[1] || 2;
  const minVal = entries[entries.length - 1]?.[1] || 0;

  const maInfo = MA_TYPE_BY_DOMINANT[dominantElKey];
  const imbalance = Math.max(0, maxVal - minVal);
  const rels: any[] = Array.isArray((session.fact as any)?.relations) ? (session.fact as any).relations : [];
  const clashCount = rels.filter((r: any) =>
    /충|형|파|해|원진/i.test(String(r?.type || r?.label || r?.name || ''))
  ).length;

  const interferenceScore = Math.min(94, Math.max(64, 64 + imbalance * 5 + clashCount * 6));
  const urgencyBadge =
    interferenceScore >= 82
      ? '긴급 파마(破魔) 권고'
      : interferenceScore >= 73
        ? '주의 · 매듭 해소 필요'
        : '잠재 마(魔) 선제 차단';

  const primaryRel = rels[0] as any;
  const conflictSummary = primaryRel
    ? String(primaryRel.label || primaryRel.name || primaryRel.type || `${dayBranch}궁 역동`)
    : `${ELEMENT_KOR[dominantElKey]} 과열 · ${ELEMENT_KOR[deficientElKey]} 결핍`;

  const sessionMa = (session as any)?.ma;
  const sinsalKeyword =
    sessionMa?.active_ma?.[0]?.label ||
    sessionMa?.primary_ma ||
    maInfo.name;

  const clamp = (n: number) => Math.max(58, Math.min(96, Math.round(n)));

  return {
    maTypeName: maInfo.name,
    maSubtitle: maInfo.sub,
    interferenceScore,
    urgencyBadge,
    dayPillarText: `${dayStem}${dayBranch} 일주`,
    dayElementKor: ELEMENT_KOR[dayEl],
    dominantEl: ELEMENT_KOR[dominantElKey],
    deficientEl: ELEMENT_KOR[deficientElKey],
    conflictSummary,
    sinsalKeyword: String(sinsalKeyword),
    metrics: [
      { label: '마(魔) 간섭 강도', score: interferenceScore, color: '#f87171' },
      { label: '재물 누수 경계', score: clamp(interferenceScore - 4 + (dominantElKey === '수' || dominantElKey === '목' ? 7 : 0)), color: '#fbbf24' },
      { label: '관계 마찰 민감도', score: clamp(interferenceScore - 6 + clashCount * 5), color: '#c084fc' },
      { label: '파마(破魔) 시 반등 잠재력', score: clamp(82 + imbalance * 2), color: '#34d399' },
    ],
  };
}

function renderMaIntroStage(): string {
  return `
    <section class="gf-stage gf-intro-stage ma-clean-intro">
      <div class="ma-clean-hero-card">
        <img src="/assets/webtoon/ma-wealth-01.jpg" alt="청담 마보살" class="ma-clean-hero-img" loading="eager" />
        <div class="ma-clean-hero-grad">
          <h1 class="ma-clean-hero-title">
            네 탓이 아니야.<br/>
            <span class="gf-gold-text">아직 맞는 때를 못 만났을 뿐</span>
          </h1>
          <p class="ma-clean-hero-line">
            "남들만큼 애썼는데 왜 나만 막힐까? 네 사주부터 같이 펼쳐보자."
          </p>
        </div>
      </div>

      <button type="button" id="ma-btn-start" class="gf-primary-btn gf-pulse-btn ma-clean-cta">
        내 이야기 시작하기
      </button>

      <p class="gf-footnote">로그인 없이 30초 무료 확인</p>
    </section>
  `;
}

function renderMaStepHeader(step: number, title: string, subtitle: string): string {
  const pct = (step / 4) * 100;
  return `
    <div class="gf-step-top">
      <button type="button" id="ma-btn-back" class="gf-back-btn" aria-label="이전 단계">
        <span class="material-symbols-outlined" style="font-size:18px;">arrow_back</span>
        이전
      </button>
      <span class="gf-step-counter">${step} / 4</span>
    </div>
    <div class="gf-progress-track">
      <div class="gf-progress-fill" style="width:${pct}%;"></div>
    </div>
    <h2 class="gf-step-title">${title}</h2>
    <p class="gf-step-sub">${subtitle}</p>
  `;
}

function formatMaBirthDigits(y: string, m: string, d: string): string {
  const digits = `${(y || '').slice(0, 4)}${m ? String(m).padStart(2, '0') : ''}${d ? String(d).padStart(2, '0') : ''}`.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)} . ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} . ${digits.slice(4, 6)} . ${digits.slice(6, 8)}`;
}

function renderMaStep1(form: GradeFunnelFormState): string {
  const formatted = formatMaBirthDigits(form.birthYear, form.birthMonth, form.birthDay);
  return `
    <section class="gf-stage gf-step-card">
      ${renderMaStepHeader(1, '태어난 생년월일 8자리를 입력해 주세요', '숫자만 연속으로 입력하면 자동으로 정렬됩니다. (예: 19930815)')}

      <div class="gf-cal-toggle">
        <button type="button" class="gf-seg-btn ${form.calendarType === 'solar' ? 'active' : ''}" data-cal="solar">양력</button>
        <button type="button" class="gf-seg-btn ${form.calendarType === 'lunar' ? 'active' : ''}" data-cal="lunar">음력</button>
      </div>

      ${
        form.calendarType === 'lunar'
          ? `
        <label class="gf-leap-check">
          <input type="checkbox" id="ma-leap-check" ${form.isLeapMonth ? 'checked' : ''} />
          <span>윤달(閏月) 출생입니다</span>
        </label>
      `
          : ''
      }

      <div class="gf-onebox-wrap">
        <label for="ma-birth-digits" class="gf-field-label">생년월일 8자리 (YYYYMMDD)</label>
        <input
          id="ma-birth-digits"
          type="text"
          inputmode="numeric"
          autocomplete="bday"
          maxlength="14"
          class="gf-big-digit-input"
          placeholder="예: 19930815"
          value="${escapeHtml(formatted)}"
        />
        <span class="gf-input-hint">연도 4자리 + 월 2자리 + 일 2자리를 한 번에 입력하세요</span>
      </div>

      <div id="ma-step-error" class="gf-error-msg" style="display:none;"></div>

      <button type="button" id="ma-btn-next" class="gf-primary-btn">
        다음으로
        <span class="material-symbols-outlined" style="font-size:19px;">arrow_forward</span>
      </button>
    </section>
  `;
}

const SIJIN_LIST = [
  { label: '조자시', hanja: '早子時', range: '새벽 00:00~00:59', sample: '00:30', startMin: 0, endMin: 59, note: '입력하신 당일 일주로 계산됩니다.' },
  { label: '축시', hanja: '丑時', range: '01:00 ~ 02:59', sample: '02:00', startMin: 1 * 60, endMin: 2 * 60 + 59 },
  { label: '인시', hanja: '寅時', range: '03:00 ~ 04:59', sample: '04:00', startMin: 3 * 60, endMin: 4 * 60 + 59 },
  { label: '묘시', hanja: '卯時', range: '05:00 ~ 06:59', sample: '06:00', startMin: 5 * 60, endMin: 6 * 60 + 59 },
  { label: '진시', hanja: '辰時', range: '07:00 ~ 08:59', sample: '08:00', startMin: 7 * 60, endMin: 8 * 60 + 59 },
  { label: '사시', hanja: '巳時', range: '09:00 ~ 10:59', sample: '10:00', startMin: 9 * 60, endMin: 10 * 60 + 59 },
  { label: '오시', hanja: '午時', range: '11:00 ~ 12:59', sample: '12:00', startMin: 11 * 60, endMin: 12 * 60 + 59 },
  { label: '미시', hanja: '未時', range: '13:00 ~ 14:59', sample: '14:00', startMin: 13 * 60, endMin: 14 * 60 + 59 },
  { label: '신시', hanja: '申時', range: '15:00 ~ 16:59', sample: '16:00', startMin: 15 * 60, endMin: 16 * 60 + 59 },
  { label: '유시', hanja: '酉時', range: '17:00 ~ 18:59', sample: '18:00', startMin: 17 * 60, endMin: 18 * 60 + 59 },
  { label: '술시', hanja: '戌時', range: '19:00 ~ 20:59', sample: '20:00', startMin: 19 * 60, endMin: 20 * 60 + 59 },
  { label: '해시', hanja: '亥時', range: '21:00 ~ 22:59', sample: '22:00', startMin: 21 * 60, endMin: 22 * 60 + 59 },
  { label: '야자시', hanja: '夜子時', range: '밤 23:00~23:59', sample: '23:30', startMin: 23 * 60, endMin: 23 * 60 + 59, note: '정통 만세력 기준 다음 날 일주로 전환됩니다.' },
];

function detectMaSijin(timeStr: string, isUnknown: boolean) {
  if (isUnknown || !/^\d{2}:\d{2}$/.test(timeStr)) return null;
  const [hh, mm] = timeStr.split(':').map(Number);
  const mins = hh * 60 + mm;
  return SIJIN_LIST.find(s => mins >= s.startMin && mins <= s.endMin) || null;
}

function renderMaStep2(form: GradeFunnelFormState): string {
  const activeObj = detectMaSijin(form.birthTime, form.isUnknownTime);
  const timeDisplay = form.isUnknownTime ? '' : (form.birthTime || '');
  const statusNote = form.isUnknownTime
    ? '시간 미상 선택됨 · 삼주(년·월·일주) 기준으로 정밀 진단합니다.'
    : activeObj
      ? `선택됨: ${activeObj.label}(${activeObj.hanja} · ${activeObj.range})${activeObj.note ? ` — ${activeObj.note}` : ''}`
      : '자시는 새벽(조자시 00시)과 밤(야자시 23시)에 따라 일주가 달라지므로 구분해 선택해 주세요.';
  return `
    <section class="gf-stage gf-step-card">
      ${renderMaStepHeader(2, '태어난 시간대를 선택해 주세요', '정확한 시각 4자리(예: 0030, 2330)를 적거나 아래 시진 버튼을 누른 뒤 [다음으로]를 눌러주세요.')}

      <div class="gf-time-inline">
        <label for="ma-time-digits" class="gf-field-label">정확한 시각 직접 입력 (24시간 4자리)</label>
        <input
          id="ma-time-digits"
          type="text"
          inputmode="numeric"
          maxlength="5"
          class="gf-time-digit-input"
          placeholder="예: 00:30 (새벽 자시) 또는 23:30 (밤 야자시)"
          value="${escapeHtml(timeDisplay)}"
        />
        <span class="gf-input-hint" style="display:block; margin-top:0.35rem; color:${activeObj ? '#f2ca50' : '#94a3b8'};">${escapeHtml(statusNote)}</span>
      </div>

      <div class="gf-sijin-grid">
        ${SIJIN_LIST.map(
          s => `
          <button
            type="button"
            class="gf-sijin-card ${activeObj?.sample === s.sample ? 'active' : ''}"
            data-sijin-time="${s.sample}"
          >
            <div class="gf-sijin-head">
              <strong>${s.label}</strong>
              <span>${s.hanja}</span>
            </div>
            <small>${s.range}</small>
          </button>
        `
        ).join('')}
      </div>

      <button type="button" id="ma-toggle-unknown-time" class="gf-unknown-btn ${form.isUnknownTime ? 'active' : ''}">
        <span class="material-symbols-outlined" style="font-size:18px;">help_outline</span>
        태어난 시간을 모르겠어요 (바로 다음 단계로)
      </button>

      <div id="ma-step-error" class="gf-error-msg" style="display:none;"></div>

      <button type="button" id="ma-btn-next" class="gf-primary-btn">
        다음으로
        <span class="material-symbols-outlined" style="font-size:19px;">arrow_forward</span>
      </button>
    </section>
  `;
}

function renderMaStep3(form: GradeFunnelFormState): string {
  return `
    <section class="gf-stage gf-step-card">
      ${renderMaStepHeader(3, '성별을 선택해 주세요', '대운의 순행·역행과 마(魔)가 발동하는 시기를 가르는 기준입니다.')}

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

      <button type="button" id="ma-btn-next" class="gf-primary-btn">
        다음으로
        <span class="material-symbols-outlined" style="font-size:19px;">arrow_forward</span>
      </button>
    </section>
  `;
}

function renderMaStep4(form: GradeFunnelFormState): string {
  return `
    <section class="gf-stage gf-step-card">
      ${renderMaStepHeader(4, '어떻게 불러드리면 될까요?', '마보살이 이름을 부르며 1:1 마(魔) 진단을 시작합니다.')}

      <div class="gf-input-box" style="margin-bottom: 1.25rem;">
        <label for="ma-user-name">이름 또는 닉네임</label>
        <input id="ma-user-name" type="text" maxlength="20" placeholder="예: 김마보" value="${escapeHtml(form.userName)}" />
      </div>

      <div id="ma-step-error" class="gf-error-msg" style="display:none;"></div>

      <button type="button" id="ma-btn-submit" class="gf-primary-btn gf-pulse-btn">
        <span>✦</span>
        내 사주의 마(魔) 진단 시작
      </button>
    </section>
  `;
}

function renderMaLoadingStage(userName: string, session: MabosalSessionState | null): string {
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
          <span class="material-symbols-outlined" style="font-size:34px;color:var(--primary);">bolt</span>
        </div>
      </div>

      <h2 id="ma-loading-text" class="gf-loading-title">
        ${escapeHtml(userName.trim() || '의뢰인')}님의 여덟 글자에서 막힌 마(魔)의 뿌리를 찾고 있습니다...
      </h2>
      <p class="gf-loading-sub">원국 상충 · 신살 · 2027 정미년 마(魔) 발동 지점을 정밀 대조 중입니다</p>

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

export interface MaLiveAiScript {
  cuts: string[][];
  memoLines: string[];
}

function renderMaWebtoonStage(
  userName: string,
  session: MabosalSessionState,
  aiScript?: MaLiveAiScript | null
): string {
  const name = escapeHtml(userName.trim() || '의뢰인');
  const isAdmin = AuthService.isAdmin();
  const packet = buildPaMaDiagnosisPacket(session);
  const pillars = session.fact.four_pillars;
  const dipText = `2027년 ${packet.dipMonth2027.month}월(${packet.dipMonth2027.ganji}월)`;
  const hasAiCuts = Boolean(aiScript?.cuts && aiScript.cuts.length === 5);

  const fallbackCuts = [
    {
      img: '/assets/webtoon/ma-unni-v2-01.jpg',
      mood: '제1장 · 만남 — 네 탓이 아니야',
      lines: [
        `"${name}, 그동안 혼자 애쓰느라 많이 지쳤지."`,
        `"${escapeHtml(packet.innerMindHook)}"`,
        `"네가 부족해서가 아니야. 남들의 방식으로 너무 오래 버틴 거야. 네 사주부터 펼쳐보자."`,
      ],
    },
    {
      img: '/assets/webtoon/ma-unni-v2-02.jpg',
      mood: '제2장 · 나는 어떤 사람인가',
      lines: [
        `"봐, 넌 원래 이렇게 단단한 그릇이야."`,
        `"${escapeHtml(packet.dayPillarText)}에 <strong>${escapeHtml(packet.strengthHeadline)}</strong>이 살아 있거든."`,
        `"다만 네 성질과 안 맞는 판에서 싸우느라 에너지를 너무 많이 쓴 것뿐이야."`,
      ],
    },
    {
      img: '/assets/webtoon/ma-wealth-03.jpg',
      mood: `제3장 · 왜 막혔는가 (${packet.primarySinsalName})`,
      lines: [
        `"${escapeHtml(packet.moneyLeakScene)}"`,
        `"원국 <strong>${escapeHtml(packet.primarySinsalLocationKor)}</strong>에 걸린 <strong>${escapeHtml(packet.primarySinsalName)}(${escapeHtml(packet.primarySinsalHanja)})</strong> 때문이야."`,
        `"그대로 두면 <strong>${escapeHtml(packet.naturalMaPhrase)}</strong>가 낀 패턴이 계속 반복돼."`,
      ],
    },
    {
      img: '/assets/webtoon/ma-unni-v2-04.jpg',
      mood: `제4장 · 운명의 세 가지 길 & 2027년 ${packet.dipMonth2027.month}월 경고`,
      lines: [
        `"운명을 바꾼다는 건 하늘을 바꾸는 게 아니야. 때를 알고 선택을 바꾸는 거지."`,
        `"지금 네 사주에 딱 맞는 길은 <strong>${escapeHtml(packet.recommendedPath.title)}</strong>이야. ${escapeHtml(packet.recommendedPath.reason)}"`,
        `"단, 다가오는 <strong>${escapeHtml(dipText)}</strong>엔 큰 지출·계약·투자 무조건 멈춰."`,
      ],
    },
    {
      img: '/assets/webtoon/ma-unni-v2-05.jpg',
      mood: '제5장 · 네 인생은 아직 끝나지 않았어',
      lines: [
        `"기억해. 넌 네가 생각한 것보다 훨씬 괜찮은 사람이야."`,
        `"구멍만 막아도 이 기운은 <strong>${escapeHtml(packet.reversalBenefit)}</strong>으로 확 뒤집히거든."`,
        `"${escapeHtml(dipText)} 넘기는 법이랑 <strong>나머지 11개월의 타이밍</strong>, 아래에 다 챙겨놨어."`,
      ],
    },
  ];

  const cuts = fallbackCuts.map((fc, idx) => {
    const aiLines = hasAiCuts ? aiScript!.cuts[idx] : null;
    if (aiLines && aiLines.length >= 2) {
      return {
        ...fc,
        lines: aiLines.map(l => `"${escapeHtml(l)}"`),
      };
    }
    return fc;
  });

  const memoLinesToRender =
    aiScript?.memoLines && aiScript.memoLines.length >= 2
      ? aiScript.memoLines
      : packet.fallbackFactMemoLines;

  const renderCut = (cut: (typeof cuts)[number], idx: number) => `
    <article class="gf-webtoon-cut">
      <div class="gf-cut-media">
        <img src="${cut.img}" alt="마보살 파마 진단 - ${escapeHtml(cut.mood)}" loading="${idx === 0 ? 'eager' : 'lazy'}" />
        <span class="gf-cut-index">제${idx + 1}장 · ${escapeHtml(cut.mood)}</span>
      </div>
      <div class="gf-cut-dialogues" id="ma-cut-dialogues-${idx}">
        ${cut.lines
          .map(
            line => `
          <div class="gf-speech-bubble">
            <span class="gf-speaker-tag">마보살</span>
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
      <div class="gf-webtoon-header" style="border-color: rgba(248, 113, 113, 0.35); color: #fca5a5;">
        <span>✦</span>
        <span>마보살 정통 파마(破魔) 1:1 정밀 진단</span>
      </div>

      <!-- 제1장 직후 4주 8자 원국표 선공개 -->
      <div class="gf-webtoon-feed" style="margin-bottom: 1.25rem;">
        ${renderCut(cuts[0], 0)}
      </div>

      <div class="gf-natal-pillars-wrap" style="margin: 0 0 1.45rem;">
        ${renderMiniSajuPillarsCard({
          year: pillars.year,
          month: pillars.month,
          day: pillars.day,
          hour: pillars.hour,
        })}
      </div>

      <!-- 제2장(정통 살 적출) · 제3장(뜻 풀이 & 일상 마 연결) -->
      <div class="gf-webtoon-feed" style="margin-bottom: 1.5rem;">
        ${cuts.slice(1, 3).map((cut, i) => renderCut(cut, i + 1)).join('')}
      </div>

      <!-- 마보살 마(魔) 정밀 진단서 카드 -->
      <div class="gf-grade-card" style="border-color: rgba(248, 113, 113, 0.45); background: linear-gradient(155deg, rgba(45, 16, 26, 0.92), rgba(11, 15, 25, 0.97));">
        <div class="gf-grade-top">
          <span class="gf-grade-eyebrow" style="color: #fca5a5;">${name}님의 마보살 마(魔) 정밀 진단서</span>
          <span class="gf-grade-pill" style="background: rgba(248, 113, 113, 0.2); border-color: rgba(248, 113, 113, 0.55); color: #fecaca;">${escapeHtml(packet.urgencyBadge)}</span>
        </div>

        <div class="gf-grade-main">
          <div class="gf-grade-emblem" style="border-color: rgba(248, 113, 113, 0.6); background: rgba(248, 113, 113, 0.14);">
            <span class="gf-grade-code" style="color: #fca5a5; font-size: 1.38rem;">${escapeHtml(packet.primarySinsalName)}</span>
            <small>${escapeHtml(packet.primarySinsalHanja)}</small>
          </div>
          <div class="gf-grade-info">
            <h2 style="font-size: 1.06rem; line-height: 1.4;">${escapeHtml(packet.naturalMaPhrase)}</h2>
            <p style="margin-top: 0.35rem;">검출 위치: <strong style="color:#fde68a;">${escapeHtml(packet.primarySinsalLocationKor)}</strong> · 2027 꼭 조심할 달: <strong style="color:#fca5a5;">${escapeHtml(dipText)}</strong></p>
          </div>
        </div>

        <div class="gf-ability-grid">
          ${packet.metrics
            .map(
              m => `
            <div class="gf-ability-row">
              <div class="gf-ability-head">
                <span class="gf-ability-name">${escapeHtml(m.label)}</span>
                <span class="gf-ability-score"><strong>${m.score}점</strong></span>
              </div>
              <div class="gf-ability-track">
                <div class="gf-ability-bar" style="width:${m.score}%; background:${m.color};"></div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <!-- 2단계: 청담 언니의 1:1 실시간 팩트 메모 (AI 실시간 응답 + 개인화 4줄 폴백) -->
      <div class="ma-live-memo-card" id="ma-live-memo-card">
        <div class="ma-live-memo-head">
          <span class="ma-live-memo-badge">✦ 청담 마보살 · 방금 적은 1:1 팩트 메모</span>
          <span class="ma-live-memo-status" id="ma-live-memo-status">${hasAiCuts ? '실시간 판독 완료' : '원국 정밀 판독 중'}</span>
        </div>
        <div class="ma-live-memo-body" id="ma-live-memo-body">
          ${memoLinesToRender
            .map(line => `<p class="ma-live-memo-line">“${escapeHtml(line)}”</p>`)
            .join('')}
        </div>
      </div>

      <!-- 제4장(세 가지 길 & 2027 방비월) · 세 가지 길 카드 · 제5장(희망 피날레) -->
      <div class="gf-webtoon-feed">
        ${renderCut(cuts[3], 3)}
      </div>

      <div class="ma-three-paths-card">
        <div class="ma-three-paths-head">
          <span>✦ ${name}님의 2027년 운명을 바꾸는 세 가지 길</span>
          <strong>추천: ${escapeHtml(packet.recommendedPath.title)}</strong>
        </div>
        <div class="ma-three-paths-grid">
          ${(
            [
              { id: 'wait', title: '기다림의 길', desc: '지금 가진 것을 지키며 힘을 비축해 때를 잡는 길' },
              { id: 'challenge', title: '도전의 길', desc: '주도권을 쥐고 새로운 기회와 수익원을 여는 길' },
              { id: 'pivot', title: '전환의 길', desc: '기존 방식을 내려놓고 나에게 맞는 새 판으로 옮기는 길' },
            ] as const
          )
            .map(
              p => `
            <div class="ma-path-tile ${packet.recommendedPath.id === p.id ? 'is-recommended' : ''}">
              <div class="ma-path-title">
                ${p.title}
                ${packet.recommendedPath.id === p.id ? '<span class="ma-path-badge">내 사주 추천</span>' : ''}
              </div>
              <p>${p.desc}</p>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="gf-webtoon-feed">
        ${renderCut(cuts[4], 4)}
      </div>

      <!-- 유료 파마 해법서 단일 카드 (44,900원) -->
      <div id="ma-upgrade-section" class="gf-upgrade-box">
        ${
          isAdmin
            ? `
          <div class="gf-admin-banner">
            <span><strong>관리자 프리패스</strong> — 결제 없이 44,900원 파마 완전 해법서를 바로 확인할 수 있습니다.</span>
          </div>
        `
            : ''
        }
        <h3 class="gf-upgrade-title">
          ${name}님의 <span class="gf-gold-text">${escapeHtml(packet.primarySinsalName)} 파마(破魔) 해법서</span>를 열어보세요
        </h3>

        <!-- 무료 vs 유료 한눈 비교표 -->
        <div class="gf-compare-card">
          <div class="gf-compare-col is-free">
            <span class="gf-compare-badge">방금 본 무료 진단</span>
            <ul>
              <li>4주 8자 원국표 확인</li>
              <li>핵심 신살 1종 &amp; 마(魔) 진단</li>
              <li>2027 가장 조심할 달 <strong>1개월</strong></li>
            </ul>
          </div>
          <div class="gf-compare-col is-paid">
            <span class="gf-compare-badge is-gold">파마 완전 해법서 (전체 공개)</span>
            <ul>
              <li>원국 상충·신살 <strong>20장 완전 해독</strong></li>
              <li>2027년 <strong>나머지 11개월 + 길일·방비법</strong></li>
              <li>봉인 비책 3선 + <strong>평생 호신 개운패</strong></li>
            </ul>
          </div>
        </div>

        <div class="gf-showcase-stack">
          <article class="gf-showcase-slide is-featured" style="border-color: rgba(242, 202, 80, 0.45);">
            <div class="gf-showcase-media">
              <img src="/assets/webtoon/ma-unni-v2-03.jpg" alt="청담 마보살 파마 완전 해법서" loading="lazy" />
              <div class="gf-showcase-overlay">
                <h4>마보살 파마(破魔) 완전 해법서</h4>
                <div class="gf-price-anchor-row">
                  <span class="gf-price-origin">정가 89,000원</span>
                  <span class="gf-price-discount">50%↓</span>
                  <span class="gf-showcase-price">44,900원</span>
                </div>
              </div>
            </div>
            <div class="gf-showcase-body">
              <div class="gf-speech-bubble">
                <span class="gf-speaker-tag">마보살</span>
                <p>"${escapeHtml(dipText)} 안전하게 넘기는 날짜별 행동법이랑 나머지 11개월 돈 모이는 달, 그리고 ${escapeHtml(packet.primarySinsalName)}을 네 무기로 뒤집는 해법까지 내가 다 챙겨놨어."</p>
              </div>
              <ul class="gf-toc-list">
                <li><strong>${escapeHtml(packet.primarySinsalName)} · 원국 상충 20장 정밀 해독:</strong> 막힘의 뿌리와 낀 마(魔)를 걷어내는 현실 처방</li>
                <li><strong>2027 정미년 1~12월 전월 월력:</strong> ${escapeHtml(dipText)} 방비법 + 나머지 11개월 승부월·길일 완전 수록</li>
                <li><strong>파마(破魔) 비책 &amp; 개운패:</strong> 용신 환경·행동 처방 · 봉인 비책 · 평생 천명 호신 개운패</li>
              </ul>
              <details class="gf-toc-preview-accordion">
                <summary>✦ 20장 파마 해법서 전체 목차 미리보기</summary>
                <ol>
                  <li>01~05장: 원국 관계 지도 · 핵심 상충/원진 해독 · 머무를지 바꿀지 결단 기준</li>
                  <li>06~09장: 2026~2028년 3개년 세운 흐름 · 대운 전환점 분석</li>
                  <li>10~15장: 원국 신살 전수 해독 · 재물 누수·관계 마찰·건강 방어 처방</li>
                  <li>16~20장: 용신 환경·행동 개운법 · 2027 12개월 월력 · 봉인 비책 &amp; 개운패</li>
                </ol>
              </details>
              <div class="gf-plan-cta">
                ${
                  isAdmin
                    ? `<button type="button" class="gf-primary-btn ma-admin-preview-btn" data-admin-tier="CONFLICT_MALSAL">관리자 바로 보기 (44,900원 파마 해법서)</button>`
                    : `<button type="button" class="gf-primary-btn btn-open-oneclick-checkout" data-product-id="prod-saju-conflict" data-title="마보살 파마(破魔) 완전 해법서" data-price="44900" style="width:100%; padding:1rem 1.2rem; font-weight:800; font-size:1rem; border-radius:12px;">파마 해법서 열기 · 44,900원</button>`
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
          <button type="button" id="ma-btn-retry" class="gf-ghost-btn">
            다른 생년월일로 다시 진단하기
          </button>
        </div>
      </div>
    </section>
  `;
}

export function renderMaFunnelView(params: {
  stage: GradeFunnelStage;
  form: GradeFunnelFormState;
  session: MabosalSessionState | null;
  aiScript?: MaLiveAiScript | null;
}): string {
  const { stage, form, session, aiScript } = params;
  let bodyHtml = '';
  if (stage === 'intro') bodyHtml = renderMaIntroStage();
  else if (stage === 'step1') bodyHtml = renderMaStep1(form);
  else if (stage === 'step2') bodyHtml = renderMaStep2(form);
  else if (stage === 'step3') bodyHtml = renderMaStep3(form);
  else if (stage === 'step4') bodyHtml = renderMaStep4(form);
  else if (stage === 'loading') bodyHtml = renderMaLoadingStage(form.userName, session);
  else if (stage === 'webtoon' && session) bodyHtml = renderMaWebtoonStage(form.userName, session, aiScript);
  else bodyHtml = renderMaIntroStage();

  return `
    <div class="grade-funnel-root ma-funnel-root" id="ma-funnel-root">
      ${bodyHtml}
    </div>
  `;
}
