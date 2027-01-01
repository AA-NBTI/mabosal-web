/**
 * 정통 유료 리포트 전 라인업(ENTRY 13장 · PAID 18장 · CONFLICT 20장 · PREMIUM 29장) 공통 프리미엄 UX 강화 모듈
 *
 * - 모바일 고정 대단원 점프 탭 네비게이션 + 고유 결과 링크 복사
 * - 천기문 스타일 5대 타고난 천명 능력치 점수 바 대시보드 (원국 100% 동적 산출)
 * - 터치형 봉인 해제 시크릿 비책 카드 3종 ("눌러서 봉인 해제")
 * - 예전에 만들어 저장해 둔 심층 풀이 보관 표시 (새로 만들지는 않음)
 * - 소장·캡처용 금빛 '마보살 평생 천명 호신 개운패(天命 護身開運牌)' 인장 카드
 */

import { recallStoryConcern } from '../modules/story-packs/story-choice.js';
import { resolveBirthDate } from '../modules/birth-date/index.js';
import type { AppStateData } from '../state/app-state.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { AuthService } from '../state/auth-service.js';
import {
  buildDynamicMonthlyScores,
  type ReportMetaContext,
} from './tier-templates.js';
import { formatLuckMonth } from '../../modules/daily-fortune/auspicious-day-engine.js';
import { pickJosa } from '../modules/text/josa.js';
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
  const storyConcern = recallStoryConcern(state.sessionState);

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
    generationMeta: {
      ...(storyConcern ? { storyConcern } : {}),
      ...(state.sessionState?.fact?.saju_standard ? { sajuStandard: state.sessionState.fact.saju_standard } : {}),
    },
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
  const clamp = (n: number) => Math.max(50, Math.min(96, Math.round(n)));

  // 일간에서 시작해 상생 순서로 비겁 → 식상 → 재성 → 관성 → 인성 글자 수를 센다
  const cycle = ['목', '화', '토', '금', '수'];
  const counts = [ctx.woodCount, ctx.fireCount, ctx.earthCount, ctx.metalCount, ctx.waterCount];
  const start = Math.max(0, cycle.indexOf(ctx.dayMasterElement));
  const [peer, output, wealth, officer, resource] = [0, 1, 2, 3, 4].map(step => counts[(start + step) % 5] || 0);
  const harmonyCount = (ctx.natalRelationsSummary.match(/合\)/g) || []).length;
  const resentCount = (ctx.natalRelationsSummary.match(/怨嗔/g) || []).length;
  const hasNobleStar = ctx.sinsalTableMarkdown.includes('천을귀인');

  const corePower = clamp(54 + peer * 9 + resource * 5);
  const wealthPower = clamp(56 + wealth * 10 + output * 5);
  const careerPower = clamp(56 + officer * 9 + resource * 5);
  const noblePower = clamp(62 + (hasNobleStar ? 14 : 0) + harmonyCount * 9 - resentCount * 4);
  const defensePower = clamp(ctx.rsiScore);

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
              <div><strong style="color:#f2ca50;">2. 손재수 방어 금기:</strong> ${escapeHtml(ctx.dominantElement)} 기운이 과열될 때 찾아오는 인정(人情)에 의한 보증·구두 동업·무리한 단기 대출만 피해도 새어 나가는 돈을 크게 줄일 수 있습니다.</div>
            </div>
          `
        )}
        ${renderOneSealCard(
          `${idPrefix}-timing`,
          '봉인 비책 02 · 대운·2027 승부 타이밍',
          `현재 ${ctx.currentDaewunTitle} × 2027 정미년 가장 수월한 달과 조심할 달`,
          '이직·계약처럼 큰 결정을 꺼낼 때와 미룰 때',
          `
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <div><strong style="color:#34d399;">✦ 가장 수월한 달 · ${formatLuckMonth(peakM.periodLabel, peakM.stemBranch)}:</strong> ${ctx.outlook2027 === 'caution' ? '지키는 해 가운데 그나마 움직이기 수월한 달입니다. 꼭 필요한 일 하나만 이때 하십시오.' : '필요한 기운이 가장 많이 들어오는 달입니다. 연봉·단가 이야기나 중요한 계약은 이 시기에 꺼내 보십시오.'}</div>
              <div><strong style="color:#fb923c;">✦ 집중 방비월 · ${formatLuckMonth(dipM.periodLabel, dipM.stemBranch)}:</strong> 감정적 퇴사 선언이나 성급한 현금 집행을 멈추고, 기존 기반 점검과 체력 회복에 집중해야 손실을 피합니다.</div>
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
              <div><strong style="color:#6ee7b7;">✦ 일상 개운 아이템:</strong> ${escapeHtml(guide.spaceItem)}${pickJosa(guide.spaceItem, '을', '를')} 생활 공간에 배치해 ${escapeHtml(ctx.yongshin)} 순환을 깨우십시오.</div>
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

/** 예전에 만들어 저장해 둔 심층 풀이를 보여 준다. 저장된 글이 없으면 아무것도 그리지 않는다 */
export function renderSavedDeepReading(saved: string | undefined, title: string): string {
  if (!saved?.trim()) return '';
  return `
    <div class="saved-deep-reading" style="margin:0 0 1.65rem; border-radius:14px; border:1px solid rgba(242,202,80,0.28); background:linear-gradient(155deg, rgba(16,22,38,0.92), rgba(11,15,25,0.96)); padding:1rem 1.1rem;">
      <div style="font-size:0.86rem; font-weight:800; color:#f2ca50; margin-bottom:0.7rem;">✦ ${escapeHtml(title)} · 전에 받아 둔 심층 풀이</div>
      ${formatMdLines(saved)}
    </div>
  `;
}

/**
 * 전에 받아 둔 심층 풀이가 있으면 본문 핵심 4곳(본원·재물·인연·개운) 바로 아래에 넣는다
 */
export function injectSavedDeepReadings(
  narrativeHtml: string,
  snapshot: DestinyReportSnapshot
): string {
  let out = narrativeHtml;
  const inserts: Array<{
    beforeMarker?: string;
    partKey: 'part1' | 'part2' | 'part3' | 'part4';
    title: string;
  }> = [
    {
      beforeMarker: '<div class="result-section-box narrative-section-card" id="nsec-4"',
      partKey: 'part1',
      title: '마보살의 본원·기질 심층 풀이',
    },
    {
      beforeMarker: '<div class="result-section-box narrative-section-card" id="nsec-6"',
      partKey: 'part2',
      title: '마보살의 직업·재물 심층 풀이',
    },
    {
      beforeMarker: '<div class="result-section-box narrative-section-card" id="nsec-8"',
      partKey: 'part3',
      title: '마보살의 인연·귀인 심층 풀이',
    },
    {
      partKey: 'part4',
      title: '마보살의 전환점·개운 심층 풀이',
    },
  ];

  for (const item of inserts) {
    const reading = renderSavedDeepReading(snapshot.llmSections?.[item.partKey], item.title);
    if (!reading) continue;
    if (item.beforeMarker && out.includes(item.beforeMarker)) {
      out = out.replace(item.beforeMarker, `${reading}\n${item.beforeMarker}`);
    } else {
      out += `\n${reading}`;
    }
  }
  return out;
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
            <div style="font-size:0.73rem; color:#94a3b8; margin-bottom:0.2rem;">평생 수호 용신 (돕는 기운)</div>
            <div style="font-size:0.92rem; font-weight:800; color:#f2ca50;">${escapeHtml(ctx.yongshin)} <span style="font-size:0.78rem; font-weight:600; color:#cbd5e1;">(${escapeHtml(ctx.heeshin)})</span></div>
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
            <div style="font-size:0.82rem; font-weight:800; line-height:1.5; word-break:keep-all;">
              <div style="color:#34d399;">${formatLuckMonth(peakM.periodLabel, peakM.stemBranch)}</div>
              <div style="color:#fb923c;">${formatLuckMonth(dipM.periodLabel, dipM.stemBranch)}</div>
            </div>
          </div>
        </div>

        <div style="background:rgba(242,202,80,0.09); border:1px solid rgba(242,202,80,0.35); border-radius:12px; padding:0.95rem 1rem; text-align:center;">
          <div style="font-size:0.74rem; font-weight:800; color:#f2ca50; margin-bottom:0.3rem;">✦ 마보살 평생 천명 비결 (天命 秘訣) ✦</div>
          <p style="margin:0; font-family:var(--font-serif); font-size:0.94rem; font-weight:700; color:#ffffff; line-height:1.62; word-break:keep-all;">
            "${escapeHtml(ctx.dayMaster)}(${escapeHtml(ctx.dayMasterHanja)})의 중심을 지키되 과열되기 쉬운 ${escapeHtml(ctx.dominantElement)}의 고집을 덜고, ${escapeHtml(ctx.yongshin)}의 기준과 문서로 선택할 때 재물과 귀인이 스스로 모여듭니다."
          </p>
        </div>
      </div>
    </section>
  `;
}
