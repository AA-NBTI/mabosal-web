/**
 * 핵심 하나 (docs/saju-standard.md 3장 "핵심 하나")
 * - 막는 힘: 여덟 글자에 가장 많이 모여 넘치는 힘. 무료 글과 총운이 말하는 "가장 큰 힘"과 같은 것이다
 * - 푸는 힘: 용신이 나에게 하는 일. 용신이 막는 힘과 같은 기운이면 희신이 한다
 * - 일, 돈, 사람, 가족, 몸, 열 해의 운은 모두 이 둘에서 풀어 나간다
 */

import { BRANCH_INFO, STEM_INFO } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../core/types.js';
import { CURRENT_SAJU_STANDARD } from '../saju-core/saju-standard.js';
import { resolveYongshinFromFact } from '../saju-core/yongshin-resolver.js';
import { powerOf, type PowerType, type YearSignsFact } from './year-signs-engine.js';

export interface CoreReading {
  /** 막는 힘 */
  over: PowerType;
  /** 푸는 힘 */
  key: PowerType;
  keyElement: FiveElement;
  overElement: FiveElement;
}

/** 열 해의 운이 핵심에 하는 일. key: 푸는 기운이 들어온다, over: 막는 힘이 더 두터워진다 */
export type CoreTurn = 'key' | 'over' | 'plain';

const ELEMENTS: FiveElement[] = ['목', '화', '토', '금', '수'];

/** 셋째 기준까지의 글에는 없던 이야기라서, 전에 산 글에서는 null이다 */
export function readCore(fact: YearSignsFact, over: PowerType): CoreReading | null {
  if ((fact.saju_standard ?? CURRENT_SAJU_STANDARD) < 4) return null;
  const { yongshin, heeshin } = resolveYongshinFromFact(fact);
  const self = STEM_INFO[fact.four_pillars.day.stem].element;
  const overElement = ELEMENTS.find(el => powerOf(self, el) === over) ?? self;
  const keyElement = yongshin === overElement ? heeshin : yongshin;
  return { over, key: powerOf(self, keyElement), keyElement, overElement };
}

/** 푸는 기운이 한 글자라도 들어오면 그것을 먼저 말한다 */
export function readCoreTurn(core: CoreReading, stem: HeavenlyStem, branch: EarthlyBranch): CoreTurn {
  const comes = [STEM_INFO[stem].element, BRANCH_INFO[branch].element];
  if (comes.includes(core.keyElement)) return 'key';
  return comes.includes(core.overElement) ? 'over' : 'plain';
}
