/**
 * 벽의 해법서 스무 편의 잠금 (docs/saju-standard.md 5장 "벽의 해법서 스무 편")
 * 여기서 실패하면 글이 없는 사람이 생기거나, 사주와 다른 글자와 달을 말하거나, 본보기 글이 달라진다는 뜻이다.
 */
import { describe, expect, it } from 'vitest';
import { buildGwimunStory, toMarkdown } from '../src/frontend/modules/sal-story/gwimun-story.js';
import { bookKeyOf, buildWallBook, WALL_BOOKS } from '../src/frontend/modules/wall-book/index.js';
import { WAY } from '../src/frontend/modules/wall-book/ways.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { BRANCH_ANIMAL } from '../src/modules/luck/month-kind-engine.js';
import { BRANCH_HANJA, STEM_HANJA } from '../src/modules/saju-ledger/index.js';
import type { SajuStandard } from '../src/modules/saju-core/saju-standard.js';
import { readWall, readYearSigns, WALL_SALS, WALL_SAL_NAME, type PowerType, type YearSignsFact } from '../src/modules/year-signs/index.js';

const engine = new MabosalSessionEngine();
const factOf = (birthDate: string, birthTime: string | null, sajuStandard?: SajuStandard) => engine.createSession({
  birthDate, birthTime, gender: 'male', region: '서울', depthMode: 'STANDARD', sajuStandard,
} as Parameters<MabosalSessionEngine['createSession']>[0]).data!.fact as unknown as YearSignsFact;
const wallOf = (fact: YearSignsFact) => readWall(fact, readYearSigns(fact, 2027).powers[0])!;

const PEOPLE = Array.from({ length: 900 }, (_, i) => {
  const date = new Date(Date.UTC(1957, 0, 1) + i * 19.7 * 864e5).toISOString().slice(0, 10);
  const fact = factOf(date, i % 7 ? `${String((i * 5) % 24).padStart(2, '0')}:20` : null);
  return { date, fact, wall: wallOf(fact), story: buildWallBook(fact, '나래')! };
});
const DECADES = [{ stem: '임', branch: '자' }, { stem: '병', branch: '오' }, { stem: '무', branch: '술' }] as const;

/** 편마다 지어낸 보기 사주 하나. 1번만 스카이다 */
const SAMPLES = [
  [1, '1975-12-04', '23:40', 'learn/gwi_mun'],
  [2, '1971-02-10', '00:20', 'learn/mang_sin'],
  [3, '1970-11-07', '04:20', 'learn/hwa_gae'],
  [4, '1970-06-21', '01:20', 'learn/none'],
  [5, '1970-07-06', '11:20', 'endure/goe_gang'],
  [6, '1970-01-19', '11:20', 'endure/baek_ho'],
  [7, '1970-01-26', '16:20', 'endure/yang_in'],
  [8, '1971-04-02', '12:20', 'endure/none'],
  [9, '1973-12-20', '02:20', 'nurture/geob_sal'],
  [10, '1970-01-05', '01:20', 'nurture/yuk_hae'],
  [11, '1970-05-09', '17:20', 'nurture/won_jin'],
  [12, '1970-02-25', '13:20', 'nurture/none'],
  [13, '1971-05-31', '06:20', 'build/yeok_ma'],
  [14, '1970-03-11', '00:20', 'build/ji_sal'],
  [15, '1984-01-16', '15:20', 'build/wol_sal'],
  [16, '1970-02-03', '21:20', 'build/none'],
  [17, '1970-03-04', '18:20', 'guard/gwi_mun'],
  [18, '1977-08-02', '10:20', 'guard/jae_sal'],
  [19, '1970-01-12', '06:20', 'guard/cheon_sal'],
  [20, '1972-01-05', '18:20', 'guard/none'],
] as const;

describe('벽의 해법서', () => {
  it('벽과 마의 짝마다 한 편씩, 모두 스무 편이다', () => {
    const keys = (Object.entries(WALL_SALS) as Array<[PowerType, readonly string[]]>).flatMap(([w, sals]) => [...sals, 'none'].map(s => `${w}/${s}`));
    expect(keys).toHaveLength(20);
    expect([...Object.keys(WALL_BOOKS), 'learn/gwi_mun'].sort()).toEqual(keys.sort());
    for (const [wall, ways] of Object.entries(WAY)) expect(Object.keys(ways)).toHaveLength(4), expect(ways).not.toHaveProperty(wall);
  });

  it('누구에게나 한 편이 펴지고, 견본에서 스무 편이 모두 나온다', () => {
    for (const { date, story } of PEOPLE) expect(story, date).not.toBeNull();
    expect(new Set(PEOPLE.map(p => bookKeyOf(p.wall))).size).toBe(20);
  });

  it('편마다 여덟 장의 글자를 이은 제목이 글 제목 바로 밑에 나온다', () => {
    const seen = new Set<string>();
    for (const [, date, time, key] of SAMPLES) {
      const story = buildWallBook(factOf(date, time), '나래')!;
      const half = (s: string): string => `${s.slice(0, 4)} ${s.slice(4)}`;
      const letters = `${half(story.chapters.map(c => c.title).join(''))}(${half(story.chapters.map(c => c.hanja).join(''))})`;
      expect(letters, key).toMatch(/^[가-힣]{4} [가-힣]{4}\([\p{Script=Han}]{4} [\p{Script=Han}]{4}\)$/u);
      expect(story.letters, key).toBe(letters);
      expect(toMarkdown(story).split('\n').slice(0, 3).join('\n'), key).toMatch(new RegExp(`^# .+\n\n\\*\\*${letters.replace(/[()]/g, '\\$&')}\\*\\*$`));
      seen.add(letters);
    }
    expect(seen.size).toBe(20);
  });

  it('마를 부르는 말은 편마다 다르고, 다 된 일에서 멈춘다는 말은 배우는 벽에만 쓴다', () => {
    const calls = SAMPLES.slice(1).map(([, date, time, key]) => {
      const found = toMarkdown(buildWallBook(factOf(date, time), '나래')!).split('\n').flatMap(line => /^(.+?) \*\*마가 끼었다고/.exec(line)?.[1] ?? []);
      expect(found, key).toHaveLength(1);
      if (!key.startsWith('learn/')) expect(found[0], key).not.toMatch(/거의|다 된|마지막|바로 전|때가 되면|만하면|끝내/);
      return found[0];
    });
    expect(new Set(calls).size).toBe(19);
  });

  it('스카이는 본보기 귀문관살 글을 그대로 받는다', () => {
    const sky = factOf('1975-12-04', '23:40');
    expect(buildWallBook(sky, '스카이')).toEqual(buildGwimunStory(sky as never, '스카이'));
  });

  it('글의 규칙: 여덟 장, 물음은 맨 끝에 하나, 종이 한 장, 달라진 모습', () => {
    const openings = new Set<string>();
    for (const [key, book] of Object.entries(WALL_BOOKS)) {
      expect(book.chapters, key).toHaveLength(8);
      expect(new Set(book.chapters.map(c => c[1])).size, key).toBe(8);
      const all = book.chapters.flatMap(c => c[2]);
      for (const slot of ['@LETTERS', '@WHY', '@YEAR', '@MONTHS', '@WAY']) expect(all.filter(p => p === slot), `${key} ${slot}`).toHaveLength(1);
      const text = [...all, book.high, book.low].join('\n');
      expect(text.match(/어떨까요\?/g), key).toHaveLength(1);
      expect(all.at(-1), key).toMatch(/어떨까요\?$/);
      expect(book.chapters[6][2].join(), key).toContain('지금 종이 한 장을 꺼내 주세요');
      expect(book.chapters[6][2].join(), key).toContain('오늘');
      // 장의 첫 문장에서 한자의 뜻을 먼저 알려 준다
      // 그리고 같은 한자로 돌아와 닫는다. 사주로 채우는 대목이나 달 이야기로 장을 끝내지 않는다 (기준서 5장 "장마다 수미상관")
      for (const [i, [title, hanja, paragraphs]] of book.chapters.entries()) {
        expect(paragraphs[0], `${key} ${hanja}`).toContain(`${title}(${hanja})`);
        const closing = paragraphs.slice(i === 7 ? -3 : -2);
        expect(closing.join(), `${key} ${hanja} 맺음`).toContain(`${title}(${hanja})`);
        expect(closing.join(), `${key} ${hanja} 맺음`).toContain('**');
        expect(closing.some(p => p.startsWith('@')) && i !== 3 && i !== 5, `${key} ${hanja} 맺음`).toBe(false);
        expect(paragraphs.at(-1), `${key} ${hanja}`).not.toMatch(/^@/);
      }
      // 맺음의 말투가 겹치면 읽는 사람이 먼저 안다
      const sameTone = book.chapters.filter(([, , p], i) => p.slice(i === 7 ? -3 : -1).join().includes('아니라')).length;
      expect(sameTone, `${key} "아니라"로 닫는 장`).toBeLessThanOrEqual(key === 'build/none' ? 6 : 5);
      expect(text, key).not.toMatch(/반드시|무조건|악마|용신|희신|기신|신강|신약|일간|십신|해야 합니다\?/);
      expect(book.low, key).toMatch(/오늘/);
      openings.add(all[1]);
      // 벽만으로 푸는 편에는 살 이름이 없고, 살이 있는 편에는 제 이름만 있다
      const sal = key.split('/')[1] as keyof typeof WALL_SAL_NAME | 'none';
      for (const [id, name] of Object.entries(WALL_SAL_NAME)) expect(text.includes(`**${name}**`), `${key} ${name}`).toBe(id === sal);
    }
    expect(openings.size).toBe(19);
  });

  it('사람마다 글자, 자리, 달이 사주와 맞고 문장이 깨지지 않는다', () => {
    for (const { date, fact, wall, story } of PEOPLE) {
      const text = toMarkdown(story);
      expect(text, date).not.toMatch(/undefined|NaN|@[A-Z]|\{[A-Z]+\}| {2}|\.\.|태어난 시간의 (쥐|소|호랑이|토끼|용|뱀|말|양|원숭이|닭|개|돼지)/);
      for (const c of story.chapters) for (const p of c.paragraphs) expect((p.match(/\*\*/g) ?? []).length % 2, p).toBe(0);
      if (wall.wall === 'learn' && wall.sal === 'gwi_mun') continue;
      expect(story.title, date).toContain(wall.sal ? WALL_SAL_NAME[wall.sal] : '사람의 해법서');
      if (wall.sal && wall.at && !text.includes('의 글자가 있습니다') && !['goe_gang', 'baek_ho'].includes(wall.sal)) {
        expect(text, date).toContain(`의 ${BRANCH_ANIMAL[fact.four_pillars[wall.at]!.branch]}(${BRANCH_HANJA[fact.four_pillars[wall.at]!.branch]})`);
      }
      if (!fact.four_pillars.hour) expect(text, date).not.toContain('태어난 시간');
      expect(story.calendar.length, date).toBeGreaterThanOrEqual(2);
    }
  });

  it('원국의 글자를 부를 때마다 그 자리에 있는 한자를 함께 적고, 글자 수를 바르게 센다', () => {
    const SEAT = { 해: 'year', 달: 'month', 날: 'day', 시간: 'hour' } as const;
    const NUMBER = ['없음', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱'];
    for (const { date, fact, wall, story } of PEOPLE) {
      if (wall.wall === 'learn' && wall.sal === 'gwi_mun') continue;
      const p = fact.four_pillars;
      const text = toMarkdown(story);
      expect(text, date).toContain(`(${STEM_HANJA[p.day.stem]}`);
      for (const [, seat, list] of text.matchAll(/태어난 (해|달|날|시간)에 ((?:[가-힣]\([一-龥]\)[과와]? ?)+)/g)) {
        const at = p[SEAT[seat as keyof typeof SEAT]]!;
        const own = [`${BRANCH_ANIMAL[at.branch]}(${BRANCH_HANJA[at.branch]})`, `${at.stem}(${STEM_HANJA[at.stem]})`, `${at.branch}(${BRANCH_HANJA[at.branch]})`];
        for (const [letter] of list.matchAll(/[가-힣]\([一-龥]\)/g)) expect(own, `${date} ${seat}`).toContain(letter);
      }
      const [, listed, count] = text.match(/님의 글자를 보면 (.*?), (?:이렇게 )?[가-힣]+ \*\*([가-힣]+)\*\* 있습니다/)!;
      expect(NUMBER[listed.match(/\(/g)!.length], date).toBe(count);
    }
  });

  it('스무 편의 글이 한 글자도 바뀌지 않는다', async () => {
    const text = SAMPLES.map(([no, date, time, key], i) => {
      const fact = factOf(date, time);
      expect(bookKeyOf(wallOf(fact)), date).toBe(key);
      return `${'='.repeat(20)} ${no}번 (보기 사주: 양력 ${date} ${time})\n\n${toMarkdown(buildWallBook(fact, i ? '나래' : '스카이')!)}`;
    }).join('\n');
    await expect(text).toMatchFileSnapshot('./locked/wall-books-2027.txt');
  });

  it('지금 대운이 있으면 한 줄을 더하고, 전에 산 글과 다른 해에는 펴지 않는다', () => {
    const fact = factOf('1982-07-13', '19:30');
    for (const d of DECADES) {
      const text = toMarkdown(buildWallBook(fact, '하루', { decade: { ...d, startYear: 2021 } })!);
      expect(text).toContain('2021년');
    }
    expect(toMarkdown(buildWallBook(fact, '하루')!)).not.toContain('열 해');
    for (const standard of [1, 2, 3, 4, 5] as const) expect(buildWallBook(factOf('1982-07-13', '19:30', standard), '하루')).toBeNull();
    expect(buildWallBook(fact, '하루', {}, 2028)).toBeNull();
  });
});
