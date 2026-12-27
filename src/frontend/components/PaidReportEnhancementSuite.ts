/**
 * 정통 유료 리포트 전 라인업(ENTRY 13장 · PAID 18장 · CONFLICT 20장 · PREMIUM 29장) 공통 프리미엄 UX 강화 모듈
 *
 * - 모바일 고정 대단원 점프 탭 네비게이션 + 고유 결과 링크 복사
 * - 천기문 스타일 5대 타고난 천명 능력치 점수 바 대시보드 (원국 100% 동적 산출)
 * - 터치형 봉인 해제 시크릿 비책 카드 3종 ("눌러서 봉인 해제")
 * - 리포트 화면 내 직결 4부작 마보살 AI 초장문 맞춤 심층 첨삭 허브 (6모델 폴백 Edge Function 연동)
 * - 소장·캡처용 금빛 '마보살 평생 천명 호신 개운패(天命 護身開運牌)' 인장 카드
 */

import { resolveBirthDate } from '../modules/birth-date/index.js';
import type { AppStateData } from '../state/app-state.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { AuthService } from '../state/auth-service.js';
import {
  buildDynamicMonthlyScores,
  type ReportMetaContext,
} from './tier-templates.js';
import {
  createDestinySnapshot,
  getDestinySnapshot,
  type DestinyPersonaId,
  type DestinyReportSnapshot,
} from '../modules/report-snapshot/report-snapshot-store.js';

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ELEMENT_GUIDE: Record<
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
    direction: '동쪽(東)',
    numbers: '3 · 8',
    spaceItem: '생기 있는 반려식물, 원목 데스크 소품, 아침 산책과 신규 기획 노트',
    nobleTrait: '성장과 개척을 주도하며 새로운 판과 배움의 기회를 열어주는 추진력 있는 인물',
  },
  화: {
    colorLabel: '주작 코랄 · 웜 버건디 골드',
    colorHex: '#f97316',
    direction: '남쪽(南)',
    numbers: '2 · 7',
    spaceItem: '따뜻한 간접 조명, 밝고 정돈된 거실, 명확한 자기표현과 프레젠테이션',
    nobleTrait: '표현력과 네트워크가 넓어 내 실력을 세상에 알리고 무대 중앙으로 이끌어 주는 인물',
  },
  토: {
    colorLabel: '황금 오커 · 샌드 베이지',
    colorHex: '#f2ca50',
    direction: '중앙 · 남서/북동',
    numbers: '5 · 10',
    spaceItem: '도자기·세라믹 오브제, 규칙적인 루틴 플래너, 문서·부동산 기반 아카이브',
    nobleTrait: '입이 무겁고 신용이 두터워 이해관계를 중재하고 단단한 터전을 연결해 주는 인물',
  },
  금: {
    colorLabel: '백호 실버 · 아이보리 화이트',
    colorHex: '#e2e8f0',
    direction: '서쪽(西)',
    numbers: '4 · 9',
    spaceItem: '메탈 시계·만년필, 군더더기 없는 미니멀 정리함, 손익·계약 체크리스트',
    nobleTrait: '원칙과 공사 구분이 명확하며 계약·재무·법적 기준을 날카롭게 짚어주는 전략가형 인물',
  },
  수: {
    colorLabel: '현무 딥네이비 · 미드나잇 블루',
    colorHex: '#60a5fa',
    direction: '북쪽(北)',
    numbers: '1 · 6',
    spaceItem: '충분한 수분 섭취 루틴, 고요한 서재·심야 사색, 신기술·트렌드 정보 노트',
    nobleTrait: '깊은 통찰과 유연한 경청으로 막힌 국면에 지혜로운 우회로를 제시하는 지략가형 인물',
  },
};

export function resolvePrimaryYongshinEl(
  yongshinLabel: string,
  fallback: '목' | '화' | '토' | '금' | '수'
): '목' | '화' | '토' | '금' | '수' {
  // 표기는 '금(金) / 목(木)'처럼 용신이 먼저다. 오행 나열 순서로 찾으면 희신을 용신으로 잘못 잡는다.
  const first = yongshinLabel.match(/[목화토금수]/)?.[0];
  return first ? (first as '목' | '화' | '토' | '금' | '수') : fallback;
}

export function ensurePaidReportSnapshot(
  state: AppStateData,
  ctx: ReportMetaContext,
  tier: 'ENTRY' | 'PAID' | 'CONFLICT_MALSAL' | 'PREMIUM'
): DestinyReportSnapshot {
  const savedProf = UserSajuStore.getProfile();
  const user = AuthService.getCurrentUser();
  const userName =
    state.userName ||
    savedProf?.userName ||
    (user.role !== 'guest' ? user.name : '의뢰인');
  const curGender = (state.gender || savedProf?.gender || 'female') as 'female' | 'male';
  const birth = resolveBirthDate(state, ctx.solarDate);
  const bTime = ctx.birthTime;

  const personaMap: Record<typeof tier, DestinyPersonaId> = {
    ENTRY: 'mabosal_entry',
    PAID: 'mabosal_classic',
    CONFLICT_MALSAL: 'mabosal_conflict',
    PREMIUM: 'mabosal_classic',
  };

  const created = createDestinySnapshot({
    userName,
    gender: curGender,
    calendarType: birth.calendarType,
    isLeapMonth: birth.isLeapMonth,
    birthDate: birth.birthDate,
    birthTime: bTime,
    personaId: personaMap[tier],
    tier,
  });
  return getDestinySnapshot(created.token) || created;
}

export function renderPaidStickyActBar(params: {
  token: string;
  tabs: Array<{ target: string; label: string }>;
}): string {
  return `
    <nav class="y27-sticky-nav paid-sticky-act-bar no-print" aria-label="리포트 핵심 구간 빠른 이동" data-y27-token="${escapeHtml(params.token)}">
      <div class="paid-sticky-tabs-grid">
        ${params.tabs
          .map(
            (t, i) => `
          <button
            type="button"
            class="y27-nav-pill ${i === 0 ? 'is-active' : ''}"
            data-y27-scroll="${escapeHtml(t.target)}"
          >
            ${escapeHtml(t.label)}
          </button>
        `
          )
          .join('')}
      </div>
    </nav>
  `;
}

export function renderPaidFiveAxisKpiBoard(
  ctx: ReportMetaContext,
  headingLabel = '타고난 5대 천명 역량 지수'
): string {
  const clamp = (n: number) => Math.max(66, Math.min(97, Math.round(n)));

  const base = Math.max(72, Math.min(92, ctx.rsiScore));

  const corePower = clamp(base + (ctx.shingangStatus.includes('신강') ? 6 : 3));
  const wealthPower = clamp(base + (ctx.dominantTenGodGroup.includes('재') || ctx.dominantTenGodGroup.includes('식신') ? 7 : 3));
  const careerPower = clamp(base + (ctx.dominantTenGodGroup.includes('관') || ctx.dominantTenGodGroup.includes('인') ? 7 : 4));
  const noblePower = clamp(base + (ctx.natalRelationsSummary.includes('합') ? 7 : 3));
  const defensePower = clamp(base + (ctx.deficientCount > 0 ? 6 : 2));

  const axes = [
    { label: '자아 본원 · 결단 추진력', score: corePower, color: '#f2ca50' },
    { label: '재물 그릇 · 자산 축적력', score: wealthPower, color: '#34d399' },
    { label: '직업 · 사회적 성취 잠재력', score: careerPower, color: '#60a5fa' },
    { label: '귀인 흡입력 · 인연 복록', score: noblePower, color: '#f472b6' },
    { label: '위기 방어 · 회복탄력성', score: defensePower, color: '#a78bfa' },
  ];

  return `
    <section class="paid-kpi-board" style="background:rgba(16,21,34,0.92); border:1px solid rgba(242,202,80,0.28); border-radius:16px; padding:1.2rem 1.25rem; margin:1.15rem 0 1.5rem; box-shadow:0 8px 24px rgba(0,0,0,0.3);">
      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.9rem;">
        <span style="font-size:0.86rem; font-weight:800; color:var(--primary);">✦ ${escapeHtml(headingLabel)}</span>
        <span style="font-size:0.75rem; color:#94a3b8;">${escapeHtml(ctx.geokgukName)} · 용신 ${escapeHtml(ctx.yongshin)} 기준</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:0.78rem;">
        ${axes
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
    </section>
  `;
}

function renderOneSealCard(
  sealId: string,
  badge: string,
  title: string,
  hint: string,
  secretHtml: string
): string {
  return `
    <div class="y27-seal-card" style="border-radius:14px; border:1.5px solid rgba(242,202,80,0.42); background:linear-gradient(145deg, rgba(25,20,10,0.92), rgba(14,18,29,0.96)); overflow:hidden; box-shadow:0 8px 24px rgba(0,0,0,0.35);">
      <button
        type="button"
        class="y27-seal-trigger"
        data-y27-seal="${escapeHtml(sealId)}"
        aria-expanded="false"
        style="width:100%; background:transparent; border:none; padding:1rem 1.15rem; display:flex; align-items:center; justify-content:space-between; gap:0.8rem; text-align:left; cursor:pointer; color:#fff;"
      >
        <div style="display:flex; flex-direction:column; gap:0.22rem;">
          <span style="font-size:0.73rem; font-weight:800; color:#f2ca50; letter-spacing:0.04em;">
            ✦ ${escapeHtml(badge)} · 눌러서 봉인 해제
          </span>
          <strong style="font-size:0.97rem; font-weight:800; color:#ffffff; line-height:1.38; word-break:keep-all;">${escapeHtml(title)}</strong>
          <small style="font-size:0.79rem; color:#94a3b8; word-break:keep-all;">${escapeHtml(hint)}</small>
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

export function renderPaidSealSecretsSuite(
  state: AppStateData,
  ctx: ReportMetaContext,
  userName: string,
  idPrefix: string
): string {
  const monthly2027 = buildDynamicMonthlyScores(state, 2027);
  const peakM = monthly2027.find(m => m.isPeak) || monthly2027[5];
  const dipM = monthly2027.find(m => m.isDip) || monthly2027[3];
  const yongEl = resolvePrimaryYongshinEl(ctx.yongshin, ctx.dayMasterElement);
  const guide = ELEMENT_GUIDE[yongEl];

  return `
    <section id="pr-seals" class="paid-seal-suite" style="scroll-margin-top:112px; margin:1.75rem 0;">
      <div style="margin-bottom:0.85rem;">
        <span style="font-size:0.76rem; font-weight:800; color:var(--primary); letter-spacing:0.04em;">✦ 마보살 3대 봉인 비책 (封印 秘策)</span>
        <h3 style="margin:0.2rem 0 0; font-family:var(--font-serif); font-size:1.24rem; font-weight:800; color:#ffffff;">
          ${escapeHtml(userName)}님만 직접 눌러서 여는 핵심 처방 3선
        </h3>
      </div>
      <div style="display:flex; flex-direction:column; gap:0.85rem;">
        ${renderOneSealCard(
          `${idPrefix}-wealth`,
          '봉인 비책 01 · 평생 재물 금고',
          `${userName}님의 ${ctx.dayPillar} 원국에서 돈이 모이는 그릇과 손재수 차단 철칙`,
          '원국의 주도 십신과 용신을 결합한 현금 보존·증식 공식 확인',
          `
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><strong style="color:#f2ca50;">1. 타고난 수익 통로:</strong> ${escapeHtml(ctx.dominantElement)}(${escapeHtml(ctx.dominantTenGodGroup)})의 추진력을 발판으로 삼되, 최종 계약과 자산 배분은 반드시 용신인 <strong>${escapeHtml(ctx.yongshin)}</strong> 기준(문서화·분할 검증)을 거칠 때 큰 재물이 남습니다.</div>
              <div><strong style="color:#f2ca50;">2. 손재수 방어 금기:</strong> ${escapeHtml(ctx.dominantElement)} 기운이 과열될 때 찾아오는 인정(人情)에 의한 보증·구두 동업·단기 레버리지만 차단해도 평생 자산 누수의 80%가 사라집니다.</div>
            </div>
          `
        )}
        ${renderOneSealCard(
          `${idPrefix}-timing`,
          '봉인 비책 02 · 대운·2027 승부 타이밍',
          `현재 ${ctx.currentDaewunTitle} × 2027 정미년 최고 도약월 vs 집중 수비월`,
          '이직·계약·투자·중대 결단을 배치해야 할 골든타임 확인',
          `
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><strong style="color:#34d399;">✦ 최고 승부월 (${peakM.month}월 · ${peakM.stemBranch}월 · ${peakM.score}점):</strong> 원국과 용신 기운이 가장 힘차게 맞물리는 달입니다. 연봉·단가 협상, 핵심 계약, 신규 런칭을 이 시기에 집중하십시오.</div>
              <div><strong style="color:#fb923c;">✦ 집중 방비월 (${dipM.month}월 · ${dipM.stemBranch}월 · ${dipM.score}점):</strong> 감정적 퇴사 선언이나 성급한 현금 집행을 멈추고, 기존 기반 점검과 체력 회복에 집중해야 손실을 피합니다.</div>
              <div><strong style="color:#93c5fd;">✦ 다음 10년 대운 예고:</strong> ${ctx.nextDaewunSummary.replace(/\*\*/g, '')}</div>
            </div>
          `
        )}
        ${renderOneSealCard(
          `${idPrefix}-noble`,
          '봉인 비책 03 · 귀인 식별 & 액운 방패',
          `나를 끌어올릴 결정적 귀인의 특징과 ${ctx.primarySinsalName} 개운 루틴`,
          '사람으로 복을 받고 막힌 운을 즉시 환기시키는 실전 비결',
          `
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><strong style="color:#f2ca50;">✦ 평생 가까이할 귀인:</strong> <strong>${escapeHtml(guide.nobleTrait)}</strong>입니다.</div>
              <div><strong style="color:#f472b6;">✦ ${escapeHtml(ctx.primarySinsalName)} 방비 수칙:</strong> 중요한 의사결정일수록 즉답 대신 "하루 검토 후 서면 회신" 원칙을 세우면 구설과 마찰이 오히려 신뢰와 권위로 바뀝니다.</div>
              <div><strong style="color:#6ee7b7;">✦ 일상 개운 아이템:</strong> ${escapeHtml(guide.spaceItem)}을(를) 생활 공간에 배치해 ${escapeHtml(ctx.yongshin)} 순환을 깨우십시오.</div>
            </div>
          `
        )}
      </div>
    </section>
  `;
}

function formatMdLines(md: string): string {
  if (!md) return '';
  return md
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(l => {
      const safe = escapeHtml(l);
      if (safe.startsWith('### ')) {
        return `<h4 style="margin:1.05rem 0 0.45rem;font-family:var(--font-serif);font-size:1.04rem;font-weight:800;color:#f2ca50;">${safe.slice(4)}</h4>`;
      }
      if (safe.startsWith('## ')) {
        return `<h3 style="margin:1.2rem 0 0.5rem;font-family:var(--font-serif);font-size:1.12rem;font-weight:800;color:#fff;">${safe.slice(3)}</h3>`;
      }
      const bolded = safe.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#fde68a;">$1</strong>');
      return `<p style="margin:0 0 0.65rem;font-size:0.93rem;line-height:1.78;color:#e2e8f0;word-break:keep-all;">${bolded}</p>`;
    })
    .join('');
}

export function renderInlineMabosalDeepDrawer(params: {
  snapshot: DestinyReportSnapshot;
  partKey: 'part1' | 'part2' | 'part3' | 'part4';
  title: string;
  desc: string;
}): string {
  const aiSections = params.snapshot.llmSections || {};
  const saved = aiSections[params.partKey] || '';
  return `
    <div class="paid-ai-deep-hub paid-inline-deep-drawer" style="margin:-0.65rem 0 1.65rem; border-radius:14px; border:1px solid rgba(242,202,80,0.28); background:linear-gradient(155deg, rgba(16,22,38,0.92), rgba(11,15,25,0.96)); padding:0.95rem 1.05rem; box-shadow:0 8px 24px rgba(0,0,0,0.32);">
      <div class="no-print" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.65rem;">
        <div style="flex:1; min-width:200px;">
          <div style="font-size:0.86rem; font-weight:800; color:#f2ca50; display:flex; align-items:center; gap:0.35rem;">
            <span>✦</span>
            <span>${escapeHtml(params.title)}</span>
          </div>
          <div style="font-size:0.78rem; color:#94a3b8; margin-top:0.2rem; line-height:1.45;">${escapeHtml(params.desc)}</div>
        </div>
        <button
          type="button"
          class="btn-y27-ai-generate"
          data-y27-token="${escapeHtml(params.snapshot.token)}"
          data-y27-part="${params.partKey}"
          style="padding:0.48rem 0.9rem; border-radius:9px; border:1px solid rgba(242,202,80,0.55); background:rgba(242,202,80,0.14); color:#f2ca50; font-size:0.79rem; font-weight:800; cursor:pointer; white-space:nowrap;"
        >
          ${saved ? '심층 풀이 다시 펼치기 ↻' : '마보살 심층 풀이 더 보기 →'}
        </button>
      </div>
      <div id="y27-ai-out-${params.partKey}" style="${
        saved
          ? 'margin-top:0.9rem; padding-top:0.9rem; border-top:1px solid rgba(255,255,255,0.08);'
          : 'display:none;'
      }">
        ${saved ? formatMdLines(saved) : ''}
      </div>
    </div>
  `;
}

/**
 * 본문 핵심 4곳(본원·재물·인연·개운) 바로 아래에 '마보살 심층 풀이 더 보기' 인라인 드로어를 자연스럽게 삽입
 */
export function injectInlineMabosalDeepDrawers(
  narrativeHtml: string,
  snapshot: DestinyReportSnapshot
): string {
  let out = narrativeHtml;
  const inserts: Array<{
    beforeMarker?: string;
    partKey: 'part1' | 'part2' | 'part3' | 'part4';
    title: string;
    desc: string;
  }> = [
    {
      beforeMarker: '<div class="result-section-box narrative-section-card" id="nsec-4"',
      partKey: 'part1',
      title: '마보살의 본원·기질 심층 풀이',
      desc: '타고난 일간과 숨은 그림자, 자존심의 결을 한 층 더 깊이 짚어드립니다.',
    },
    {
      beforeMarker: '<div class="result-section-box narrative-section-card" id="nsec-6"',
      partKey: 'part2',
      title: '마보살의 직업·재물 심층 풀이',
      desc: '큰돈이 고이는 시기와 손재 함정, 향후 3년 자산 확장 전략을 더 자세히 풀어드립니다.',
    },
    {
      beforeMarker: '<div class="result-section-box narrative-section-card" id="nsec-8"',
      partKey: 'part3',
      title: '마보살의 인연·귀인 심층 풀이',
      desc: '끌리는 인연의 패턴과 운을 열어줄 귀인의 특징을 세밀하게 짚어드립니다.',
    },
    {
      partKey: 'part4',
      title: '마보살의 전환점·개운 심층 풀이',
      desc: '원국을 가로막는 흐름을 끊고 승부 시기를 잡는 구체적 개운 지침을 이어서 펼쳐드립니다.',
    },
  ];

  for (const item of inserts) {
    const drawer = renderInlineMabosalDeepDrawer({
      snapshot,
      partKey: item.partKey,
      title: item.title,
      desc: item.desc,
    });
    if (item.beforeMarker && out.includes(item.beforeMarker)) {
      out = out.replace(item.beforeMarker, `${drawer}\n${item.beforeMarker}`);
    } else {
      out += `\n${drawer}`;
    }
  }
  return out;
}

export function renderPaidAiDeepExpansionHub(
  snapshot: DestinyReportSnapshot,
  userName: string
): string {
  const aiSections = snapshot.llmSections || {};
  const models = snapshot.generationMeta?.modelsUsed || {};
  const parts: Array<{ key: 'part1' | 'part2' | 'part3' | 'part4'; title: string; desc: string }> = [
    {
      key: 'part1',
      title: '1부 · 나라는 사람 (본원·기질·강점과 그림자 심층 서사)',
      desc: '4주 8자 원국과 희소성 등급을 바탕으로 내면의 자존심 구조와 그림자 다스리는 법까지 약 4,000~7,000자로 집필합니다.',
    },
    {
      key: 'part2',
      title: '2부 · 재물과 일, 사업의 그릇 (수익 파이프라인·3년 전략)',
      desc: '타고난 재물 그릇, 유리한 직업 무대, 손재수 함정과 향후 3년 자산 확장 전략을 초장문으로 심층 집필합니다.',
    },
    {
      key: 'part3',
      title: '3부 · 인연·연애·귀인의 지도 (끌림 패턴과 귀인 감별)',
      desc: '반복되는 관계 패턴, 운을 열어주는 귀인의 특징, 에너지를 소모시키는 인연 구별법을 깊이 있게 풀어냅니다.',
    },
    {
      key: 'part4',
      title: '4부 · 전환점과 마(魔) 방비 처방 (시기별 승부수·개운 루틴)',
      desc: '원국을 가로막는 마(魔) 신호 정밀 해독과 상·하반기 승부 시기, 30일 개운 지침을 맞춤 집필합니다.',
    },
  ];

  return `
    <section id="pr-ai-hub" class="paid-ai-deep-hub" style="scroll-margin-top:112px; margin:2rem 0; background:linear-gradient(160deg, rgba(15,23,42,0.95), rgba(11,15,25,0.98)); border:1.5px solid rgba(96,165,250,0.35); border-radius:18px; padding:1.35rem 1.25rem; box-shadow:0 12px 32px rgba(0,0,0,0.4);">
      <div style="margin-bottom:1rem;">
        <span style="display:inline-block; padding:0.18rem 0.65rem; border-radius:999px; background:rgba(59,130,246,0.16); border:1px solid rgba(96,165,250,0.45); color:#93c5fd; font-size:0.74rem; font-weight:800; margin-bottom:0.4rem;">
          ✦ 마보살 AI 초장문 맞춤 심층 서사 (최대 3만 자 확장 · 영구 보관)
        </span>
        <h3 style="margin:0; font-family:var(--font-serif); font-size:1.25rem; font-weight:800; color:#ffffff; line-height:1.35;">
          ${escapeHtml(userName)}님의 원국 데이터로 즉석 집필하는 4부작 심층 해설
        </h3>
        <p style="margin:0.3rem 0 0; font-size:0.84rem; color:#94a3b8; line-height:1.55;">
          정통 만세력 엔진이 계산한 원국·오행·신살 Fact를 고정 주입하여 마보살이 1:1 심층 풀이를 추가 집필하고 고유 링크에 영구 저장합니다.
        </p>
      </div>

      <div style="display:flex; flex-direction:column; gap:0.85rem;">
        ${parts
          .map(p => {
            const saved = aiSections[p.key] || '';
            const model = models[p.key] || '';
            return `
              <div style="border-radius:13px; border:1px solid rgba(255,255,255,0.1); background:rgba(255,255,255,0.03); padding:1rem 1.1rem;">
                <div class="no-print" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.6rem;">
                  <div style="flex:1; min-width:210px;">
                    <div style="font-size:0.93rem; font-weight:800; color:#f8fafc;">
                      ${escapeHtml(p.title)}
                      ${
                        saved
                          ? `<span style="margin-left:0.35rem; font-size:0.73rem; color:#6ee7b7; font-weight:700;">(집필 완료${
                              model ? ` · ${escapeHtml(model)}` : ''
                            })</span>`
                          : ''
                      }
                    </div>
                    <div style="font-size:0.78rem; color:#94a3b8; margin-top:0.2rem; line-height:1.45;">${escapeHtml(p.desc)}</div>
                  </div>
                  <button
                    type="button"
                    class="btn-y27-ai-generate"
                    data-y27-token="${escapeHtml(snapshot.token)}"
                    data-y27-part="${p.key}"
                    style="padding:0.52rem 0.95rem; border-radius:9px; border:1px solid rgba(242,202,80,0.55); background:rgba(242,202,80,0.16); color:#f2ca50; font-size:0.8rem; font-weight:800; cursor:pointer; white-space:nowrap;"
                  >
                    ${saved ? '심층 서사 다시 집필 ↻' : '심층 서사 펼치기 →'}
                  </button>
                </div>
                <div id="y27-ai-out-${p.key}" style="${
                  saved
                    ? 'margin-top:0.9rem; padding-top:0.9rem; border-top:1px solid rgba(255,255,255,0.08);'
                    : 'display:none;'
                }">
                  ${saved ? formatMdLines(saved) : ''}
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </section>
  `;
}

export function renderPaidLifetimeTalismanCard(params: {
  state: AppStateData;
  ctx: ReportMetaContext;
  userName: string;
  tierBadge: string;
  token: string;
}): string {
  const { state, ctx, userName, tierBadge, token } = params;
  const monthly2027 = buildDynamicMonthlyScores(state, 2027);
  const peakM = monthly2027.find(m => m.isPeak) || monthly2027[5];
  const dipM = monthly2027.find(m => m.isDip) || monthly2027[3];
  const yongEl = resolvePrimaryYongshinEl(ctx.yongshin, ctx.dayMasterElement);
  const guide = ELEMENT_GUIDE[yongEl];

  return `
    <section id="pr-talisman" style="scroll-margin-top:112px; margin:2rem 0 1.75rem;">
      <div class="y27-talisman-card" style="background:radial-gradient(circle at 50% 0%, rgba(242,202,80,0.18), rgba(11,15,25,0.98) 68%); border:2px solid rgba(242,202,80,0.62); border-radius:18px; padding:1.5rem 1.3rem; box-shadow:0 16px 42px rgba(0,0,0,0.55), inset 0 0 24px rgba(242,202,80,0.08);">
        <div style="text-align:center; border-bottom:1px solid rgba(242,202,80,0.28); padding-bottom:1rem; margin-bottom:1.1rem;">
          <div style="display:inline-block; padding:0.2rem 0.75rem; border-radius:999px; border:1px solid rgba(242,202,80,0.55); background:rgba(242,202,80,0.14); color:#f2ca50; font-size:0.73rem; font-weight:800; letter-spacing:0.06em; margin-bottom:0.45rem;">
            天命 護身開運牌 · ${escapeHtml(tierBadge)}
          </div>
          <h3 style="margin:0; font-family:var(--font-serif); font-size:1.35rem; font-weight:800; color:#ffffff;">
            ${escapeHtml(userName)}님 (${escapeHtml(ctx.dayPillar)} 일주)
          </h3>
          <div style="font-size:0.82rem; color:#cbd5e1; margin-top:0.25rem;">
            ${escapeHtml(ctx.geokgukName)} · ${escapeHtml(ctx.shingangStatus)} · 현재 <strong style="color:#f2ca50;">${escapeHtml(ctx.currentDaewunTitle)}</strong>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:0.7rem; margin-bottom:1.1rem;">
          <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:0.8rem;">
            <div style="font-size:0.73rem; color:#94a3b8; margin-bottom:0.2rem;">평생 수호 용신 · 희신</div>
            <div style="font-size:0.92rem; font-weight:800; color:#f2ca50;">${escapeHtml(ctx.yongshin)}</div>
          </div>
          <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:0.8rem;">
            <div style="font-size:0.73rem; color:#94a3b8; margin-bottom:0.2rem;">수호 색상</div>
            <div style="font-size:0.88rem; font-weight:800; color:${guide.colorHex}; display:flex; align-items:center; gap:0.35rem;">
              <span style="width:10px; height:10px; border-radius:50%; background:${guide.colorHex}; display:inline-block;"></span>
              ${escapeHtml(guide.colorLabel)}
            </div>
          </div>
          <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:0.8rem;">
            <div style="font-size:0.73rem; color:#94a3b8; margin-bottom:0.2rem;">길방(방향) · 행운 숫자</div>
            <div style="font-size:0.88rem; font-weight:800; color:#f8fafc;">${escapeHtml(guide.direction)} · 숫자 ${escapeHtml(guide.numbers)}</div>
          </div>
          <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:0.8rem;">
            <div style="font-size:0.73rem; color:#94a3b8; margin-bottom:0.2rem;">2027 승부월 / 방비월</div>
            <div style="font-size:0.88rem; font-weight:800;">
              <span style="color:#34d399;">${peakM.month}월(${peakM.stemBranch})</span>
              <span style="color:#64748b;"> / </span>
              <span style="color:#fb923c;">${dipM.month}월(${dipM.stemBranch})</span>
            </div>
          </div>
        </div>

        <div style="background:rgba(242,202,80,0.09); border:1px solid rgba(242,202,80,0.35); border-radius:12px; padding:0.95rem 1rem; text-align:center;">
          <div style="font-size:0.74rem; font-weight:800; color:#f2ca50; margin-bottom:0.3rem;">✦ 마보살 평생 천명 비결 (天命 秘訣) ✦</div>
          <p style="margin:0; font-family:var(--font-serif); font-size:0.94rem; font-weight:700; color:#ffffff; line-height:1.62; word-break:keep-all;">
            "${escapeHtml(ctx.dayMaster)}(${escapeHtml(ctx.dayMasterHanja)})의 중심을 지키되 과열되기 쉬운 ${escapeHtml(ctx.dominantElement)}의 고집을 덜고, ${escapeHtml(ctx.yongshin)}의 기준과 문서로 선택할 때 재물과 귀인이 스스로 모여듭니다."
          </p>
        </div>

        <div class="no-print" style="display:flex; gap:0.55rem; flex-wrap:wrap; margin-top:1rem;">
          <button type="button" class="btn-y27-copy-link" data-y27-token="${escapeHtml(token)}" style="flex:1; min-width:135px; padding:0.68rem 0.9rem; font-size:0.82rem; font-weight:800; border-radius:10px; background:var(--primary); color:#1a1300; border:none; cursor:pointer;">
            고유 링크 복사
          </button>
          <button type="button" class="btn-cta-secondary btn-download-txt" style="flex:1; min-width:125px; padding:0.68rem 0.9rem; font-size:0.82rem; font-weight:700; border-radius:10px; cursor:pointer;">
            TXT 전문 저장
          </button>
          <button type="button" class="btn-cta-secondary btn-download-pdf" style="flex:1; min-width:125px; padding:0.68rem 0.9rem; font-size:0.82rem; font-weight:700; border-radius:10px; cursor:pointer;">
            PDF 인쇄
          </button>
        </div>
      </div>
    </section>
  `;
}
