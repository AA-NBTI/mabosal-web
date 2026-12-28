import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

const tiers = vi.hoisted(() => new Set<string>());
vi.mock('../src/frontend/modules/entitlement/index.js', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  canViewTier: (tier: string) => tiers.has(tier),
}));

import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import type { MabosalSessionState } from '../src/modules/phase13/phase13-types.js';
import { appState } from '../src/frontend/state/app-state.js';
import type { DestinyReportSnapshot } from '../src/frontend/modules/report-snapshot/report-snapshot-store.js';
import { renderDestinyReportViewer, type DestinyViewerTab } from '../src/frontend/views/DestinyReportViewer.js';

function makeSession(birthDate: string): MabosalSessionState {
  const res = new MabosalSessionEngine().createSession({
    birthDate, birthTime: '14:20', gender: 'female', region: '서울', depthMode: 'STANDARD',
  });
  if (!res.data) throw new Error('세션 생성 실패');
  return res.data;
}

function view(activeTab: DestinyViewerTab, llmSections?: Record<string, string>, birthDate = '1993-10-17'): string {
  const session = makeSession(birthDate);
  appState.setSession(session);
  const snapshot: DestinyReportSnapshot = {
    token: 'mb-test-0001', createdAt: '2026-12-28T00:00:00Z', userName: '지은', gender: 'female',
    calendarType: 'solar', isLeapMonth: false, birthDate, birthTime: '14:20',
    personaId: 'mabosal_2027', tier: 'PAID', llmSections,
  };
  return renderDestinyReportViewer({ snapshot, session, activeTab });
}
const chapters = (html: string) => [...html.matchAll(/id="nsec-(\d+)"/g)].map(m => Number(m[1]));

describe('링크 보고서(/r/:token) 본문', () => {
  afterEach(() => tiers.clear());

  it('종합 상품 구매자는 1~4부에서 18장을 빠짐없이 한 번씩 본다', () => {
    tiers.add('PAID');
    const all = (['part1', 'part2', 'part3', 'part4'] as const).flatMap(tab => chapters(view(tab)));
    expect(all).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
  });

  it('입문 상품 구매자에게는 입문 보고서의 장만 보인다', () => {
    tiers.add('ENTRY');
    const all = (['part1', 'part2', 'part3', 'part4'] as const).flatMap(tab => chapters(view(tab)));
    expect(all).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    expect(view('part4')).not.toContain('행동 처방');
  });

  it('구매하지 않으면 2~4부는 잠겨 있다', () => {
    for (const tab of ['part2', 'part3', 'part4'] as const) {
      const html = view(tab);
      expect(html).toContain('drv-lock-card');
      expect(chapters(html)).toEqual([]);
    }
  });

  it('사주가 다르면 본문도 다르다', () => {
    tiers.add('PAID');
    expect(view('part2')).not.toBe(view('part2', undefined, '1990-05-14'));
  });

  it('전에 받아 둔 심층 풀이는 안전하게 계속 보여 준다', () => {
    tiers.add('PAID');
    const html = view('part2', { part2: '### 보관 글\n저장된 <b>내용</b>' });
    expect(html).toContain('전에 받아 둔 심층 풀이');
    expect(html).toContain('저장된 &lt;b&gt;내용');
    expect(view('part2')).not.toContain('전에 받아 둔 심층 풀이');
  });

  it('화면과 서버 어디에도 생성형 AI 호출이 없다', () => {
    const files = ['src', 'supabase/functions'].flatMap(root =>
      readdirSync(root, { recursive: true }).map(String).filter(f => f.endsWith('.ts')).map(f => `${root}/${f}`)
    );
    const hits = files.filter(f => /generate-destiny-report|generativelanguage|GEMINI_API_KEY/.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
});
