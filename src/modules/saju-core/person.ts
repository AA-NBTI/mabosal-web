/**
 * 사주 엔진 결과에서 그날을 볼 때 쓰는 값만 꺼낸다.
 * 용신은 부르는 쪽이 넘기지 않아도 여기서 엔진으로 정한다. 사주가 없으면 지어내지 않고 null 을 준다.
 */

import { BRANCH_INFO, STEM_INFO } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../core/types.js';
import { resolveYongshinFromFact } from './yongshin-resolver.js';

type Letter = string | { char?: string } | null | undefined;
interface PillarLike { stem?: Letter; branch?: Letter }
type PillarsLike = Partial<Record<'year' | 'month' | 'day' | 'hour', PillarLike | null>>;

export interface SajuPerson {
  dayStem: HeavenlyStem;
  dayBranch: EarthlyBranch;
  dayElement: FiveElement;
  otherBranches: EarthlyBranch[];
  yongshin: FiveElement;
  heeshin: FiveElement;
}

const letter = (v: Letter): string | undefined => (v && typeof v === 'object' ? v.char : v ?? undefined);

export function readSajuPerson(core: unknown): SajuPerson | null {
  const source = core as ({ four_pillars?: PillarsLike; pillars?: PillarsLike } & Omit<Parameters<typeof resolveYongshinFromFact>[0], 'four_pillars'>) | null | undefined;
  const raw = source?.four_pillars ?? source?.pillars;
  if (!source || !raw) return null;
  const plain = (p?: PillarLike | null) => ({ stem: letter(p?.stem), branch: letter(p?.branch) });
  const pillars = { year: plain(raw.year), month: plain(raw.month), day: plain(raw.day), hour: plain(raw.hour) };
  const dayStem = pillars.day.stem as HeavenlyStem;
  const dayBranch = pillars.day.branch as EarthlyBranch;
  if (!STEM_INFO[dayStem] || !BRANCH_INFO[dayBranch]) return null;

  const { yongshin, heeshin } = resolveYongshinFromFact({ ...source, four_pillars: pillars });
  const otherBranches = [pillars.year, pillars.month, pillars.hour].map(p => p.branch).filter((b): b is EarthlyBranch => Boolean(b));
  return { dayStem, dayBranch, dayElement: STEM_INFO[dayStem].element, otherBranches, yongshin, heeshin };
}
