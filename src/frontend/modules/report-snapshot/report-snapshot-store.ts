/**
 * 천기문식 고유 결과 링크(/r/:token) 스냅샷 저장소 (로컬 + Supabase 클라우드 영구 동기화)
 * - 비로그인 사용자도 토큰으로 전용 웹 리포트를 어느 기기에서나 재열람 가능
 * - generate-destiny-report Edge Function(다중 모델 폴백 루프) 연동 지원
 */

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
  /** AI 초장문 분할 생성 결과 (part1 ~ part4 Markdown) */
  llmSections?: Record<string, string>;
  generationMeta?: DestinyGenerationMeta;
}

export interface SajuFactSummaryPayload {
  userName: string;
  gender: 'female' | 'male';
  birthDate: string;
  birthTime: string | null;
  dayPillar: string;
  fourPillarsText: string;
  dayElementKor: string;
  strongestElementKor: string;
  weakestElementKor: string;
  strengthLabel: string;
  gradeCode: string;
  gradeTitle: string;
  topPercent: number;
  dominantMaName: string;
  cautionMaName: string;
  nobleActivated: boolean;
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

export function createDestinySnapshot(
  input: Omit<DestinyReportSnapshot, 'token' | 'createdAt'>
): DestinyReportSnapshot {
  const all = readAll();

  const existing = Object.values(all).find(
    s =>
      s.birthDate === input.birthDate &&
      // 같은 숫자라도 양력과 음력(윤달)은 다른 사주다
      s.calendarType === input.calendarType &&
      Boolean(s.isLeapMonth) === Boolean(input.isLeapMonth) &&
      s.birthTime === input.birthTime &&
      s.gender === input.gender &&
      s.userName === input.userName &&
      s.personaId === input.personaId
  );
  if (existing) {
    const updated: DestinyReportSnapshot = {
      ...existing,
      ...input,
      llmSections: existing.llmSections || input.llmSections,
      generationMeta: existing.generationMeta || input.generationMeta,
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

/**
 * Supabase Edge Function(generate-destiny-report)의 다중 모델 폴백 루프를 호출해
 * 특정 부(part1~part4)의 AI 심층 초장문 풀이를 생성하고 로컬/DB에 반영합니다.
 */
export async function generateAiDestinySection(params: {
  token: string;
  part: DestinyPartKey;
  fact: SajuFactSummaryPayload;
}): Promise<{
  ok: boolean;
  text?: string;
  modelUsed?: string;
  error?: string;
}> {
  try {
    const { data, error } = await supabase.functions.invoke('generate-destiny-report', {
      body: {
        action: 'generate_part',
        token: params.token,
        part: params.part,
        fact: params.fact,
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (!data?.ok || !data?.sections?.[params.part]) {
      return {
        ok: false,
        error: data?.reason || data?.error || 'AI 생성을 완료하지 못했습니다. 기본 정밀 풀이로 표시합니다.',
      };
    }

    const text = String(data.sections[params.part]);
    const modelUsed = String(data.modelsUsed?.[params.part] || '');

    const current = getDestinySnapshot(params.token);
    if (current) {
      const updated: DestinyReportSnapshot = {
        ...current,
        llmSections: {
          ...(current.llmSections || {}),
          [params.part]: text,
        },
        generationMeta: {
          ...(current.generationMeta || {}),
          modelsUsed: {
            ...(current.generationMeta?.modelsUsed || {}),
            ...(modelUsed ? { [params.part]: modelUsed } : {}),
          },
          lastGeneratedAt: new Date().toISOString(),
        },
      };
      saveLocalSnapshot(updated);
    }

    return { ok: true, text, modelUsed };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : '네트워크 오류',
    };
  }
}

export interface FreeFactMemoRequest {
  userName: string;
  gender: 'female' | 'male';
  fourPillarsText: string;
  dayPillar: string;
  primarySinsalName: string;
  primarySinsalLocationKor: string;
  naturalMaPhrase: string;
  dipMonthText: string;
  dipReason: string;
  strengthHeadline: string;
}

/**
 * 무료 퍼널 진단서 전용 '청담 언니 1:1 팩트 메모(4줄)' 실시간 생성 호출
 * - 실패·타임아웃 시 호출 측에서 즉시 개인화 폴백 4줄을 사용합니다.
 */
export async function generateFreeFactMemo(
  memoFact: FreeFactMemoRequest
): Promise<{ ok: boolean; lines?: string[]; modelUsed?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('generate-destiny-report', {
      body: {
        action: 'free_fact_memo',
        memoFact,
      },
    });
    if (error || !data || !data.ok || !Array.isArray(data.lines) || data.lines.length < 2) {
      return { ok: false };
    }
    return {
      ok: true,
      lines: data.lines.map((s: unknown) => String(s || '').trim()).filter(Boolean).slice(0, 4),
      modelUsed: typeof data.modelUsed === 'string' ? data.modelUsed : undefined,
    };
  } catch {
    return { ok: false };
  }
}

export interface FreeWebtoonScriptResult {
  ok: boolean;
  cuts?: string[][];
  memoLines?: string[];
  modelUsed?: string;
}

/**
 * AI 문장에 '2027년 3월'처럼 명리 월만 적히면 양력 3월로 오해하므로 양력 기간을 붙인다.
 * @param dipMonthText 예: '2027년 3월(양력 4월 5일~5월 5일)'
 */
export function attachSolarPeriod(lines: string[], dipMonthText: string): string[] {
  const parts = dipMonthText.match(/^(\d{4}년) (\d{1,2})월(\(양력 .+\))$/);
  if (!parts) return lines;
  const [, year, month, period] = parts;
  // 이미 괄호 설명이 있거나 '3월 5일'처럼 날짜인 경우는 건드리지 않는다
  const bareMonth = new RegExp(`(?<!\\d)(?<!양력 )(?:${year}\\s*)?${month}월(?!\\s*\\(|\\s*\\d+일)`);
  return lines.map(line => (line.includes('양력') ? line : line.replace(bareMonth, `${year} ${month}월${period}`)));
}

/**
 * AI 대사의 달을 유료 보고서와 맞춘다. 조심할 달이 아닌 다른 달을 말하면 null을 돌려줘 기본 문장을 쓰게 하고,
 * 4컷에 양력 기간이 빠졌으면 한 줄을 덧붙인다.
 */
export function finalizeScriptMonths(
  cuts: string[][],
  memoLines: string[],
  dipMonthText: string
): { cuts: string[][]; memoLines: string[] } | null {
  const dipMonth = dipMonthText.match(/^\d{4}년 (\d{1,2})월/)?.[1];
  const mentioned = [...cuts.flat(), ...memoLines].flatMap(line =>
    [...String(line).matchAll(/(\d{1,2})월/g)].map(m => String(Number(m[1])))
  );
  if (dipMonth && mentioned.some(month => month !== dipMonth)) return null;

  const fixedCuts = cuts.map(lines => attachSolarPeriod(lines, dipMonthText));
  if (fixedCuts[3] && !fixedCuts[3].some(line => line.includes('양력'))) {
    fixedCuts[3] = [...fixedCuts[3], `조심할 달은 ${dipMonthText}이야.`];
  }
  return { cuts: fixedCuts, memoLines: attachSolarPeriod(memoLines, dipMonthText) };
}

/**
 * 무료 퍼널 5컷 전체 대사 + 1:1 팩트 메모 4줄을 한 번의 실시간 AI 호출로 생성 (친언니 반말톤)
 */
export async function generateFreeWebtoonScript(
  memoFact: FreeFactMemoRequest
): Promise<FreeWebtoonScriptResult> {
  try {
    const { data, error } = await supabase.functions.invoke('generate-destiny-report', {
      body: {
        action: 'free_webtoon_script',
        // 양력 날짜까지 보내면 AI가 '4월'처럼 다른 달로 바꿔 말하므로 명리 월만 보낸다
        memoFact: { ...memoFact, dipMonthText: memoFact.dipMonthText.replace(/\(양력 .+\)$/, '') },
      },
    });
    if (
      error ||
      !data ||
      !data.ok ||
      !Array.isArray(data.cuts) ||
      data.cuts.length !== 5 ||
      !Array.isArray(data.memoLines) ||
      data.memoLines.length < 2
    ) {
      return { ok: false };
    }
    const script = finalizeScriptMonths(data.cuts as string[][], data.memoLines as string[], memoFact.dipMonthText);
    if (!script) return { ok: false };
    return {
      ok: true,
      ...script,
      modelUsed: typeof data.modelUsed === 'string' ? data.modelUsed : undefined,
    };
  } catch {
    return { ok: false };
  }
}

export function listMyDestinySnapshots(): DestinyReportSnapshot[] {
  return Object.values(readAll()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}
