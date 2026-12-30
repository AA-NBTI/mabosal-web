/**
 * 사주 원장 표: 있는 것도 없는 것도 보여 준다
 */

import type { LedgerRow, LedgerSection } from '../../modules/saju-ledger/index.js';

const escape = (value: string): string => value.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);

export const renderLedgerRows = (rows: LedgerRow[]): string => `
  <ul class="sl-rows">${rows.map(r => `
    <li class="${r.present ? '' : 'sl-none'}"><b>${escape(r.name)}</b><span>${escape(r.value)}</span>${r.note ? `<small>${escape(r.note)}</small>` : ''}</li>`).join('')}
  </ul>`;

export function renderLedger(id: string, title: string, sections: LedgerSection[]): string {
  return `
  <section class="ys-part sl-ledger" id="${id}">
    <h2 class="ys-part-title">${escape(title)}</h2>
    <p class="sl-lead">보이는 것은 모두 적었습니다. 흐린 줄은 내 사주에 없는 것입니다.</p>
    ${sections.map(s => `<h3>${escape(s.title)}</h3>${renderLedgerRows(s.rows)}`).join('')}
  </section>`;
}

export const ledgerMarkdown = (sections: LedgerSection[]): string[] =>
  sections.flatMap(s => [`### ${s.title}`, s.rows.map(r => `- ${r.name}: ${r.value}${r.note ? ` (${r.note})` : ''}`).join('\n')]);

/** 장마다 붙는 그림 */
export const storyImage = (no: number, alt = ''): string =>
  `<img class="sl-art" src="/assets/chapters/ch-${String(no).padStart(2, '0')}.jpg" alt="${escape(alt)}" loading="lazy" />`;
