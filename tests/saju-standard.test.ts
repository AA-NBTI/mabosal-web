import { describe, expect, it } from 'vitest';
import { CalendarEngine } from '../src/modules/calendar/calendar-engine.js';
import { PillarEngine } from '../src/modules/pillar/pillar-engine.js';
import { StrengthEngine } from '../src/modules/saju-core/strength-engine.js';
import { resolveYongshinFromPillars } from '../src/modules/saju-core/yongshin-resolver.js';
import { SinsalCoreEngine } from '../src/modules/sinsal/sinsal-core-engine.js';
import { detectBranchSinsals } from '../src/modules/life-analysis/life-analysis-warehouse.js';
import { SajuDynamicAnalyzer } from '../src/modules/production/saju-dynamic-analyzer.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { buildDynamicMonthlyScores, extractReportContext } from '../src/frontend/components/tier-templates.js';
import { describeYearFlow } from '../src/frontend/modules/month-flow/index.js';
import { buildYearFlow } from '../src/modules/luck/month-flow-engine.js';
import type { EarthlyBranch, HeavenlyStem } from '../src/core/types.js';
import { readLuck } from '../src/modules/saju-core/luck-rule.js';
import { classifyLuckMonths } from '../src/modules/luck/month-kind-engine.js';
import { appState, type AppStateData } from '../src/frontend/state/app-state.js';

/** docs/saju-standard.md 의 기준을 고정한다. 기준을 바꿀 때는 문서부터 고친다. */
const calendar = new CalendarEngine();
const pillarEngine = new PillarEngine();
const sinsal = new SinsalCoreEngine();
const strength = new StrengthEngine();
const pillarsOf = (birth_date: string, birth_time: string | null) =>
  pillarEngine.execute(calendar.execute({ birth_date, birth_time }).data).data.four_pillars;
const present = (p: ReturnType<typeof pillarsOf>) =>
  sinsal.calculateNatalSinsals(p).filter(s => s.presentInNatal).map(s => s.name);

const people = Array.from({ length: 120 }, (_, i) => ({
  date: new Date(Date.UTC(1955, 0, 9) + i * 86400000 * 149.3).toISOString().slice(0, 10),
  time: `${String((i * 7) % 24).padStart(2, '0')}:20`,
}));
const SKY = pillarsOf('1975-12-04', '23:40');

describe('마보살 사주 기준서', () => {
  it('스카이: 중화신강, 용신 화, 희신 금', () => {
    expect(strength.calculate(SKY).classification).toBe('중화신강');
    expect(resolveYongshinFromPillars(SKY)).toMatchObject({ yongshin: '화', heeshin: '금', gishin: '수' });
  });

  it('스카이: 5월 6일부터의 사월은 띠 기준 역마살이다', () => {
    expect(detectBranchSinsals('사', SKY.day.stem, SKY.year.branch)).toEqual(['역마살(驛馬)']);
  });

  it('셋째 기준의 값: 강약에 태어난 철을 더하고, 스카이의 대운이 그 값대로 나온다', () => {
    const basis = resolveYongshinFromPillars(SKY);
    expect(basis.worth).toEqual({ 목: -2, 화: 5, 토: 2, 금: 4, 수: -3 });
    const decades = ['병술', '을유', '갑신', '계미', '임오', '신사', '경진', '기묘'].map(g => readLuck(basis, g[0] as HeavenlyStem, g[1] as EarthlyBranch, []));
    expect(decades.map(d => Math.round(d.points * 10) / 10)).toEqual([8.7, 4, 2.4, 0.4, 3.8, 10.8, 5.7, -1]);
    expect(decades.map(d => d.outlook)).toEqual(['good', 'good', 'steady', 'steady', 'good', 'good', 'good', 'caution']);
  });

  it('셋째 기준, 스카이: 불과 쇠의 달이 행운달, 물과 나무의 달이 마기달이고 충과 귀인은 이야기로 남는다', () => {
    const year = classifyLuckMonths({ pillars: SKY, ...resolveYongshinFromPillars(SKY), year: 2027 });
    const of = (kind: string) => year.months.filter(m => m.kind === kind).map(m => m.branch).join('');
    expect([of('lucky'), of('magi'), of('plain')]).toEqual(['사오미신유술', '인묘진자축', '해']);
    expect(year.months.map(m => m.cause?.type ?? '-').join(' ')).toBe('full full full need need need help help help - full full');
    expect(year.months[4].hits[0]).toMatchObject({ type: 'clash', branch: '자' });
    expect(year.months[11].helps.map(h => h.type)).toContain('noble');
  });

  it('둘째 기준(전에 산 글), 스카이: 행운달 다섯, 마기달 다섯이고 마기달은 모두 원숭이나 토끼를 건드린다', () => {
    const basis = resolveYongshinFromPillars(SKY, 2);
    const year = classifyLuckMonths({ pillars: SKY, ...basis, year: 2027 });
    const of = (kind: string) => year.months.filter(m => m.kind === kind).map(m => m.branch).join('');
    expect([of('lucky'), of('magi'), of('plain')]).toEqual(['사오미술축', '인묘진신유', '해자']);
    expect(year.spotlight).toBeNull();
    expect(year.sharedTargets).toEqual(['신', '묘']);
    // 타고난 귀문은 토끼·원숭이의 달에 깨어나고, 용의 달은 돼지와 원진이다
    const first = (branch: string) => year.months.find(m => m.branch === branch)!.hits[0];
    expect(first('신')).toMatchObject({ type: 'gwimun', branch: '묘' });
    expect(first('묘')).toMatchObject({ type: 'gwimun', branch: '신' });
    expect(first('진')).toMatchObject({ type: 'wonjin', branch: '해' });
    // 행운달에도 남아 있는 마를 숨기지 않는다
    expect(first('사')).toMatchObject({ type: 'clash', branch: '해' });
    // 태어난 시간을 몰라도 구분은 같다
    const noHour = classifyLuckMonths({ ...basis, pillars: { ...SKY, hour: null }, year: 2027 });
    expect(noHour.months.map(m => m.kind)).toEqual(year.months.map(m => m.kind));
  });

  it('행운달·마기달: 구분마다 까닭이 있고, 가장 좋은 달과 조심할 달은 그 안에서 나온다', () => {
    for (const { date, time } of people) {
      const p = pillarsOf(date, time);
      const year = classifyLuckMonths({ pillars: p, ...resolveYongshinFromPillars(p), year: 2027 });
      expect(year.counts.lucky + year.counts.magi + year.counts.plain).toBe(12);
      for (const m of year.months) {
        expect(m.cause?.type ?? 'none').toMatch({ lucky: /need|help/, magi: /full|drain|thin/, plain: /none/ }[m.kind]);
      }
      const session = new MabosalSessionEngine().createSession({ birthDate: date, birthTime: time, gender: 'male', region: '서울', depthMode: 'STANDARD' } as Parameters<MabosalSessionEngine['createSession']>[0]).data;
      const months = buildDynamicMonthlyScores({ ...appState.getState(), sessionState: session } as AppStateData, 2027);
      expect(months.map(m => m.kind)).toEqual(year.months.map(m => m.kind));
      // 그래프: 행운달은 위, 마기달은 아래. 가장 높은 점과 낮은 점이 글에서 말하는 달과 같다
      const flow = buildYearFlow(months.map(m => ({ ...m, kind: m.kind! })))!;
      flow.heights.forEach((h, i) => {
        if (months[i].kind === 'lucky') expect(h).toBeGreaterThanOrEqual(20);
        if (months[i].kind === 'magi') expect(h).toBeLessThanOrEqual(-20);
      });
      expect(flow.heights[flow.peak]).toBe(Math.max(...flow.heights));
      if (flow.dip !== null) expect(flow.heights[flow.dip]).toBe(Math.min(...flow.heights));
      const story = describeYearFlow(flow, months.map(m => m.periodLabel), 2027);
      expect(story).not.toMatch(/undefined|NaN|null| {2}|^부터|\. 부터/);
      expect(months.find(m => m.isPeak)?.kind).toBe('lucky');
      if (year.counts.magi > 0) expect(months.find(m => m.isDip)?.kind).toBe('magi');
    }
  });

  it('도화·역마·화개는 어느 계산에서나 띠 기준으로 같다', () => {
    for (const { date, time } of people) {
      const p = pillarsOf(date, time);
      const names = present(p);
      const page = [p.year, p.month, p.day, p.hour].flatMap(x =>
        x ? detectBranchSinsals(x.branch, p.day.stem, p.year.branch) : []).join();
      expect([names.includes('도화'), names.includes('역마살'), names.includes('화개살')])
        .toEqual([page.includes('도화'), page.includes('역마'), page.includes('화개')]);
    }
  });

  it('현침은 세 글자부터 부른다', () => {
    const count = (p: ReturnType<typeof pillarsOf>) =>
      [p.year, p.month, p.day, p.hour].reduce((n, x) =>
        n + (x && '갑신'.includes(x.stem) ? 1 : 0) + (x && '묘오신'.includes(x.branch) ? 1 : 0), 0);
    for (const { date, time } of people) {
      const p = pillarsOf(date, time);
      expect(present(p).includes('현침')).toBe(count(p) >= 3);
    }
  });

  it('용신은 보고서와 분석기가 모두 같다', () => {
    for (const { date, time } of people.slice(0, 60)) {
      const p = pillarsOf(date, time);
      const rule = resolveYongshinFromPillars(p);
      const ganji = [p.year, p.month, p.day, p.hour].map(x => `${x?.stem}${x?.branch}`).join(' ');
      expect(SajuDynamicAnalyzer.analyze(ganji).yongshin).toEqual({ primary: rule.yongshin, secondary: rule.heeshin, tertiary: rule.gishin });
    }
  });

  it('시간을 모르면 아는 글자끼리만 비율을 내어 약하게 치우치지 않는다', () => {
    // 시주 자리에 '시 미상'이 와도 세 기둥만 넣은 것과 같아야 한다
    const base = SajuDynamicAnalyzer.analyze('임신 계묘 경인');
    expect(SajuDynamicAnalyzer.analyze('임신 계묘 경인 미상').strength).toEqual(base.strength);
    expect(SajuDynamicAnalyzer.analyze('임신 계묘 경인 미상').yongshin).toEqual(base.yongshin);
    const gaps = people.map(({ date, time }) =>
      strength.calculate(pillarsOf(date, null)).totalStrengthScore - strength.calculate(pillarsOf(date, time)).totalStrengthScore);
    expect(Math.abs(gaps.reduce((a, b) => a + b, 0) / gaps.length)).toBeLessThan(2);
  });

  it('가장 강한 기운의 개수는 그 기운의 개수다', () => {
    const engine = new MabosalSessionEngine();
    for (const { date, time } of people.slice(0, 60)) {
      const session = engine.createSession({ birthDate: date, birthTime: time, gender: 'male', region: '서울', depthMode: 'STANDARD' } as Parameters<MabosalSessionEngine['createSession']>[0]).data;
      const ctx = extractReportContext({ ...appState.getState(), sessionState: session } as AppStateData);
      const counts: Record<string, number> = { 목: ctx.woodCount, 화: ctx.fireCount, 토: ctx.earthCount, 금: ctx.metalCount, 수: ctx.waterCount };
      expect(ctx.dominantCount).toBe(counts[ctx.dominantElement.charAt(0)]);
      expect(ctx.secondaryCount).toBe(counts[ctx.secondaryElement.charAt(0)]);
      expect(ctx.secondaryElement).not.toBe(ctx.dominantElement);
    }
  });
});
