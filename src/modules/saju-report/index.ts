/**
 * 사주 감정서. 태어난 때를 받아 인쇄할 글(html)과 글자만 있는 글(text)을 만든다.
 * 계산은 모두 엔진이 하고 여기서는 차례대로 엮는다. 같은 사람, 같은 해면 결과가 늘 같다.
 * 풀이 글은 texts.ts, 감정서에만 쓰는 조견표는 tables.ts 에 있다.
 */

import { BRANCH_INFO, STEM_INFO } from '../../core/constants.js';
import { PURE_HIDDEN_STEMS, classifyGeokguk } from '../../core/myeongli-rule-spec.js';
import type { EarthlyBranch, FourPillars, HeavenlyStem } from '../../core/types.js';
import { MabosalSessionEngine } from '../phase13/mabosal-session.js';
import { calculateGongmang, getTwelveStage } from '../life-analysis/life-analysis-warehouse.js';
import { incomingRelations, natalRelations, stemGod, branchGod, NOBLE_BRANCHES, TEN_GODS } from '../saju-ledger/ledger.js';
import { seasonElements } from '../saju-core/season-table.js';
import { explainYongshinPlainly } from '../saju-core/yongshin-reason.js';
import { resolveYongshinFromPillars } from '../saju-core/yongshin-resolver.js';
import type { SajuStandard } from '../saju-core/saju-standard.js';
import { StrengthEngine } from '../saju-core/strength-engine.js';
import { RootingEmergenceEngine } from '../saju-core/rooting-emergence.js';
import { DaewoonEngine } from '../saju-core/daewoon-engine.js';
import { readLuck } from '../saju-core/luck-rule.js';
import { SinsalCoreEngine, SAMHAP_12SINSAL_MAP } from '../sinsal/sinsal-core-engine.js';
import { SINSAL_DEFINITIONS } from '../sinsal/sinsal-db.js';
import { readNatalSals } from '../year-signs/natal-treasures.js';
import { CORE_OVER, coreLine, readCore, readWall, readYearSigns, WALL_SAL_NAME, type PowerType, type YearSignsFact } from '../year-signs/index.js';
import { getSamjae, SAMJAE_PHASE_NAME } from '../year-signs/samjae.js';
import { AnnualMonthlyDailyEngine } from '../luck/annual-monthly-daily.js';
import { classifyLuckMonths, type MonthCause, type MonthKindResult } from '../luck/month-kind-engine.js';
import { getSolarPeriodLabel, getYearlyDayPicks, listYearDays } from '../daily-fortune/auspicious-day-engine.js';
import { readKoreanClock } from '../calendar/korea-timezone.js';
import { getIpchun, getSurroundingSolarTerms } from '../calendar/solar-term-engine.js';
import * as T from './tables.js';
import * as X from './texts.js';
import { compareBirthPlaceTime } from '../birth-place-time/index.js';
import { convertSolarToLunar } from '../phase17_25/lunar-calendar.js';
import { UNION_OF } from '../saju-ledger/relations.js';
import { TAEKIL_PURPOSES, TAEKIL_PURPOSE_LABEL, pickPurposeDays } from '../taekil/index.js';
import { createDecadeWriter } from './decade-reading.js';
import { readLove, readNature, readWealth, readWork, type LifeArea, type LifeDecade, type LifeFacts } from './life-areas.js';
import { reportCss } from './style.js';

export interface SajuReportInput {
  name: string;
  /** 양력 생일 (YYYY-MM-DD) */
  birthDate: string;
  /** 시계 시각 (HH:mm). 모르면 null */
  birthTime: string | null;
  gender: 'male' | 'female';
  /** 풀이할 해 */
  year: number;
  /** 태어난 곳. 모르면 비운다 */
  region?: string;
  /** 풀이 기준의 번호. 산 글은 산 날의 기준으로 만든다. 비우면 지금 기준 */
  standard?: SajuStandard;
  /** 차례에 적을 쪽 번호 (제목 → 쪽). 인쇄본을 만들 때만 쓴다 */
  pages?: Record<string, number>;
}

export interface SajuReport {
  /** 인쇄용 문서 한 벌 */
  html: string;
  /** 화면에 옮길 때 쓰는 본문 (표지, 차례, 글) */
  content: string;
  decadeCount: number;
  text: string;
  /** 차례의 제목 */
  contents: string[];
  /** 엔진이 찾았으나 감정서에 풀이가 없는 살. 비어 있어야 한다 */
  unknownSals: string[];
  summary: { pillars: string[]; strength: string; geokguk: string; yongshin: string };
}

const escapeName = (name: string): string => name.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** 인쇄용 글을 메모장에서 읽기 좋은 글로 바꾼다 */
function toPlainText(html: string): string {
  const line = '='.repeat(46);
  return html
    .replace(/<title>[\s\S]*?<\/title>|<style>[\s\S]*?<\/style>/g, '')
    .replace(/\s*\n\s*/g, '')
    .replace(/<section class="toc"><h2>차례<\/h2>/, `\n\n${line}\n차례\n${line}\n`)
    .replace(/<li><span>([^<]*)<\/span>([^<]*)<em>[^<]*<\/em><\/li>/g, '$1. $2\n')
    .replace(/<h2[^>]*><span>([^<]*)<\/span>([\s\S]*?)<\/h2>/g, `\n\n\n${line}\n$1. $2\n${line}\n`)
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/g, '\n\n[ $1 ]\n')
    .replace(/<h4>([\s\S]*?)<\/h4>/g, '\n- $1\n')
    .replace(/<caption>([\s\S]*?)<\/caption>/g, '\n< $1 >\n')
    .replace(/<dt>([\s\S]*?)<\/dt>/g, '$1: ')
    .replace(/(<p[^>]*>|<li>)<b>([^<]*[^<.])<\/b> ?(?=\S)/g, '$1$2: ')
    .replace(/<\/(span|em)>(?=<)/g, ' ')
    .replace(/<\/b>(?=[^\s<.,)·|])/g, '</b> ')
    .replace(/<small( class="in")?>/g, ' ')
    .replace(/<\/small>(?=<[sib])|(?<=\S)(?=<i class="v)/g, ' ')
    .replace(/<br>/g, ' ')
    .replace(/<\/t[hd]><t[hd][^>]*>/g, ' | ')
    .replace(/<li>/g, '- ')
    .replace(/<\/(p|tr|li|div|dd|table|section|h1)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
}

export function buildSajuReport(input: SajuReportInput): SajuReport {
  const { birthDate: SOLAR, birthTime: TIME, gender: GENDER, year: YEAR } = input;
  const NAME = escapeName(input.name);
  const [by, bm, bd] = SOLAR.split('-').map(Number);
  const known = Boolean(TIME);
  const [bh, bmin] = TIME ? TIME.split(':').map(Number) : [12, 0];
  const fact = new MabosalSessionEngine().createSession({ birthDate: SOLAR, ...(known ? { birthTime: TIME } : {}), gender: GENDER, region: input.region || '서울', depthMode: 'STANDARD', sajuStandard: input.standard } as never).data!.fact as unknown as { four_pillars: FourPillars };
  const P = { ...fact.four_pillars, hour: known ? fact.four_pillars.hour : null } as FourPillars;

  type Pos = 'year' | 'month' | 'day' | 'hour';
  type El = '목' | '화' | '토' | '금' | '수';
  const ELS: El[] = ['목', '화', '토', '금', '수'];
  interface Seat { k: Pos; stem: HeavenlyStem; branch: EarthlyBranch }
  const seats: Seat[] = (['year', 'month', 'day', 'hour'] as Pos[]).flatMap(k => P[k] ? [{ k, stem: P[k]!.stem as HeavenlyStem, branch: P[k]!.branch as EarthlyBranch }] : []);
  const at = (k: Pos): Seat | undefined => seats.find(s => s.k === k);
  const me = P.day.stem as HeavenlyStem;
  const elOf = (s: string): El => (STEM_INFO[s as HeavenlyStem]?.element) as El;
  const elOfB = (b: string): El => (BRANCH_INFO[b as EarthlyBranch]?.element) as El;
  const hanja = (c: string): string => T.SH[c] ?? '';
  const gz = (s: string, b: string): string => `${s}${b}(${T.SH[s]}${T.BH[b]})`;
  const jong = (w: string): boolean => { const c = w.replace(/\([^)]*\)$/, '').slice(-1).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 > 0; };
  const J = (w: string, pair: '은는' | '이가' | '을를' | '과와'): string => w + pair[jong(w) ? 0 : 1];
  const level = (n: number): 'zero' | 'some' | 'many' => n === 0 ? 'zero' : n < 3 ? 'some' : 'many';
  const uniq = <V,>(a: V[]): V[] => [...new Set(a)];

  /** 땅 글자의 음양은 십성과 같게 으뜸 지장간으로 읽는다 */
  const yangB = (b: string): boolean => STEM_INFO[PURE_HIDDEN_STEMS[b as EarthlyBranch].main as HeavenlyStem].yinYang === '양';
  // ── 계산 ─────────────────────────────────────────────
  const st = new StrengthEngine().calculate(P);
  const y = resolveYongshinFromPillars(P, input.standard);
  const strength = (st.totalStrengthScore >= 53 ? 'strong' : st.totalStrengthScore >= 47 ? 'balanced' : 'weak') as 'strong' | 'balanced' | 'weak';
  const geok = classifyGeokguk(me, P.month.branch as EarthlyBranch, seats.filter(s => s.k !== 'day').map(s => s.stem)).name;
  const geokText = X.GEOK[geok === '월겁격' ? '겁재격' : geok]!;
  const [voidA, voidB] = calculateGongmang(me, P.day.branch);
  const letters = seats.flatMap(s => [{ k: s.k, up: true, c: s.stem as string, el: elOf(s.stem), yang: STEM_INFO[s.stem].yinYang === '양', god: s.k === 'day' ? '' : stemGod(me, s.stem) as string }, { k: s.k, up: false, c: s.branch as string, el: elOfB(s.branch), yang: yangB(s.branch), god: branchGod(me, s.branch) as string }]);
  const elCount = Object.fromEntries(ELS.map(e => [e, letters.filter(l => l.el === e).length])) as Record<El, number>;
  const godCount = (g: string): number => letters.filter(l => l.god === g).length;
  const groupCount = (g: X.Group): number => letters.filter(l => l.god && X.GROUP_OF[l.god] === g).length;
  const hiddenOf = (b: string): string[] => { const x = PURE_HIDDEN_STEMS[b as EarthlyBranch]; return [x.initial, x.middle, x.main].filter(Boolean) as string[]; };
  const hiddenGroup = (g: X.Group): string[] => seats.flatMap(s => hiddenOf(s.branch).filter(h => X.GROUP_OF[stemGod(me, h as HeavenlyStem)] === g).map(h => `${s.branch} 속 ${h}`));
  const roots = new RootingEmergenceEngine();
  const rootScore = (s: Seat): number => roots.calculateRootingForStem(s.stem, s.k, P).rootingScore;
  const samhapGroup = (b: string): string => new SinsalCoreEngine().getSamhapGroup(b as EarthlyBranch);
  const sal12 = (base: string, b: string): string => SINSAL_DEFINITIONS[SAMHAP_12SINSAL_MAP[samhapGroup(base)]![b]!]!.name;
  const seatName = (k: string): string => ({ year: '태어난 해', month: '태어난 달', day: '태어난 날', hour: '태어난 시간' } as Record<string, string>)[k] ?? k;

  const annual = new AnnualMonthlyDailyEngine();
  const luckOf = (s: string, b: string) => readLuck(
    y, s as HeavenlyStem, b as EarthlyBranch, seats.map(x => [({ year: '년지', month: '월지', day: '일지', hour: '시지' } as const)[x.k], x.branch]),
  );
  const verdictOf = (s: string, b: string): 'good' | 'steady' | 'caution' => luckOf(s, b).outlook;
  const TRIPLE: Array<[string, string, El]> = [['신자진', '삼합', '수'], ['인오술', '삼합', '화'], ['사유축', '삼합', '금'], ['해묘미', '삼합', '목'], ['인묘진', '방합', '목'], ['사오미', '방합', '화'], ['신유술', '방합', '금'], ['해자축', '방합', '수']];
  /** 들어온 땅 글자가 타고난 두 글자와 세 글자 모임을 이루는가 */
  const completes = (b: string) => TRIPLE.filter(([set]) => set.includes(b) && !seats.some(s => s.branch === b) && [...set].filter(c => c !== b).every(c => seats.some(s => s.branch === c)));
  const relOf = (s: string, b: string) => incomingRelations(P, s as HeavenlyStem, b as EarthlyBranch);
  const relShort = (s: string, b: string): string => uniq([...completes(b).map(([set, kind]) => `${set} ${kind}`), ...relOf(s, b).filter(r => !completes(b).some(([, kind]) => r.kind.startsWith(kind))).map(r => `${X.SEAT[r.position]!.name.slice(0, 1)} ${r.kind.replace('(반합)', '')}`)]).join(' · ') || '—';
  const nameOfYear = (yr: number) => { const a = annual.getAnnualLuck(yr); return { s: a.stem as string, b: a.branch as string }; };
  const dw = new DaewoonEngine().calculateDaewoon({ birthYear: by, birthMonth: bm, birthDay: bd, birthHour: bh, birthMinute: bmin, gender: GENDER, yearStem: P.year.stem, monthStem: P.month.stem, monthBranch: P.month.branch, currentYear: YEAR });
  const decades = dw.pillars.filter(d => d.startAge < 95);
  const nowD = decades.find(d => YEAR >= d.startYear && YEAR < d.endYear);
  const comeGood = decades.find(d => d.startYear > YEAR && d.startAge < 80 && verdictOf(d.stem, d.branch) === 'good');
  const starMarks = (b: string): string[] => [NOBLE_BRANCHES[me].includes(b as EarthlyBranch) ? '천을귀인' : '', sal12(P.year.branch, b) === '역마살' ? '역마' : '', sal12(P.year.branch, b) === '화개살' ? '화개' : '', sal12(P.year.branch, b) === '년살' ? '도화' : '', [voidA, voidB].includes(b as EarthlyBranch) ? '공망' : ''].filter(Boolean);

  // 살과 귀인: 엔진이 찾은 것 + 검산한 조견표. 해에만 든 지살·장성·화개는 띠마다 하나씩 붙는 것이라 뺀다(기준서 1장)
  const SAL_NAME: Record<string, string> = { 귀문관살: '귀문관', 원진살: '원진', 현침살: '현침', 양인살: '양인', 백호살: '백호', 백호대살: '백호', 괴강살: '괴강', 홍염살: '홍염', 도화살: '도화' };
  const found = new Map<string, string[]>();
  const put = (n: string, ps: string[]): void => { if (ps.length) found.set(n, uniq([...(found.get(n) ?? []), ...ps])); };
  const unknownSal: string[] = [];
  for (const [id, where] of readNatalSals(P)) {
    const raw = SINSAL_DEFINITIONS[id]!.name;
    let n = raw === '년살' || id === 'dohwa_major' || id === 'nyeon_sal' ? '도화' : (SAL_NAME[raw] ?? raw.replace(/\(.*\)/, '').trim());
    if (id === 'gwi_mun') n = '귀문관'; if (id === 'won_jin') n = '원진'; if (id === 'hyeon_chim') n = '현침'; if (id === 'yang_in') n = '양인'; if (id === 'baek_ho') n = '백호'; if (id === 'goe_gang') n = '괴강'; if (id === 'hong_yeom') n = '홍염'; if (id === 'mang_sin') n = '망신살'; if (id === 'ban_an') n = '반안살'; if (id === 'yuk_hae') n = '육해살'; if (id === 'hwa_gae') n = '화개살'; if (id === 'yeok_ma') n = '역마살'; if (id === 'cheondeok_guiin') n = '천덕귀인'; if (id === 'woldeok_guiin') n = '월덕귀인'; if (id === 'cheoneul_guiin') n = '천을귀인'; if (id === 'munchang_guiin') n = '문창귀인';
    const spots = ['지살', '장성살', '화개살'].includes(n) ? where.filter(w => w !== 'year') : where;
    if (!X.SAL[n]) { unknownSal.push(`${id}/${raw}`); continue; }
    put(n, spots);
  }
  const inBranches = (set: string): string[] => seats.filter(s => set.includes(s.branch)).map(s => s.k);
  for (const [n, map] of T.STEM_STARS) put(n, inBranches(map[me]!));
  for (const [n, set] of T.DAY_SETS) put(n.startsWith('효신') ? '효신' : n, set.split(' ').includes(`${me}${P.day.branch}`) ? ['day'] : []);
  for (const [n, b] of T.yearGroupStars(P.year.branch)) put(n, inBranches(b).filter(k => k !== 'year'));
  for (const [n, bs] of T.monthStars(P.month.branch, P.day.branch)) put(n, inBranches(bs.join('')).filter(k => k !== 'month'));
  if (inBranches('축오인').length >= 2) put('탕화', inBranches('축오인'));
  const posOrder = ['year', 'month', 'day', 'hour'];
  const salList = [...found].map(([n, ps]) => ({ n, ps: [...ps].sort((a, b) => posOrder.indexOf(a) - posOrder.indexOf(b)), ...X.SAL[n]! }));

  // ── 그리기 ───────────────────────────────────────────
  const out: string[] = [];
  const toc: Array<{ no: string; title: string }> = [];
  const pages = input.pages ?? {};
  const add = (html: string): void => { out.push(html); };
  const p = (t: string): void => add(`<p>${t}</p>`);
  const sec = (no: string, title: string, lead = '', brk = true): void => { toc.push({ no, title }); add(`<h2 class="${brk ? 'brk' : ''}"><span>${no}</span>${title}</h2>${lead ? `<p class="lead">${lead}</p>` : ''}`); };
  const sub = (t: string): void => add(`<h3>${t}</h3>`);
  const table = (head: string[], rows: Array<Array<string | number>>, cls = ''): void => add(`<table class="${cls}"><thead><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i === 0 ? `<th>${c}</th>` : `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
  const basis = (rows: Array<[string, string]>): void => add(`<dl class="basis">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`);
  const tip = (t: string, label = '이렇게 쓰세요'): void => add(`<p class="tip"><b>${label}</b>${t}</p>`);
  const tag = (v: 'good' | 'steady' | 'caution'): string => `<i class="v ${v}">${X.VERDICT[v]!.label}</i>`;
  const chip = (c: string, el: El): string => `<b class="c-${el}">${c}</b>`;

  const godsIn = (g: X.Group): string => letters.filter(l => l.god && X.GROUP_OF[l.god] === g).map(l => `${l.c}(${l.god}, ${seatName(l.k)})`).join(' · ');
  const groupBasis = (g: X.Group): string => godsIn(g) || `드러난 글자 없음${hiddenGroup(g).length ? `, 숨은 글자 있음 (${hiddenGroup(g).join(', ')})` : ''}`;
  /** 앞으로 열 해 가운데 그 십성이 드는 해 */
  const whenGroup = (gs: X.Group[]): string => {
    const ys = Array.from({ length: 10 }, (_, i) => YEAR + i).flatMap(yr => { const { s, b } = nameOfYear(yr); const hit = [gs.includes(X.GROUP_OF[stemGod(me, s as HeavenlyStem)]!) ? '하늘' : '', gs.includes(X.GROUP_OF[branchGod(me, b as EarthlyBranch)]!) ? '땅' : ''].filter(Boolean); return hit.length === 2 ? [`<b>${yr}</b>`] : hit.length ? [`${yr}`] : []; });
    return ys.length ? ys.join(', ') : '없음';
  };
  const dGroup = (gs: X.Group[]): string => decades.filter(d => d.endYear > YEAR && d.startAge < 90 && [stemGod(me, d.stem), branchGod(me, d.branch)].some(g => gs.includes(X.GROUP_OF[g]!))).map(d => `${d.startAge}~${d.endAge}세`).join(', ') || '없음';

  const lunar = convertSolarToLunar(by, bm, bd);
  const lunarText = `${lunar.lunarYear}년 ${lunar.isLeapMonth ? '윤' : ''}${lunar.lunarMonth}월 ${lunar.lunarDay}일`;
  const S = X.STEM[me]!;
  const seat = at('day')!;
  const month = at('month')!;
  const hour = at('hour');
  const natal = natalRelations(P);
  const groupOfEl = (e: El): X.Group => X.GROUP_OF[stemGod(me, T.S.find(c => elOf(c) === e) as HeavenlyStem)]!;
  /** 막는 힘과 푸는 힘. 총운, 신년운과 같은 것을 쓴다 (기준서 3장 "핵심 하나") */
  const signFact = { ...fact, four_pillars: P } as unknown as YearSignsFact;
  const over = readYearSigns(signFact, YEAR).powers[0];
  const core = readCore(signFact, over);
  /** 벽과 뜻이 맞는 마. 무료 글, 총운, 신년운과 같은 것이다 (기준서 3장 "벽과 마") */
  const wall = readWall(signFact, over);
  const domGroup = ({ endure: '비겁', nurture: '식상', build: '재성', guard: '관성', learn: '인성' } as Record<PowerType, X.Group>)[over];
  const zeroEl = ELS.filter(e => elCount[e] === 0);
  const topEl = ELS.slice().sort((a, b) => elCount[b] - elCount[a] || (a === y.dominant ? -1 : b === y.dominant ? 1 : 0))[0]!;
  const yong = X.YONG[y.yongshin]!;
  const yongSeats = letters.filter(l => l.el === y.yongshin);
  const yongBranches = [...T.B].filter(b => elOfB(b) === y.yongshin);
  const strengthName = { strong: '신강', balanced: '중화', weak: '신약' }[strength];
  const strengthFull = st.classification === '중화신강' ? '신강 (중화에 가까운 신강)' : st.classification === '중화신약' ? '신약 (중화에 가까운 신약)' : st.classification;
  const Y = nameOfYear(YEAR);
  const yv = verdictOf(Y.s, Y.b);
  const ipchun = getIpchun(YEAR).kst;
  const NEXT = `${YEAR + 1}년 `;
  const EL = (e: string): string => `${({ 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' } as Record<string, string>)[e]}(${X.ELEMENT[e]!.hanja})`;

  // 1. 한눈에 보기
  sec('1', '한눈에 보기', '감정서 전체를 한 장으로 줄였습니다. 까닭은 뒤에서 하나씩 풀어 드립니다.');
  table(['항목', '결과', '뜻'], [
    ['일간 (나)', chip(`${me}${{ 목: '목', 화: '화', 토: '토', 금: '금', 수: '수' }[elOf(me)]}(${hanja(me)}${X.ELEMENT[elOf(me)]!.hanja})`, elOf(me)), S.image],
    ['일주', gz(me, seat.branch), `${branchGod(me, seat.branch)} 위에 앉은 ${me}. ${X.STAGE[getTwelveStage(me, seat.branch)]}`],
    ['강약', strengthFull, X.STRENGTH[strength]!.what.split('. ')[0]!.replace(/\.$/, '')],
    ['격국', geok, geokText.what.replace(/\.$/, '')],
    ['용신', chip(EL(y.yongshin), y.yongshin as El), `${yong.what}. ${yong.act}`],
    ['희신 · 기신', `${EL(y.heeshin)} · ${EL(y.gishin)}`, '용신을 돕는 기운 · 넘치지 않게 살필 기운'],
    ['지금 대운', nowD ? `${gz(nowD.stem, nowD.branch)} ${tag(verdictOf(nowD.stem, nowD.branch))}` : '—', nowD ? `${nowD.startAge}~${nowD.endAge}세 (${nowD.startYear}~${nowD.endYear}년)` : ''],
    [`${YEAR}년`, `${gz(Y.s, Y.b)} ${tag(yv)}`, X.VERDICT[yv]!.year.split('. ')[0]!.replace(/\.$/, '')],
  ], 'sum');
  sub('다섯 줄 요약');
  const lines = [
    `<b>타고난 바탕</b> ${X.SEASON_NAME[month.branch]}에 태어난 ${S.image}입니다. ${S.good.split(', ').slice(0, 2).join('과 ').replace('힘과', '힘,')}${jong(S.good.split(', ')[1]!) ? '이' : '가'} 돋보입니다.`,
    `<b>일</b> ${geokText.work}`,
    `<b>돈</b> ${groupCount('식상') ? '솜씨와 결과물이 돈을 부르는 사주입니다.' : '실력을 밖으로 알리는 만큼 돈이 들어오는 사주입니다.'}`,
    `<b>사람</b> ${X.LOVE.seat[branchGod(me, seat.branch)]!.split('. ')[0]!.replace(/\.?$/, '.')}`,
    `<b>때</b> ${comeGood ? `앞으로 ${comeGood.startAge}~${comeGood.endAge}세 ${gz(comeGood.stem, comeGood.branch)} 대운이 호운입니다. 그때 쓸 것을 지금부터 만들어 두세요.` : nowD ? `지금 ${nowD.startAge}~${nowD.endAge}세 대운은 ${X.VERDICT[verdictOf(nowD.stem, nowD.branch)]!.decade}` : ''}`,
  ];
  add(`<ul class="five">${lines.map(l => `<li>${l}</li>`).join('')}</ul>`);

  // 2. 원국
  sec('2', '사주 원국', '태어난 해·달·날·시간을 여덟 글자로 적은 표입니다. 전통 방식대로 오른쪽이 해, 왼쪽이 시간입니다.');
  const cols: Pos[] = ['hour', 'day', 'month', 'year'];
  const cell = (k: Pos, f: (s: Seat) => string): string => { const s = at(k); return `<td>${s ? f(s) : '모름'}</td>`; };
  const big = (c: string, h: string, el: El, yang: boolean): string => `<span class="big bg-${el}">${h}</span><small>${c} · ${yang ? '양' : '음'}${el}</small>`;
  const natRow = (n: string, f: (s: Seat) => string): string => `<tr><th>${n}</th>${cols.map(k => cell(k, f)).join('')}</tr>`;
  add(`<table class="natal"><thead><tr><th></th>${cols.map(k => `<th>${X.SEAT[k]!.name}<small>${seatName(k)}</small></th>`).join('')}</tr></thead><tbody>
  ${natRow('십성', s => s.k === 'day' ? '<b>일간 (나)</b>' : stemGod(me, s.stem))}
  ${natRow('천간', s => big(s.stem, T.SH[s.stem]!, elOf(s.stem), STEM_INFO[s.stem].yinYang === '양'))}
  ${natRow('지지', s => big(s.branch, T.BH[s.branch]!, elOfB(s.branch), yangB(s.branch)))}
  ${natRow('십성', s => branchGod(me, s.branch))}
  ${natRow('지장간', s => hiddenOf(s.branch).map(h => `${h}<small class="in">${stemGod(me, h as HeavenlyStem)}</small>`).join(' '))}
  ${natRow('십이운성', s => getTwelveStage(me, s.branch))}
  ${natRow('십이신살 (띠)', s => sal12(P.year.branch, s.branch))}
  ${natRow('십이신살 (날)', s => sal12(P.day.branch, s.branch))}
  ${natRow('공망', s => [voidA, voidB].includes(s.branch) ? '공망' : '—')}
  ${natRow('납음', s => T.napeum(s.stem, s.branch))}
  </tbody></table>`);
  const sur = getSurroundingSolarTerms(readKoreanClock(SOLAR, TIME ?? '12:00').utc);
  const term = (t: { termName: string; kst: { year: number; month: number; day: number; hour: number; minute: number } }): string => `${t.termName} ${t.kst.year}. ${t.kst.month}. ${t.kst.day}. ${String(t.kst.hour).padStart(2, '0')}:${String(t.kst.minute).padStart(2, '0')}`;
  const mi = T.S.indexOf(P.month.stem), mj = T.B.indexOf(P.month.branch);
  const place = compareBirthPlaceTime(SOLAR, TIME, input.region);
  const placeText = place && (() => {
    const mins = uniq(place.shiftMinutes.map(m => Math.abs(m)).sort((a, b) => a - b)), times = uniq([...place.localTime].sort());
    const late = place.shiftMinutes[0] < 0 && place.shiftMinutes[1] <= 0;
    const gap = `${place.region ? `${place.region}에서는` : '우리나라 어디서든'} 해의 시각이 시계보다 ${mins.join('~')}분 ${late ? '늦어' : '달라'} ${times.join('~')}쯤입니다.`;
    const was = `${place.clockBranch}(${T.BH[place.clockBranch]})시`;
    if (place.verdict === 'same') return `${gap} 이 시각으로 보아도 ${was} 그대로입니다`;
    if (place.verdict === 'changed') return `${gap} 이 시각을 쓰는 곳에서는 ${place.localBranches[0]}(${T.BH[place.localBranches[0]]})시로 봅니다. 이 감정서는 시계 시각인 ${was}로 풀었습니다`;
    return `${gap} 태어난 곳에 따라 ${place.localBranches.map(b => `${b}(${T.BH[b]})시`).join(' 또는 ')}로 갈립니다. 이 감정서는 시계 시각인 ${was}로 풀었습니다`;
  })();
  sub('태어난 때');
  table(['항목', '값'], [
    ['양력', `${by}년 ${bm}월 ${bd}일 ${'일월화수목금토'[new Date(Date.UTC(by, bm - 1, bd)).getUTCDay()]}요일 ${known ? TIME : '(시간 모름)'}`],
    ['음력', lunarText], ['띠', `${T.ANIMAL[P.year.branch]}띠 (입춘 기준)`],
    ['절기', `${term(sur.previousMajorTerm as never)} 뒤, ${term(sur.nextMajorTerm as never)} 앞`],
    ...(known && bh === 23 ? [['밤 11시대', '날은 태어난 날 그대로 두고, 시간의 하늘 글자만 다음 날을 따랐습니다 (야자시)'] as string[]] : []),
    ...(placeText ? [['태어난 곳의 해 시각', placeText]] : []),
    ['공망', `${voidA}(${T.BH[voidA]}) · ${voidB}(${T.BH[voidB]})${seats.some(s => [voidA, voidB].includes(s.branch)) ? '' : ' — 타고난 글자에는 없습니다'}`],
    ['태원', `${gz(T.S[(mi + 1) % 10]!, T.B[(mj + 3) % 12]!)} — 잉태된 달로 보는 기둥`],
  ], 'kv');

  // 3. 여덟 글자
  sec('3', '여덟 글자 풀이', '글자마다 앉은 자리가 있고, 자리마다 맡은 뜻이 있습니다. 한 자씩 풀면 이렇습니다.');
  for (const s of seats) {
    const info = X.SEAT[s.k]!; const g1 = s.k === 'day' ? '' : stemGod(me, s.stem), g2 = branchGod(me, s.branch); const stage = getTwelveStage(me, s.branch);
    add(`<div class="pillar"><div class="ph"><span class="mini bg-${elOf(s.stem)}">${T.SH[s.stem]}</span><span class="mini bg-${elOfB(s.branch)}">${T.BH[s.branch]}</span><b>${info.name} ${s.stem}${s.branch}</b><small>${info.domain} · ${info.age}</small></div>`);
    if (s.k === 'day') p(`<b>${s.stem}(${T.SH[s.stem]}) — 나</b> ${S.image}입니다. 여덟 글자는 모두 이 글자를 기준으로 읽습니다.`);
    else if (g1 === g2) p(`<b>${s.stem}(${T.SH[s.stem]}) · ${s.branch}(${T.BH[s.branch]}) — 위아래 모두 ${g1}</b> ${X.SEAT_GOD[s.k]![g1]} 위아래가 같은 기운이라 이 뜻이 두 배로 또렷합니다.`);
    else p(`<b>${s.stem}(${T.SH[s.stem]}) — ${g1}</b> ${X.SEAT_GOD[s.k]![g1]}`);
    if (s.k === 'day' || g1 !== g2) p(`<b>${s.branch}(${T.BH[s.branch]}) — ${g2}</b> ${X.SEAT_GOD[s.k]![g2]}`);
    p(`<b>${stage}</b> ${X.STAGE[stage]}이 이 자리에 있습니다.`);
    add('</div>');
  }

  // 4. 오행과 음양
  sec('4', '오행과 음양', '세상의 기운을 나무·불·흙·쇠·물 다섯으로 나누어, 무엇이 넉넉하고 무엇이 모자란지 봅니다.');
  add(`<div class="bars">${ELS.map(e => `<div><b class="c-${e}">${X.ELEMENT[e]!.hanja} ${e}</b><span class="track"><i class="bg-${e}" style="width:${(elCount[e] / letters.length) * 100 * 1.6}%"></i></span><em>${elCount[e]}개</em><small>${X.ELEMENT[e]!.what}</small></div>`).join('')}</div>`);
  const yangN = letters.filter(l => l.yang).length;
  p(`드러난 ${letters.length === 8 ? '여덟' : '여섯'} 글자로 세었습니다. 음양은 양 ${yangN}, 음 ${letters.length - yangN}로 ${Math.abs(yangN * 2 - letters.length) <= 2 ? '고른 편입니다. 나설 때와 물러설 때를 함께 압니다.' : yangN * 2 > letters.length ? '양이 많습니다. 밖으로 드러내고 먼저 움직이는 편입니다.' : '음이 많습니다. 안으로 살피고 차분히 준비하는 편입니다.'}`);
  p(`<b>가장 넉넉한 기운은 ${EL(topEl)}입니다.</b> ${X.ELEMENT[topEl]!.many}`);
  if (zeroEl.length) for (const e of zeroEl) { const hid = seats.flatMap(s => hiddenOf(s.branch).filter(h => elOf(h) === e).map(() => s.branch)); p(`<b>${J(EL(e), '은는')} 겉으로 드러나 있지 않습니다.</b> ${X.ELEMENT[e]!.none}${hid.length ? ` 다만 ${uniq(hid).join('·')} 속에 숨어 있어 아주 없는 것은 아닙니다. 운에서 이 기운이 올 때 살아납니다.` : ''} 생활에서는 ${J(X.ELEMENT[e]!.fill, '이가')} 이 기운을 채웁니다.`); }
  else p('다섯 기운이 모두 드러나 있습니다. 어느 형편에서든 쓸 것을 하나는 가지고 있는 사주입니다.');

  // 5. 십성
  sec('5', '십성', '나와 다른 글자의 사이를 열 가지 이름으로 나눈 것입니다. 사람과 일, 돈을 모두 이것으로 봅니다.', false);
  table(['십성', '개수', '어디에', '타고난 힘'], TEN_GODS.map(g => [g, godCount(g) || '—', letters.filter(l => l.god === g).map(l => `${X.SEAT[l.k]!.name} ${l.c}`).join(', ') || (hiddenGroup(X.GROUP_OF[g]!).length && seats.some(s => hiddenOf(s.branch).some(h => stemGod(me, h as HeavenlyStem) === g)) ? `<small>숨은 글자: ${uniq(seats.flatMap(s => hiddenOf(s.branch).filter(h => stemGod(me, h as HeavenlyStem) === g).map(h => `${s.branch} 속 ${h}`))).join(', ')}</small>` : '—'), godCount(g) ? X.GOD[g]!.good : '<small>—</small>']));
  for (const g of Object.keys(X.GROUP) as X.Group[]) { const n = groupCount(g); p(`<b>${X.GROUP[g].what} — ${n ? `${n}개` : '드러나지 않음'}</b> ${X.GROUP[g][level(n)]}`); }

  const helps = (b: string): string => ['비겁', '인성'].includes(X.GROUP_OF[branchGod(me, b as EarthlyBranch)]!) ? '나를 돕는 글자입니다' : '나를 돕는 글자는 아닙니다';
  // 6. 강약·격국·용신
  sec('6', '강약 · 격국 · 용신', '사주의 힘을 재고, 큰 틀을 정하고, 가장 필요한 기운을 찾는 자리입니다. 감정의 중심입니다.', false);
  sub(`강약 — ${strengthFull}`);
  table(['살피는 것', '결과', '까닭'], [
    ['득령 (태어난 달)', st.isDeukRyeong ? '얻음' : '얻지 못함', `${month.branch}(${T.BH[month.branch]})월은 ${EL(elOfB(month.branch))}의 달, 나에게 ${branchGod(me, month.branch)}입니다. ${helps(month.branch)}`],
    ['득지 (태어난 날의 땅)', st.isDeukJi ? '얻음' : '얻지 못함', `${J(`${seat.branch}`, '은는')} 나에게 ${branchGod(me, seat.branch)}입니다. ${helps(seat.branch)}`],
    ['득세 (나머지 글자)', st.isDeukSe ? '얻음' : '얻지 못함', `나를 돕는 비겁과 인성이 모두 ${groupCount('비겁') + groupCount('인성')}개입니다`],
  ]);
  p(`${X.STRENGTH[strength]!.what} ${X.STRENGTH[strength]!.use}`);
  sub(`격국 — ${geok}`);
  p(`태어난 달의 땅 글자 ${month.branch}(${T.BH[month.branch]})의 중심 기운이 나에게 ${branchGod(me, month.branch)}이어서 ${geok}으로 봅니다. ${geokText.what} ${geokText.work}`);
  sub(`용신 — ${EL(y.yongshin)}`);
  const season = seasonElements(me, P.month.branch as EarthlyBranch).includes(y.yongshin);
  p(explainYongshinPlainly(y, season));
  const yongUp = seats.filter(s => s.k !== 'day' && elOf(s.stem) === y.yongshin);
  const rooted = yongUp.some(s => rootScore(s) > 0);
  p(yongSeats.length === 0 ? `타고난 글자에는 ${J(EL(y.yongshin), '이가')} 드러나 있지 않습니다. 그래서 운에서 이 기운이 들어오는 때가 더 반갑습니다.`
    : yongUp.length && !rooted ? `${yongUp.map(s => `${seatName(s.k)}의 ${s.stem}(${T.SH[s.stem]})`).join('과 ')}으로 이미 하늘에 드러나 있습니다. 다만 땅에 뿌리가 없어 쉽게 약해집니다. 땅에서 ${yongBranches.map(b => `${b}(${T.BH[b]})`).join('·')}의 글자가 들어오는 때에 뿌리를 얻어 단단해집니다.`
    : `${yongSeats.map(l => `${seatName(l.k)}의 ${l.c}`).join(', ')}에 자리 잡고 있어, 필요할 때 꺼내 쓸 수 있습니다.`);
  table(['', '기운', '생활에서 쓰는 법'], [['용신 (가장 필요한 기운)', EL(y.yongshin), `${yong.act}`], ['희신 (돕는 기운)', EL(y.heeshin), X.YONG[y.heeshin]!.act], ['기신 (살필 기운)', EL(y.gishin), `${X.ELEMENT[y.gishin]!.what}. ${elCount[y.gishin] > 0 ? '넘치지 않게 합니다' : '타고난 글자에는 없으니, 운에서 들어올 때만 살핍니다'}`]]);

  // 7. 합충
  sec('7', '합 · 충 · 형 · 파 · 해', '글자들은 서로 돕기도 하고 부딪치기도 합니다. 타고난 글자 사이의 관계입니다.', false);
  if (natal.length) {
    table(['관계', '글자', '자리', '뜻'], natal.map(r => [r.kind, r.letters, r.positions.map(k => X.SEAT[k]!.name).join(' · '), X.REL[r.kind]!.what]));
    const seen = new Set<string>();
    for (const r of natal) { if (seen.has(r.kind)) continue; seen.add(r.kind); const same = natal.filter(q => q.kind === r.kind); p(`<b>${same.map(q => `${q.letters} ${r.kind}`).join(', ')}</b> ${same.map(q => q.positions.map(k => `${X.SEAT[k]!.name}(${X.SEAT[k]!.short})`).join('와 ')).join(', ')} 사이입니다. ${X.REL[r.kind]!.natal}`); }
  } else p('타고난 글자 사이에 두드러진 합이나 충이 없습니다. 안에서 부딪치는 일이 적어 바탕이 조용한 사주입니다. 변화는 주로 운에서 들어오는 글자를 따라 옵니다.');
  const pending = TRIPLE.filter(([set]) => { const have = [...set].filter(c => seats.some(s => s.branch === c)); return have.length === 2; });
  if (pending.length) { sub('한 글자가 모자란 모임'); table(['모임', '가진 글자', '들어오면 이루어지는 글자', '모이는 기운'], pending.map(([set, kind, el]) => [`${set} ${kind}`, [...set].filter(c => seats.some(s => s.branch === c)).join(' · '), (() => { const miss = [...set].find(c => !seats.some(s => s.branch === c))!; const next = Array.from({ length: 12 }, (_, i) => YEAR + i).find(yr => nameOfYear(yr).b === miss); return `${miss}(${T.BH[miss]}) — 다음은 ${next}년`; })(), EL(el)])); }

  // 8. 신살
  sec('8', '신살과 귀인', '별 이름으로 부르는 기운입니다. 이름이 무섭다고 나쁜 것이 아니고, 어디에 쓰느냐로 달라집니다. 타고난 것만 적었습니다.');
  const goods = salList.filter(s => s.kind === '귀인'), hards = salList.filter(s => s.kind === '살');
  const star = (l: typeof salList): void => add(`<div class="stars">${l.map(s => `<div><h4>${s.n}<small>${s.ps.map(seatName).join(' · ')}</small></h4><p>${s.text} ${s.use}</p></div>`).join('')}</div>`);
  if (goods.length) { sub(`귀인 ${goods.length}가지`); star(goods); }
  if (hards.length) { sub(`살 ${hards.length}가지`); star(hards); }

  // 네 장을 깊이 푸는 데 쓰는 값. 해와 달의 기운도 여기서 먼저 구한다
  const groupOf = (god: string): X.Group => X.GROUP_OF[god]!;
  const yg = groupOf(stemGod(me, Y.s as HeavenlyStem)), yb = groupOf(branchGod(me, Y.b as EarthlyBranch));
  const sched = annual.getYearMonthlyLuckSchedule(YEAR, `${YEAR}-01-01`);
  const kinds = classifyLuckMonths({ pillars: P, ...y, year: YEAR });
  const monthLabel = (i: number): string => getSolarPeriodLabel(YEAR, i + 1).replace('양력 ', '').replace(NEXT, '이듬해 ').replaceAll(NEXT, '');
  const pickMonths = (fits: (m: { stem: string; branch: string }) => boolean): string[] => sched
    .map((m, i) => ({ i, kind: kinds.months.find(x => x.branch === m.branch)!.kind, fits: fits(m) }))
    .filter(m => m.fits && m.kind !== 'magi')
    .sort((a, b) => Number(b.kind === 'lucky') - Number(a.kind === 'lucky') || a.i - b.i)
    .slice(0, 2).sort((a, b) => a.i - b.i).map(m => monthLabel(m.i));
  const spouse = GENDER === 'male' ? '재성' as const : '관성' as const, child: X.Group = GENDER === 'male' ? '관성' : '식상';
  const dayRel = uniq(natal.filter(r => r.positions.includes('day') && !r.kind.startsWith('천간')).map(r => r.kind));
  const lifeDecade = (d: (typeof decades)[number]): LifeDecade => ({ ages: `${d.startAge}~${d.endAge}세`, sky: groupOf(stemGod(me, d.stem)), ground: groupOf(branchGod(me, d.branch)), verdict: verdictOf(d.stem, d.branch) });
  const life: LifeFacts = {
    element: elOf(me), strength, dominant: domGroup, yongshin: y.yongshin, spouse, seatRelations: dayRel,
    gods: letters.filter(l => l.god).map(l => ({ god: l.god, group: groupOf(l.god), seat: l.k })),
    monthSky: groupOf(stemGod(me, month.stem)), monthGround: groupOf(branchGod(me, month.branch)),
    seatGroup: groupOf(branchGod(me, seat.branch)), hourGroup: hour ? groupOf(branchGod(me, hour.branch)) : null,
    year: YEAR, yearSky: yg, yearGround: yb,
    now: nowD ? lifeDecade(nowD) : null,
    coming: decades.filter(d => d.startYear > YEAR && d.startAge < 90).map(lifeDecade),
    monthsOf: groups => pickMonths(m => groups.includes(groupOf(stemGod(me, m.stem as HeavenlyStem))) || groups.includes(groupOf(branchGod(me, m.branch as EarthlyBranch)))),
    unionMonths: pickMonths(m => UNION_OF[seat.branch] === m.branch),
  };
  const passages = (area: LifeArea): void => {
    for (const [title, body] of area.passages) p(`<b>${title}</b> ${body}`);
    if (area.steps.length) { sub('먼저 할 일'); add(`<ol class="steps">${area.steps.map(t => `<li>${t}</li>`).join('')}</ol>`); }
  };

  // 9. 성격
  sec('9', '성격과 기질', '', false);
  basis([['보는 글자', `일간 ${me}(${T.SH[me]}) · 일주 ${gz(me, seat.branch)} · 태어난 달 ${month.branch}(${T.BH[month.branch]})`], ['가장 힘이 실린 십성', `${X.GROUP[domGroup].what}`]]);
  p(`<b>겉으로 보이는 모습</b> ${S.core}`);
  p(`<b>속마음</b> ${X.INNER[branchGod(me, seat.branch)]} 일주의 십이운성은 ${getTwelveStage(me, seat.branch)}, 곧 ${X.STAGE[getTwelveStage(me, seat.branch)]}입니다.`);
  p(`<b>일할 때의 모습</b> ${X.GROUP[X.GROUP_OF[branchGod(me, month.branch)]!][level(groupCount(X.GROUP_OF[branchGod(me, month.branch)]!))]}`);
  passages(readNature(life));
  add(`<div class="two"><div><h4>돋보이는 점</h4><ul>${[...S.good.split(', '), ...uniq(letters.filter(l => l.god).map(l => l.god)).slice(0, 4).map(g => X.GOD[g]!.good)].map(t => `<li>${t}</li>`).join('')}</ul></div><div><h4>살필 점</h4><ul>${uniq(letters.filter(l => l.god).map(l => l.god)).slice(0, 5).map(g => `<li>${X.GOD[g]!.over}</li>`).join('')}</ul></div></div>`);
  tip(S.watch, '조심할 버릇');

  // 10. 재물
  sec('10', '재물');
  basis([['보는 글자', `재성 — ${groupBasis('재성')}`], ['돈의 샘', `식상 — ${groupBasis('식상')}`], ['재성이 드는 해', whenGroup(['재성'])], ['재성이 드는 대운', dGroup(['재성'])]]);
  const wn = groupCount('재성');
  p(`<b>돈을 버는 모습</b> ${X.WEALTH.star[level(wn)]}${wn === 0 && hiddenGroup('재성').length ? ` ${X.WEALTH.hidden}` : ''}`);
  p(`<b>돈의 샘</b> ${X.WEALTH.source[groupCount('식상') ? 'yes' : 'no']}`);
  p(`<b>담는 그릇</b> ${X.WEALTH.strength[strength]}`);
  p(`<b>지키는 법</b> ${X.WEALTH.leak[domGroup]}`);
  passages(readWealth(life));
  tip('사주는 돈의 크기를 맞히지 않습니다. 벌고 쓰는 버릇을 알아보는 자리로 읽어 주세요. 구체적인 투자는 전문가와 의논해 주세요.', '읽는 법');

  // 11. 직업
  sec('11', '직업과 명예', '', false);
  basis([['보는 글자', `관성 — ${groupBasis('관성')}`], ['자격과 문서', `인성 — ${groupBasis('인성')}`], ['틀', geok], ['관성이 드는 해', whenGroup(['관성'])], ['관성이 드는 대운', dGroup(['관성'])]]);
  p(`<b>일하는 틀</b> ${geokText.what} ${geokText.work}`);
  p(`<b>자리와 책임</b> ${X.JOB.star[level(groupCount('관성'))]} ${X.JOB.helper[level(groupCount('인성'))]}`);
  p(`<b>일터의 자리</b> ${X.SEAT_GOD.month![stemGod(me, month.stem)]}`);
  table(['', '어울리는 분야'], [[`격국으로 본 길 (${geok})`, geokText.path], [`용신으로 본 길 (${EL(y.yongshin)})`, X.JOB.field[y.yongshin]!], [`돕는 기운으로 본 길 (${EL(y.heeshin)})`, X.JOB.field[y.heeshin]!]]);
  passages(readWork(life));
  tip('격국과 용신 두 줄에 함께 걸치는 일, 곧 타고난 틀의 재주를 용신의 방식으로 쓰는 일이 가장 오래갑니다. 직업을 새로 고르기보다 지금 하는 일의 방식을 이쪽으로 옮겨 보세요.');

  // 12. 연애와 배우자
  sec('12', '연애와 배우자');
  const unionYears = Array.from({ length: 12 }, (_, i) => YEAR + i).filter(yr => nameOfYear(yr).b === UNION_OF[seat.branch]);
  basis([['배우자의 자리', `${seat.branch}(${T.BH[seat.branch]}) · ${branchGod(me, seat.branch)} · ${getTwelveStage(me, seat.branch)}`], ['배우자를 뜻하는 글자', `${spouse} — ${groupBasis(spouse)}`], ['그 글자가 드는 해', whenGroup([spouse])], ['배우자 자리와 합하는 해', unionYears.join(', ')]]);
  p(`<b>인연의 모습</b> ${X.LOVE.star[level(groupCount(spouse))]}`);
  p(`<b>맞는 짝</b> ${X.LOVE.seat[branchGod(me, seat.branch)]}`);
  if (dayRel.length) p(`<b>배우자 자리에 걸린 관계</b> ${dayRel.filter(k => !k.includes('합')).length ? `${dayRel.filter(k => !k.includes('합')).join(', ')}${jong(dayRel.filter(k => !k.includes('합')).slice(-1)[0]!) ? '이' : '가'} 걸려 있습니다.` : `${dayRel.map(k => k.replace('(반합)', '')).join(', ')}이 있어 서로 끌어 주는 자리입니다.`} ${dayRel.some(k => ['원진', '귀문', '해', '충', '형'].includes(k)) ? '정이 없어서가 아니라 가까울수록 바라는 것이 커지는 자리라는 뜻입니다. 서운한 말은 짧게, 그날 안에 하는 것이 약입니다.' : ''}`);
  else p('<b>배우자 자리에 걸린 관계</b> 두드러진 합이나 충이 없어 조용한 자리입니다. 말하지 않으면 모르고 지나가니 표현을 아끼지 마세요.');
  if (dayRel.some(k => k.includes('합')) && dayRel.some(k => !k.includes('합'))) p('같은 자리에 서로 끌어 주는 합도 함께 있습니다. 공동의 목표를 하나 세우면 사이가 단단해집니다.');
  passages(readLove(life));
  tip('전통에서는 남성은 재성, 여성은 관성으로 배우자를 봅니다. 만남과 헤어짐을 맞히는 자리가 아니라, 내가 관계에서 되풀이하는 모습을 알아보는 자리로 읽어 주세요.', '읽는 법');

  // 13. 자녀 14. 부모 형제
  sec('13', '자녀', '', false);
  if (hour) { basis([['자녀의 자리', `시주 ${gz(hour.stem, hour.branch)}`], ['자녀를 뜻하는 글자', `${child} — ${groupBasis(child)}`]]); p(X.CHILD[X.GROUP_OF[stemGod(me, hour.stem)]!]); const hg = X.GROUP_OF[branchGod(me, hour.branch)]!; if (hg !== X.GROUP_OF[stemGod(me, hour.stem)]) p(`땅 글자까지 보면, ${X.CHILD[hg].replace('자녀 자리에 ', '')}`); p(`${J(getTwelveStage(me, hour.branch), '은는')} ${X.STAGE[getTwelveStage(me, hour.branch)]}입니다. 자녀가 여러 가지를 해 보는 때를 기다려 주는 것이 이 자리에 맞습니다.`.replace(/자녀가 여러 가지.*$/, getTwelveStage(me, hour.branch) === '목욕' ? '자녀가 여러 가지를 해 보는 때를 기다려 주는 것이 이 자리에 맞습니다.' : '자녀에게도 이런 기운을 북돋아 주면 좋습니다.')); }
  else p('태어난 시간을 몰라 자녀의 자리는 풀지 않았습니다. 시간을 알게 되면 채울 수 있습니다.');
  p('자녀의 수나 아들딸은 사주로 말하지 않습니다.');
  sec('14', '부모와 형제', '', false);
  basis([['집안의 자리', `년주 ${gz(P.year.stem, P.year.branch)}`], ['부모 형제의 자리', `월주 ${gz(P.month.stem, P.month.branch)}`], ['형제를 뜻하는 글자', `비겁 — ${groupBasis('비겁')}`]]);
  p(`<b>집안에서 받은 것</b> ${X.PARENT[X.GROUP_OF[branchGod(me, P.year.branch)]!]}`);
  const mg = X.GROUP_OF[branchGod(me, month.branch)]!;
  p(`<b>부모의 자리</b> ${mg === X.GROUP_OF[branchGod(me, P.year.branch)] ? '집안의 기운이 부모의 자리까지 이어집니다. 같은 가르침을 두 번 받은 셈입니다.' : X.PARENT[mg]}`);
  p(`<b>형제와 동료</b> ${X.SIBLING[level(groupCount('비겁'))]}`);
  const ym = natal.filter(r => r.positions.includes('year') && r.positions.includes('month'));
  if (ym.length) p(`집안과 부모의 자리는 서로 ${uniq(ym.map(r => r.kind)).join(', ')}의 사이입니다. ${X.REL[ym[0]!.kind]!.natal}`);

  // 15. 학업 16. 건강
  sec('15', '학업과 자격', '', false);
  basis([['보는 글자', `인성 — ${groupBasis('인성')}`], ['배움의 별', salList.filter(s => ['문창귀인', '문곡귀인', '학당귀인', '태극귀인', '화개살'].includes(s.n)).map(s => s.n).join(' · ') || '없음'], ['인성이 드는 해', whenGroup(['인성'])], ['인성이 드는 대운', dGroup(['인성'])]]);
  p(X.STUDY[level(groupCount('인성'))]);
  p(`${groupCount('식상') ? '배운 것을 밖으로 꺼내는 식상도 있어, 읽기만 하는 공부보다 가르치고 만들고 발표하는 공부가 오래 남습니다.' : '배운 것을 밖으로 꺼내는 힘은 따로 길러야 합니다. 배운 날 한 줄이라도 적어 두세요.'}`);
  sec('16', '몸 돌보기', '', false);
  const least = zeroEl[0] ?? ELS.slice().sort((a, b) => elCount[a] - elCount[b])[0]!;
  basis([['가장 많은 기운', `${EL(topEl)} — ${X.BODY[topEl]!.part}`], [zeroEl.length ? '드러나지 않은 기운' : '가장 적은 기운', `${EL(least)} — ${X.BODY[least]!.part}`]]);
  p(`${X.BODY[topEl]!.many} ${X.BODY[least]!.few}`);
  p('오행으로 본 전통의 생활 조언이며 병을 진단하지 않습니다. 불편한 곳이 있으면 병원에서 확인해 주세요.');

  // 17. 대운
  sec('17', '대운 — 열 해마다 바뀌는 운', `${dw.daewoonNumber}세부터 열 해마다 두 글자가 바뀝니다. 글자가 ${dw.direction === '역행' ? '거꾸로 가는 역행' : '차례대로 가는 순행'} 대운이며, 나이는 만 나이에 가깝습니다.`);
  add(`<div class="dw">${decades.map(d => { const v = verdictOf(d.stem, d.branch); return `<div class="${d === nowD ? 'now' : ''}"><small>${d.startAge}세</small><span class="mini bg-${elOf(d.stem)}">${T.SH[d.stem]}</span><span class="mini bg-${elOfB(d.branch)}">${T.BH[d.branch]}</span><b>${d.stem}${d.branch}</b><small>${stemGod(me, d.stem)}<br>${branchGod(me, d.branch)}</small>${tag(v)}<small>${d.startYear}</small></div>`; }).join('')}</div>`);
  p('<small>호운은 필요한 기운이 들어오는 때, 평운은 준비한 만큼 남는 때, 주의는 지키고 다지는 때입니다. 강약과 태어난 철로 보아 들어오는 두 글자가 얼마나 반가운지로 정했습니다.</small>');
  if (core) p(`${NAME}님의 운에서 먼저 볼 것은 두 가지입니다. 여덟 글자에 가장 많이 모여 도리어 막는 힘과, 그것을 푸는 힘입니다. ${CORE_OVER[core.over]} 막힌 것은 <b>${coreLine(core)}</b> 아래에서는 이 두 힘이 언제 들어오는지도 함께 짚습니다.`);
  const writeDecade = createDecadeWriter({ name: NAME, core, element: EL, josa: J });
  const timeLines = (s: string, b: string, max: number): string => {
    const done = completes(b); const t: string[] = [];
    for (const [set, kind, el] of done) { const more = el === topEl || el === y.gishin; t.push(`타고난 두 글자에 ${J(`${b}(${T.BH[b]})`, '이가')} 더해져 ${set} ${kind}이 이루어집니다. ${EL(el)}의 기운이 크게 모이니 ${more ? ({ 비겁: '사람도 나눌 몫도 함께 늘어납니다. 함께할 일과 셈을 처음부터 나누어 두세요.', 식상: '벌이는 일이 함께 늘어납니다. 끝낼 것부터 정하세요.', 재성: '다룰 돈과 일이 함께 늘어납니다. 감당할 크기를 먼저 정하세요.', 관성: '맡을 책임이 함께 늘어납니다. 거절할 것도 정해 두세요.', 인성: '생각과 배움, 도움이 함께 늘어납니다. 준비만 길어지지 않게 내놓을 날을 정하세요.' } as Record<X.Group, string>)[groupOfEl(el)] : '한 가지 일에 힘을 모으면 크게 이룰 수 있습니다.'}`); }
    const order = ['충', '형', '원진', '귀문', '육합', '천간합', '천간충', '삼합(반합)', '해', '파', '방합(반합)'];
    const rs = relOf(s, b).filter(r => !done.some(([, k]) => r.kind.startsWith(k))).sort((a, c) => order.indexOf(a.kind) - order.indexOf(c.kind));
    const used = new Set<string>(), usedPos = new Set<string>();
    for (const r of rs) { if (used.size >= max) break; if (used.has(r.kind) || usedPos.has(r.position)) continue; used.add(r.kind); usedPos.add(r.position); t.push(`${X.SEAT[r.position]!.name}(${X.SEAT[r.position]!.short})와 ${J(r.kind.replace('(반합)', ''), '을를')} 이룹니다. ${X.REL[r.kind]!.time}`); }
    return t.join(' ');
  };
  for (const d of decades) {
    const v = verdictOf(d.stem, d.branch); const past = d.endYear <= YEAR; const marks = starMarks(d.branch);
    add(`<div class="decade ${d === nowD ? 'now' : ''}"><h4>${d.startAge}~${d.endAge}세 ${gz(d.stem, d.branch)} ${tag(v)}<small>${d.startYear}~${d.endYear}년${d === nowD ? ' · 지금' : past ? ' · 지나온 때' : ''}${marks.length ? ` · ${marks.join(', ')}` : ''}</small></h4>`);
    const roleOf = (e: El): string => e === y.yongshin ? ' · 용신' : e === y.heeshin ? ' · 희신' : e === y.gishin ? ' · 기신' : '';
    const skyGod = stemGod(me, d.stem), groundGod = branchGod(me, d.branch);
    p(`<small>하늘 ${d.stem}(${T.SH[d.stem]}) ${skyGod} · ${EL(elOf(d.stem))}${roleOf(elOf(d.stem))} / 땅 ${d.branch}(${T.BH[d.branch]}) ${groundGod} · ${EL(elOfB(d.branch))}${roleOf(elOfB(d.branch))}</small>`);
    writeDecade({
      stem: d.stem, branch: d.branch, startAge: d.startAge, past, skyGod, groundGod, luck: luckOf(d.stem, d.branch), stars: marks,
      meets: relOf(d.stem, d.branch).map(r => { const natalLetter = r.letters.split('·')[1]!; return { kind: r.kind, position: r.position, letter: `${natalLetter}(${r.kind.startsWith('천간') ? T.SH[natalLetter] : T.BH[natalLetter]})` }; }),
      triples: completes(d.branch).map(([set, kind, el]) => ({ name: set, kind, element: el, group: groupOfEl(el), full: el === topEl || el === y.gishin, letter: `${d.branch}(${T.BH[d.branch]})` })),
    }).forEach(p);
    add('</div>');
  }

  // 18. 앞으로 열 해
  const groundSeen = new Set<string>();
  const yearGround = (god: string): string => { const again = groundSeen.has(god); groundSeen.add(god); return (again ? X.YEAR_GROUND_AGAIN : X.YEAR_GROUND)[god]!; };
  sec('18', '세운 — 앞으로 열 해', '한 해씩 보는 운입니다. 태어나서 100세까지의 표는 부록에 있습니다.', false);
  table(['해', '간지', '판정', '하늘 / 땅', '타고난 글자와', '풀이'], Array.from({ length: 10 }, (_, i) => { const yr = YEAR + i; const { s, b } = nameOfYear(yr); const v = verdictOf(s, b); const sj = getSamjae(P.year.branch, yr); return [`${yr}`, gz(s, b), tag(v), `${stemGod(me, s as HeavenlyStem)} / ${branchGod(me, b as EarthlyBranch)}`, [relShort(s, b), ...starMarks(b), sj ? SAMJAE_PHASE_NAME[sj.phase] : ''].filter(x => x && x !== '—').join(' · ') || '—', `${X.YEAR_SKY[stemGod(me, s as HeavenlyStem)]}. ${yearGround(branchGod(me, b as EarthlyBranch))}.`]; }), 'years');
  p('<small>관계의 앞 글자는 만나는 자리입니다. 년은 태어난 해, 월은 태어난 달, 일은 태어난 날, 시는 태어난 시간입니다.</small>');

  // 19. 새해
  sec('19', `${YEAR}년 ${gz(Y.s, Y.b)}년`, `입춘인 ${YEAR}년 ${ipchun.month}월 ${ipchun.day}일부터 한 해를 봅니다.`);
  const sj = getSamjae(P.year.branch, YEAR);
  basis([['하늘 글자', `${Y.s}(${T.SH[Y.s]}) — ${stemGod(me, Y.s as HeavenlyStem)}, ${EL(elOf(Y.s))}${elOf(Y.s) === y.yongshin ? ' · 용신' : elOf(Y.s) === y.heeshin ? ' · 희신' : ''}`], ['땅 글자', `${Y.b}(${T.BH[Y.b]}) — ${branchGod(me, Y.b as EarthlyBranch)}, ${EL(elOfB(Y.b))}${elOfB(Y.b) === y.yongshin ? ' · 용신' : elOfB(Y.b) === y.heeshin ? ' · 희신' : ''}`], ['십이운성', `${getTwelveStage(me, Y.b as EarthlyBranch)} — ${X.STAGE[getTwelveStage(me, Y.b as EarthlyBranch)]}`], ['함께 드는 것', [...starMarks(Y.b), sj ? SAMJAE_PHASE_NAME[sj.phase] : ''].filter(Boolean).join(' · ') || '없음'], ['판정', tag(yv)]]);
  p(`<b>한 해의 흐름</b> ${X.YEAR_SKY[stemGod(me, Y.s as HeavenlyStem)]}입니다. ${X.YEAR_GROUND[branchGod(me, Y.b as EarthlyBranch)]}. ${X.VERDICT[yv]!.year}`);
  const yl = timeLines(Y.s, Y.b, 2); if (yl) p(`<b>타고난 글자와의 만남</b> ${yl}`);
  if (starMarks(Y.b).includes('천을귀인')) p('<b>귀인</b> 천을귀인이 드는 해입니다. 혼자 풀리지 않는 일은 먼저 물어보세요. 도움을 청하는 쪽이 길을 찾습니다.');
  if (sj) p(`<b>삼재</b> ${SAMJAE_PHASE_NAME[sj.phase]}의 해입니다. 새로 크게 벌이는 일은 한 번 더 살피고, 하던 일은 정리해 마무리하는 데 쓰면 좋습니다.`);
  if (starMarks(Y.b).includes('공망')) p('<b>공망</b> 비워 두고 태어난 글자가 드는 해입니다. 겉으로 보이는 결과보다 준비와 정리가 오래 남습니다.');
  table(['분야', `${YEAR}년 풀이`], [['일', X.YEAR_AREA[yg].work], ['돈', X.YEAR_AREA[yb].money], ['사람', X.YEAR_AREA[yg].people], ['가족', yb === yg ? '가까운 사람과 쉬는 날을 미리 정해 두세요.' : X.YEAR_AREA[yb].people], ['몸', X.BODY[elOf(Y.s)]!.many]], 'kv');
  sub('열두 달');
  const HIT: Record<string, string> = { clash: '충', gwimun: '귀문', wonjin: '원진', punishment: '형', harm: '해' };
  const CAUSE: Record<MonthCause['type'], [string, readonly string[]]> = {
    need: ['용신이 드는 달', X.MONTH_CAUSE.need], help: ['돕는 기운이 드는 달', X.MONTH_CAUSE.help],
    full: ['힘이 넘치기 쉬운 달', X.MONTH_CAUSE.full], drain: ['힘이 부치기 쉬운 달', X.MONTH_CAUSE.drain], thin: ['미는 기운이 적은 달', X.MONTH_CAUSE.thin],
  };
  /** 같은 까닭이 여러 달에 들면 달마다 다른 말을 쓴다 */
  const saidMonth = new Map<string, number>();
  const nextOf = (key: string, list: readonly string[]): string => { const n = saidMonth.get(key) ?? 0; saidMonth.set(key, n + 1); return list[n % list.length]!; };
  const why1 = (k: MonthKindResult): string => {
    const hit = k.hits.find(h => h.type !== 'punishment' && h.type !== 'harm') ?? (k.kind === 'magi' ? k.hits[0] : undefined);
    return [
      k.cause && `<b>${CAUSE[k.cause.type][0]}</b> ${nextOf(k.cause.type, CAUSE[k.cause.type][1])}. `,
      k.helps.some(h => h.type === 'noble') && `<b>천을귀인이 드는 달</b> ${nextOf('noble', X.MONTH_CAUSE.noble)}. `,
      hit && `<b>${J(seatName(hit.positions[0]!), '과와')} ${HIT[hit.type]}</b> ${nextOf(`hit/${hit.type}`, X.MONTH_HIT[hit.type]!)}. `,
    ].filter(Boolean).join('');
  };
  table(['때', '월운', '구분', '하늘 / 땅', '타고난 글자와', '풀이'], sched.map((m, i) => { const k = kinds.months.find(x => x.branch === m.branch)!.kind; return [getSolarPeriodLabel(YEAR, i + 1).replace('양력 ', '').replaceAll(NEXT, '').replace('~', ' ~<br>'), gz(m.stem, m.branch), `<i class="v ${k === 'lucky' ? 'good' : k === 'magi' ? 'caution' : 'steady'}">${X.KIND[k]!.label}</i>`, `${stemGod(me, m.stem as HeavenlyStem)} / ${branchGod(me, m.branch as EarthlyBranch)}`, relShort(m.stem, m.branch), `${why1(kinds.months.find(x => x.branch === m.branch)!)}${X.MONTH_SKY[stemGod(me, m.stem as HeavenlyStem)]}. ${X.MONTH_GROUND[branchGod(me, m.branch as EarthlyBranch)]}.`]; }), 'years months');
  p(`<small>${Object.values(X.KIND).map(k => `${J(k.label, '은는')} ${k.text}`).join(', ')}입니다.</small>`);

  // 20. 삼재와 날
  sec('20', '삼재와 좋은 날', '', false);
  const allSam = Array.from({ length: 102 }, (_, i) => by + i).filter(yr => getSamjae(P.year.branch, yr));
  const starts = allSam.filter(yr => !allSam.includes(yr - 1));
  sub('평생의 삼재');
  p(`삼재는 열두 해마다 세 해 동안 듭니다. ${T.ANIMAL[P.year.branch]}띠는 ${uniq(allSam.map(yr => nameOfYear(yr).b)).sort((a, b) => T.B.indexOf(a) - T.B.indexOf(b)).map(b => `${b}(${T.BH[b]})`).join('·')}의 해입니다. 전통에서 벌이는 일을 삼가라고 한 때이며, 나쁜 일이 정해져 있다는 뜻은 아닙니다.`);
  add(`<div class="chips">${starts.map(s => `<span class="${s <= YEAR && s + 2 >= YEAR ? 'on' : ''}">${s}~${s + 2}</span>`).join('')}</div>`);
  sub(`${YEAR}년 좋은 날과 쉬어 갈 날`);
  const dayInput = { dayStem: me, dayBranch: seat.branch, otherBranches: seats.filter(s => s.k !== 'day').map(s => s.branch), yongshin: y.yongshin, heeshin: y.heeshin };
  const picks = getYearlyDayPicks(YEAR, dayInput), prev = getYearlyDayPicks(YEAR - 1, dayInput);
  table(['때', '좋은 날', '쉬어 갈 날'], picks.map(m => [m.periodLabel.replace(/양력 /g, '').replaceAll(NEXT, ''), m.luckyDays.map(d => d.label.replace(NEXT, '')).join(', ') || '없음', m.cautionDays.map(d => d.label.replace(NEXT, '')).join(', ') || '없음']), 'years');
  p('<small>좋은 날은 용신과 희신, 귀인, 태어난 날과의 합으로 달마다 셋까지 골랐습니다. 쉬어 갈 날은 태어난 날과 충이 드는 날입니다. </small>');
  add(`<h3 class="brk">${YEAR}년 하는 일마다 좋은 날</h3>`);
  p('같은 좋은 날이라도 하는 일에 따라 어울리는 날이 다릅니다. 태어난 날과 부딪히는 날, 달과 부딪히는 날은 먼저 뺐습니다. 달마다 셋까지입니다.');
  const purposeDays = TAEKIL_PURPOSES.map(purpose => pickPurposeDays(YEAR, purpose, { ...dayInput, gender: GENDER }));
  const shortDay = (d: { date: string; label: string }): string => { const [, m, day] = d.date.split('-').map(Number); return `${m}.${day}${d.label.slice(-3)}`; };
  table(['때', ...TAEKIL_PURPOSES.map(k => TAEKIL_PURPOSE_LABEL[k])], picks.map((m, i) => [m.periodLabel.replace(/양력 /g, '').replaceAll(NEXT, ''), ...purposeDays.map(months => months[i].days.map(shortDay).join('<br>') || '없음')]), 'purpose');
  table(['하는 일', '고른 까닭'], [['계약·문서', '문서를 뜻하는 인성이 들거나 나와 합하는 날'], ['개업·시작', '재주를 펴는 식상이나 돈을 뜻하는 재성이 드는 날'], ['이사', '기운이 나쁘지 않은 손 없는 날. 손 없는 날은 음력 날짜의 끝이 9나 0인 날입니다'], ['만남·고백', `인연을 뜻하는 ${spouse}이 들거나 나와 합하는 날`], ['시험·면접', '문서의 인성이나 자리의 관성이 드는 날']], 'kv');
  p('<small>결혼 날은 두 사람의 사주가 모두 있어야 고를 수 있어 여기에 넣지 않았습니다.</small>');

  // 21. 개운
  sec('21', '개운법', '모자란 기운을 생활에서 채우는 법입니다. 물건보다 습관이 먼저입니다.', false);
  table(['', `${EL(y.yongshin)} — 용신`], [['행동', yong.act], ['색', yong.color], ['방향', yong.dir], ['숫자', yong.num], ['때', yong.time], ['장소', yong.place], ['습관', X.ELEMENT[y.yongshin]!.fill], ...(zeroEl.filter(e => e !== y.yongshin && e !== y.gishin).slice(0, 1).map(e => [`더하기 — ${EL(e)}`, X.ELEMENT[e]!.fill]))], 'kv');

  // 22. 총평
  sec('22', '총평', '', false);
  p(`${NAME}님은 ${X.SEASON_NAME[month.branch]}에 태어난 ${S.image}입니다. ${core ? `${CORE_OVER[core.over]} 막힌 것은 <b>${coreLine(core)}</b> 이 감정서에서 하나만 기억한다면 이것입니다.${wall?.sal ? ` 타고난 글자 가운데 이 모습을 닮은 것이 <b>${WALL_SAL_NAME[wall.sal]}</b>입니다.` : ''}` : geokText.what}`);
  p(`가장 필요한 것은 ${EL(y.yongshin)}, ${yong.what}입니다. ${strength === 'strong' ? '이미 가진 것이 많으니 더 채우는 일보다 꺼내 쓰는 일이 먼저입니다.' : strength === 'weak' ? '혼자 버티는 일보다 힘을 채우는 일이 먼저입니다.' : '치우친 곳을 고르게 하는 일이 먼저입니다.'}`);
  const themeOf = (d: { stem: HeavenlyStem; branch: EarthlyBranch }): string => `${X.DECADE_THEME[stemGod(me, d.stem)]} ${X.DECADE_USE[verdictOf(d.stem, d.branch)]}`;
  if (nowD) p(`지금은 ${nowD.startAge}~${nowD.endAge}세 ${gz(nowD.stem, nowD.branch)} 대운입니다. ${themeOf(nowD)}${comeGood ? ` 다음에 올 호운은 ${comeGood.startAge}세부터의 ${gz(comeGood.stem, comeGood.branch)} 대운입니다. ${X.DECADE_THEME[stemGod(me, comeGood.stem)]}` : ''}`);
  p(`일에서는 ${geokText.work.replace(/\.$/, '')}. 돈은 ${groupCount('식상') ? '솜씨와 결과물에서 나오고' : '실력을 밖으로 알리는 만큼 들어오고'}, ${{ 비겁: '사람과 셈을 분명히 할 때', 식상: '벌이는 일을 줄일 때', 재성: '한 번에 하나만 할 때', 관성: '떠안는 책임을 줄일 때', 인성: '준비를 끝내고 내놓을 때' }[domGroup]} 남습니다. 사람 사이에서는 ${dayRel.some(k => ['원진', '귀문', '해', '충', '형'].includes(k)) ? '가까울수록 바라는 것을 말로 꺼내는 일이 약입니다' : '고마운 마음을 자주 말하는 일이 복을 부릅니다'}.`);
  p(`${YEAR}년은 ${X.YEAR_SKY[stemGod(me, Y.s as HeavenlyStem)]}입니다. ${X.YEAR_AREA[yg].work.split('. ').slice(-2).join('. ')}`);
  sub('오늘부터 할 세 가지');
  add(`<ol class="todo"><li><b>${yong.act}</b> 용신의 기운을 쓰는 가장 빠른 길입니다. 하루에 하나씩 작게 시작하세요.</li><li><b>${{ 비겁: '몫과 약속을 글로 남기기', 식상: '벌인 일 가운데 하나를 끝내기', 재성: '한 번에 한 가지만 크게 하기', 관성: '맡지 않을 일을 정하기', 인성: '준비를 마칠 날짜를 정하기' }[domGroup]}</b> ${{ 비겁: '가까운 사이일수록 돈과 역할을 처음에 적어 두면 정도 지키고 돈도 지킵니다.', 식상: '새로 시작하기 전에 하나를 끝내면, 재주가 이름으로 남습니다.', 재성: '기회가 많은 사주일수록 고르는 힘이 재산입니다.', 관성: '거절할 일의 목록을 만들면 맡은 일의 질이 올라갑니다.', 인성: '다 알고 시작하려 하지 말고, 날짜가 되면 내놓으세요.' }[domGroup]}</li><li><b>${{ 목: '몸을 늘이고 걷기', 화: '늦은 밤을 줄이고 햇볕 쬐기', 토: '정해진 시간에 먹기', 금: '숨을 고르고 물을 마시기', 수: '잠을 먼저 채우기' }[least]}</b> ${{ 목: '굳은 몸이 풀리면 마음도 움직입니다. 하루 십 분이면 됩니다.', 화: '아침 볕을 쬐며 하루를 열면 기운이 오래갑니다.', 토: '거르지 않는 한 끼가 하루의 차례를 잡아 줍니다.', 금: '서두르고 싶을 때 숨을 세 번 고르고 움직이세요.', 수: '하루를 덜 하는 날을 정해 두면 나머지 날이 가벼워집니다.' }[least]}</li></ol>`);
  p('<small>사주는 앞날을 보장하지 않습니다. 건강, 법, 큰돈이 걸린 일은 전문가와 먼저 의논해 주세요.</small>');
  add('<p class="seal">마보살</p>');

  // 부록
  sec('부록 1', '100년 세운표', '세는나이로 적었습니다. 판정은 본문과 같은 기준입니다.');
  table(['해', '나이', '간지', '하늘 / 땅', '운성', '판정', '타고난 글자와 · 드는 것'], Array.from({ length: 100 }, (_, i) => { const yr = by + i; const { s, b } = nameOfYear(yr); const z = getSamjae(P.year.branch, yr); return [yr, i + 1, gz(s, b), `${stemGod(me, s as HeavenlyStem)} / ${branchGod(me, b as EarthlyBranch)}`, getTwelveStage(me, b as EarthlyBranch), tag(verdictOf(s, b)), [relShort(s, b), ...starMarks(b), z ? SAMJAE_PHASE_NAME[z.phase] : ''].filter(x => x && x !== '—').join(' · ') || '—']; }), 'dense');
  sec('부록 2', `${YEAR}년 일진 달력`, '◎ 좋은 날, △ 쉬어 갈 날입니다. 작은 글씨는 그날 하늘과 땅 글자의 십성입니다.');
  const good = new Set([...prev, ...picks].flatMap(m => m.luckyDays.map(d => d.date))), rest = new Set([...prev, ...picks].flatMap(m => m.cautionDays.map(d => d.date)));
  const ganjiOf = new Map([...listYearDays(YEAR - 1), ...listYearDays(YEAR)].flatMap(m => m.days.map(d => [d.date, d] as const)));
  add('<div class="cals">');
  for (let m = 1; m <= 12; m++) {
    const n = new Date(Date.UTC(YEAR, m, 0)).getUTCDate(), first = new Date(Date.UTC(YEAR, m - 1, 1)).getUTCDay(); const cells: string[] = Array.from({ length: first }, () => '<td></td>');
    for (let d = 1; d <= n; d++) { const iso = `${YEAR}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; const { stem: s, branch: b } = ganjiOf.get(iso)!; const mk = good.has(iso) ? 'g' : rest.has(iso) ? 'r' : ''; cells.push(`<td class="${mk}"><b>${d}</b>${mk === 'g' ? '◎' : mk === 'r' ? '△' : ''}<br>${s}${b}<small>${stemGod(me, s as HeavenlyStem)}·${branchGod(me, b as EarthlyBranch)}</small></td>`); }
    while (cells.length % 7) cells.push('<td></td>');
    add(`<table class="cal"><caption>${m}월</caption><thead><tr>${[...'일월화수목금토'].map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: cells.length / 7 }, (_, r) => `<tr>${cells.slice(r * 7, r * 7 + 7).join('')}</tr>`).join('')}</tbody></table>`);
  }
  add('</div>');
  sec('부록 3', '용어 풀이');
  table(['말', '뜻'], X.TERMS, 'kv');
  sec('부록 4', '이 감정서의 기준', '유파마다 다르게 보는 곳은 어떤 방식을 골랐는지 밝혀 둡니다.', false);
  table(['항목', '고른 기준'], [
    ['해와 달의 시작', '해는 입춘, 달은 열두 절기의 시각으로 바꿉니다'], ['밤 11시대', '날은 바꾸지 않고 시간의 하늘 글자만 다음 날을 따릅니다. 날까지 바꾸는 유파도 있습니다'], ['시각', '출생 기록의 시계 시각을 쓰고 서머타임만 보정합니다. 태어난 곳의 해 시각으로 본 결과는 태어난 때 표에 함께 적었습니다'],
    ['십이신살과 도화·역마', '띠를 기준으로 합니다. 날을 기준으로 본 것은 원국표에 함께 적었습니다'], ['땅 글자의 음양', '속에 든 으뜸 글자를 따릅니다. 자·오는 음, 해·사는 양으로 읽어 십성과 맞춥니다'], ['강약', '태어난 달, 태어난 날의 땅, 나머지 글자의 차례로 무게를 둡니다'], ['용신', '강약을 고르게 하는 억부를 중심에 두고, 태어난 철로 보는 조후로 거들어 정합니다. 조후는 《궁통보감》의 차례를 따릅니다'],
    ['판정', '용신을 정한 강약과 태어난 철로 들어오는 두 글자가 얼마나 반가운지를 재어 호운·평운·주의를 정합니다. 합·충·원진은 판정에 넣지 않고 그때 생기는 일로 풉니다'], ['하는 일마다 좋은 날', '날의 좋고 나쁨을 먼저 보고, 하는 일에 맞는 십성과 합, 손 없는 날로 골랐습니다'], ['다루지 않은 것', '궁합과 결혼 날은 상대의 사주가 있어야 하고, 명궁은 유파마다 결과가 갈려 넣지 않았습니다'],
  ], 'kv');

  // ── 묶기 ─────────────────────────────────────────────
  const body = out.join('\n').replace(/<table class="years"><thead><tr><th>때<\/th><th>좋은/, '<table class="years w"><thead><tr><th>때</th><th>좋은');
  const cover = `<section class="cover"><div class="hj">四柱<br>鑑定書</div><h1>사주 감정서</h1><div class="cp">${cols.map(k => { const s = at(k); return `<div>${s ? `${T.SH[s.stem]}<br>${T.BH[s.branch]}` : '—<br>—'}<small>${X.SEAT[k]!.name}</small></div>`; }).join('')}</div><div class="who"><b>${NAME}님</b><br>${GENDER === 'male' ? '남성' : '여성'} · 양력 ${by}년 ${bm}월 ${bd}일 ${known ? TIME : '시간 모름'}<br>음력 ${lunarText}</div><div class="ft">마보살</div></section>`;
  const tocHtml = `<section class="toc"><h2>차례</h2><ol>${toc.map(t => `<li><span>${t.no}</span>${t.title}<em>${pages[t.title] ?? ''}</em></li>`).join('')}</ol></section>`;
  const content = `${cover}${tocHtml}${body}`;
  const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><title>${NAME}님 사주 감정서</title><style>${reportCss(decades.length)}</style><body>${content}</body></html>`;
  const text = toPlainText(html);
  return { html, content, decadeCount: decades.length, text, contents: toc.map(t => t.title), unknownSals: unknownSal, summary: { pillars: seats.map(s => s.stem + s.branch), strength: strengthName, geokguk: geok, yongshin: y.yongshin } };
}
