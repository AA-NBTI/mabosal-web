/**
 * 결과 잠금: 택일, 손 없는 날, 태어난 곳의 시각, 궁합, 감정서.
 * 여기서 실패하면 손님이 보는 결과가 바뀐다는 뜻이다. 값을 고쳐 통과시키지 말고,
 * 무엇이 왜 바뀌는지 대표에게 먼저 확인받은 뒤 docs/saju-standard.md 와 함께 고친다.
 */
import { describe, expect, it } from 'vitest';
import { compareBirthPlaceTime } from '../src/modules/birth-place-time/index.js';
import { gunghapEngine, type PersonBirthInput } from '../src/modules/chemistry/gunghap-engine.js';
import { readDay } from '../src/modules/daily-fortune/auspicious-day-engine.js';
import { DailyFortuneEngine } from '../src/modules/daily-fortune/daily-fortune-engine.js';
import { readSajuPerson } from '../src/modules/saju-core/person.js';
import { friendlyZodiacs, strainedZodiacs } from '../src/modules/saju-core/lookup.js';
import { buildSajuReport } from '../src/modules/saju-report/index.js';
import { TAEKIL_PURPOSES, pickCoupleDays, pickPurposeDays, readSonFree, type TaekilPerson } from '../src/modules/taekil/index.js';

const SKY: TaekilPerson = { dayStem: '갑', dayBranch: '신', otherBranches: ['묘', '해', '자'], yongshin: '화', heeshin: '금', gender: 'male' };
const OTHER: TaekilPerson = { dayStem: '임', dayBranch: '오', otherBranches: ['오', '사'], yongshin: '금', heeshin: '수', gender: 'female' };

describe('하는 일마다 좋은 날', () => {
  it('스카이의 2027년 날짜가 그대로다', () => {
    const first = (purpose: (typeof TAEKIL_PURPOSES)[number]): string => pickPurposeDays(2027, purpose, SKY).slice(0, 3).map(m => m.days.map(d => d.date.slice(5)).join(' ')).join(' | ');
    expect(Object.fromEntries(TAEKIL_PURPOSES.map(p => [p, first(p)]))).toEqual({
      contract: '02-06 02-14 02-26 | 03-10 03-14 04-03 | 04-07 04-15 04-27',
      opening: '02-06 02-09 02-27 | 03-11 03-28 03-29 | 04-07 04-10 04-28',
      moving: '02-06 02-15 02-26 | 03-16 03-17 03-26 | 04-15 04-16 05-05',
      meeting: '02-06 02-09 02-18 | 03-10 03-11 03-14 | 04-07 04-10 04-19',
      exam: '02-11 02-21 02-26 | 03-22 04-02 04-03 | 04-11 04-12 04-23',
    });
  });

  it('고른 날에는 태어난 날과의 충이 없고, 이사 날은 모두 손 없는 날이며, 달마다 셋을 넘지 않는다', () => {
    for (const purpose of TAEKIL_PURPOSES) for (const month of pickPurposeDays(2027, purpose, SKY)) {
      expect(month.days.length).toBeLessThanOrEqual(3);
      for (const d of month.days) {
        expect(readDay(d.ganji[0] as '갑', d.ganji[1] as '자', month.monthBranch, SKY).clash).toBe(false);
        expect(d.reasons.length).toBeGreaterThan(0);
        if (purpose === 'moving') expect(readSonFree(d.date).free).toBe(true);
      }
    }
  });

  it('두 사람의 날은 누구를 먼저 넣어도 같다', () => {
    const dates = (a: TaekilPerson, b: TaekilPerson): string[] => pickCoupleDays(2027, a, b).flatMap(m => m.days.map(d => d.date));
    expect(dates(SKY, OTHER)).toEqual(dates(OTHER, SKY));
  });
});

describe('손 없는 날', () => {
  it.each([
    ['2027-01-01', 11, 24, '남쪽'], ['2027-02-06', 12, 30, null], ['2027-02-15', 1, 9, null], ['2028-07-20', 5, 28, '북쪽'],
  ] as const)('%s', (date, lunarMonth, lunarDay, direction) => {
    expect(readSonFree(date)).toMatchObject({ lunarMonth, lunarDay, direction, free: direction === null });
  });
});

describe('태어난 곳의 시각', () => {
  it.each([
    ['1975-12-04', '23:40', undefined, 'same', '자'], // 스카이
    ['1990-07-15', '15:10', '서울', 'changed', '미'],
    ['1990-07-15', '15:27', undefined, 'depends', '미신'],
    ['1958-06-10', '09:05', undefined, 'same', '진'], // 옛 표준시와 서머타임
    ['1988-07-01', '11:50', undefined, 'same', '사'], // 서머타임
  ] as const)('%s %s', (date, time, region, verdict, branches) => {
    const result = compareBirthPlaceTime(date, time, region)!;
    expect([result.verdict, result.localBranches.join('')]).toEqual([verdict, branches]);
  });
  it('시간을 모르면 견주지 않는다', () => expect(compareBirthPlaceTime('1975-12-04', null)).toBeNull());
});

describe('궁합', () => {
  const sky: PersonBirthInput = { name: '스카이', gender: 'male', birthDate: '1975-12-04', birthTime: '23:40' };
  it.each([
    ['1978-05-20', '10:20', 'help', 'help,plain,plain,help,plain'],
    ['1980-08-08', '06:30', 'plain', 'help,plain,hard,plain,help'],
    ['1977-02-14', '13:00', 'plain', 'help,hard,plain,help,plain'],
  ])('스카이와 %s의 판정이 그대로다', (birthDate, birthTime, verdict, seats) => {
    const result = gunghapEngine.calculate(sky, { name: '상대', gender: 'female', birthDate, birthTime }, '2027-01-02');
    expect([result.verdict, result.seats.map(s => s.side).join(',')]).toEqual([verdict, seats]);
    expect(JSON.stringify(result)).not.toMatch(/undefined|null|\d+점|\d등급/);
  });
});

describe('감정서', () => {
  it('성격·재물·직업·연애 네 장은 누구에게나 넉넉한 길이로 나오고, 같은 문장을 되풀이하지 않는다', () => {
    for (let i = 0; i < 40; i++) {
      const birthDate = new Date(Date.UTC(1950 + (i * 7) % 56, (i * 5) % 12, 1 + (i * 11) % 28)).toISOString().slice(0, 10);
      const { text } = buildSajuReport({ name: '손님', birthDate, birthTime: i % 6 === 0 ? null : `${String((i * 5) % 24).padStart(2, '0')}:20`, gender: i % 2 ? 'male' : 'female', year: 2027 });
      const parts = text.split(/={46}\n/);
      for (const title of ['9. 성격과 기질', '10. 재물', '11. 직업과 명예', '12. 연애와 배우자']) {
        const body = parts[parts.indexOf(`${title}\n`) + 1]!;
        const size = body.replace(/\s/g, '').length;
        expect(size, `${birthDate} ${title}`).toBeGreaterThanOrEqual(1050);
        expect(size, `${birthDate} ${title}`).toBeLessThanOrEqual(1600);
        expect(body).not.toMatch(/undefined|NaN|반드시|무조건|점수/);
        const sentences = body.split(/(?<=[.?])\s+/).filter(t => t.length > 15);
        expect(new Set(sentences).size, `${birthDate} ${title} 겹치는 문장`).toBe(sentences.length);
      }
    }
  });

  it('대운과 열두 달은 한 사람 안에서 같은 문장을 되풀이하지 않고, 지나온 때도 저마다 다르게 푼다', () => {
    for (let i = 0; i < 60; i++) {
      const birthDate = new Date(Date.UTC(1940 + (i * 7) % 80, (i * 5) % 12, 1 + (i * 11) % 28)).toISOString().slice(0, 10);
      const { text } = buildSajuReport({ name: '손님', birthDate, birthTime: i % 6 === 0 ? null : `${String((i * 5) % 24).padStart(2, '0')}:20`, gender: i % 2 ? 'male' : 'female', year: 2027 });
      const parts = text.split(/={46}\n/);
      const body = parts[parts.findIndex(t => t.startsWith('17. 대운')) + 1]!;
      expect(body).not.toMatch(/undefined|NaN|\{[NEF]|반드시|무조건/);
      const sentences = body.split(/(?<=[.?])\s+/).filter(t => t.length > 15 && !t.startsWith('- '));
      expect(sentences.filter((t, k) => sentences.indexOf(t) !== k), birthDate).toEqual([]);
      // 열 해마다 하늘과 땅, 판정의 까닭, 타고난 글자와의 만남까지 넉넉히 말한다
      for (const decade of body.split(/\n- (?=\d+~\d+세)/).slice(1)) expect(decade.replace(/\s/g, '').length, `${birthDate} ${decade.slice(0, 20)}`).toBeGreaterThan(110);
      const year = parts[parts.findIndex(t => t.startsWith('19. 2027년')) + 1]!;
      const causes = [...year.matchAll(/(?:드는|쉬운|적은) 달 ([^.]+)\./g)].map(m => m[1]);
      expect(causes.length - new Set(causes).size, `${birthDate} 열두 달`).toBeLessThanOrEqual(2);
    }
  });

  it('스카이의 감정서 글이 한 글자도 바뀌지 않는다', async () => {
    const report = buildSajuReport({ name: '스카이', birthDate: '1975-12-04', birthTime: '23:40', gender: 'male', year: 2027 });
    expect(report.summary).toEqual({ pillars: ['을묘', '정해', '갑신', '병자'], strength: '신강', geokguk: '편인격', yongshin: '화' });
    await expect(report.text).toMatchFileSnapshot('./locked/saju-report-sky-2027.txt');
  });

  it.each([
    ['1990-05-12', '09:20', 'female', 2027], ['1984-03-02', '15:10', 'male', 2028], ['2001-08-19', null, 'female', 2027], ['1968-02-04', '00:10', 'male', 2030],
  ] as const)('%s %s %s %i년: 빈칸이 없고 풀이 없는 살이 없다', (birthDate, birthTime, gender, year) => {
    const report = buildSajuReport({ name: '<b>손님', birthDate, birthTime, gender, year });
    expect(report.unknownSals).toEqual([]);
    expect(report.contents).toHaveLength(26);
    expect(report.html).not.toMatch(/undefined|NaN|\[object|<b>손님/);
  });
});

describe('사주에서 꺼내는 값', () => {
  const fact = { four_pillars: { year: { stem: '을', branch: '묘' }, month: { stem: '정', branch: '해' }, day: { stem: '갑', branch: '신' }, hour: { stem: '병', branch: '자' } }, day_master_strength: { classification: '중화신강', yongshin: '수' } };
  it('용신은 부르는 쪽이 아니라 엔진이 정한다', () => expect(readSajuPerson(fact)).toEqual({ dayStem: '갑', dayBranch: '신', dayElement: '목', otherBranches: ['묘', '해', '자'], yongshin: '화', heeshin: '금' }));
  it('사주가 없으면 지어내지 않는다', () => {
    expect(readSajuPerson(undefined)).toBeNull();
    expect(DailyFortuneEngine.calculate({ sajuCore: {} as never }).isPersonalized).toBe(false);
  });
});

describe('오늘의 일진', () => {
  it('해는 입춘에 바뀌고 음력은 만세력 표를 따른다', () => {
    expect(DailyFortuneEngine.getDailyPillar(new Date(2027, 1, 3))).toMatchObject({ yearStem: '병', yearBranch: '오' });
    expect(DailyFortuneEngine.getDailyPillar(new Date(2027, 1, 4))).toMatchObject({ yearStem: '정', yearBranch: '미' });
    expect(DailyFortuneEngine.getDailyPillar(new Date(2026, 11, 31)).lunarDateStr).toBe('음력 11월 23일');
  });
  it('띠의 합과 충은 관계표에서 나온다', () => {
    expect(friendlyZodiacs('묘').map(z => z.branch)).toEqual(['술', '미']);
    expect(strainedZodiacs('묘').map(z => z.branch)).toEqual(['유', '자']);
  });
});
