/**
 * 천기문식 고유 결과 링크(/r/:token) 스냅샷 저장소
 * - 비로그인 사용자도 토큰으로 전용 웹 리포트를 재열람할 수 있도록 구조화
 * - 2차 확장 시 llmSections 필드에 Gemini 분할 생성 결과 + Supabase report_snapshots 테이블 동기화를
 *   프론트엔드 변경 없이 바로 연결할 수 있도록 설계
 */

import { isBrowserRuntime } from '../../utils/runtime-env.js';

export type DestinyPersonaId =
  | 'mabosal_classic'
  | 'mabosal_entry'
  | 'dohwa_love'
  | 'cheongun_chemistry'
  | 'mabosal_conflict';

export interface DestinyReportSnapshot {
  token: string;
  createdAt: string;
  userName: string;
  gender: 'female' | 'male';
  calendarType: 'solar' | 'lunar';
  isLeapMonth: boolean;
  birthDate: string; // YYYY-MM-DD
  birthTime: string | null; // HH:mm or null
  personaId: DestinyPersonaId;
  tier: 'FREE' | 'ENTRY' | 'PAID' | 'CONFLICT_MALSAL' | 'PREMIUM';
  /** 2차 LLM 초장문 분할 생성 시 부/장별 생성 텍스트가 저장되는 확장 슬롯 */
  llmSections?: Record<string, string>;
}

const STORAGE_KEY = 'mabosal_destiny_snapshots_v1';
const MAX_SNAPSHOTS = 30;

function readAll(): Record<string, DestinyReportSnapshot> {
  if (!isBrowserRuntime()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(map: Record<string, DestinyReportSnapshot>): void {
  if (!isBrowserRuntime()) return;
  try {
    const entries = Object.values(map).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    const trimmed: Record<string, DestinyReportSnapshot> = {};
    for (const item of entries.slice(0, MAX_SNAPSHOTS)) {
      trimmed[item.token] = item;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // 스토리지 용량 제한 무시
  }
}

function generateToken(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let partA = '';
  let partB = '';
  for (let i = 0; i < 4; i++) {
    partA += chars[Math.floor(Math.random() * chars.length)];
    partB += chars[Math.floor(Math.random() * chars.length)];
  }
  return `mb-${partA}-${partB}`;
}

export function createDestinySnapshot(
  input: Omit<DestinyReportSnapshot, 'token' | 'createdAt'>
): DestinyReportSnapshot {
  const all = readAll();

  // 동일한 생년월일시·이름·페르소나의 최근 스냅샷이 있으면 재사용
  const existing = Object.values(all).find(
    s =>
      s.birthDate === input.birthDate &&
      s.birthTime === input.birthTime &&
      s.gender === input.gender &&
      s.userName === input.userName &&
      s.personaId === input.personaId
  );
  if (existing) {
    const updated: DestinyReportSnapshot = {
      ...existing,
      ...input,
      createdAt: new Date().toISOString(),
    };
    all[existing.token] = updated;
    writeAll(all);
    return updated;
  }

  const snapshot: DestinyReportSnapshot = {
    ...input,
    token: generateToken(),
    createdAt: new Date().toISOString(),
  };
  all[snapshot.token] = snapshot;
  writeAll(all);
  return snapshot;
}

export function getDestinySnapshot(token: string): DestinyReportSnapshot | null {
  if (!token) return null;
  const all = readAll();
  return all[token] || null;
}

export function listMyDestinySnapshots(): DestinyReportSnapshot[] {
  return Object.values(readAll()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}
