/**
 * 계산이 "맞는지" 지키는 시험. 우리 값을 적어 둔 것이 아니라 바깥의 공인 값과 견준다.
 * 여기서 실패하면 엔진이 틀린 것이다. 아래 값을 고쳐 통과시키지 않는다.
 *
 * 절기: 일본 국립천문대 역계산실(eco.mtk.nao.ac.jp, UT+9h). 우리 표준시와 같다
 * 음력: 국제 표준 달력 자료(ICU dangi), 표준시와 서머타임: 세계 시간대 자료(tz Asia/Seoul)
 */
import { describe, expect, it } from 'vitest';
import { CalendarEngine } from '../src/modules/calendar/calendar-engine.js';
import { readKoreanClock } from '../src/modules/calendar/korea-timezone.js';
import { getYearSolarTerms } from '../src/modules/calendar/solar-term-engine.js';
import { convertLunarToSolar, convertSolarToLunar } from '../src/modules/phase17_25/lunar-calendar.js';
import { PillarEngine } from '../src/modules/pillar/pillar-engine.js';

const OFFICIAL: Record<number, string> = {
  1949: '01-06 00:41=285,01-20 18:09=300,02-04 12:23=315,02-19 08:27=330,03-06 06:39=345,03-21 07:48=0,04-05 11:52=15,04-20 19:17=30,05-06 05:37=45,05-21 18:51=60,06-06 10:07=75,06-22 03:03=90,07-07 20:32=105,07-23 13:57=120,08-08 06:15=135,08-23 20:48=150,09-08 08:54=165,09-23 18:06=180,10-09 00:11=195,10-24 03:03=210,11-08 03:00=225,11-23 00:16=240,12-07 19:33=255,12-22 13:23=270',
  1957: '01-05 23:10=285,01-20 16:39=300,02-04 10:55=315,02-19 06:58=330,03-06 05:10=345,03-21 06:16=0,04-05 10:19=15,04-20 17:41=30,05-06 03:58=45,05-21 17:10=60,06-06 08:25=75,06-22 01:20=90,07-07 18:48=105,07-23 12:15=120,08-08 04:32=135,08-23 19:08=150,09-08 07:12=165,09-23 16:26=180,10-08 22:30=195,10-24 01:24=210,11-08 01:20=225,11-22 22:39=240,12-07 17:56=255,12-22 11:49=270',
  1975: '01-06 08:18=285,01-21 01:36=300,02-04 19:59=315,02-19 15:50=330,03-06 14:06=345,03-21 14:57=0,04-05 19:01=15,04-21 02:07=30,05-06 12:27=45,05-22 01:24=60,06-06 16:42=75,06-22 09:26=90,07-08 02:59=105,07-23 20:22=120,08-08 12:45=135,08-24 03:24=150,09-08 15:33=165,09-24 00:55=180,10-09 07:02=195,10-24 10:06=210,11-08 10:03=225,11-23 07:31=240,12-08 02:46=255,12-22 20:46=270',
  1984: '01-06 12:41=285,01-21 06:05=300,02-05 00:19=315,02-19 20:16=330,03-05 18:25=345,03-20 19:24=0,04-04 23:22=15,04-20 06:38=30,05-05 16:51=45,05-21 05:58=60,06-05 21:09=75,06-21 14:02=90,07-07 07:29=105,07-23 00:58=120,08-07 17:18=135,08-23 08:00=150,09-07 20:10=165,09-23 05:33=180,10-08 11:43=195,10-23 14:46=210,11-07 14:46=225,11-22 12:11=240,12-07 07:28=255,12-22 01:23=270',
  1990: '01-05 23:33=285,01-20 17:02=300,02-04 11:14=315,02-19 07:14=330,03-06 05:19=345,03-21 06:19=0,04-05 10:13=15,04-20 17:27=30,05-06 03:35=45,05-21 16:37=60,06-06 07:46=75,06-22 00:33=90,07-07 18:00=105,07-23 11:22=120,08-08 03:46=135,08-23 18:21=150,09-08 06:37=165,09-23 15:55=180,10-08 22:14=195,10-24 01:14=210,11-08 01:23=225,11-22 22:47=240,12-07 18:14=255,12-22 12:07=270',
  2027: '01-05 23:10=285,01-20 16:30=300,02-04 10:46=315,02-19 06:33=330,03-06 04:40=345,03-21 05:25=0,04-05 09:17=15,04-20 16:18=30,05-06 02:25=45,05-21 15:18=60,06-06 06:26=75,06-21 23:11=90,07-07 16:37=105,07-23 10:05=120,08-08 02:27=135,08-23 17:14=150,09-08 05:28=165,09-23 15:02=180,10-08 21:17=195,10-24 00:33=210,11-08 00:39=225,11-22 22:16=240,12-07 17:38=255,12-22 11:42=270',
};

const pillarsOf = (birth_date: string, birth_time: string): string => {
  const calendar = new CalendarEngine().execute({ birth_date, birth_time }).data;
  const p = new PillarEngine().execute(calendar).data.four_pillars;
  return [p.year, p.month, p.day, p.hour!].map(x => x.stem + x.branch).join(' ');
};

describe('절기 시각', () => {
  for (const [year, rows] of Object.entries(OFFICIAL)) {
    it(`${year}년 24절기가 공인 값과 1분 안으로 맞는다`, () => {
      const terms = getYearSolarTerms(Number(year));
      const official = rows.split(',').map(row => /^(\S+) (\S+)=(\d+)$/.exec(row)!);
      expect(official).toHaveLength(24);
      for (const [, day, time, degree] of official) {
        const term = terms.find(t => t.solarLongitudeDeg === Number(degree))!;
        const gap = Math.abs(term.exactDateTimeUTC.getTime() - Date.parse(`${year}-${day}T${time}:00+09:00`)) / 60_000;
        expect(gap, `${year} ${term.termName} ${term.kst.formatted}`).toBeLessThanOrEqual(1);
      }
    });
  }
});

describe('음력', () => {
  it('1912~2050년 날짜와 윤달이 국제 표준 달력 자료와 같다', () => {
    const format = new Intl.DateTimeFormat('en-u-ca-dangi', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' });
    const wrong: string[] = [];
    for (let t = Date.UTC(1912, 1, 18); t <= Date.UTC(2050, 11, 31); t += 2 * 86_400_000) {
      const date = new Date(t);
      const iso = date.toISOString().slice(0, 10);
      // 2017년 2월 26일 23시 58분의 합삭을 ICU는 다음 날로 본다. 우리 역서는 26일이 음력 2월 1일이다
      if (iso >= '2017-02-26' && iso <= '2017-03-27') continue;
      const parts = Object.fromEntries(format.formatToParts(date).map(p => [p.type, p.value])) as Record<string, string>;
      const ours = convertSolarToLunar(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
      const same = ours.lunarYear === Number(parts.relatedYear ?? parts.year) && ours.lunarMonth === parseInt(parts.month!, 10)
        && ours.lunarDay === Number(parts.day) && ours.isLeapMonth === /bis/.test(parts.month!);
      if (!same) wrong.push(iso);
      if (convertLunarToSolar(ours.lunarYear, ours.lunarMonth, ours.lunarDay, ours.isLeapMonth).dateString !== iso) wrong.push(`${iso} 되돌리기`);
    }
    expect(wrong).toEqual([]);
  });
});

describe('표준시와 서머타임', () => {
  it('1948~1990년 태어난 순간이 세계 시간대 자료와 같다', () => {
    const format = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', timeZoneName: 'longOffset' });
    const wrong: string[] = [];
    for (let t = Date.UTC(1948, 0, 1, 3); t < Date.UTC(1991, 0, 1); t += 86_400_000) {
      const [date, time] = new Date(t).toISOString().split('T') as [string, string];
      for (const clock of ['05:10', time.slice(0, 5), '21:40']) {
        if (clock === '03:00') continue;
        const ours = readKoreanClock(date, clock);
        const [, hours, minutes] = /GMT\+(\d+):(\d+)/.exec(format.format(ours.utc))!;
        if (ours.standardOffsetMinutes + ours.dstOffsetMinutes !== Number(hours) * 60 + Number(minutes)) wrong.push(`${date} ${clock}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});

describe('절기 가까이 태어난 사람의 기둥', () => {
  it('입춘 앞뒤로 해와 달이 바르게 갈린다 (1984년 입춘은 2월 5일 0시 19분)', () => {
    expect(pillarsOf('1984-02-04', '23:40')).toBe('계해 을축 무진 갑자');
    expect(pillarsOf('1984-02-05', '00:30')).toBe('갑자 병인 기사 갑자');
  });

  it('1954~1961년은 30분 느린 표준시로 절기를 가린다 (1957년 입추는 그때 시계로 8월 8일 4시 2분, 서머타임으로 5시 2분)', () => {
    expect(pillarsOf('1957-08-08', '04:50').split(' ')[1]).toBe('정미');
    expect(pillarsOf('1957-08-08', '05:10').split(' ')[1]).toBe('무신');
  });

  it('1950년 4월은 서머타임이라 0시 20분이 전날 밤 11시대다', () => {
    expect(pillarsOf('1950-04-06', '00:20').split(' ')[2]).toBe('경오');
  });
});
