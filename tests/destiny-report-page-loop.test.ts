import { afterEach, describe, expect, it, vi } from 'vitest';

const snapshots = vi.hoisted(() => new Map<string, unknown>());

vi.mock('../src/frontend/modules/report-snapshot/report-snapshot-store.js', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getDestinySnapshot: (token: string) => snapshots.get(token) ?? null,
}));

import { appState } from '../src/frontend/state/app-state.js';
import { DestinyReportPage } from '../src/frontend/pages/DestinyReportPage.js';

const snapshot = (token: string, userName: string, birthDate: string) => ({
  token,
  userName,
  gender: 'female',
  birthDate,
  birthTime: '14:15',
  calendarType: 'solar',
  isLeapMonth: false,
  tier: 'FREE',
  personaId: 'mabosal',
  createdAt: '2026-12-26T00:00:00Z',
  generatedParts: {},
});
const ctx = (token: string) => ({ pathname: `/r/${token}`, params: { token } }) as never;

describe('운명 설계서 링크(/r/:token)', () => {
  let unsubscribe: (() => void) | undefined;
  afterEach(() => unsubscribe?.());

  it('앱이 상태 변경마다 다시 그려도 무한 반복 없이 각자의 설계서를 보여준다', () => {
    snapshots.set('a', snapshot('a', '김가온', '1988-03-21'));
    snapshots.set('b', snapshot('b', '', '1993-08-15'));
    let current = 'a';
    let renders = 0;
    // main.ts와 같이 상태가 바뀔 때마다 현재 페이지를 다시 렌더링한다
    unsubscribe = appState.subscribe(() => {
      renders += 1;
      DestinyReportPage.render(ctx(current));
    }) as unknown as () => void;

    const first = DestinyReportPage.render(ctx('a'));
    expect(first).toContain('김가온');
    expect(first).toContain('사주원국표');

    current = 'b';
    const second = DestinyReportPage.render(ctx('b'));
    expect(second).not.toContain('김가온');
    expect(second).toContain('1993-08-15');
    expect(renders).toBeLessThan(20);
  });
});
