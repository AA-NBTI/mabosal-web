/**
 * 신년운에 쓰는 대운 고르기 (docs/saju-standard.md 4장)
 * - 지금 대운: 그해에 지나는 대운
 * - 가장 좋은 열 해: 앞으로 올 대운 하나가 지나온 대운과 지금 대운보다 모두 높을 때만 있다
 */

import type { EarthlyBranch } from '../../../core/types.js';
import type { DaewoonWarehouseRecord } from '../../../modules/life-analysis/life-analysis-warehouse.js';
import type { YearStoryInput } from './year-story.js';

const LAST_START_AGE = 80;

type Decade = Pick<DaewoonWarehouseRecord, 'startYear' | 'startAge' | 'branch' | 'energyScore' | 'level'>;

export function pickDecades(records: Decade[], year: number): Pick<YearStoryInput, 'decade' | 'bestDecade'> {
  const lived = records.filter(r => r.startYear <= year);
  const now = lived.at(-1);
  if (!now) return {};

  const decade = { branch: now.branch as EarthlyBranch, startYear: now.startYear };
  const highest = Math.max(...lived.map(r => r.energyScore));
  const best = records
    .filter(r => r.startYear > year && r.startAge < LAST_START_AGE && (r.level === '대길' || r.level === '호운'))
    .reduce<Decade | null>((top, r) => (r.energyScore > (top?.energyScore ?? highest) ? r : top), null);
  return best ? { decade, bestDecade: { startYear: best.startYear } } : { decade };
}
