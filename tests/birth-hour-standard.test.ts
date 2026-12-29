import { describe, expect, it } from 'vitest';
import { CalendarEngine } from '../src/modules/calendar/calendar-engine.js';
import { PillarEngine } from '../src/modules/pillar/pillar-engine.js';
import { GunghapEngine } from '../src/modules/chemistry/gunghap-engine.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { convertLunarToSolar } from '../src/modules/phase17_25/lunar-calendar.js';
import { SIJIN_OPTIONS, detectSijin } from '../src/frontend/components/sijin.js';

/** 태어난 시간의 서비스 기준을 고정한다. 기준 샘플은 스카이(음력 1975-11-02 야자시). */
const calendar = new CalendarEngine();
const pillar = new PillarEngine();
const chart = (birth_date: string, birth_time: string | null) => {
  const cal = calendar.execute({ birth_date, birth_time }).data;
  const out = pillar.execute(cal).data;
  const p = out.four_pillars;
  return { cal, out, names: [p.year.name, p.month.name, p.day.name, p.hour?.name ?? null] };
};
const SKY = convertLunarToSolar(1975, 11, 2, false).dateString;
const SKY_CHART = ['을묘', '정해', '갑신', '병자'];

describe('태어난 시간 기준', () => {
  it('스카이는 갑신일 병자시다', () => {
    expect(SKY).toBe('1975-12-04');
    expect(chart(SKY, '23:00').names).toEqual(SKY_CHART);
    expect(chart(SKY, '23:59').names).toEqual(SKY_CHART);
  });

  it('밤 12시부터 새 일주이고, 시주는 이어진다', () => {
    expect(chart('1975-12-05', '00:00').names).toEqual(['을묘', '정해', '을유', '병자']);
  });

  it('시간을 모르면 여섯 글자로만 푼다', () => {
    expect(chart(SKY, null).names).toEqual(['을묘', '정해', '갑신', null]);
  });

  it('경계에 걸려도 같은 규칙으로 후보를 만든다', () => {
    const hours = (time: string) =>
      chart(SKY, time).out.boundary_analysis.candidates.map(c => c.pillars.hour?.name);
    expect(hours('23:05')).toEqual(['병자', '을해']);
    expect(hours('22:55')).toEqual(['을해', '병자']);
    expect(hours('00:55')).toEqual(['갑자', '을축']);
    expect(hours('01:05')).toEqual(['을축', '갑자']);
  });

  it('서머타임이면 보정한 시각으로 야자시를 가린다', () => {
    const summer = chart('1988-07-10', '00:30');
    expect(summer.cal.hour_boundary.effectiveTimeFormatted).toBe('23:30');
    expect(summer.cal.day_boundary.sajuDate).toBe('1988-07-09');
    expect(summer.names[2]).toBe(chart('1988-07-09', '12:00').names[2]);
    expect(summer.cal.hour_boundary.isLateNightJa).toBe(true);
  });

  it('궁합도 같은 사주를 쓴다', () => {
    const gunghap = new GunghapEngine();
    for (const [date, time] of [[SKY, '23:40'], ['1990-01-15', '10:00'], ['1984-02-03', null], ['2001-07-06', '00:10']] as const) {
      const g = gunghap.deriveFourPillars({ name: '스카이', gender: 'male', birthDate: date, birthTime: time });
      const name = (p?: { stem: string; branch: string }) => (p ? p.stem + p.branch : null);
      expect([name(g.year), name(g.month), name(g.day), name(g.hour)]).toEqual(chart(date, time).names);
    }
  });

  it('궁합 상대방을 음력으로 넣어도 같은 사주다', () => {
    const sky = new GunghapEngine().deriveFourPillars({
      name: '스카이', gender: 'male', birthDate: '1975-11-02', birthTime: '23:40', calendarType: 'lunar',
    });
    expect([sky.year, sky.month, sky.day, sky.hour].map(p => `${p?.stem}${p?.branch}`)).toEqual(SKY_CHART);
  });

  it('보고서 세션도 같은 사주를 쓴다', () => {
    const session = new MabosalSessionEngine().createSession({
      birthDate: SKY, birthTime: '23:40', isUnknownTime: false, gender: 'male', calendarType: 'solar', isLeapMonth: false,
    } as never);
    const p = session.data?.fact?.four_pillars;
    expect(p?.day.name).toBe('갑신');
  });

  it('시간표는 하루를 빈틈없이 덮고, 대표 시각은 엔진과 같은 시진이다', () => {
    const covered = SIJIN_OPTIONS.reduce((sum, s) => sum + s.endMin - s.startMin + 1, 0);
    expect(covered).toBe(24 * 60);
    for (const s of SIJIN_OPTIONS) {
      expect(detectSijin(s.sampleTime)?.code).toBe(s.code);
      const branch = chart('2010-03-15', s.sampleTime).cal.hour_boundary.branch;
      expect(s.name.replace(/^[조야]/, '')).toBe(`${branch}시`);
    }
  });
});
