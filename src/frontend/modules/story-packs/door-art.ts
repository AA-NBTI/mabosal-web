/** 《당기시오》에 쓰는 문 그림. 외부 이미지 없이 SVG로 그린다. */

import type { EnergyGroup } from '../../../modules/story-engine/index.js';

const GOLD = '#f2ca50';
const WOOD = '#4a2f22';
const WOOD_DARK = '#33201a';
const LINE = '#7a5238';

const panel = (x: number, y: number, w: number, h: number, fill = WOOD): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" stroke="${LINE}" stroke-width="2"/>`;

const singleDoor = `
  ${panel(100, 30, 100, 160)}
  ${panel(114, 46, 72, 56, WOOD_DARK)}
  ${panel(114, 116, 72, 58, WOOD_DARK)}`;

const handle = (x: number, y: number): string =>
  `<rect x="${x}" y="${y}" width="6" height="26" rx="3" fill="${GOLD}"/>`;

const DOOR_SHAPES: Record<EnergyGroup, string> = {
  position: `
    ${singleDoor}${handle(182, 96)}
    <circle cx="232" cy="104" r="26" fill="${GOLD}" opacity="0.14"/>
    <rect x="221" y="88" width="22" height="32" rx="6" fill="#1d2436" stroke="${GOLD}" stroke-width="2"/>
    <circle cx="232" cy="104" r="6" fill="${GOLD}"/>`,
  express: `
    <rect x="94" y="24" width="112" height="168" rx="5" fill="${GOLD}" opacity="0.45"/>
    ${singleDoor}
    <path d="M141 104v-9a9 9 0 0 1 18 0v9" fill="none" stroke="${GOLD}" stroke-width="4"/>
    <rect x="134" y="103" width="32" height="25" rx="5" fill="${GOLD}"/>
    <circle cx="150" cy="114" r="4" fill="${WOOD_DARK}"/>`,
  reward: `
    <rect x="100" y="30" width="100" height="160" fill="${GOLD}" opacity="0.32"/>
    <rect x="100" y="30" width="100" height="160" fill="none" stroke="${LINE}" stroke-width="3"/>
    <path d="M100 30 62 44v152l38-6z" fill="${WOOD}" stroke="${LINE}" stroke-width="2"/>
    ${[[136, 180], [154, 164], [140, 148], [156, 134], [146, 121]]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="7" fill="#1d2436" opacity="0.8"/>`)
      .join('')}`,
  rest: `
    <ellipse cx="150" cy="186" rx="82" ry="15" fill="none" stroke="${GOLD}" stroke-width="2" stroke-dasharray="7 7"/>
    <path d="M150 30 88 44v148l62-8z" fill="${WOOD}" stroke="${LINE}" stroke-width="2"/>
    <path d="M150 30l62 14v148l-62-8z" fill="${WOOD_DARK}" stroke="${LINE}" stroke-width="2"/>
    <rect x="146" y="24" width="8" height="164" rx="4" fill="${GOLD}"/>`,
  self: `
    ${panel(70, 28, 79, 162)}${panel(151, 28, 79, 162)}
    ${panel(82, 44, 55, 130, WOOD_DARK)}${panel(163, 44, 55, 130, WOOD_DARK)}
    ${handle(138, 96)}${handle(156, 96)}`,
};

const frame = (body: string, label: string): string => `
  <svg class="ds-door-art" viewBox="0 0 300 210" role="img" aria-label="${label}">
    <line x1="20" y1="192" x2="280" y2="192" stroke="#2c3550" stroke-width="2"/>
    ${body}
  </svg>`;

export const renderDoorArt = (door: EnergyGroup, label: string): string => frame(DOOR_SHAPES[door], label);

/** 첫 화면의 찻집 문. 밀면 흔들리고 '당기시오' 팻말이 켜진다. */
export function renderTeaHouseDoor(isSignOn: boolean): string {
  const rain = Array.from({ length: 26 }, (_, i) => {
    const x = 8 + ((i * 109) % 284);
    const y = (i * i * 23 + i * 37) % 168;
    return `<line x1="${x}" y1="${y}" x2="${x - 5}" y2="${y + 20}"/>`;
  }).join('');
  return `
    <svg class="ds-door-art ds-tea-door ${isSignOn ? 'is-pushed' : ''}" viewBox="0 0 300 210" role="img"
      aria-label="${isSignOn ? '당기시오라고 적힌 찻집 문' : '비 오는 밤의 찻집 문'}">
      <g stroke="#6d7fa8" stroke-width="1.4" opacity="0.45">${rain}</g>
      <line x1="20" y1="192" x2="280" y2="192" stroke="#2c3550" stroke-width="2"/>
      <rect x="92" y="22" width="116" height="170" rx="4" fill="${GOLD}" opacity="0.2"/>
      <g class="ds-door-leaf">
        ${panel(100, 30, 100, 160)}
        ${panel(114, 46, 72, 48, WOOD_DARK)}
        ${panel(114, 132, 72, 44, WOOD_DARK)}
        <rect x="118" y="101" width="58" height="22" rx="3" fill="${isSignOn ? GOLD : '#2a211d'}"/>
        <text x="147" y="116.5" text-anchor="middle" font-size="12" font-weight="800" fill="${isSignOn ? '#1b1410' : '#5a4638'}">당기시오</text>
        ${handle(184, 98)}
      </g>
    </svg>`;
}

/** 악역 '마'. 귓속말을 말풍선에 담는다. */
export function renderMaArt(whisper: string): string {
  return `
    <svg class="ds-door-art" viewBox="0 0 300 190" role="img" aria-label="어둠 속에 앉아 “${whisper}”라고 속삭이는 마">
      <line x1="20" y1="178" x2="280" y2="178" stroke="#2c3550" stroke-width="2"/>
      <path d="M52 178c-6-46 8-92 48-96 6-14 14-20 20-22-2 10 0 16 4 24 34 10 44 50 38 94-12-8-18-8-28 0-10-8-18-8-28 0-10-8-18-8-28 0-8-6-16-6-26 0z" fill="#2b2140" stroke="#6b4f9a" stroke-width="2"/>
      <path d="M78 116l20 7-19 7zM138 116l-20 7 19 7z" fill="#ff7a6b"/>
      <path d="M90 144c10 9 26 9 36 0" fill="none" stroke="#ff7a6b" stroke-width="3" stroke-linecap="round"/>
      <rect x="150" y="18" width="136" height="46" rx="14" fill="#1a2238" stroke="#6b4f9a" stroke-width="2"/>
      <path d="M170 63l-14 16 28-16z" fill="#1a2238" stroke="#6b4f9a" stroke-width="2"/>
      <rect x="168" y="58" width="18" height="5" fill="#1a2238"/>
      <text x="218" y="46" text-anchor="middle" font-size="14" font-weight="800" fill="#f1ecff">${whisper}</text>
    </svg>`;
}
