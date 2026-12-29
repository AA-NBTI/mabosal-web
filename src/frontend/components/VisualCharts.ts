/**
 * VisualCharts.ts
 * 천명원(天命院) 정통 오리엔탈 비주얼 차트 및 인터랙티브 시각화 컴포넌트 모음
 * - 순수 경량 SVG + 모던 CSS 기반 (외부 무거운 라이브러리 의존성 0%)
 * - 12개월 월운 스플라인 에너지 추이 SVG 차트
 * - 대운(大運) 10년 주기 라이프사이클 곡선 SVG 차트
 * - 골드 프로그레스 링 (성취 지수 / RSI 안정도)
 * - 당일 2대 길시(吉時) 실시간 타임라인 위젯
 */

import { calculateLuckyCodex } from '../../modules/prescription/lucky-codex.js';
import { CatalogStore } from '../state/catalog-store.js';
import { formatLuckMonth } from '../../modules/daily-fortune/auspicious-day-engine.js';
import { DailyFortuneEngine } from '../../modules/daily-fortune/daily-fortune-engine.js';
import { ModuleRegistry } from '../state/module-registry.js';

export interface MonthlyScorePoint {
 month: number;
 stemBranch: string;
 score: number;
 /** 이 달의 실제 양력 기간. 예: '양력 6월 6일~7월 6일' */
 periodLabel?: string;
 isDip?: boolean;
 isPeak?: boolean;
}

export interface MonthlyChartOptions {
 yearTitle?: string;
 subTitle?: string;
 summaryText?: string;
 data?: MonthlyScorePoint[];
}

const DEFAULT_MONTHLY_DATA: MonthlyScorePoint[] = [
 { month: 1, stemBranch: '壬寅', score: 78 },
 { month: 2, stemBranch: '癸卯', score: 82 },
 { month: 3, stemBranch: '甲辰', score: 85 },
 { month: 4, stemBranch: '乙巳', score: 65, isDip: true },
 { month: 5, stemBranch: '丙午', score: 91 },
 { month: 6, stemBranch: '丁未', score: 88 },
 { month: 7, stemBranch: '戊申', score: 86 },
 { month: 8, stemBranch: '己酉', score: 80 },
 { month: 9, stemBranch: '庚戌', score: 76 },
 { month: 10, stemBranch: '辛亥', score: 95, isPeak: true },
 { month: 11, stemBranch: '壬子', score: 84 },
 { month: 12, stemBranch: '癸丑', score: 89 },
];

/**
 * 1. 12개월 월운 스플라인 추이 SVG 차트
 * 천명원 고유의 골드 글로우 스플라인 곡선과 주의/피크 자동 하이라이트 시스템
 */
export function renderSplineMonthlyChart(options?: MonthlyChartOptions): string {
 const yearTitle = options?.yearTitle || '2027 정미년(丁未年)';
 const subTitle = options?.subTitle || '12개월 에너지 스플라인 추이';
 const points = (options?.data && options.data.length === 12) ? options.data : DEFAULT_MONTHLY_DATA;

 let peakIdx = points.findIndex(p => p.isPeak);
 if (peakIdx < 0) {
  peakIdx = points.reduce((best, p, idx) => (p.score > points[best].score ? idx : best), 0);
 }
 let dipIdx = points.findIndex(p => p.isDip);
 if (dipIdx < 0) {
  dipIdx = points.reduce((worst, p, idx) => (p.score < points[worst].score ? idx : worst), 0);
 }
 if (dipIdx === peakIdx) {
  dipIdx = (peakIdx + 6) % 12;
 }

 const coords = points.map((p, i) => {
  const clamped = Math.max(30, Math.min(100, p.score));
  const x = Number((34 + i * ((536 - 34) / 11)).toFixed(1));
  const y = Number((176 - ((clamped - 30) / 70) * 134).toFixed(1));
  return { ...p, x, y, idx: i };
 });

 const buildSmoothPath = (pts: { x: number; y: number }[]) => {
  if (pts.length === 0) return '';
  let d = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
   const p0 = pts[Math.max(0, i - 1)];
   const p1 = pts[i];
   const p2 = pts[i + 1];
   const p3 = pts[Math.min(pts.length - 1, i + 2)];
   const cp1x = Number((p1.x + (p2.x - p0.x) / 6).toFixed(1));
   const cp1y = Number((p1.y + (p2.y - p0.y) / 6).toFixed(1));
   const cp2x = Number((p2.x - (p3.x - p1.x) / 6).toFixed(1));
   const cp2y = Number((p2.y - (p3.y - p1.y) / 6).toFixed(1));
   d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
  }
  return d;
 };

 const mainPath = buildSmoothPath(coords);
 const areaPath = `${mainPath} L ${coords[coords.length - 1].x},184 L ${coords[0].x},184 Z`;
 const subCoords = coords.map((c, i) => ({
  x: c.x,
  y: Number(Math.max(30, Math.min(174, c.y + (i % 2 === 0 ? 9 : -8))).toFixed(1)),
 }));
 const subPath = buildSmoothPath(subCoords);

 const peakPt = coords[peakIdx];
 const dipPt = coords[dipIdx];
 const badgeX = Math.max(24, Math.min(506, Number((peakPt.x - 25).toFixed(1))));
 const badgeY = Math.max(4, Number((peakPt.y - 30).toFixed(1)));
 const monthName = (p: { month: number; stemBranch: string; periodLabel?: string }): string =>
  p.periodLabel ? formatLuckMonth(p.periodLabel, p.stemBranch) : `${p.month}월(${p.stemBranch})`;
 // 명리의 달은 절기에 시작하므로 축에는 시작하는 양력 날짜를 적는다. 예: '6/6~'
 const axisLabel = (p: { month: number; periodLabel?: string }): string => {
  const start = p.periodLabel?.match(/(\d+)월 (\d+)일/);
  return start ? `${start[1]}/${start[2]}~` : `${p.month}월`;
 };
 const summaryHtml = options?.summaryText
  || `<strong>${monthName(peakPt)} ${peakPt.score}점</strong>, 올해 가장 수월한 때입니다. <strong>${monthName(dipPt)} ${dipPt.score}점</strong>, 새로 벌이기보다 챙기고 쉬어 갈 때입니다.`;

 return `
 <div class="spline-chart-card" style="background: linear-gradient(180deg, rgba(14, 19, 32, 0.96), rgba(10, 14, 24, 0.98)); border: 1px solid rgba(242, 202, 80, 0.2); border-radius: 16px; padding: 1.25rem 1.25rem 1.15rem; box-shadow: 0 10px 30px rgba(0,0,0,0.42); margin-bottom: 1.5rem;">
 <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.9rem;">
 <div>
 <span style="font-size: 0.68rem; font-weight: 700; letter-spacing: 0.08em; color: rgba(242, 202, 80, 0.85); display: block; margin-bottom: 0.15rem;">MONTHLY ENERGY WAVE</span>
 <h3 style="font-size: 1.02rem; font-weight: 700; color: #f8fafc; margin: 0; letter-spacing: -0.01em;">${yearTitle} ${subTitle}</h3>
 </div>
 <div style="display: flex; align-items: center; gap: 0.85rem; font-size: 0.72rem; padding-top: 0.15rem;">
 <div style="display: flex; align-items: center; gap: 0.35rem;">
 <span style="width: 14px; height: 1.5px; background: #e8c455; display: inline-block;"></span>
 <span style="color: #cbd5e1;">종합 파동</span>
 </div>
 <div style="display: flex; align-items: center; gap: 0.35rem;">
 <span style="width: 14px; height: 0; border-top: 1px dashed rgba(147, 197, 253, 0.7); display: inline-block;"></span>
 <span style="color: #94a3b8;">재물·문서</span>
 </div>
 </div>
 </div>

 <!-- 고해상도 슬림 헤어라인 SVG 차트 뷰포트 -->
 <div style="width: 100%; overflow-x: auto; padding-top: 0.25rem;">
 <svg class="spline-chart-svg" viewBox="0 0 560 226" xmlns="http://www.w3.org/2000/svg" style="width: 100%; height: auto; display: block; overflow: visible;">
 <defs>
 <linearGradient id="splineAreaGrad" x1="0" x2="0" y1="0" y2="1">
 <stop offset="0%" stop-color="#e8c455" stop-opacity="0.14" />
 <stop offset="72%" stop-color="#e8c455" stop-opacity="0.02" />
 <stop offset="100%" stop-color="#e8c455" stop-opacity="0.0" />
 </linearGradient>
 <linearGradient id="splineStrokeGrad" x1="0" x2="1" y1="0" y2="0">
 <stop offset="0%" stop-color="#c9a441" />
 <stop offset="50%" stop-color="#f5df8b" />
 <stop offset="100%" stop-color="#d4af37" />
 </linearGradient>
 </defs>

 <!-- 미세 수평 헤어라인 가이드 (95점, 75점, 50점) -->
 <line x1="26" y1="50" x2="544" y2="50" stroke="rgba(255,255,255,0.06)" stroke-width="0.75" vector-effect="non-scaling-stroke" />
 <text x="18" y="53" fill="#64748b" font-size="9.5" font-family="'Pretendard', sans-serif" text-anchor="end">95</text>

 <line x1="26" y1="96" x2="544" y2="96" stroke="rgba(255,255,255,0.06)" stroke-width="0.75" vector-effect="non-scaling-stroke" />
 <text x="18" y="99" fill="#64748b" font-size="9.5" font-family="'Pretendard', sans-serif" text-anchor="end">75</text>

 <line x1="26" y1="146" x2="544" y2="146" stroke="rgba(255,255,255,0.06)" stroke-width="0.75" vector-effect="non-scaling-stroke" />
 <text x="18" y="149" fill="#64748b" font-size="9.5" font-family="'Pretendard', sans-serif" text-anchor="end">50</text>

 <line x1="26" y1="184" x2="544" y2="184" stroke="rgba(255,255,255,0.1)" stroke-width="0.8" vector-effect="non-scaling-stroke" />

 <!-- 주의월 & 최고 승부월 수직 헤어라인 인디케이터 -->
 <line x1="${dipPt.x}" y1="${dipPt.y}" x2="${dipPt.x}" y2="184" stroke="rgba(248, 113, 113, 0.35)" stroke-width="0.85" stroke-dasharray="2 3" vector-effect="non-scaling-stroke" />
 <text x="${dipPt.x}" y="${Math.max(18, Number((dipPt.y - 10).toFixed(1)))}" fill="#fca5a5" font-size="9.5" font-weight="600" text-anchor="middle">방비</text>

 <line x1="${peakPt.x}" y1="${peakPt.y}" x2="${peakPt.x}" y2="184" stroke="rgba(242, 202, 80, 0.45)" stroke-width="0.9" stroke-dasharray="2 3" vector-effect="non-scaling-stroke" />

 <!-- 보조선 (재물·문서 가는 점선) -->
 <path d="${subPath}" fill="none" stroke="rgba(147, 197, 253, 0.42)" stroke-width="0.95" stroke-dasharray="3 3.5" vector-effect="non-scaling-stroke" />

 <!-- 은은한 면적 그라데이션 -->
 <path d="${areaPath}" fill="url(#splineAreaGrad)" />

 <!-- 메인 스플라인 파인 골드 곡선 (얇고 예리한 1.5px 헤어라인) -->
 <path d="${mainPath}" fill="none" stroke="url(#splineStrokeGrad)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />

 <!-- 월별 세밀 노드 포인트 (1월 ~ 12월) -->
 ${coords.map((c, idx) => {
  if (idx === peakIdx) {
   return `
    <circle cx="${c.x}" cy="${c.y}" r="7" fill="none" stroke="rgba(242, 202, 80, 0.42)" stroke-width="0.9" vector-effect="non-scaling-stroke" />
    <circle cx="${c.x}" cy="${c.y}" r="3.2" fill="#f5df8b" stroke="#0b0f19" stroke-width="1.1" vector-effect="non-scaling-stroke" />
    <g transform="translate(${badgeX}, ${badgeY})">
     <rect width="50" height="19" rx="9.5" fill="rgba(15, 20, 34, 0.94)" stroke="rgba(242, 202, 80, 0.7)" stroke-width="0.9" />
     <text x="25" y="13" fill="#f5df8b" font-size="10" font-weight="700" text-anchor="middle">${c.score}점</text>
    </g>
   `;
  }
  if (idx === dipIdx) {
   return `<circle cx="${c.x}" cy="${c.y}" r="2.7" fill="#0b0f19" stroke="#fca5a5" stroke-width="1.2" vector-effect="non-scaling-stroke" />`;
  }
  return `<circle cx="${c.x}" cy="${c.y}" r="2.2" fill="#0b0f19" stroke="#d4af37" stroke-width="1.1" vector-effect="non-scaling-stroke" />`;
 }).join('')}

 <!-- 하단 시작 날짜 & 간지 라벨 -->
 ${coords.map((c, idx) => {
  const color = idx === peakIdx ? '#f5df8b' : (idx === dipIdx ? '#fca5a5' : '#cbd5e1');
  const weight = (idx === peakIdx || idx === dipIdx) ? '700' : '500';
  const ganjiColor = idx === peakIdx ? '#e8c455' : (idx === dipIdx ? '#f87171' : '#64748b');
  return `
   <text x="${c.x}" y="202" fill="${color}" font-size="10.5" font-weight="${weight}" text-anchor="middle">${axisLabel(c)}</text>
   <text x="${c.x}" y="217" fill="${ganjiColor}" font-size="9" font-family="'Noto Serif KR', serif" text-anchor="middle">${c.stemBranch}</text>
  `;
 }).join('')}
 </svg>
 </div>

 <!-- 월운 요약 바텀 콜아웃 -->
 <div style="margin-top: 0.9rem; padding: 0.72rem 0.95rem; background: rgba(255, 255, 255, 0.025); border-radius: 10px; border: 1px solid rgba(242, 202, 80, 0.18); display: flex; justify-content: space-between; align-items: center; gap: 0.75rem;">
 <span style="font-size: 0.81rem; color: #e2e8f0; line-height: 1.5; word-break: keep-all;">
 ${summaryHtml}
 </span>
 <span style="font-size: 0.71rem; color: var(--text-gold); font-weight: 700; white-space: nowrap;">실전 타이밍</span>
 </div>
 </div>
 `;
}

/**
 * 2. 대운(大運) 10년 주기 라이프사이클 곡선 SVG 차트
 * 10년 주기 상승 곡선 및 현재 맞이한 대운 펄스 하이라이트
 */
export interface DaewunChartNode {
 ageLabel: string;
 ganji?: string;
 score: number;
 isCurrent?: boolean;
}

export interface DaewunLifeCycleOptions {
 currentDaewun?: string;
 ageRange?: string;
 score?: number;
 description?: string;
 statusBadge?: string;
 nodes?: DaewunChartNode[];
}

export function renderDaewunLifeCycleChart(options?: DaewunLifeCycleOptions): string {
 const currentDaewun = options?.currentDaewun || '병오(丙午) 대운';
 const ageRange = options?.ageRange || 'AGE 34 ~ 43';
 const score = options?.score || 98;
 const statusBadge = options?.statusBadge || (score >= 85 ? '현재 피크' : score >= 70 ? '상승 궤도' : '내실 다지기');
 const description = options?.description || '현재 대운의 오행 기운이 원국과 조응하며 삶과 사회적 입지의 방향성을 이끄는 핵심 10년 주기입니다.';

 const defaultNodes: DaewunChartNode[] = [
  { ageLabel: '14~23', score: 52 },
  { ageLabel: '24~33', score: 70 },
  { ageLabel: '34~43', score, isCurrent: true },
  { ageLabel: '44~53', score: 78 },
 ];
 const nodes = (options?.nodes && options.nodes.length >= 3) ? options.nodes.slice(0, 4) : defaultNodes;
 const xSlots = nodes.length === 3 ? [75, 280, 485] : [60, 206, 354, 500];
 const pts = nodes.map((n, idx) => {
  const clamped = Math.max(40, Math.min(99, n.score));
  const y = Number((142 - ((clamped - 40) / 60) * 96).toFixed(1));
  return { ...n, x: xSlots[idx], y };
 });

 let curvePath = `M ${pts[0].x},${pts[0].y}`;
 for (let i = 0; i < pts.length - 1; i++) {
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const mx = Number(((p1.x + p2.x) / 2).toFixed(1));
  curvePath += ` C ${mx},${p1.y} ${mx},${p2.y} ${p2.x},${p2.y}`;
 }
 const areaPath = `${curvePath} L ${pts[pts.length - 1].x},152 L ${pts[0].x},152 Z`;

 return `
 <div class="daewun-chart-card" style="background: linear-gradient(180deg, rgba(14, 19, 32, 0.96), rgba(10, 14, 24, 0.98)); border: 1px solid rgba(242, 202, 80, 0.2); border-radius: 16px; padding: 1.25rem 1.25rem 1.15rem; box-shadow: 0 10px 30px rgba(0,0,0,0.42); margin-bottom: 1.5rem;">
 <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.85rem;">
 <div>
 <span style="font-size: 0.68rem; font-weight: 700; letter-spacing: 0.08em; color: rgba(242, 202, 80, 0.85); display: block; margin-bottom: 0.15rem;">10-YEAR DAEWUN CYCLE</span>
 <h3 style="font-size: 1.02rem; font-weight: 700; color: #f8fafc; margin: 0; letter-spacing: -0.01em;">대운(大運) 10년 주기 인생 곡선</h3>
 </div>
 <span style="background: rgba(242, 202, 80, 0.12); border: 1px solid rgba(242, 202, 80, 0.35); color: #f5df8b; font-size: 0.71rem; padding: 0.18rem 0.58rem; border-radius: 999px; font-weight: 700;">
 ${statusBadge}
 </span>
 </div>

 <!-- 현재 활성 대운 콜아웃 카드 -->
 <div style="background: rgba(255, 255, 255, 0.03); border-radius: 12px; padding: 0.85rem 1rem; display: flex; align-items: center; gap: 0.85rem; margin-bottom: 1rem; border: 1px solid rgba(255, 255, 255, 0.07);">
 <div style="width: 36px; height: 36px; border-radius: 50%; background: rgba(242, 202, 80, 0.1); border: 1px solid rgba(242, 202, 80, 0.45); display: flex; align-items: center; justify-content: center; font-size: 0.9rem; color: #f5df8b; flex-shrink: 0;">
 ✦
 </div>
 <div>
 <div style="display: flex; align-items: baseline; gap: 0.45rem; flex-wrap: wrap;">
 <span style="font-size: 0.95rem; font-weight: 800; color: #f5df8b;">${currentDaewun}</span>
 <span style="font-size: 0.72rem; color: #94a3b8;">${ageRange}</span>
 </div>
 <p style="font-size: 0.79rem; color: #cbd5e1; margin: 0.2rem 0 0 0; line-height: 1.48;">
 ${description}
 </p>
 </div>
 </div>

 <!-- 고해상도 슬림 헤어라인 SVG 곡선 차트 -->
 <div style="width: 100%; overflow: hidden; padding-top: 0.35rem;">
 <svg viewBox="0 0 560 182" xmlns="http://www.w3.org/2000/svg" style="width: 100%; height: auto; display: block; overflow: visible;">
 <defs>
 <linearGradient id="daewunGrad" x1="0" x2="0" y1="0" y2="1">
 <stop offset="0%" stop-color="#e8c455" stop-opacity="0.13" />
 <stop offset="75%" stop-color="#e8c455" stop-opacity="0.02" />
 <stop offset="100%" stop-color="#e8c455" stop-opacity="0.0" />
 </linearGradient>
 <linearGradient id="daewunStrokeGrad" x1="0" x2="1" y1="0" y2="0">
 <stop offset="0%" stop-color="#94a3b8" />
 <stop offset="52%" stop-color="#f5df8b" />
 <stop offset="100%" stop-color="#d4af37" />
 </linearGradient>
 </defs>

 <!-- 미세 수평 헤어라인 가이드 -->
 <line x1="36" y1="42" x2="524" y2="42" stroke="rgba(255,255,255,0.06)" stroke-width="0.75" vector-effect="non-scaling-stroke" />
 <line x1="36" y1="97" x2="524" y2="97" stroke="rgba(255,255,255,0.06)" stroke-width="0.75" vector-effect="non-scaling-stroke" />
 <line x1="36" y1="152" x2="524" y2="152" stroke="rgba(255,255,255,0.1)" stroke-width="0.8" vector-effect="non-scaling-stroke" />

 <!-- 은은한 영역 채움 -->
 <path d="${areaPath}" fill="url(#daewunGrad)" />

 <!-- 가는 세련된 인생 곡선 라인 (1.5px 헤어라인) -->
 <path d="${curvePath}" fill="none" stroke="url(#daewunStrokeGrad)" stroke-width="1.5" stroke-linecap="round" vector-effect="non-scaling-stroke" />

 ${pts.map((pt) => {
  if (pt.isCurrent) {
   return `
    <line x1="${pt.x}" y1="${pt.y}" x2="${pt.x}" y2="152" stroke="rgba(242, 202, 80, 0.4)" stroke-width="0.85" stroke-dasharray="2 3" vector-effect="non-scaling-stroke" />
    <circle cx="${pt.x}" cy="${pt.y}" r="8" fill="none" stroke="rgba(242, 202, 80, 0.42)" stroke-width="0.9" vector-effect="non-scaling-stroke" />
    <circle cx="${pt.x}" cy="${pt.y}" r="3.4" fill="#f5df8b" stroke="#0b0f19" stroke-width="1.15" vector-effect="non-scaling-stroke" />
    <text x="${pt.x}" y="${Math.max(16, Number((pt.y - 14).toFixed(1)))}" fill="#f5df8b" font-size="11" font-weight="700" text-anchor="middle">현재 (${pt.score}점)</text>
    <text x="${pt.x}" y="171" fill="#f5df8b" font-size="11" font-weight="700" text-anchor="middle">${pt.ageLabel}</text>
   `;
  }
  return `
   <circle cx="${pt.x}" cy="${pt.y}" r="2.6" fill="#0b0f19" stroke="#94a3b8" stroke-width="1.15" vector-effect="non-scaling-stroke" />
   ${pt.ganji ? `<text x="${pt.x}" y="${Math.max(16, Number((pt.y - 10).toFixed(1)))}" fill="#94a3b8" font-size="10" text-anchor="middle">${pt.ganji}</text>` : ''}
   <text x="${pt.x}" y="171" fill="#94a3b8" font-size="10.5" text-anchor="middle">${pt.ageLabel}</text>
  `;
 }).join('')}
 </svg>

 <div style="display: flex; justify-content: space-between; font-size: 0.71rem; color: #64748b; padding: 0.35rem 0.5rem 0 0.5rem;">
 <span>기반 형성기</span>
 <span style="color: #e8c455; font-weight: 600;">핵심 전환기</span>
 <span>수확 및 안정기</span>
 </div>
 </div>
 </div>
 `;
}

/**
 * 3. 골드 프로그레스 링 & 성취 지수 컴포넌트
 */
export function renderGoldProgressRing(score: number = 92, title: string = '성취 지수', sub: string = '도약과 결실의 해', headline: string = '', description: string = ''): string {
 const radius = 38;
 const circumference = 2 * Math.PI * radius; // ~238.76
 const offset = circumference - (circumference * (score / 100));

 return `
 <div class="gold-ring-card" style="background: rgba(15, 20, 34, 0.85); border: 1px solid rgba(212, 175, 55, 0.25); border-radius: 14px; padding: 1.1rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.25rem;">
 <div style="flex: 1;">
 <div style="display: flex; align-items: center; gap: 0.35rem; margin-bottom: 0.25rem;">
 <span style="background: rgba(212, 175, 55, 0.2); color: var(--text-gold); font-size: 0.68rem; padding: 0.15rem 0.45rem; border-radius: 4px; font-weight: 700;">丁未 2027</span>
 <span style="font-size: 0.75rem; color: var(--text-muted);">${sub}</span>
 </div>
 <h3 style="font-size: 1.12rem; font-weight: 800; color: #fff; margin: 0 0 0.3rem 0;">
 ${headline}
 </h3>
 <p style="font-size: 0.78rem; color: var(--text-secondary); margin: 0; line-height: 1.45;">
 ${description}
 </p>
 </div>

 <!-- 골드 링 SVG (세련된 슬림 링) -->
 <div style="position: relative; width: 84px; height: 84px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;">
 <svg viewBox="0 0 100 100" style="width: 100%; height: 100%; transform: rotate(-90deg);">
 <circle cx="50" cy="50" r="${radius}" fill="transparent" stroke="rgba(255,255,255,0.07)" stroke-width="3.4" />
 <circle cx="50" cy="50" r="${radius}" fill="transparent" stroke="#e8c455" stroke-width="3.4"
 stroke-dasharray="${circumference.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
 stroke-linecap="round" style="transition: stroke-dashoffset 1s ease-out;" />
 </svg>
 <div style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
 <span style="font-size: 1.15rem; font-weight: 900; color: var(--text-gold); line-height: 1;">
 ${score}<span style="font-size: 0.75rem; font-weight: 600;">점</span>
 </span>
 <span style="font-size: 0.62rem; color: var(--text-muted); margin-top: 0.15rem;">${title}</span>
 </div>
 </div>
 </div>
 `;
}

/**
 * 4. 당일 2대 길시(吉時) 실시간 타임라인 위젯
 * 사시(巳時 09:30~11:30) & 미시(未時 13:30~15:30) 실시간 타임라인 & 엽전 퀘스트
 */
export interface AuspiciousHoursOptions {
  targetElement?: string;
  now?: Date;
}

const DAYTIME_BRANCH_SLOTS = [
  { key: 'sashi', name: '진시(辰時)', range: '07:30 ~ 09:30', startMin: 7 * 60 + 30, endMin: 9 * 60 + 30, element: '토', tag: '기획·정돈 길시', desc: '하루의 방향을 세우고 핵심 과제를 정리하기 좋은 시간대' },
  { key: 'sashi', name: '사시(巳時)', range: '09:30 ~ 11:30', startMin: 9 * 60 + 30, endMin: 11 * 60 + 30, element: '화', tag: '계약·문서 길시', desc: '중요 미팅 및 협상 타결 확률이 가장 높은 시간대' },
  { key: 'sashi', name: '오시(午時)', range: '11:30 ~ 13:30', startMin: 11 * 60 + 30, endMin: 13 * 60 + 30, element: '화', tag: '소통·대외 길시', desc: '인맥 교류와 핵심 제안이 활기를 띠는 시간대' },
  { key: 'mishi', name: '미시(未時)', range: '13:30 ~ 15:30', startMin: 13 * 60 + 30, endMin: 15 * 60 + 30, element: '토', tag: '재물·결실 길시', desc: '황금 재물 결실 타임 — 투자 판단 및 실무 마무리에 최적' },
  { key: 'mishi', name: '신시(申時)', range: '15:30 ~ 17:30', startMin: 15 * 60 + 30, endMin: 17 * 60 + 30, element: '금', tag: '결단·실행 길시', desc: '명확한 의사결정과 수익 정산에 유리한 시간대' },
  { key: 'mishi', name: '유시(酉時)', range: '17:30 ~ 19:30', startMin: 17 * 60 + 30, endMin: 19 * 60 + 30, element: '금', tag: '수확·협업 길시', desc: '하루의 성과를 거두고 귀인과 조율하기 좋은 시간대' },
  { key: 'mishi', name: '술시(戌時)', range: '19:30 ~ 21:30', startMin: 19 * 60 + 30, endMin: 21 * 60 + 30, element: '토', tag: '안정·충전 길시', desc: '마음을 가다듬고 내일 일정을 설계하기 좋은 시간대' },
];

const SUPPORTING_ELEMENT: Record<string, string[]> = {
  목: ['수', '목'],
  화: ['목', '화'],
  토: ['화', '토'],
  금: ['토', '금'],
  수: ['금', '수'],
};

export function renderDailyAuspiciousHoursWidget(options?: AuspiciousHoursOptions): string {
  const now = options?.now || new Date();
  const currentMin = now.getHours() * 60 + now.getMinutes();
  const targetEl = options?.targetElement;
  const preferredEls = targetEl && SUPPORTING_ELEMENT[targetEl] ? SUPPORTING_ELEMENT[targetEl] : ['화', '토'];

  const matched = DAYTIME_BRANCH_SLOTS.filter(s => preferredEls.includes(s.element));
  const pickedSlots = matched.length >= 2
    ? [matched[0], matched[matched.length - 1]]
    : [DAYTIME_BRANCH_SLOTS[1], DAYTIME_BRANCH_SLOTS[3]];

  const renderSlot = (slot: typeof DAYTIME_BRANCH_SLOTS[number], modalKey: 'sashi' | 'mishi') => {
    const isActive = currentMin >= slot.startMin && currentMin < slot.endMin;
    const isDone = currentMin >= slot.endMin;
    const statusLabel = isActive ? '진행 중' : isDone ? '완료' : '예정';
    const cardBg = isActive ? 'rgba(242, 202, 80, 0.08)' : 'rgba(255, 255, 255, 0.03)';
    const cardBorder = isActive ? '1px solid rgba(242, 202, 80, 0.4)' : '1px solid rgba(255, 255, 255, 0.1)';
    const titleColor = isActive ? 'var(--primary)' : '#fff';
    const badgeStyle = isActive
      ? 'font-size: 0.65rem; color: #241a00; background: var(--primary); padding: 0.1rem 0.4rem; border-radius: 4px; font-weight: 800;'
      : isDone
        ? 'font-size: 0.65rem; color: #94a3b8; background: rgba(148, 163, 184, 0.15); padding: 0.1rem 0.4rem; border-radius: 4px; font-weight: 700;'
        : 'font-size: 0.65rem; color: var(--primary); background: rgba(242, 202, 80, 0.15); padding: 0.1rem 0.4rem; border-radius: 4px; font-weight: 700;';

    return `
      <div class="interactive-auspicious-item" data-auspicious-hour="${modalKey}" style="background: ${cardBg}; border: ${cardBorder}; border-radius: 10px; padding: 0.75rem 0.9rem; display: flex; justify-content: space-between; align-items: center; cursor: pointer; transition: all 0.2s ease;" title="클릭하여 상세 행동 가이드 보기">
        <div>
          <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
            <span style="font-weight: 800; font-size: 0.88rem; color: ${titleColor};">${slot.name} · ${slot.range}</span>
            <span style="font-size: 0.65rem; color: var(--primary); background: rgba(242, 202, 80, 0.12); padding: 0.1rem 0.4rem; border-radius: 4px; font-weight: 700;">${slot.tag}</span>
            <span style="${badgeStyle}">${statusLabel}</span>
          </div>
          <div style="font-size: 0.75rem; color: ${isActive ? 'var(--text-secondary)' : 'var(--text-muted)'}; margin-top: 0.2rem;">
            ${slot.desc}
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 0.2rem; color: var(--primary); font-size: 0.72rem; font-weight: 700; flex-shrink: 0; padding-left: 0.5rem;">
          <span>가이드</span>
          <span class="material-symbols-outlined" style="font-size: 15px;">chevron_right</span>
        </div>
      </div>
    `;
  };

  return `
  <div class="auspicious-hours-card" style="background: rgba(15, 20, 34, 0.9); border: 1px solid rgba(242, 202, 80, 0.25); border-radius: 14px; padding: 1.1rem; margin-bottom: 1.5rem; text-align: left;">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem;">
      <div style="display: flex; align-items: center; gap: 0.45rem;">
        <span class="material-symbols-outlined" style="font-size: 19px; color: var(--primary);">schedule</span>
        <h3 style="font-size: 1.02rem; font-weight: 800; color: #fff; margin: 0;">오늘의 황금 길시(吉時)</h3>
      </div>
      <span style="background: rgba(242, 202, 80, 0.12); color: var(--primary); font-size: 0.68rem; padding: 0.15rem 0.5rem; border-radius: 4px; font-weight: 700; border: 1px solid rgba(242, 202, 80, 0.2);">
        실시간 기운 추적
      </span>
    </div>

    <div style="display: flex; flex-direction: column; gap: 0.65rem;">
      ${renderSlot(pickedSlots[0], 'sashi')}
      ${renderSlot(pickedSlots[1], 'mishi')}
    </div>
  </div>
  `;
}

/**
 * 5. 천명원 4대 핵심 영역별 심층 분석 아코디언 카드 (재물, 직업·사업, 애정·인연, 건강·활력)
 * 천명원(Stitch) 실제 프로덕션 마크업 및 데이터 소스 100% 이식
 */
export interface CheonmyeongwonLifeAspectsOptions {
 yongshin?: string;
 dominantElement?: string;
 dayBranchLabel?: string;
 geokgukName?: string;
 peakMonthText?: string;
 dipMonthText?: string;
}

export function renderCheonmyeongwonLifeAspectsAccordion(opts?: CheonmyeongwonLifeAspectsOptions): string {
 const yong = opts?.yongshin || '금(金) / 수(水)';
 const dom = opts?.dominantElement || '토(土)';
 const dayBr = opts?.dayBranchLabel || '일지(배우자궁)';
 const geok = opts?.geokgukName || '정통 격국';
 const peakTxt = opts?.peakMonthText || '상승 승부월';
 const dipTxt = opts?.dipMonthText || '조정 방비월';
 const dirLabel = yong.includes('목')
   ? '동방(東) · 성장과 개척 기운'
   : yong.includes('화')
     ? '남방(南) · 표현과 명예 기운'
     : yong.includes('금')
       ? '서방(西) · 결단과 정리 기운'
       : yong.includes('수')
         ? '북방(北) · 지혜와 유동성 기운'
         : '중앙 · 안정과 문서 기운';

 return `
 <section class="life-aspects-section" style="margin-bottom: 2rem;">
 <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.85rem;">
 <div>
 <span style="font-size: 0.72rem; color: var(--primary); font-weight: 700; letter-spacing: 0.05em;">4-PILLAR DEEP ASPECTS</span>
 <h3 style="font-family: var(--font-serif); font-size: 1.22rem; font-weight: 700; color: #fff; margin: 0.15rem 0 0 0;">
 핵심 영역별 원국 × 세운 맞춤 진단
 </h3>
 </div>
 <span style="font-size: 0.75rem; color: var(--text-muted);">${geok} · 용신 ${yong}</span>
 </div>

 <div style="display: flex; flex-direction: column; gap: 0.75rem;">
 <!-- 1. 재물운 (Wealth) -->
 <div class="aspect-card" style="background: var(--surface-container); border: 1px solid rgba(242, 202, 80, 0.25); border-radius: 12px; padding: 1.15rem; box-shadow: var(--shadow-sm);">
 <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem;">
 <div style="display: flex; align-items: center; gap: 0.65rem;">
 <div style="width: 38px; height: 38px; border-radius: 8px; background: rgba(242, 202, 80, 0.15); display: flex; align-items: center; justify-content: center; color: var(--primary);">
 <span class="material-symbols-outlined" style="font-size: 22px;">savings</span>
 </div>
 <div>
 <div style="display: flex; align-items: center; gap: 0.35rem;">
 <span style="font-size: 1rem; font-weight: 700; color: #fff;">재물운 (財運)</span>
 </div>
 <div style="font-size: 0.75rem; color: var(--text-muted);">${yong} 기준 자산 축적 및 현금 흐름 통제</div>
 </div>
 </div>
 <span style="background: rgba(242, 202, 80, 0.15); color: var(--primary); font-size: 0.72rem; padding: 0.15rem 0.45rem; border-radius: 4px; font-weight: 700;">맞춤 처방</span>
 </div>
 <div style="background: rgba(0, 0, 0, 0.25); border-radius: 8px; padding: 0.85rem; font-size: 0.84rem; color: var(--text-secondary); line-height: 1.65; margin-bottom: 0.5rem;">
 ${peakTxt} 전후로 현금 회수와 수익 계약 흐름이 가장 탄력을 받으며, ${yong} 기운과 결합된 문서·실무 자산에서 안정적 증식이 따릅니다. 반면 ${dipTxt}에는 ${dom} 과열로 인한 충동 지출이나 금전 대여 요청을 엄격히 차단하십시오.
 </div>
 <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-muted); background: var(--surface-container-lowest); padding: 0.45rem 0.75rem; border-radius: 6px;">
 <span>수호 용신 방위</span>
 <span style="color: var(--primary); font-weight: 700;">${dirLabel}</span>
 </div>
 </div>

 <!-- 2. 직업·사업운 (Career) -->
 <div class="aspect-card" style="background: var(--surface-container); border: 1px solid rgba(242, 202, 80, 0.25); border-radius: 12px; padding: 1.15rem; box-shadow: var(--shadow-sm);">
 <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem;">
 <div style="display: flex; align-items: center; gap: 0.65rem;">
 <div style="width: 38px; height: 38px; border-radius: 8px; background: rgba(242, 202, 80, 0.15); display: flex; align-items: center; justify-content: center; color: var(--primary);">
 <span class="material-symbols-outlined" style="font-size: 22px;">domain</span>
 </div>
 <div>
 <div style="display: flex; align-items: center; gap: 0.35rem;">
 <span style="font-size: 1rem; font-weight: 700; color: #fff;">직업 · 사업운 (官運)</span>
 </div>
 <div style="font-size: 0.75rem; color: var(--text-muted);">${geok} 역량 발휘 및 권한·역할 명문화</div>
 </div>
 </div>
 <span style="background: rgba(80, 200, 120, 0.15); color: #50c878; font-size: 0.72rem; padding: 0.15rem 0.45rem; border-radius: 4px; font-weight: 700;">승부 구간</span>
 </div>
 <div style="background: rgba(0, 0, 0, 0.25); border-radius: 8px; padding: 0.85rem; font-size: 0.84rem; color: var(--text-secondary); line-height: 1.65; margin-bottom: 0.5rem;">
 ${geok} 고유의 강점을 내세워 업무 책임 범위(R&amp;R)와 보상 조건을 명확히 문서화할 때 평가와 단가가 동시에 올라갑니다. 이직·협상·신규 프로젝트 발표는 ${peakTxt} 흐름에 맞추어 배치하십시오.
 </div>
 <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-muted); background: var(--surface-container-lowest); padding: 0.45rem 0.75rem; border-radius: 6px;">
 <span>최적 추진 / 신중 방비 구간</span>
 <span style="color: var(--primary); font-weight: 700;">추진 ${peakTxt} · 방비 ${dipTxt}</span>
 </div>
 </div>

 <!-- 3. 애정·인연운 (Love) -->
 <div class="aspect-card" style="background: var(--surface-container); border: 1px solid rgba(255, 51, 133, 0.25); border-radius: 12px; padding: 1.15rem; box-shadow: var(--shadow-sm);">
 <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem;">
 <div style="display: flex; align-items: center; gap: 0.65rem;">
 <div style="width: 38px; height: 38px; border-radius: 8px; background: rgba(255, 51, 133, 0.15); display: flex; align-items: center; justify-content: center; color: var(--tertiary);">
 <span class="material-symbols-outlined" style="font-size: 22px;">favorite</span>
 </div>
 <div>
 <div style="display: flex; align-items: center; gap: 0.35rem;">
 <span style="font-size: 1rem; font-weight: 700; color: #fff;">애정 · 귀인운 (緣運)</span>
 </div>
 <div style="font-size: 0.75rem; color: var(--text-muted);">배우자궁 ${dayBr} 조율 및 ${yong} 귀인 결속</div>
 </div>
 </div>
 <span style="background: rgba(255, 51, 133, 0.15); color: var(--tertiary); font-size: 0.72rem; padding: 0.15rem 0.45rem; border-radius: 4px; font-weight: 700;">귀인 감응</span>
 </div>
 <div style="background: rgba(0, 0, 0, 0.25); border-radius: 8px; padding: 0.85rem; font-size: 0.84rem; color: var(--text-secondary); line-height: 1.65; margin-bottom: 0.5rem;">
 배우자궁 ${dayBr}의 특성상 말보다 약속 이행과 생활 리듬이 안정된 인연과 깊은 신뢰가 쌓입니다. 부족한 ${yong} 에너지를 채워주는 차분하고 원칙 있는 조력자를 가까이 두십시오.
 </div>
 <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-muted); background: var(--surface-container-lowest); padding: 0.45rem 0.75rem; border-radius: 6px;">
 <span>핵심 귀인 기운</span>
 <span style="color: var(--tertiary); font-weight: 700;">${yong} 보완 인연</span>
 </div>
 </div>
 </div>
 </section>
 `;
}

// ============================================================================
// 8. 천명원 5번 규격: 오행(五行) 에너지 분포도 (Segmented Multi-Bar + 5대 뱃지 + 진단 메시지 + 마보살 심층 명리 지표)
// ============================================================================
export interface CheonmyeongwonFiveElementsOptions {
 wood?: number;
 fire?: number;
 earth?: number;
 metal?: number;
 water?: number;
 woodPct?: number;
 firePct?: number;
 earthPct?: number;
 metalPct?: number;
 waterPct?: number;
 dominantElement?: string;
 deficientElement?: string;
 yongshin?: string;
 heeshin?: string;
 shingangStatus?: string;
 rsiScore?: number;
}

export function renderCheonmyeongwonFiveElementsMultiBar(options?: CheonmyeongwonFiveElementsOptions): string {
 const w = options?.wood ?? 1;
 const f = options?.fire ?? 1;
 const e = options?.earth ?? 4;
 const m = options?.metal ?? 1;
 const wa = options?.water ?? 1;
 const total = (w + f + e + m + wa) || 8;

 const wPct = options?.woodPct ?? Math.round((w / total) * 100);
 const fPct = options?.firePct ?? Math.round((f / total) * 100);
 const ePct = options?.earthPct ?? Math.round((e / total) * 100);
 const mPct = options?.metalPct ?? Math.round((m / total) * 100);
 const waPct = options?.waterPct ?? Math.max(0, 100 - (wPct + fPct + ePct + mPct));

 const dominant = options?.dominantElement || '토(土)';
 const deficient = options?.deficientElement || '수(水)';
 const yongshin = options?.yongshin || '금(金) / 수(水)';
 const heeshin = options?.heeshin || '수(水)';
 const shingangStatus = options?.shingangStatus || '신강(身强)';
 const rsiScore = options?.rsiScore ?? 86;

 const traitMap: Record<string, { strong: string; need: string }> = {
   '목': { strong: '성장과 추진력, 개척 의지가', need: '안정적인 기반과 마무리를' },
   '화': { strong: '열정과 표현력, 직관적 감각이', need: '차분한 호흡과 내실을' },
   '토': { strong: '포용력과 현실적 신뢰감이', need: '현실적 중심과 묵직한 지속력을' },
   '금': { strong: '결단력과 원칙, 정리 능력이', need: '명확한 기준과 결단력을' },
   '수': { strong: '유연한 소통과 깊은 지혜가', need: '유연한 소통과 감정적 환기를' },
 };
 const domKey = Object.keys(traitMap).find(k => dominant.includes(k)) || '토';
 const defKey = Object.keys(traitMap).find(k => deficient.includes(k)) || '수';
 const diagnosticDetail = `${traitMap[domKey].strong} 뛰어난 반면, ${traitMap[defKey].need} 채우는 것이 운세 상승의 핵심입니다.`;

 return `
 <!-- 천명원 5번 규격: 오행(五行) 에너지 분포도 -->
 <section class="cheonmyeongwon-ohaeng-card" style="background: var(--surface-container); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 16px; padding: 1.25rem 1.35rem; box-shadow: 0 8px 24px rgba(0,0,0,0.4); margin-bottom: 1.5rem;">
 <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.85rem;">
 <div style="display: flex; align-items: center; gap: 0.5rem;">
 <span class="material-symbols-outlined" style="font-size: 20px; color: var(--text-muted);">pie_chart</span>
 <h3 style="font-size: 1.05rem; font-weight: 700; color: #dfe2f1; margin: 0;">오행(五行) 에너지 분포도</h3>
 </div>
 <div style="display: flex; align-items: center; gap: 0.4rem;">
 <span style="font-size: 0.72rem; padding: 0.15rem 0.45rem; border-radius: 9999px; background: rgba(255, 255, 255, 0.05); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); font-weight: 500;">8개 글자 기준</span>
 <span style="font-size: 0.72rem; padding: 0.15rem 0.45rem; border-radius: 9999px; background: rgba(255, 255, 255, 0.05); color: var(--text-muted); border: 1px solid rgba(255, 255, 255, 0.08); font-weight: 500;">마보살 정밀 분석</span>
 </div>
 </div>

 <!-- Elemental Detail Badges Grid (오행 글자/라인 외 모든 구성 컬러 기본 컬러로 통일) -->
 <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.4rem; text-align: center; margin-bottom: 1rem;">
 <!-- Wood -->
 <div style="display: flex; flex-direction: column; align-items: center; padding: 0.55rem 0.2rem; border-radius: 10px; background: var(--surface-container-low); border: 1px solid rgba(255, 255, 255, 0.06);">
 <span style="font-family: var(--font-display); font-size: 0.72rem; color: #22c55e; font-weight: 700;">목(木)</span>
 <span style="font-size: 0.95rem; font-weight: 700; color: #fff; margin: 0.15rem 0 0.1rem;">${wPct}%</span>
 <span style="font-size: 0.68rem; color: var(--text-muted);">성장 · 온화</span>
 </div>
 <!-- Fire -->
 <div style="display: flex; flex-direction: column; align-items: center; padding: 0.55rem 0.2rem; border-radius: 10px; background: var(--surface-container-low); border: 1px solid rgba(255, 255, 255, 0.06);">
 <span style="font-family: var(--font-display); font-size: 0.72rem; color: #ef4444; font-weight: 700;">화(火)</span>
 <span style="font-size: 0.95rem; font-weight: 700; color: #fff; margin: 0.15rem 0 0.1rem;">${fPct}%</span>
 <span style="font-size: 0.68rem; color: var(--text-muted);">열정 · 표현</span>
 </div>
 <!-- Earth -->
 <div style="display: flex; flex-direction: column; align-items: center; padding: 0.55rem 0.2rem; border-radius: 10px; background: var(--surface-container-low); border: 1px solid rgba(255, 255, 255, 0.06);">
 <span style="font-family: var(--font-display); font-size: 0.72rem; color: #f59e0b; font-weight: 700;">토(土)</span>
 <span style="font-size: 0.95rem; font-weight: 700; color: #fff; margin: 0.15rem 0 0.1rem;">${ePct}%</span>
 <span style="font-size: 0.68rem; color: var(--text-muted);">포용 · 신용</span>
 </div>
 <!-- Metal -->
 <div style="display: flex; flex-direction: column; align-items: center; padding: 0.55rem 0.2rem; border-radius: 10px; background: var(--surface-container-low); border: 1px solid rgba(255, 255, 255, 0.06);">
 <span style="font-family: var(--font-display); font-size: 0.72rem; color: #94a3b8; font-weight: 700;">금(金)</span>
 <span style="font-size: 0.95rem; font-weight: 700; color: #fff; margin: 0.15rem 0 0.1rem;">${mPct}%</span>
 <span style="font-size: 0.68rem; color: var(--text-muted);">결단 · 의리</span>
 </div>
 <!-- Water -->
 <div style="display: flex; flex-direction: column; align-items: center; padding: 0.55rem 0.2rem; border-radius: 10px; background: var(--surface-container-low); border: 1px solid rgba(255, 255, 255, 0.06);">
 <span style="font-family: var(--font-display); font-size: 0.72rem; color: #3b82f6; font-weight: 700;">수(水)</span>
 <span style="font-size: 0.95rem; font-weight: 700; color: #fff; margin: 0.15rem 0 0.1rem;">${waPct}%</span>
 <span style="font-size: 0.68rem; color: var(--text-muted);">지혜 · 유연</span>
 </div>
 </div>

 <!-- Elemental Balance Diagnostic Message -->
 <div style="display: flex; align-items: flex-start; gap: 0.65rem; padding: 0.85rem 1rem; border-radius: 12px; background: var(--surface-container-high); border: 1px solid rgba(255,255,255,0.06); margin-bottom: 0.85rem;">
 <span class="material-symbols-outlined" style="font-size: 20px; color: var(--text-muted); margin-top: 2px; flex-shrink: 0;">balance</span>
 <div style="display: flex; flex-direction: column; gap: 0.25rem;">
 <div style="font-size: 0.85rem; color: #dfe2f1; font-weight: 600; line-height: 1.5;">
 <strong style="color: #ffffff;">${dominant}</strong> 기운이 가장 왕성하고, 
 <strong style="color: #ffffff;">${deficient}</strong> 기운이 다소 부족하여 균형이 필요한 사주입니다.
 </div>
 <div style="font-size: 0.75rem; color: var(--text-muted); line-height: 1.45;">
 ${diagnosticDetail}
 </div>
 </div>
 </div>

 <!-- Segmented Multi-Bar Visualizer (진단 문구 아래쪽 배치) -->
 <div style="width: 100%; height: 12px; border-radius: 9999px; overflow: hidden; display: flex; background: var(--surface-container-lowest); box-shadow: inset 0 2px 4px rgba(0,0,0,0.5); margin-bottom: 0.95rem;">
 <div style="height: 100%; width: ${wPct}%; background: #22c55e; transition: width 0.6s ease;" title="목(木) ${wPct}%"></div>
 <div style="height: 100%; width: ${fPct}%; background: #ef4444; transition: width 0.6s ease;" title="화(火) ${fPct}%"></div>
 <div style="height: 100%; width: ${ePct}%; background: #f59e0b; transition: width 0.6s ease;" title="토(土) ${ePct}%"></div>
 <div style="height: 100%; width: ${mPct}%; background: #94a3b8; transition: width 0.6s ease;" title="금(金) ${mPct}%"></div>
 <div style="height: 100%; width: ${waPct}%; background: #3b82f6; transition: width 0.6s ease;" title="수(水) ${waPct}%"></div>
 </div>

 <!-- 마보살 심층 명리 메트릭 (기본 컬러 구성) -->
 <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; background: var(--surface-container-lowest); border-radius: 10px; padding: 0.65rem 0.85rem; border: 1px solid rgba(255, 255, 255, 0.08);">
 <div style="display: flex; flex-direction: column; align-items: center; border-right: 1px solid rgba(255,255,255,0.06);">
 <span style="font-size: 0.68rem; color: var(--text-muted);">명리 신강약</span>
 <span style="font-size: 0.82rem; font-weight: 700; color: #dfe2f1; margin-top: 0.15rem;">${shingangStatus}</span>
 </div>
 <div style="display: flex; flex-direction: column; align-items: center; border-right: 1px solid rgba(255,255,255,0.06);">
 <span style="font-size: 0.68rem; color: var(--text-muted);">길신 용신(用神)</span>
 <span style="font-size: 0.82rem; font-weight: 700; color: #dfe2f1; margin-top: 0.15rem;">${yongshin}</span>
 </div>
 <div style="display: flex; flex-direction: column; align-items: center;">
 <span style="font-size: 0.68rem; color: var(--text-muted);">마보살 RSI 안정도</span>
 <span style="font-size: 0.82rem; font-weight: 700; color: #dfe2f1; margin-top: 0.15rem;">${rsiScore}점</span>
 </div>
 </div>
 </section>
 `;
}

// ============================================================================
// 9. 천명원 5번 규격: 일주(日柱) 본원 핵심 성향 카드 & 기운 보완 처방 (풍수 & 라이프)
// ============================================================================
export interface CheonmyeongwonDayMasterOptions {
 dayPillarTitle?: string;
 archetypeEn?: string;
 heroCopy?: string;
 keywords?: string[];
 descriptionP1?: string;
 descriptionP2?: string;
 /** 이 사주에 필요한 오행별 보완법 (용신·희신 순) */
 remedies?: Array<{ elementLabel: string; text: string }>;
 luckyDirection?: string;
}

export function renderCheonmyeongwonDayMasterArchetype(options?: CheonmyeongwonDayMasterOptions): string {
 const title = options?.dayPillarTitle || '기축(己丑) 비옥한 전답';
 const archetypeEn = options?.archetypeEn || 'Golden Earth Fertile Field';
 const heroCopy = options?.heroCopy || '"만물을 싹틔우고 품어내는 비옥하고 묵직한 대지의 어머니 같은 포용력"';
 const keywords = options?.keywords || ['#신중함', '#현실감각', '#지속력', '#포용력', '#신뢰의아이콘'];
 // 개인 풀이가 없으면 다른 일주의 문장을 보여 주지 않고 문단을 비운다
 const paragraphs = [options?.descriptionP1, options?.descriptionP2].filter((p): p is string => Boolean(p));
 const remedies = options?.remedies || [];
 const luckyDirection = options?.luckyDirection || '';

 return `
 <!-- 일주(日柱) 본원 핵심 성향 카드 -->
 <section class="cheonmyeongwon-daymaster-card" style="background: var(--surface-container); border: 1px solid rgba(242, 202, 80, 0.22); border-radius: 16px; padding: 1.25rem 1.35rem; box-shadow: 0 8px 24px rgba(0,0,0,0.4); margin-bottom: 1.5rem;">
 <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.85rem;">
 <div style="display: flex; align-items: center; gap: 0.5rem;">
 <span class="material-symbols-outlined" style="font-size: 20px; color: var(--primary);">psychology</span>
 <h3 style="font-size: 1.05rem; font-weight: 700; color: #dfe2f1; margin: 0;">일주(日柱) 본원 핵심 성향</h3>
 </div>
 <span style="font-family: var(--font-display); font-size: 0.72rem; padding: 0.2rem 0.55rem; border-radius: 9999px; background: var(--surface-container-highest); color: var(--primary); font-weight: 700;">본원(本源) 아키타입</span>
 </div>

 <!-- Personality Title & Archetype Hero -->
 <div style="background: var(--surface-container-low); border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; padding: 1.15rem 1.25rem; margin-bottom: 1rem; position: relative; overflow: hidden;">
 <div style="display: flex; align-items: baseline; gap: 0.5rem; flex-wrap: wrap;">
 <span style="font-family: var(--font-serif); font-size: 1.25rem; font-weight: 700; color: var(--primary);">${title}</span>
 <span style="font-family: var(--font-display); font-size: 0.7rem; color: var(--text-muted); letter-spacing: 0.08em; text-transform: uppercase;">${archetypeEn}</span>
 </div>
 <p style="font-size: 0.9rem; font-weight: 600; color: #dfe2f1; margin: 0.45rem 0 0.75rem 0; line-height: 1.5;">
 ${heroCopy}
 </p>
 <!-- Keywords Tags -->
 <div style="display: flex; flex-wrap: wrap; gap: 0.35rem;">
 ${keywords.map(kw => `<span style="padding: 0.2rem 0.6rem; border-radius: 9999px; background: var(--surface-container); border: 1px solid rgba(242, 202, 80, 0.25); color: var(--primary); font-size: 0.72rem; font-weight: 600;">${kw}</span>`).join('')}
 </div>
 </div>

 <!-- Deep Dive Analysis -->
 <div style="display: flex; flex-direction: column; gap: 0.65rem; color: var(--text-secondary); font-size: 0.85rem; line-height: 1.65; margin-bottom: 1rem;">
 ${paragraphs.map(p => `<p style="margin: 0;">${p}</p>`).join('')}
 </div>

 <!-- Prescriptive Remedy Card (보완 처방) -->
 <div style="background: var(--surface-container-high); border: 1px solid rgba(242, 202, 80, 0.2); border-radius: 12px; padding: 0.95rem 1.15rem;">
 <div style="display: flex; align-items: center; gap: 0.45rem; color: var(--primary); margin-bottom: 0.6rem;">
 <span class="material-symbols-outlined" style="font-size: 18px;">spa</span>
 <h4 style="font-size: 0.9rem; font-weight: 700; color: var(--primary); margin: 0;">기운 보완 처방 (풍수 & 라이프)</h4>
 </div>
 <ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.45rem; font-size: 0.8rem; color: #dfe2f1;">
 ${[
   ...remedies.map(r => ({ label: `${r.elementLabel} 기운 보완:`, text: r.text })),
   ...(luckyDirection ? [{ label: '행운의 방위:', text: luckyDirection }] : []),
 ].map(item => `<li style="display: flex; align-items: center; gap: 0.5rem;">
 <span style="width: 6px; height: 6px; border-radius: 50%; background: var(--primary); flex-shrink: 0;"></span>
 <span><strong style="color: var(--primary);">${item.label}</strong> ${item.text}</span>
 </li>`).join('')}
 </ul>
 </div>
 </section>
 `;
}

// ============================================================================
// 10. 천명원 10번 규격: 메인 홈 일진 대시보드 (Celestial Reading + 천기지수 서클 게이지 + LUCKY CODEX + 4대 비전)
// ============================================================================
export interface CheonmyeongwonDailyDashboardOptions {
 calcResult?: any;
 sajuCore?: any;
 signal?: any;
 relationship?: any;
 userName?: string;
 gender?: 'male' | 'female';
 lunarDate?: string;
 ganjiDate?: string;
 score?: number;
 gradeBadge?: string;
 summaryTitle?: string;
 summaryDesc?: string;
 moneyScore?: number;
 loveScore?: number;
 vitalityScore?: number;
 targetElement?: string;
 yongshin?: string;
 luckyColor?: string;
 luckyDirection?: string;
 luckyNumber?: string;
 wiseQuote?: string;
}

/**
 * 오늘 실제 접속 날짜의 음력 및 60갑자 일진 실시간 산출
 */
export function getTodayCalendarContext(): { lunarDateStr: string; ganjiDateStr: string; todayPillarName: string } {
 const p = DailyFortuneEngine.getDailyPillar();
 return {
 lunarDateStr: p.lunarDateStr,
 ganjiDateStr: `${p.ganjiDateStr} (오늘의 일진)`,
 todayPillarName: p.pillarName,
 };
}

export function renderCheonmyeongwonDailyDashboard(options?: CheonmyeongwonDailyDashboardOptions): string {
 const sajuCore = options?.sajuCore || options?.calcResult?.saju_core;
 const signal = options?.signal || options?.calcResult?.signal;
 const relationship = options?.relationship || options?.calcResult?.relationships;
 const userName = options?.userName || '의뢰인';

 // 마보살 DailyFortuneEngine을 통한 실시간 천기지수 & 3대 세부 지수 정밀 산출
 const dynamicScores = DailyFortuneEngine.calculate({
 sajuCore,
 signal,
 relationship,
 userName,
 gender: options?.gender,
 });

 const now = new Date();
 const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
 const solarDateStr = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 (${dayNames[now.getDay()]})`;
 const rawLunar = options?.lunarDate || dynamicScores.lunarDateStr;
 const lunarDate = rawLunar.includes('음력') ? rawLunar : `음력 ${rawLunar}`;
 const combinedDateBadge = `양력 ${solarDateStr} · ${lunarDate}`;
 const ganjiDate = options?.ganjiDate || `${dynamicScores.ganjiDateStr} (오늘의 일진)`;
 const score = options?.score ?? dynamicScores.celestialScore;
 const gradeBadge = options?.gradeBadge || dynamicScores.gradeBadge;
 const summaryTitle = options?.summaryTitle || dynamicScores.summaryTitle;
 const summaryDesc = options?.summaryDesc || dynamicScores.summaryDesc;
 const moneyScore = options?.moneyScore ?? dynamicScores.moneyScore;
 const moneyDesc = dynamicScores.moneyDesc;
 const loveScore = options?.loveScore ?? dynamicScores.loveScore;
 const loveDesc = dynamicScores.loveDesc;
 const vitalityScore = options?.vitalityScore ?? dynamicScores.vitalityScore;
 const vitalityDesc = dynamicScores.vitalityDesc;
 const isPersonalized = dynamicScores.isPersonalized;

 // 원형 게이지 둘레 계산 (둘레: 263.89)
 const strokeOffset = Math.max(0, Math.min(263.89, 263.89 * (1 - score / 100)));

 // 정통 명리학 오행·하도낙서 기반 실시간 행운 코드 산출
 const stemObj = sajuCore?.pillars?.day?.stem || sajuCore?.four_pillars?.day?.stem;
 let detectedTargetEl: string = '토';
 if (typeof stemObj === 'object' && stemObj?.element) {
   detectedTargetEl = stemObj.element;
 } else if (sajuCore?.day_element) {
   detectedTargetEl = sajuCore.day_element;
 } else if ((sajuCore as any)?.fact?.day_element) {
   detectedTargetEl = (sajuCore as any).fact.day_element;
 } else if (typeof stemObj === 'string' || typeof (sajuCore as any)?.day_stem === 'string') {
   const sChar = typeof stemObj === 'string' ? stemObj : (sajuCore as any).day_stem;
   const stemMap: Record<string, string> = {
     '갑': '목', '을': '목', '병': '화', '정': '화', '무': '토', '기': '토', '경': '금', '신': '금', '임': '수', '계': '수',
     '甲': '목', '乙': '목', '丙': '화', '丁': '화', '戊': '토', '己': '토', '庚': '금', '辛': '금', '壬': '수', '癸': '수'
   };
   detectedTargetEl = stemMap[sChar] || '토';
 }
 const dailySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
 const codex = calculateLuckyCodex(options?.yongshin || options?.targetElement || detectedTargetEl, { seedIndex: dailySeed });
 const luckyColor = options?.luckyColor || codex.luckyColor.name;
 const luckyColorHex = codex.luckyColor.hex;
 const luckyDirection = options?.luckyDirection || codex.luckyDirection.name;
 const luckyNumber = options?.luckyNumber || codex.luckyNumbers;
 const wiseQuote = options?.wiseQuote || codex.wiseQuote;



 return `
 <!-- 천명원 10번 규격: Celestial Reading 메인 홈 일진 대시보드 -->
 <div class="cheonmyeongwon-daily-dashboard" style="margin-bottom: 2rem;">

 <!-- [1. 최상단 배치] 오늘의 행운 처방 (LUCKY CODEX 제거하고 날짜 배치) -->
 <div style="border-radius: 14px; background: var(--surface-container-low); padding: 1rem 1.15rem; box-shadow: 0 4px 16px rgba(0,0,0,0.3); border: 1px solid rgba(242, 202, 80, 0.25); margin-bottom: 1.25rem;">
    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
      <div style="display: flex; align-items: center; gap: 0.45rem;">
        <span class="material-symbols-outlined" style="font-size: 19px; color: var(--primary);">verified</span>
        <h3 style="font-size: 1rem; font-weight: 800; color: #dfe2f1; margin: 0;">오늘의 행운 처방</h3>
      </div>
      <div style="display: flex; align-items: center; gap: 0.4rem;">
        <span style="font-size: 0.75rem; color: var(--primary); background: rgba(242, 202, 80, 0.1); border: 1px solid rgba(242, 202, 80, 0.25); padding: 0.2rem 0.65rem; border-radius: 9999px; font-weight: 600;">${combinedDateBadge}</span>
      </div>
    </div>
    
    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; margin-bottom: 0.75rem;">
      <!-- 행운의 색 -->
      <div class="interactive-prescription-card" data-prescription-card="color" data-val="${luckyColor}" data-hex="${luckyColorHex}" style="display: flex; flex-direction: column; padding: 0.6rem; border-radius: 8px; background: var(--surface-container); border: 1px solid rgba(255,255,255,0.06); cursor: pointer; transition: all 0.2s ease; position: relative;" title="클릭하여 행운의 색 코디 &amp; 풍수 비책 보기">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.68rem; color: var(--text-muted);">행운의 색</span>
          <span class="material-symbols-outlined" style="font-size: 13px; color: var(--primary); opacity: 0.7;">touch_app</span>
        </div>
        <div style="display: flex; align-items: center; gap: 0.35rem; margin-top: 0.25rem;">
          <span style="width: 10px; height: 10px; border-radius: 50%; background: ${luckyColorHex}; box-shadow: 0 0 6px ${luckyColorHex}; display: inline-block;"></span>
          <span style="font-size: 0.78rem; font-weight: 700; color: #dfe2f1;">${luckyColor}</span>
        </div>
      </div>
      
      <!-- 행운의 방위 -->
      <div class="interactive-prescription-card" data-prescription-card="direction" data-val="${luckyDirection}" style="display: flex; flex-direction: column; padding: 0.6rem; border-radius: 8px; background: var(--surface-container); border: 1px solid rgba(255,255,255,0.06); cursor: pointer; transition: all 0.2s ease; position: relative;" title="클릭하여 행운의 방위 개운법 보기">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.68rem; color: var(--text-muted);">행운의 방위</span>
          <span class="material-symbols-outlined" style="font-size: 13px; color: var(--primary); opacity: 0.7;">touch_app</span>
        </div>
        <div style="display: flex; align-items: center; gap: 0.35rem; margin-top: 0.25rem;">
          <span class="material-symbols-outlined" style="font-size: 13px; color: var(--primary);">explore</span>
          <span style="font-size: 0.78rem; font-weight: 700; color: #dfe2f1;">${luckyDirection}</span>
        </div>
      </div>
      
      <!-- 행운의 수 -->
      <div class="interactive-prescription-card" data-prescription-card="number" data-val="${luckyNumber}" style="display: flex; flex-direction: column; padding: 0.6rem; border-radius: 8px; background: var(--surface-container); border: 1px solid rgba(255,255,255,0.06); cursor: pointer; transition: all 0.2s ease; position: relative;" title="클릭하여 행운의 수 활용 가이드 보기">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.68rem; color: var(--text-muted);">행운의 수</span>
          <span class="material-symbols-outlined" style="font-size: 13px; color: var(--primary); opacity: 0.7;">touch_app</span>
        </div>
        <div style="display: flex; align-items: center; gap: 0.35rem; margin-top: 0.25rem;">
          <span class="material-symbols-outlined" style="font-size: 13px; color: var(--primary);">pin</span>
          <span style="font-size: 0.78rem; font-weight: 700; color: #dfe2f1;">${luckyNumber}</span>
        </div>
      </div>
    </div>
    
    <!-- 지혜의 한 줄 (클릭 시 마인드셋 모달) -->
    <div class="interactive-prescription-card" data-prescription-card="quote" data-val="${wiseQuote}" style="display: flex; align-items: flex-start; justify-content: space-between; gap: 0.65rem; padding: 0.75rem 0.85rem; border-radius: 8px; background: rgba(38, 42, 53, 0.7); border: 1px solid rgba(255,255,255,0.06); color: #dfe2f1; cursor: pointer; transition: all 0.2s ease;" title="클릭하여 지혜의 한 줄 상세 해설 보기">
      <div style="display: flex; align-items: flex-start; gap: 0.5rem; flex: 1;">
        <span class="material-symbols-outlined" style="font-size: 18px; color: var(--primary); flex-shrink: 0; margin-top: 1px;">tips_and_updates</span>
        <p style="font-size: 0.78rem; line-height: 1.5; margin: 0; color: rgba(223,226,241,0.92);">
          <strong style="color: var(--primary);">지혜의 한 줄:</strong> ${wiseQuote}
        </p>
      </div>
      <div style="display: flex; align-items: center; gap: 0.15rem; color: var(--primary); font-size: 0.7rem; font-weight: 700; flex-shrink: 0;">
        <span>해설</span>
        <span class="material-symbols-outlined" style="font-size: 14px;">chevron_right</span>
      </div>
    </div>
  </div>

  <!-- [2. 중간 배치] 행운지수 게이지 카드 (클릭 시 심층 분석 모달 오픈 - 그라데이션 제거 단색 배경) -->
  <div class="interactive-fortune-score-card" data-open-score-modal="true" 
       data-score="${score}"
       data-grade="${gradeBadge}"
       data-title="${summaryTitle}"
       data-desc="${summaryDesc}"
       data-money-score="${moneyScore}"
       data-money-desc="${moneyDesc}"
       data-love-score="${loveScore}"
       data-love-desc="${loveDesc}"
       data-vitality-score="${vitalityScore}"
       data-vitality-desc="${vitalityDesc}"
       style="position: relative; overflow: hidden; border-radius: 16px; background: var(--surface-container); padding: 1.25rem; box-shadow: 0 4px 20px rgba(0,0,0,0.3); border: 1px solid rgba(255, 255, 255, 0.1); margin-bottom: 1.25rem; cursor: pointer; transition: all 0.2s ease;" title="클릭하여 오늘의 천기지수 심층 분석 보기">

    <div style="display: flex; align-items: center; justify-content: space-between; gap: 1.15rem; position: relative; z-index: 1;">
      <div style="display: flex; flex-direction: column; min-width: 0; flex: 1;">
        <div style="display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.35rem;">
          <div style="display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.15rem 0.5rem; border-radius: 6px; background: rgba(242, 202, 80, 0.15); color: var(--primary); font-size: 0.72rem; font-weight: 700; width: fit-content;">
            <span class="material-symbols-outlined" style="font-size: 13px;">auto_awesome</span>
            <span>${gradeBadge}</span>
          </div>
          <span style="font-size: 0.7rem; color: var(--primary); font-weight: 700; display: inline-flex; align-items: center; gap: 0.1rem;">
            상세 보기 <span class="material-symbols-outlined" style="font-size: 13px;">chevron_right</span>
          </span>
        </div>
        <p style="font-size: 0.98rem; font-weight: 700; color: #dfe2f1; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
          ${summaryTitle}
        </p>
        <p style="font-size: 0.78rem; color: var(--text-muted); margin: 0.25rem 0 0 0; line-height: 1.4;">
          ${summaryDesc}
        </p>
      </div>

      <!-- SVG Circle Gauge (우측 배치) -->
      <div style="position: relative; width: 88px; height: 88px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;">
        <svg viewBox="0 0 100 100" style="width: 100%; height: 100%; transform: rotate(-90deg);">
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--surface-container-highest)" stroke-width="7" />
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--primary)" stroke-width="7.5" stroke-linecap="round" stroke-dasharray="263.89" stroke-dashoffset="${strokeOffset.toFixed(1)}" style="transition: stroke-dashoffset 1s ease-out;" />
        </svg>
        <div style="position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
          <span style="font-family: var(--font-display); font-size: 1.35rem; font-weight: 800; color: var(--primary); line-height: 1;">${score}</span>
          <span style="font-family: var(--font-display); font-size: 0.62rem; color: var(--text-muted); letter-spacing: 0.05em; margin-top: 2px;">행운지수</span>
        </div>
      </div>
    </div>

    <!-- 3대 세부 메트릭 (금전 / 애정 / 활력) - 마보살 명리 엔진 동적 연동 -->
    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; margin-top: 1rem; padding-top: 0.85rem; border-top: 1px solid rgba(255,255,255,0.08); position: relative; z-index: 1;">
      <div class="interactive-metric-item" data-open-score-modal="true" style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 0.5rem; border-radius: 8px; background: rgba(38, 42, 53, 0.6); text-align: center; cursor: pointer; transition: all 0.2s ease;">
        <span style="font-size: 0.7rem; color: var(--text-muted); margin-bottom: 0.15rem;">금전운</span>
        <div style="display: flex; align-items: center; gap: 0.2rem; color: var(--primary);">
          <span class="material-symbols-outlined" style="font-size: 14px; font-variation-settings: 'FILL' 1;">payments</span>
          <span style="font-family: var(--font-display); font-size: 0.85rem; font-weight: 700;">${moneyScore}점</span>
        </div>
        <span style="font-size: 0.6rem; color: var(--text-muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;">${moneyDesc}</span>
      </div>
      <div class="interactive-metric-item" data-open-score-modal="true" style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 0.5rem; border-radius: 8px; background: rgba(38, 42, 53, 0.6); text-align: center; cursor: pointer; transition: all 0.2s ease;">
        <span style="font-size: 0.7rem; color: var(--text-muted); margin-bottom: 0.15rem;">애정운</span>
        <div style="display: flex; align-items: center; gap: 0.2rem; color: var(--tertiary);">
          <span class="material-symbols-outlined" style="font-size: 14px; font-variation-settings: 'FILL' 1;">favorite</span>
          <span style="font-family: var(--font-display); font-size: 0.85rem; font-weight: 700;">${loveScore}점</span>
        </div>
        <span style="font-size: 0.6rem; color: var(--text-muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;">${loveDesc}</span>
      </div>
      <div class="interactive-metric-item" data-open-score-modal="true" style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 0.5rem; border-radius: 8px; background: rgba(38, 42, 53, 0.6); text-align: center; cursor: pointer; transition: all 0.2s ease;">
        <span style="font-size: 0.7rem; color: var(--text-muted); margin-bottom: 0.15rem;">활력도</span>
        <div style="display: flex; align-items: center; gap: 0.2rem; color: #bec6dd;">
          <span class="material-symbols-outlined" style="font-size: 14px; font-variation-settings: 'FILL' 1;">bolt</span>
          <span style="font-family: var(--font-display); font-size: 0.85rem; font-weight: 700;">${vitalityScore}점</span>
        </div>
        <span style="font-size: 0.6rem; color: var(--text-muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;">${vitalityDesc}</span>
      </div>
    </div>
  </div>

  <!-- [3. 비전 바로가기 위쪽 배치] 오늘의 황금 길시(吉時) -->
  ${renderDailyAuspiciousHoursWidget({ targetElement: codex.targetElement, now })}

  </div>
  `;
}

// ============================================================================
// 11. 천명원 12번 & 3번 규격: 대길(大吉) 황금 결실 부적 카드 (Amulet Specimen)
// ============================================================================
export interface CheonmyeongwonTalismanOptions {
 userName?: string;
 talismanTitle?: string;
 charSymbol?: string;
 subTitle?: string;
 absorptionRate?: number;
 noblemanScore?: number;
}

export function renderCheonmyeongwonTalismanCard(options?: CheonmyeongwonTalismanOptions): string {
 const userName = options?.userName || '의뢰인';
 const title = options?.talismanTitle || '갑진일 황금 결실 부적';
 const charSymbol = options?.charSymbol || '結';
 const subTitle = options?.subTitle || '대운 황금 재고(財庫) 개방 • 만사형통';
 const rate = options?.absorptionRate ?? 96;
 const nobleman = options?.noblemanScore ?? 94;

 return `
 <!-- [천명원 12번 규격] 대길 황금 결실 수호 부적 카드 -->
 <section class="cheonmyeongwon-talisman-card" style="position: relative; overflow: hidden; border-radius: 20px; background: linear-gradient(180deg, #1c1f2a 0%, #0f131d 100%); border: 1.5px solid rgba(242, 202, 80, 0.4); padding: 1.5rem 1.25rem; box-shadow: 0 16px 40px rgba(0,0,0,0.6); margin-bottom: 2rem;">
 <!-- Corner Sparks Decoration -->
 <div style="position: absolute; top: 10px; left: 12px; color: rgba(242,202,80,0.6); font-size: 14px;"></div>
 <div style="position: absolute; top: 10px; right: 12px; color: rgba(242,202,80,0.6); font-size: 14px;"></div>
 <div style="position: absolute; bottom: 10px; left: 12px; color: rgba(242,202,80,0.6); font-size: 14px;"></div>
 <div style="position: absolute; bottom: 10px; right: 12px; color: rgba(242,202,80,0.6); font-size: 14px;"></div>

 <!-- Celestial Top Tag -->
 <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
 <span style="font-family: var(--font-display); font-size: 0.7rem; color: var(--primary); background: rgba(242,202,80,0.15); padding: 0.2rem 0.6rem; border-radius: 9999px; font-weight: 700; border: 1px solid rgba(242,202,80,0.3);">
 天命院 • 大吉 結實符
 </span>
 <span style="font-family: var(--font-display); font-size: 0.68rem; color: var(--text-muted); letter-spacing: 0.08em;">SACRED CARD</span>
 </div>

 <div style="text-align: center; margin: 0.75rem 0 1.25rem;">
 <h3 style="font-family: var(--font-serif); font-size: 1.35rem; font-weight: 800; color: var(--primary); margin: 0 0 0.25rem;">
 ${title}
 </h3>
 <p style="font-size: 0.78rem; color: var(--text-muted); margin: 0;">
 ${subTitle}
 </p>
 </div>

 <!-- Sacred Rotating Astrological Emblem (結) -->
 <div style="position: relative; width: 110px; height: 110px; margin: 0 auto 1.25rem; display: flex; align-items: center; justify-content: center;">
 <svg viewBox="0 0 120 120" style="position: absolute; inset: 0; width: 100%; height: 100%; animation: spin 30s linear infinite;">
 <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(242,202,80,0.25)" stroke-width="1.5" stroke-dasharray="3 3" />
 <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(242,202,80,0.5)" stroke-width="1" />
 <circle cx="60" cy="60" r="38" fill="none" stroke="rgba(255, 51, 133,0.3)" stroke-width="1.5" stroke-dasharray="6 4" />
 <circle cx="60" cy="6" r="3" fill="#f2ca50" />
 <circle cx="114" cy="60" r="2.5" fill="#ff3385" />
 <circle cx="6" cy="60" r="2.5" fill="#f2ca50" />
 <circle cx="60" cy="114" r="2" fill="#ffe088" />
 </svg>
 <div style="width: 68px; height: 68px; border-radius: 50%; background: rgba(38,42,53,0.92); box-shadow: 0 0 24px rgba(242,202,80,0.4); display: flex; flex-direction: column; align-items: center; justify-content: center; z-index: 1; border: 1px solid rgba(242,202,80,0.5);">
 <span style="font-family: var(--font-serif); font-size: 2rem; font-weight: 800; color: var(--primary); line-height: 1;">${charSymbol}</span>
 <span style="font-family: var(--font-display); font-size: 0.6rem; color: #ff3385; letter-spacing: 0.1em; font-weight: 700;">HARVEST</span>
 </div>
 </div>

 <!-- Master Ledger Bar -->
 <div style="background: rgba(15,19,29,0.7); border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; padding: 0.75rem 1rem; margin-bottom: 1rem;">
 <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
 <div style="display: flex; align-items: baseline; gap: 0.4rem;">
 <span style="font-size: 0.75rem; color: var(--text-muted);">명주(命主)</span>
 <span style="font-size: 0.95rem; font-weight: 700; color: #dfe2f1;">${userName} 님</span>
 </div>
 <span style="font-size: 0.72rem; color: #ff3385; background: rgba(255, 51, 133,0.12); padding: 0.15rem 0.5rem; border-radius: 6px; font-weight: 600;">
 천기 감응 완료
 </span>
 </div>
 <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 0.5rem;">
 <div style="display: flex; flex-direction: column; gap: 0.2rem;">
 <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-muted);">
 <span>호운(好運) 흡수율</span>
 <span style="color: var(--primary); font-weight: 700;">${rate}%</span>
 </div>
 <div style="width: 100%; height: 5px; border-radius: 9999px; background: rgba(255,255,255,0.08); overflow: hidden;">
 <div style="width: ${rate}%; height: 100%; background: linear-gradient(90deg, #d4af37, #f2ca50); border-radius: 9999px;"></div>
 </div>
 </div>
 <div style="display: flex; flex-direction: column; gap: 0.2rem;">
 <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-muted);">
 <span>귀인(貴人) 감응도</span>
 <span style="color: #ff3385; font-weight: 700;">${nobleman}%</span>
 </div>
 <div style="width: 100%; height: 5px; border-radius: 9999px; background: rgba(255,255,255,0.08); overflow: hidden;">
 <div style="width: ${nobleman}%; height: 100%; background: linear-gradient(90deg, #2dc3e1, #ff3385); border-radius: 9999px;"></div>
 </div>
 </div>
 </div>
 </div>

 <!-- Dual Action Buttons -->
 <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
 <button type="button" id="btn-save-talisman" class="btn-cta-secondary" style="padding: 0.65rem; border-radius: 10px; background: rgba(38,42,53,0.9); border: 1px solid rgba(255,255,255,0.12); color: #dfe2f1; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.3rem;">
 <span class="material-symbols-outlined" style="font-size: 16px;">download</span>
 수호 카드 저장
 </button>
 <button type="button" id="btn-open-share-modal" class="btn-cta-primary" style="padding: 0.65rem; border-radius: 10px; background: var(--primary); color: #241a00; font-size: 0.8rem; font-weight: 700; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.3rem; box-shadow: 0 4px 14px rgba(242,202,80,0.3);">
 <span class="material-symbols-outlined" style="font-size: 16px;">share</span>
 길운 나누기 (+100엽)
 </button>
 </div>
 </section>
 `;
}

// ============================================================================
// 12. 천명원 3번 규격: 길운 카드 나누기 바텀시트 공유 모달
// ============================================================================
export function renderCheonmyeongwonShareModal(): string {
 return `
 <div id="cheonmyeongwon-share-modal" style="display: none; position: fixed; inset: 0; z-index: 1000; background: rgba(10,14,24,0.85); backdrop-filter: blur(12px); align-items: flex-end; justify-content: center;">
 <div style="width: 100%; max-width: 480px; background: var(--surface-container-low); border-top-left-radius: 24px; border-top-right-radius: 24px; border-top: 1px solid rgba(242,202,80,0.3); padding: 1.25rem 1.25rem 2.5rem; box-shadow: 0 -12px 40px rgba(0,0,0,0.8); animation: slideUp 0.3s ease-out;">
 <!-- Drag Handle -->
 <div style="width: 44px; height: 4px; border-radius: 9999px; background: rgba(255,255,255,0.2); margin: 0 auto 1rem;"></div>

 <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.85rem;">
 <div style="display: flex; align-items: center; gap: 0.35rem; color: var(--primary); font-size: 0.72rem; font-weight: 700;">
 <span class="material-symbols-outlined" style="font-size: 16px;">stars</span>
 <span>天命院 • 大吉 結實符 공유</span>
 </div>
 <button type="button" id="btn-close-share-modal" style="background: none; border: none; color: var(--text-muted); cursor: pointer; display: flex; align-items: center;">
 <span class="material-symbols-outlined" style="font-size: 20px;">close</span>
 </button>
 </div>

 <h3 style="font-family: var(--font-serif); font-size: 1.25rem; font-weight: 700; color: #dfe2f1; margin: 0 0 0.35rem; text-align: center;">
 수호 카드의 길운(吉運)을 나누어보세요
 </h3>
 <p style="font-size: 0.8rem; color: var(--text-muted); text-align: center; margin: 0 0 1.25rem;">
 지인에게 수호 카드를 공유하면 <strong>+100 엽전</strong>이 즉시 적립됩니다.
 </p>

 <!-- Social Share Channels -->
 <div style="display: flex; flex-direction: column; gap: 0.65rem; margin-bottom: 1rem;">
 <!-- KakaoTalk -->
 <button type="button" class="btn-share-channel" data-channel="kakao" style="width: 100%; padding: 0.85rem 1rem; border-radius: 14px; background: #fee500; color: #191919; border: none; font-size: 0.92rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 4px 12px rgba(0,0,0,0.2);">
 <div style="display: flex; align-items: center; gap: 0.65rem;">
 <span class="material-symbols-outlined" style="font-size: 22px;">chat_bubble</span>
 <span>카카오톡으로 수호 카드 보내기</span>
 </div>
 <span style="font-size: 0.75rem; background: rgba(0,0,0,0.1); padding: 0.2rem 0.5rem; border-radius: 6px;">+100엽</span>
 </button>

 <!-- Instagram Story -->
 <button type="button" class="btn-share-channel" data-channel="instagram" style="width: 100%; padding: 0.85rem 1rem; border-radius: 14px; background: linear-gradient(90deg, #833ab4, #fd1d1d, #fcb045); color: #fff; border: none; font-size: 0.92rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 4px 12px rgba(0,0,0,0.2);">
 <div style="display: flex; align-items: center; gap: 0.65rem;">
 <span class="material-symbols-outlined" style="font-size: 22px;">auto_stories</span>
 <span>인스타그램 스토리 공유</span>
 </div>
 <span style="font-size: 0.75rem; background: rgba(255,255,255,0.2); padding: 0.2rem 0.5rem; border-radius: 6px;">+100엽</span>
 </button>
 </div>

 <!-- Copy Link & Image -->
 <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
 <button type="button" class="btn-share-channel" data-channel="copy-link" style="padding: 0.75rem; border-radius: 12px; background: var(--surface-container); border: 1px solid rgba(255,255,255,0.08); color: #dfe2f1; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.35rem;">
 <span class="material-symbols-outlined" style="font-size: 16px;">link</span>
 링크 복사
 </button>
 <button type="button" class="btn-share-channel" data-channel="copy-image" style="padding: 0.75rem; border-radius: 12px; background: var(--surface-container); border: 1px solid rgba(255,255,255,0.08); color: #dfe2f1; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.35rem;">
 <span class="material-symbols-outlined" style="font-size: 16px;">photo_library</span>
 이미지 복사
 </button>
 </div>
 </div>
 </div>
 `;
}

// ============================================================================
// 13. 천명원 6번 & 4번 규격: 리포트 디지털 금고 & 백업 아카이브 (Archive Vault)
// ============================================================================
export interface CheonmyeongwonVaultOptions {
 userName?: string;
 totalRecordsCount?: number;
}

export function renderCheonmyeongwonArchiveVault(options?: CheonmyeongwonVaultOptions): string {
 const userName = options?.userName || '의뢰인';
 const count = options?.totalRecordsCount ?? 1;

 return `
 <!-- [천명원 6번 & 4번 규격] 리포트 디지털 금고(보관함) & 백업 시스템 -->
 <section class="cheonmyeongwon-archive-vault" style="background: var(--surface-container); border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 1.25rem 1.35rem; margin-bottom: 2rem; box-shadow: 0 8px 24px rgba(0,0,0,0.4);">
 <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
 <div style="display: flex; align-items: center; gap: 0.45rem;">
 <span class="material-symbols-outlined" style="font-size: 20px; color: var(--primary);">lock</span>
        <h3 style="font-size: 1.05rem; font-weight: 700; color: #dfe2f1; margin: 0;">사주 분석 리포트 보관함</h3>
      </div>
      <span style="font-family: var(--font-display); font-size: 0.68rem; color: #34d399; background: rgba(52, 211, 153, 0.12); padding: 0.15rem 0.5rem; border-radius: 9999px; font-weight: 700;">
        안전 보관
      </span>
    </div>

 <div style="background: var(--surface-container-low); border-radius: 12px; padding: 0.85rem 1rem; margin-bottom: 1rem; border: 1px solid rgba(255,255,255,0.05); display: flex; align-items: center; justify-content: space-between;">
 <div>
 <div style="font-size: 0.9rem; font-weight: 700; color: #dfe2f1;">
 ${userName} 님의 평생 사주 분석 리포트
 </div>
 <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.2rem;">
 전체 사주 분석 결과 • 소장용 TXT 파일 저장 지원
 </div>
 </div>
 <span style="font-family: var(--font-display); font-size: 0.72rem; color: #34d399; font-weight: 700;">
 보관 중 (${count}건)
 </span>
 </div>

 <!-- Backup Actions -->
 <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
 <button type="button" class="btn-download-txt" style="padding: 0.65rem; border-radius: 10px; background: rgba(242,202,80,0.12); border: 1px solid rgba(242,202,80,0.35); color: var(--primary); font-size: 0.78rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.3rem;">
 <span class="material-symbols-outlined" style="font-size: 15px;">description</span>
 소장용 TXT 다운로드
 </button>
 <button type="button" id="btn-vault-backup-zip" style="padding: 0.65rem; border-radius: 10px; background: var(--surface-container-high); border: 1px solid rgba(255,255,255,0.1); color: #dfe2f1; font-size: 0.78rem; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.3rem;">
 <span class="material-symbols-outlined" style="font-size: 15px;">folder_zip</span>
 암호화 ZIP 일괄 백업
 </button>
 </div>
 </section>
 `;
}


