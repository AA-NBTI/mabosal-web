/** /story에서 고른 고민을 기억해, 유료 보고서에도 같은 마가 나오게 한다. 같은 사주는 같은 열쇠를 쓴다. */

import type { MabosalSessionState } from '../../../modules/phase13/phase13-types.js';
import { isBrowserRuntime } from '../../utils/runtime-env.js';
import { STORY_CONCERNS, type StoryConcern } from './ma-world.js';

const STORAGE_KEY = 'mabosal_story_concern_v1';
const MAX_ENTRIES = 30;

function readAll(): Record<string, unknown> {
  if (!isBrowserRuntime()) return {};
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const isConcern = (value: unknown): value is StoryConcern => STORY_CONCERNS.some(c => c.id === value);

function keyOf(session: MabosalSessionState): string {
  const { year, month, day, hour } = session.fact.four_pillars;
  return [year, month, day, hour].map(p => (p ? `${p.stem}${p.branch}` : '모름')).join('');
}

export function rememberStoryConcern(session: MabosalSessionState, concern: unknown): void {
  if (!isBrowserRuntime() || !isConcern(concern)) return;
  const { [keyOf(session)]: _previous, ...rest } = readAll();
  const entries = [[keyOf(session), concern] as const, ...Object.entries(rest)].slice(0, MAX_ENTRIES);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // 저장 공간이 없으면 기본 고민으로 보여 준다
  }
}

export function recallStoryConcern(session: MabosalSessionState | null | undefined): StoryConcern | null {
  const saved = session ? readAll()[keyOf(session)] : null;
  return isConcern(saved) ? saved : null;
}
