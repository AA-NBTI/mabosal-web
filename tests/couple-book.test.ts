/**
 * 두 사람의 궁합, 열다섯 장 (일곱째 기준)
 * 기준서: docs/saju-standard.md "두 사람의 궁합, 열다섯 장"
 */
import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bondOf, buildCoupleBook, SELF_NAME, type CoupleBlock, type CoupleBook } from '../src/modules/chemistry/couple/index.js';
import { gunghapEngine } from '../src/modules/chemistry/gunghap-engine.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { resolveYongshinFromFact } from '../src/modules/saju-core/yongshin-resolver.js';
import { convertLunarToSolar } from '../src/modules/phase17_25/lunar-calendar.js';
import { STEM_TEXT } from '../src/frontend/modules/year-story/texts-2027.js';

const SKY = { name: '스카이', gender: 'male' as const, birthDate: '1975-12-04', birthTime: '23:40' };
const HARU = { name: '하루', gender: 'female' as const, birthDate: '1979-04-18', birthTime: '10:20' };
const RELATIONS = ['연인', '부부', '썸·호감', '헤어진 연인', '동업·동료'];

const blockText = (b: CoupleBlock): string => b.kind === 'rows' ? b.rows.map(r => `${r.label} ${r.text}`).join('\n') : b.kind === 'table' ? [b.head, ...b.rows].map(r => r.join(' ')).join('\n') : b.text;
const chapterText = (book: CoupleBook, no: number): string => book.chapters[no - 1].blocks.map(blockText).join('\n');
const bookText = (book: CoupleBook): string => [book.subtitle, ...book.glance.map(g => `${g.label} ${g.text}`), ...[...book.chapters, book.appendix].flatMap(c => [c.title, ...c.blocks.map(blockText), c.basis])].join('\n');

/** 늘 같은 차례로 나오는 사람들. 셋에 하나는 태어난 시간을 모른다 */
const people = (() => {
  let seed = 11;
  const next = (n: number): number => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const two = (n: number): string => String(n).padStart(2, '0');
  return (name: string, gender: 'male' | 'female') => ({
    name, gender, birthDate: `${1950 + next(57)}-${two(1 + next(12))}-${two(1 + next(28))}`, birthTime: next(3) === 0 ? null : `${two(next(24))}:${two(next(60))}`,
  });
})();
const BOOKS = Array.from({ length: 60 }, (_, i) => buildCoupleBook(people('가온', 'female'), people('나루', 'male'), RELATIONS[i % 5]));

describe('두 사람의 궁합 열다섯 장', () => {
  afterEach(() => vi.useRealTimers());

  it('어떤 짝이든 열다섯 장이 모두 차고, 빈칸과 하지 않기로 한 말이 없다', () => {
    for (const book of BOOKS) {
      const text = bookText(book);
      expect(book.chapters).toHaveLength(15);
      expect(book.glance).toHaveLength(5);
      expect(text.length).toBeGreaterThan(15000);
      book.chapters.forEach((c, i) => {
        expect(chapterText(book, i + 1).length, c.title).toBeGreaterThan(380);
        expect(c.basis.length, c.title).toBeGreaterThan(0);
      });
      expect(text).not.toMatch(/undefined|NaN|\[object|\{[A-Z_]+\}|님님|두 사람님|서로님/);
      expect(text).not.toMatch(/반드시|무조건|이혼|점수|등급|속궁합|천생연분|대박|상위 \d/);
    }
  });

  it('한 권 안에서 같은 문장을 되풀이하지 않는다', () => {
    for (const book of BOOKS) {
      const sentences = book.chapters.flatMap(c => c.blocks.flatMap(b => b.kind === 'text' ? [b.text] : b.kind === 'rows' ? b.rows.map(r => r.text) : []))
        .flatMap(t => t.split(/(?<=[.?])\s+/)).filter(s => s.length > 12 && !/열 해로 넘어갑니다\.$/.test(s));
      expect(sentences.filter((s, i) => sentences.indexOf(s) !== i)).toEqual([]);
    }
  });

  it('장은 물음으로 끝나지 않고, 마지막 장만 물음 하나로 닫는다', () => {
    for (const book of BOOKS) {
      const last = book.chapters.map(c => c.blocks.filter(b => b.kind === 'text').at(-1)).map(b => (b ? blockText(b).trim() : ''));
      expect(last.slice(0, 14).filter(t => t.endsWith('?'))).toEqual([]);
      expect(last[14].endsWith('?')).toBe(true);
    }
  });

  it('없는 것을 있다고 하지 않는다. 부딪히는 글자는 궁합 엔진이 찾은 것만 적는다', () => {
    const fighting = BOOKS.filter(b => /부딪히는 글자 없음/.test(b.chapters[9].basis));
    expect(fighting.length).toBeGreaterThan(0);
    for (const book of fighting) expect(chapterText(book, 10)).not.toMatch(/^(충|형|해|파|원진|귀문),/m);
  });

  it('사주와 용신은 한 사람씩 보는 글과 같은 값이다', () => {
    const book = buildCoupleBook(SKY, HARU, '연인');
    const table = book.chapters[0].blocks.find(b => b.kind === 'table');
    const engine = new MabosalSessionEngine();
    const WORD = { 목: '나무(木)', 화: '불(火)', 토: '흙(土)', 금: '쇠(金)', 수: '물(水)' } as Record<string, string>;
    [SKY, HARU].forEach((person, i) => {
      const p = gunghapEngine.deriveFourPillars(person);
      const cells = table?.kind === 'table' ? table.rows.map(r => r[i + 1].replace(/\(.*\)/, '')) : [];
      expect(cells).toEqual([p.year, p.month, p.day, p.hour].map(x => `${x!.stem}${x!.branch}`));
      const fact = engine.createSession({ birthDate: person.birthDate, birthTime: person.birthTime, gender: person.gender, region: '서울', sajuStandard: 7 }).data!.fact;
      expect(book.chapters[4].basis).toContain(`${person.name}님 ${WORD[resolveYongshinFromFact(fact).yongshin]}`);
    });
  });

  it('음력으로 적어도, 윤달이어도 양력으로 적은 것과 같은 글이다', () => {
    const solar = bookText(buildCoupleBook(SKY, HARU, '연인'));
    expect(bookText(buildCoupleBook({ ...SKY, birthDate: '1975-11-02', calendarType: 'lunar' }, HARU, '연인'))).toBe(solar);
    // 1984년 윤10월 3일은 양력 1984-11-25
    const leap = (x: object): string => bookText(buildCoupleBook(SKY, { ...HARU, ...x }, '연인'));
    expect(leap({ birthDate: '1984-10-03', calendarType: 'lunar', isLeapMonth: true })).toBe(leap({ birthDate: convertLunarToSolar(1984, 10, 3, true).dateString }));
    expect(convertLunarToSolar(1984, 10, 3, true).dateString).toBe('1984-11-25');
  });

  it('물상의 이름은 다른 글과 같다', () => {
    for (const [stem, name] of Object.entries(SELF_NAME)) expect(STEM_TEXT[stem as keyof typeof STEM_TEXT].self, stem).toBe(name);
  });

  it('관계마다 다른 말로 쓴다', () => {
    expect(RELATIONS.map(bondOf)).toEqual(['love', 'married', 'start', 'past', 'work']);
    const text = RELATIONS.map(r => bookText(buildCoupleBook(SKY, HARU, r)));
    expect(new Set(text).size).toBe(5);
    expect(text[4]).not.toMatch(/설거지|명절|한 지붕|고백|사랑/);
    expect(text[3]).not.toContain('다가오는 날부터 시작합니다');
    // 헤어진 사이에도 다시 만난다, 만나지 못한다고 말하지 않는다
    expect(text[3]).not.toMatch(/다시 만날 것입니다|만나지 못합니다|인연이 아닙니다/);
  });

  it('여는 날이 달라도 글이 달라지지 않는다', () => {
    const before = bookText(buildCoupleBook(SKY, HARU, '부부'));
    vi.useFakeTimers({ now: new Date('2031-08-20T03:00:00Z') });
    expect(bookText(buildCoupleBook(SKY, HARU, '부부'))).toBe(before);
  });

  it('산 글은 그대로다. 이 값이 달라졌다면 기준 번호를 올리고 전의 글을 남겨야 한다', () => {
    const print = (relation: string): string => createHash('sha256').update(bookText(buildCoupleBook(SKY, HARU, relation))).digest('hex').slice(0, 16);
    expect(RELATIONS.map(print)).toMatchInlineSnapshot(`
      [
        "ced89cbdab2d6530",
        "ff0165058e346a24",
        "f7d211d696888cfc",
        "5dbf62eecd68aeb9",
        "2859d2a9cacfca8a",
      ]
    `);
  });
});
