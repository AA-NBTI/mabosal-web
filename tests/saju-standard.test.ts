import { describe, expect, it } from 'vitest';
import { CalendarEngine } from '../src/modules/calendar/calendar-engine.js';
import { PillarEngine } from '../src/modules/pillar/pillar-engine.js';
import { StrengthEngine } from '../src/modules/saju-core/strength-engine.js';
import { resolveYongshinFromPillars } from '../src/modules/saju-core/yongshin-resolver.js';
import { SinsalCoreEngine } from '../src/modules/sinsal/sinsal-core-engine.js';
import { SinsalActivationEngine } from '../src/modules/sinsal/sinsal-activation-engine.js';
import { detectBranchSinsals } from '../src/modules/life-analysis/life-analysis-warehouse.js';
import { moduleRegistry } from '../src/modules/modular/module-registry.js';
import { SajuDynamicAnalyzer } from '../src/modules/production/saju-dynamic-analyzer.js';
import { prescriptionEngine } from '../src/modules/prescription/prescription-engine.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { buildDynamicMonthlyScores, extractReportContext } from '../src/frontend/components/tier-templates.js';
import { describeYearFlow } from '../src/frontend/modules/month-flow/index.js';
import { buildYearFlow } from '../src/modules/luck/month-flow-engine.js';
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
    const active = new SinsalActivationEngine().evaluateActivation(sinsal.calculateNatalSinsals(SKY), SKY, {
      month: { stem: '을', branch: '사' },
    } as Parameters<SinsalActivationEngine['evaluateActivation']>[2]);
    expect(active.filter(s => s.activationByMonth).map(s => s.name)).toEqual(['역마살']);
  });

  it('스카이: 행운달 다섯, 마기달 다섯이고 마기달은 모두 원숭이나 토끼를 건드린다', () => {
    const year = classifyLuckMonths({ pillars: SKY, ...resolveYongshinFromPillars(SKY) });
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
    const noHour = classifyLuckMonths({ pillars: { ...SKY, hour: null }, yongshin: '화', gishin: '수' });
    expect(noHour.months.map(m => m.kind)).toEqual(year.months.map(m => m.kind));
  });

  it('행운달·마기달: 구분마다 까닭이 있고, 가장 좋은 달과 조심할 달은 그 안에서 나온다', () => {
    for (const { date, time } of people) {
      const p = pillarsOf(date, time);
      const year = classifyLuckMonths({ pillars: p, ...resolveYongshinFromPillars(p) });
      expect(year.counts.lucky + year.counts.magi + year.counts.plain).toBe(12);
      for (const m of year.months) {
        if (m.kind === 'lucky') expect(m.helps.length).toBeGreaterThan(0);
        if (m.kind === 'magi') expect(['clash', 'gwimun', 'wonjin']).toContain(m.hits[0].type);
      }
      const session = new MabosalSessionEngine().createSession({ birthDate: date, birthTime: time, gender: 'male', region: '서울', depthMode: 'STANDARD' } as Parameters<MabosalSessionEngine['createSession']>[0]).data;
      const months = buildDynamicMonthlyScores({ ...appState.getState(), sessionState: session, productOutputSet: null } as AppStateData, 2027);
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

  it('용신은 보고서, 모듈, 분석기, 처방이 모두 같다', () => {
    for (const { date, time } of people.slice(0, 60)) {
      const p = pillarsOf(date, time);
      const rule = resolveYongshinFromPillars(p);
      const input = { birthDate: date, birthTime: time, isUnknownTime: false, gender: 'male', calendarType: 'solar' };
      const run = (id: string) => moduleRegistry.executeSingleModule(
        id as Parameters<typeof moduleRegistry.executeSingleModule>[0],
        input as Parameters<typeof moduleRegistry.executeSingleModule>[1]).data as Record<string, unknown>;
      expect(run('EOKBU')).toMatchObject({ yongsin: rule.yongshin, heesin: rule.heeshin });
      expect(run('PRESCRIPTION').remedyElement).toBe(rule.yongshin);
      const ganji = [p.year, p.month, p.day, p.hour].map(x => `${x?.stem}${x?.branch}`).join(' ');
      expect(SajuDynamicAnalyzer.analyze(ganji).yongshin.eokbu).toMatchObject({ primary: rule.yongshin, secondary: rule.heeshin });
      const first = prescriptionEngine.generatePrescription({ pillars: p }).prescriptions.find(x => x.prescriptionId.includes('EOKBU'));
      expect(first?.targetElement).toBe(rule.yongshin);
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
      const ctx = extractReportContext({ ...appState.getState(), sessionState: session, productOutputSet: null } as AppStateData);
      const counts: Record<string, number> = { 목: ctx.woodCount, 화: ctx.fireCount, 토: ctx.earthCount, 금: ctx.metalCount, 수: ctx.waterCount };
      expect(ctx.dominantCount).toBe(counts[ctx.dominantElement.charAt(0)]);
      expect(ctx.secondaryCount).toBe(counts[ctx.secondaryElement.charAt(0)]);
      expect(ctx.secondaryElement).not.toBe(ctx.dominantElement);
    }
  });
});
