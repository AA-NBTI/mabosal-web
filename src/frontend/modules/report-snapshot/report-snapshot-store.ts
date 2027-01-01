/**
 * 천기문식 고유 결과 링크(/r/:token) 스냅샷 저장소 (로컬 + Supabase 클라우드 영구 동기화)
 * - 비로그인 사용자도 토큰으로 전용 웹 리포트를 어느 기기에서나 재열람 가능
 */

import { CURRENT_SAJU_STANDARD, type SajuStandard } from '../../../modules/saju-core/saju-standard.js';
import { isBrowserRuntime } from '../../utils/runtime-env.js';
import { supabase } from '../supabase/supabase-client.js';

export type DestinyPersonaId =
  | 'mabosal_classic'
  | 'mabosal_2027'
  | 'mabosal_entry'
  | 'dohwa_love'
  | 'cheongun_chemistry'
  | 'mabosal_conflict';

export type DestinyPartKey =
  | 'part1'
  | 'part2'
  | 'part3'
  | 'part4'
  | 'y27_part1'
  | 'y27_part2'
  | 'y27_part3'
  | 'y27_part4';

export interface DestinyGenerationMeta {
  modelsUsed?: Record<string, string>;
  lastGeneratedAt?: string;
  /** /story에서 고른 고민. 다른 기기에서 링크를 열어도 같은 이야기가 나오게 한다 */
  storyConcern?: string;
  /** 만들 때의 풀이 기준. 적힌 것이 없으면 첫째 기준으로 만든 링크다 */
  sajuStandard?: SajuStandard;
}

export interface DestinyReportSnapshot {
  token: string;
  createdAt: string;
  userName: string;
  gender: 'female' | 'male';
  calendarType: 'solar' | 'lunar';
  isLeapMonth: boolean;
  /** 고객이 적은 날짜 'YYYY-MM-DD'. calendarType이 'lunar'면 음력 날짜 */
  birthDate: string;
  birthTime: string | null; // HH:mm or null
  personaId: DestinyPersonaId;
  tier: 'FREE' | 'ENTRY' | 'PAID' | 'CONFLICT_MALSAL' | 'PREMIUM' | 'YEAR_2027';
  /** 예전에 생성해 저장한 심층 풀이 (part1~part4, y27_part1~4 Markdown). 새로 만들지 않고 보여 주기만 한다 */
  llmSections?: Record<string, string>;
  generationMeta?: DestinyGenerationMeta;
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

function saveLocalSnapshot(snapshot: DestinyReportSnapshot): void {
  const all = readAll();
  all[snapshot.token] = snapshot;
  writeAll(all);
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

function syncSnapshotToCloud(snapshot: DestinyReportSnapshot): void {
  if (!isBrowserRuntime()) return;
  void supabase
    .from('destiny_report_snapshots')
    .upsert(
      {
        token: snapshot.token,
        user_name: snapshot.userName,
        gender: snapshot.gender,
        calendar_type: snapshot.calendarType,
        is_leap_month: snapshot.isLeapMonth,
        birth_date: snapshot.birthDate,
        birth_time: snapshot.birthTime,
        persona_id: snapshot.personaId,
        tier: snapshot.tier,
        llm_sections: snapshot.llmSections || {},
        generation_meta: snapshot.generationMeta || {},
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'token' }
    )
    .then(({ error }) => {
      if (error) {
        console.warn('[DestinySnapshot] Cloud sync deferred:', error.message);
      }
    });
}

/** 링크를 만들 때의 풀이 기준 */
export const standardOfSnapshot = (snap: Pick<DestinyReportSnapshot, 'generationMeta'>): SajuStandard => snap.generationMeta?.sajuStandard ?? 1;

export function createDestinySnapshot(
  request: Omit<DestinyReportSnapshot, 'token' | 'createdAt'>
): DestinyReportSnapshot {
  const all = readAll();
  const input = { ...request, generationMeta: { sajuStandard: CURRENT_SAJU_STANDARD, ...request.generationMeta } };

  const existing = Object.values(all).find(
    s =>
      s.birthDate === input.birthDate &&
      // 같은 숫자라도 양력과 음력(윤달)은 다른 사주다
      s.calendarType === input.calendarType &&
      Boolean(s.isLeapMonth) === Boolean(input.isLeapMonth) &&
      s.birthTime === input.birthTime &&
      s.gender === input.gender &&
      s.userName === input.userName &&
      s.personaId === input.personaId &&
      // 기준이 다르면 글이 다르다. 전에 보낸 링크는 그대로 두고 새 링크를 만든다
      standardOfSnapshot(s) === standardOfSnapshot(input)
  );
  if (existing) {
    const updated: DestinyReportSnapshot = {
      ...existing,
      ...input,
      llmSections: existing.llmSections || input.llmSections,
      generationMeta: { ...existing.generationMeta, ...input.generationMeta },
      createdAt: new Date().toISOString(),
    };
    saveLocalSnapshot(updated);
    syncSnapshotToCloud(updated);
    return updated;
  }

  const snapshot: DestinyReportSnapshot = {
    ...input,
    token: generateToken(),
    createdAt: new Date().toISOString(),
  };
  saveLocalSnapshot(snapshot);
  syncSnapshotToCloud(snapshot);
  return snapshot;
}

export function getDestinySnapshot(token: string): DestinyReportSnapshot | null {
  if (!token) return null;
  const all = readAll();
  return all[token] || null;
}

/**
 * 다른 기기·카톡 공유 링크 접속 시 Supabase DB에서 고유 토큰 스냅샷을 복원합니다.
 */
export async function fetchDestinySnapshotByToken(
  token: string
): Promise<DestinyReportSnapshot | null> {
  if (!token) return null;
  try {
    const { data, error } = await supabase
      .from('destiny_report_snapshots')
      .select('*')
      .eq('token', token)
      .maybeSingle();

    if (error || !data) {
      return getDestinySnapshot(token);
    }

    const remote: DestinyReportSnapshot = {
      token: data.token,
      createdAt: data.created_at || new Date().toISOString(),
      userName: data.user_name,
      gender: data.gender === 'male' ? 'male' : 'female',
      calendarType: data.calendar_type === 'lunar' ? 'lunar' : 'solar',
      isLeapMonth: Boolean(data.is_leap_month),
      birthDate: data.birth_date,
      birthTime: data.birth_time || null,
      personaId: (data.persona_id || 'mabosal_classic') as DestinyPersonaId,
      tier: (data.tier || 'FREE') as DestinyReportSnapshot['tier'],
      llmSections: (data.llm_sections || {}) as Record<string, string>,
      generationMeta: (data.generation_meta || {}) as DestinyGenerationMeta,
    };

    saveLocalSnapshot(remote);
    return remote;
  } catch {
    return getDestinySnapshot(token);
  }
}

export function listMyDestinySnapshots(): DestinyReportSnapshot[] {
  return Object.values(readAll()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}
