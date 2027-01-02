import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { COUPLE_BUNDLE, SET_ITEMS, STORY_BUNDLE, STORY_PRODUCTS, buildMainStory } from '../src/frontend/modules/main-story/index.js';
import { INITIAL_GRADE_FUNNEL_FORM } from '../src/frontend/pages/GradeFunnelPage.js';
import { HomePage } from '../src/frontend/pages/HomePage.js';
import { renderMainStoryView } from '../src/frontend/views/MainStoryView.js';
import type { YearSignsFact } from '../src/modules/year-signs/index.js';

const engine = new MabosalSessionEngine();
const sessionOf = (birthDate: string, birthTime: string | null, gender: 'male' | 'female' = 'male') =>
  engine.createSession({ birthDate, birthTime, gender, region: '서울', depthMode: 'STANDARD' }).data!;
const storyOf = (name: string, date: string, time: string | null) =>
  buildMainStory(sessionOf(date, time).fact as unknown as YearSignsFact, name, { birthYear: Number(date.slice(0, 4)) });
const textOf = (story: ReturnType<typeof storyOf>, title: string) => story.cuts.find(c => c.title === title)?.paragraphs.join(' ') ?? '';

describe('첫 화면 무료 글', () => {
  const sky = storyOf('스카이', '1975-12-04', '23:40');
  const haru = storyOf('하루', '1982-07-13', '19:30');

  it('두 사람의 글이 대본과 같다', () => {
    const doc = readFileSync('docs/stories/webtoon-2027.md', 'utf8').replace(/\r\n/g, '\n');
    for (const story of [sky, haru]) story.cuts.forEach(c => c.paragraphs.forEach(p => expect(doc).toContain(p)));
    expect(sky.cuts.map(c => c.title)).toEqual(['태어난 이야기', '나를 막는 벽', '벽의 옛 이름', '2027년', '벽을 넘는 길']);
    expect(sky.question).toBe('겨울에 큰 나무가 잘 자랄 수 있을까요?');
    expect(textOf(sky, '태어난 이야기')).toContain(sky.question);
    expect(textOf(sky, '벽을 넘는 길')).toContain(sky.question); // 처음 물음에 답하며 맺는다
    expect(textOf(sky, '나를 막는 벽')).toContain('알면서도 내놓지 못하는 것');
    expect(textOf(sky, '벽의 옛 이름')).toContain('태어난 해의 토끼(卯)와 태어난 날의 원숭이(申)');
    expect(textOf(haru, '나를 막는 벽')).toContain('남에게 다 쓰고 내 것은 비는 것');
    expect(textOf(haru, '2027년')).toContain('복음');
    expect([sky.hasGwimun, haru.hasGwimun]).toEqual([true, false]);
  });

  it('여러 사주에서 빈칸이 없고, 유료 첫 장면을 미리 말하지 않으며, 그림이 모두 있다', () => {
    const images = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const date = new Date(Date.UTC(1950, 0, 1) + i * 67.3 * 864e5).toISOString().slice(0, 10);
      const story = storyOf('나래', date, i % 5 ? `${String(i % 24).padStart(2, '0')}:20` : null);
      const text = JSON.stringify(story.cuts) + story.ask;
      expect(text.match(/undefined|NaN|\{[A-Z]+\}|복삼재|천을귀인|상위 ?\d|2028|타고난 손/), date).toBeNull();
      if (!story.hasGwimun) expect(text).not.toContain('귀문관살'); // 태어난 시간과만 짝지은 귀문관살도 말하지 않는다
      story.cuts.forEach(c => images.add(c.img));
    }
    images.forEach(img => expect(existsSync(`public${img}`), img).toBe(true));
  });

  it('정가는 낱개를 더한 값이고, 감정서와 궁합은 셈에 넣지 않는다', () => {
    expect([COUPLE_BUNDLE, STORY_BUNDLE, STORY_PRODUCTS.year].map(p => [p.price, p.originalPrice])).toEqual([[99000, 350000], [44900, 175000], [34900, 65000]]);
    for (const p of SET_ITEMS) {
      const off = 1 - p.price / p.originalPrice;
      expect(off, p.title).toBeGreaterThanOrEqual(0.4);
      expect(off, p.title).toBeLessThanOrEqual(0.55);
    }
  });

  it('첫 화면은 한마디로 시작하고, 이야기 끝에서 상품을 고른다', () => {
    const home = HomePage.render({} as Parameters<typeof HomePage.render>[0]);
    expect(home).toContain('믿지 마세요!!');
    expect(home).not.toMatch(/희소|등급|상위/);

    const form = { ...INITIAL_GRADE_FUNNEL_FORM, userName: '<b>스카이' };
    const html = renderMainStoryView({ stage: 'webtoon', form, session: sessionOf('1975-12-04', '23:40') });
    expect(html).not.toContain('<b>스카이');
    expect(html).toContain(`data-product-id="${STORY_BUNDLE.id}"`);
    expect(html).toContain('175,000원');
    expect(html).toContain('44,900원');
    expect(html).toContain('2027 신년특가');
    // 글에서 짚는 글자를 원국표에서 모두 찾을 수 있다
    for (const hanja of '乙卯丁亥甲申丙子') expect(html).toContain(`>${hanja}<em>`);
    // 카드는 비싼 것부터 셋이고, 낱개 두 편은 접어 둔다
    const order = [...html.matchAll(/data-product-id="([^"]+)"/g)].map(m => m[1]);
    expect(order).toEqual(['prod-saju-couple', 'prod-saju-all', 'prod-report-year2027', 'prod-saju-chongun', 'prod-saju-wall']);
    expect(html.indexOf('<details')).toBeGreaterThan(html.indexOf('prod-report-year2027'));
    expect(html.indexOf('<details')).toBeLessThan(html.indexOf('prod-saju-chongun'));
    expect(html).toContain('마보살 추천');
    expect(html).toContain('세트에만 드립니다');
    expect(html).not.toMatch(/가장 많이 (선택|팔)|인기 상품|베스트/);
    // 서버가 판다고 답하기 전에는 새 상품의 카드를 내놓지 않는다
    for (const id of ['prod-saju-couple', 'prod-saju-wall']) expect(html, id).toMatch(new RegExp(`data-product-id="${id}" data-ask-price="\\d+" hidden`));
    expect(html).not.toMatch(/prod-saju-all"[^>]* hidden/);
    expect(renderMainStoryView({ stage: 'step4', form, session: null })).not.toContain('등급');
  });
});
