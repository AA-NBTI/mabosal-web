/**
 * 다섯 사람의 기준값: 처음 엔진을 확인할 때 굳힌 값을 지금 쓰는 엔진으로 확인한다.
 * 여기서 실패하면 계산이 바뀐 것이다. 값을 고쳐 통과시키지 말고 docs/saju-standard.md 부터 본다.
 */

import { describe, expect, it } from 'vitest';
import { classifyGeokguk } from '../src/core/myeongli-rule-spec.js';
import type { EarthlyBranch, FourPillars, HeavenlyStem } from '../src/core/types.js';
import { CalendarEngine } from '../src/modules/calendar/calendar-engine.js';
import { AnnualMonthlyDailyEngine } from '../src/modules/luck/annual-monthly-daily.js';
import { PillarEngine } from '../src/modules/pillar/pillar-engine.js';
import { convertLunarToSolar, standardizeBirthDate } from '../src/modules/phase17_25/lunar-calendar.js';
import type { RawBirthInput } from '../src/modules/phase17_25/types.js';
import { DaewoonEngine } from '../src/modules/saju-core/daewoon-engine.js';
import { StrengthEngine } from '../src/modules/saju-core/strength-engine.js';
import { resolveYongshinFromPillars } from '../src/modules/saju-core/yongshin-resolver.js';
import { incomingRelations, natalRelations } from '../src/modules/saju-ledger/ledger.js';
import { SinsalCoreEngine } from '../src/modules/sinsal/sinsal-core-engine.js';

const PEOPLE = [
  {
    date: '1992-03-15', time: '08:30', gender: 'male', pillars: '임신 계묘 경인 경진', geokguk: '정재격', strength: '신약',
    direction: '순행', number: 7, now: '병오', order: 3, daewoon: '갑진 을사 병오 정미 무신 기유 경술 신해 임자 계축',
    relations: ['충 인신', '원진 묘신', '귀문 묘신', '해 묘진'],
  },
  {
    date: '1988-12-10', time: '14:00', gender: 'female', pillars: '무진 갑자 기해 신미', geokguk: '편재격', strength: '신약',
    direction: '역행', number: 1, now: '경신', order: 4, daewoon: '계해 임술 신유 경신 기미 무오 정사 병진 을묘 갑인',
    relations: ['천간합 갑기', '삼합(반합) 자진', '해 자미', '원진 자미', '원진 진해', '귀문 진해'],
  },
  {
    date: '1995-05-20', time: '18:30', gender: 'male', pillars: '을해 신사 신해 정유', geokguk: '정관격', strength: '신약',
    direction: '역행', number: 5, now: '무인', order: 3, daewoon: '경진 기묘 무인 정축 병자 을해 갑술 계유 임신 신미',
    relations: ['충 사해', '충 사해', '형 해해'],
  },
  {
    date: '1982-04-05', time: '06:00', gender: 'male', pillars: '임술 계묘 무오 을묘', geokguk: '정관격', strength: '신약',
    direction: '순행', number: 1, now: '무신', order: 5, daewoon: '갑진 을사 병오 정미 무신 기유 경술 신해 임자 계축',
    relations: ['육합 묘술', '육합 묘술', '파 묘오', '파 묘오'],
  },
  {
    date: '1986-08-15', time: '16:00', gender: 'male', pillars: '병인 병신 신묘 병신', geokguk: '월겁격', strength: '중화',
    direction: '순행', number: 8, now: '경자', order: 4, daewoon: '정유 무술 기해 경자 신축 임인 계묘 갑진 을사 병오',
    relations: ['충 인신', '충 인신', '원진 묘신', '원진 묘신', '귀문 묘신', '귀문 묘신'],
  },
] as const;
type Person = (typeof PEOPLE)[number];

const calendar = new CalendarEngine();
const pillarEngine = new PillarEngine();
const daewoonEngine = new DaewoonEngine();
const luck = new AnnualMonthlyDailyEngine();

const pillarsAt = (date: string, time: string | null): FourPillars => pillarEngine.execute(calendar.execute({
  birth_date: date, birth_time: time, calendar_type: 'solar', is_leap_month: false, region: 'Seoul',
}).data).data.four_pillars;
const textOf = (p: FourPillars): string =>
  [p.year, p.month, p.day, p.hour].filter(x => x !== null).map(x => `${x.stem}${x.branch}`).join(' ');
const daewoonOf = (person: Person, currentDate: string) => {
  const p = pillarsAt(person.date, person.time);
  const [birthYear, birthMonth, birthDay] = person.date.split('-').map(Number);
  const [birthHour, birthMinute] = person.time.split(':').map(Number);
  return daewoonEngine.calculateDaewoon({
    currentDate, birthYear, birthMonth, birthDay, birthHour, birthMinute, gender: person.gender,
    yearStem: p.year.stem, monthStem: p.month.stem, monthBranch: p.month.branch,
  });
};
/** 글자 차례와 상관없이 견준다 */
const key = (kind: string, letters: string): string => `${kind} ${[...letters.replace(/·/g, '')].sort().join('')}`;
const relationsOf = (p: FourPillars): string[] => natalRelations(p).map(r => key(r.kind, r.letters));

describe('다섯 사람의 기준값', () => {
  it.each(PEOPLE)('$date: 여덟 글자, 격국, 강약이 그대로다', person => {
    const p = pillarsAt(person.date, person.time);
    expect(textOf(p)).toBe(person.pillars);
    const stems: HeavenlyStem[] = [p.year.stem, p.month.stem, ...(p.hour ? [p.hour.stem] : [])];
    expect(classifyGeokguk(p.day.stem, p.month.branch, stems).name).toBe(person.geokguk);
    const strength = new StrengthEngine().calculate(p);
    expect(strength.classification).toContain(person.strength);
    const weighted = strength.deukRyeongScore * 0.4 + strength.deukJiScore * 0.3 + strength.deukSeScore * 0.3;
    expect(strength.totalStrengthScore).toBeCloseTo(weighted, 1);
  });

  it.each(PEOPLE)('$date: 대운 방향, 대운수, 열 대운, 지금 대운이 그대로다', person => {
    const result = daewoonOf(person, '2026-10-03');
    expect(result.direction).toBe(person.direction);
    expect(result.daewoonNumber).toBe(person.number);
    expect(result.pillars.map(x => x.ganji).join(' ')).toBe(person.daewoon);
    result.pillars.forEach((x, i) => expect([x.startAge, x.endAge]).toEqual([person.number + i * 10, person.number + i * 10 + 9]));
    expect(result.currentDaewoon.ganji).toBe(person.now);
    expect(result.currentDaewoonOrder).toBe(person.order);
  });

  it.each(PEOPLE)('$date: 글자 사이의 관계가 빠지지 않고, 겹친 만큼 나온다', person => {
    const found = relationsOf(pillarsAt(person.date, person.time));
    const count = (list: readonly string[], item: string) => list.filter(x => x === item).length;
    const wanted = person.relations.map(r => key(r.slice(0, r.lastIndexOf(' ')), r.slice(r.lastIndexOf(' ') + 1)));
    for (const item of new Set(wanted)) expect(`${item} × ${count(found, item)}`).toBe(`${item} × ${count(wanted, item)}`);
  });

  it('없는 관계는 만들지 않는다 (진과 미는 파가 아니다)', () => {
    expect(relationsOf(pillarsAt('1988-12-10', '14:00')).filter(r => r.startsWith('파'))).toEqual([]);
  });

  it('해에서 들어온 글자의 관계를 따로 가린다 (2026년 병오)', () => {
    const found = incomingRelations(pillarsAt('1982-04-05', '06:00'), '병', '오').map(r => key(r.kind, r.letters));
    expect(found).toContain(key('삼합(반합)', '오술'));
    expect(found).toContain(key('형', '오오'));
  });

  it('약한 기토의 용신은 화, 희신은 토다', () => {
    expect(resolveYongshinFromPillars(pillarsAt('1988-12-10', '14:00'))).toMatchObject({ yongshin: '화', heeshin: '토' });
  });

  it('신살 스물다섯 가지를 모두 따진다', () => {
    expect(new SinsalCoreEngine().calculateNatalSinsals(pillarsAt('1988-12-10', '14:00'))).toHaveLength(25);
  });
});

describe('때에 따른 기준값', () => {
  it.each([
    [0, '2012-05-01', '을사', 2], [1, '2005-06-15', '임술', 2], [4, '2015-08-01', '기해', 3],
    [0, '2030-05-01', '정미', 4], [1, '2032-01-01', '기미', 5], [3, '2035-08-15', '기유', 6],
  ] as const)('지난 대운과 다가올 대운을 바르게 찾는다 (%i번, %s)', (index, date, ganji, order) => {
    const result = daewoonOf(PEOPLE[index], date);
    expect([result.currentDaewoon.ganji, result.currentDaewoonOrder]).toEqual([ganji, order]);
  });

  it('대운은 시작하는 날에 바뀐다', () => {
    const start = daewoonOf(PEOPLE[0], '2026-10-03').pillars[2].startDate;
    const shift = (days: number) => new Date(Date.parse(`${start}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
    expect([shift(-1), shift(0), shift(1)].map(d => daewoonOf(PEOPLE[0], d).currentDaewoon.ganji)).toEqual(['을사', '병오', '병오']);
  });

  it('해의 간지가 맞다', () => {
    const years = { 1982: '임술', 1986: '병인', 1988: '무진', 1992: '임신', 1995: '을해', 2024: '갑진', 2025: '을사', 2026: '병오', 2027: '정미', 2028: '무신' };
    for (const [year, name] of Object.entries(years)) expect(luck.getAnnualLuck(Number(year)).name).toBe(name);
  });

  it('입춘 앞은 축월, 뒤는 인월이다', () => {
    expect(luck.getMonthlyLuck(2026, new Date(Date.UTC(2026, 0, 15, 3))).branch).toBe('축');
    expect(luck.getMonthlyLuck(2026, new Date(Date.UTC(2026, 1, 15, 3))).branch).toBe('인');
  });

  it('시진이 정시에 바뀌고 밤 11시대는 그날의 일주를 지킨다', () => {
    const hours: Array<[string, EarthlyBranch]> = [
      ['00:00', '자'], ['00:59', '자'], ['01:00', '축'], ['01:59', '축'], ['02:00', '축'], ['02:59', '축'],
      ['03:00', '인'], ['11:59', '오'], ['12:00', '오'], ['22:59', '해'], ['23:00', '자'], ['23:59', '자'],
    ];
    const noon = pillarsAt('2026-05-15', '12:00').day;
    for (const [time, branch] of hours) {
      const p = pillarsAt('2026-05-15', time);
      expect(p.hour?.branch).toBe(branch);
      expect(p.day).toMatchObject({ stem: noon.stem, branch: noon.branch });
    }
  });

  it('태어난 시간을 모르면 시주를 지어내지 않는다', () => {
    expect(pillarsAt('1988-12-10', null).hour).toBeNull();
  });
});

describe('적은 생일을 양력으로 바꾸기', () => {
  it.each([
    [1984, 10, 1, true, '1984-11-23'], [1990, 5, 5, false, '1990-05-28'], [1993, 3, 1, true, '1993-04-22'],
  ] as const)('음력 %i년 %i월 %i일 (윤달 %s)은 양력 %s', (year, month, day, leap, solar) => {
    expect(convertLunarToSolar(year, month, day, leap).dateString).toBe(solar);
  });

  it('적은 내용은 그대로 남긴다', () => {
    const lunar: RawBirthInput = {
      calendar_type: 'lunar', is_leap_month: false, birth_year: 1995, birth_month: 8, birth_day: 15,
      birth_time: '14:30', is_time_unknown: false, birth_city: '부산', gender: 'female',
    };
    const converted = standardizeBirthDate(lunar);
    expect(converted.solar_date_string).toBe('1995-09-09');
    expect(converted.original_input).toMatchObject({ gender: 'female', calendar_type: 'lunar', birth_city: '부산' });

    const noTime = standardizeBirthDate({
      ...lunar, calendar_type: 'solar', birth_year: 2000, birth_month: 1, birth_day: 1, birth_time: null, is_time_unknown: true,
    });
    expect(noTime.solar_date_string).toBe('2000-01-01');
    expect(noTime.original_input).toMatchObject({ birth_time: null, is_time_unknown: true });
  });
});
