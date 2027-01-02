/**
 * 한 해의 흐름 (docs/saju-standard.md 4장)
 * 구분(행운달·마기달·평달)은 month-kind-engine 이 정하고, 여기서는 그 안에서의 높낮이와 이어지는 구간만 정한다.
 * 행운달은 언제나 가운데보다 위, 마기달은 언제나 아래라서 그래프와 구분이 어긋나지 않는다.
 */

import type { MonthKind } from './month-kind-engine.js';

export interface FlowPoint {
  kind: MonthKind;
  score: number;
  /** 운의 점수. 셋째 기준에만 있고, 있으면 높낮이를 이것으로 그린다 */
  luck?: number;
  isPeak?: boolean;
  isDip?: boolean;
}

/** 같은 구분이 이어지는 구간. from·to 는 0부터 세는 달 번호 */
export interface FlowRun {
  kind: MonthKind;
  from: number;
  to: number;
}

export interface YearFlow {
  /** -100 ~ 100. 0이 가운데 */
  heights: number[];
  runs: FlowRun[];
  peak: number;
  /** 마기달이 없으면 null */
  dip: number | null;
  peakRun: FlowRun;
  dipRun: FlowRun | null;
}

const between = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

function heightOf({ kind, score, luck }: FlowPoint): number {
  if (luck !== undefined) {
    if (kind === 'lucky') return Math.round(between(20 + ((luck - 3) * 80) / 12, 20, 100));
    if (kind === 'magi') return -Math.round(between(20 - (luck * 80) / 12, 20, 100));
    return Math.round(between((luck - 1.5) * 4, -6, 6));
  }
  if (kind === 'lucky') return Math.round(between(20 + ((score - 65) * 80) / 30, 20, 100));
  if (kind === 'magi') return -Math.round(between(20 + ((88 - score) * 80) / 33, 20, 100));
  return Math.round(between((score - 75) * 0.4, -6, 6));
}

export function buildYearFlow(points: FlowPoint[]): YearFlow | null {
  const peak = points.findIndex(p => p.isPeak);
  if (points.length !== 12 || peak < 0 || points[peak].kind !== 'lucky') return null;

  const runs: FlowRun[] = [];
  points.forEach(({ kind }, i) => {
    const last = runs[runs.length - 1];
    if (last?.kind === kind) last.to = i;
    else runs.push({ kind, from: i, to: i });
  });
  const runAt = (i: number): FlowRun => runs.find(r => r.from <= i && i <= r.to) ?? runs[0];

  const dipIdx = points.findIndex(p => p.isDip && p.kind === 'magi');
  const dip = dipIdx < 0 ? null : dipIdx;

  return {
    heights: points.map(heightOf),
    runs,
    peak,
    dip,
    peakRun: runAt(peak),
    dipRun: dip === null ? null : runAt(dip),
  };
}
