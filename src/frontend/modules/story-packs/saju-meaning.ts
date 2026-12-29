/** 사주 엔진의 결과를 스토리 엔진이 읽는 '뜻'으로 옮긴다. 전문 용어는 여기서 끝나고, evidence에만 남는다. */

import type { TenGod } from '../../../core/types.js';
import type { DayPick } from '../../../modules/daily-fortune/auspicious-day-engine.js';
import {
  ENERGY_GROUPS,
  type DayReason,
  type Energy,
  type EnergyGroup,
  type MeaningDay,
  type MeaningMonth,
  type MonthFlow,
  type SajuMeaning,
} from '../../../modules/story-engine/index.js';
import { buildDynamicMonthlyScores, extractReportContext, type ReportMetaContext } from '../../components/tier-templates.js';
import type { AppStateData } from '../../state/app-state.js';
import { buildYear2027MonthDetails, type Year2027MonthDetail } from '../../views/Year2027StoryEngine.js';

const ELEMENTS = ['목', '화', '토', '금', '수'] as const;
type ElementKor = (typeof ELEMENTS)[number];

const TEN_GOD_ENERGY: Record<TenGod, Energy> = {
  비견: { group: 'self', side: 'calm' },
  겁재: { group: 'self', side: 'bold' },
  식신: { group: 'express', side: 'calm' },
  상관: { group: 'express', side: 'bold' },
  정재: { group: 'reward', side: 'calm' },
  편재: { group: 'reward', side: 'bold' },
  정관: { group: 'position', side: 'calm' },
  편관: { group: 'position', side: 'bold' },
  정인: { group: 'rest', side: 'calm' },
  편인: { group: 'rest', side: 'bold' },
};

const DAY_REASON_RULES: ReadonlyArray<readonly [RegExp, DayReason]> = [
  [/귀인/, 'helper'],
  [/충$/, 'shake'],
  [/천간합/, 'match'],
  [/합/, 'bond'],
  [/용신/, 'needed'],
  [/희신/, 'support'],
];

const toDay = (d: DayPick): MeaningDay => ({
  label: d.label,
  reasons: d.reasons.flatMap(text => DAY_REASON_RULES.find(([rule]) => rule.test(text))?.[1] ?? []),
  evidence: `${d.label} ${d.ganji}일: ${d.reasons.join(', ')}`,
});

function toFlow(m: Year2027MonthDetail): MonthFlow {
  if (m.isPeak) return 'best';
  if (m.isDip) return 'careful';
  if (m.roleTone === 'green') return 'push';
  return m.roleTone === 'amber' ? 'slow' : 'steady';
}

/** '양력 6월 6일 ~ 7월 6일' → { from: '2027년 6월 6일', to: '7월 6일' } */
function toPeriod(label: string): MeaningMonth['period'] {
  const [from, to] = label.replace(/^양력\s*/, '').split('~').map(part => part.trim());
  const start = /^\d{4}년/.test(from) ? from : `2027년 ${from}`;
  // 같은 해 안에서 끝나면 연도를 한 번만 말한다
  return { from: start, to: to.replace(new RegExp(`^${start.slice(0, 5)}\\s*`), '') };
}

export function toMeaningMonth(m: Year2027MonthDetail): MeaningMonth {
  return {
    period: toPeriod(m.periodLabel),
    flow: toFlow(m),
    ...(m.kindWhy ? { why: m.kindWhy } : {}),
    lead: TEN_GOD_ENERGY[m.stemTenGod],
    base: TEN_GOD_ENERGY[m.branchTenGod],
    touch: m.natalTouch,
    goodDays: m.luckyDays.map(toDay),
    avoidDays: m.cautionDays.map(toDay),
    evidence: [
      `명리의 ${m.month}월 ${m.stemKor}${m.branchKor}월(${m.ganjiHanja}) · ${m.solarTerm} · ${m.roleBadge.replace(/^[★!]\s*/, '')}`,
      `천간 ${m.stemKor}(${m.stemTenGod}) · 지지 ${m.branchKor}(${m.branchTenGod})`,
      m.natalNote,
      ...(m.kindEvidence ? [m.kindEvidence] : []),
    ],
  };
}

/** 이미 계산한 월별 값이 있으면 넘겨받아 다시 계산하지 않는다 */
export function readSajuMeaning(
  state: AppStateData,
  ctx: ReportMetaContext = extractReportContext(state),
  monthDetails: Year2027MonthDetail[] = buildYear2027MonthDetails(state, ctx, buildDynamicMonthlyScores(state, 2027))
): SajuMeaning {
  const byElement: Record<ElementKor, number> = {
    목: ctx.woodCount, 화: ctx.fireCount, 토: ctx.earthCount, 금: ctx.metalCount, 수: ctx.waterCount,
  };
  // 다섯 기운은 나(일간)의 오행에서 상생 순서로 한 칸씩 떨어져 있다
  const own = ELEMENTS.indexOf(ctx.dayMasterElement);
  const counts = Object.fromEntries(
    ENERGY_GROUPS.map((group, i) => [group, byElement[ELEMENTS[(own + i) % 5]]])
  ) as Record<EnergyGroup, number>;
  const leadingIdx = ELEMENTS.indexOf(ctx.dominantElement.charAt(0) as ElementKor);

  return {
    counts,
    letterCount: Object.values(counts).reduce((sum, n) => sum + n, 0),
    leading: leadingIdx < 0 ? undefined : ENERGY_GROUPS[(leadingIdx - own + 5) % 5],
    months: monthDetails.map(toMeaningMonth),
  };
}
