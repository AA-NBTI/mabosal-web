import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { STORY_BUNDLE, buildMainStory, storyOffer, type StoryTopic } from '../src/frontend/modules/main-story/index.js';
import { INITIAL_GRADE_FUNNEL_FORM } from '../src/frontend/pages/GradeFunnelPage.js';
import { HomePage } from '../src/frontend/pages/HomePage.js';
import { renderMainStoryView } from '../src/frontend/views/MainStoryView.js';
import type { YearSignsFact } from '../src/modules/year-signs/index.js';

const engine = new MabosalSessionEngine();
const sessionOf = (birthDate: string, birthTime: string | null, gender: 'male' | 'female' = 'male') =>
  engine.createSession({ birthDate, birthTime, gender, region: '서울', depthMode: 'STANDARD' }).data!;
const storyOf = (name: string, date: string, time: string | null, topic: StoryTopic = 'work') =>
  buildMainStory(sessionOf(date, time).fact as unknown as YearSignsFact, name, topic, { birthYear: Number(date.slice(0, 4)) });
const cutsOf = (story: ReturnType<typeof storyOf>) => story.acts.flatMap(a => a.cuts);
const textOf = (story: ReturnType<typeof storyOf>, no: number) => {
  const cut = cutsOf(story).find(c => c.no === no)!;
  return [...cut.lines, cut.punch ?? ''].join(' ');
};

describe('첫 화면 웹툰', () => {
  const sky = storyOf('스카이', '1975-12-04', '23:40');
  const haru = storyOf('하루', '1982-07-13', '19:30');

  it('두 사람의 대사가 대본과 같다', () => {
    expect(cutsOf(sky).map(c => c.no)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    expect(textOf(sky, 5)).toContain('일곱 글자 가운데 넷이');
    // 손과 마는 뜻을 먼저 말하고 푼다
    expect(textOf(sky, 4)).toContain('손은, 스카이님이 타고난 힘');
    expect(textOf(sky, 6)).toMatch(/배우는 손.*견디는 손/);
    expect(textOf(haru, 6)).toMatch(/살리는 손.*일구는 손/);
    expect(textOf(sky, 9)).toContain('마가 끼었다');
    expect(textOf(sky, 9)).toContain('다 된 일을 제 손으로 거두게 하는 마');
    expect(textOf(sky, 10)).toContain('태어난 해의 토끼, 태어난 날의 원숭이');
    expect(textOf(sky, 15)).toContain('불을 내려놓을 땅');
    expect(textOf(sky, 16)).toContain('이름이 하나 더 있어요');
    expect(textOf(haru, 5)).toContain('살리고 일구는 힘');
    expect(textOf(haru, 10)).toContain('백호살');
    expect(textOf(haru, 14)).toContain('일귀');
    expect(textOf(haru, 16)).toContain('복음');
    expect([sky.hasGwimun, haru.hasGwimun]).toEqual([true, false]);
  });

  it('여러 사주에서 빈칸이 없고, 유료 첫 장면을 미리 말하지 않으며, 그림이 모두 있다', () => {
    const images = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const date = new Date(Date.UTC(1950, 0, 1) + i * 67.3 * 864e5).toISOString().slice(0, 10);
      const story = storyOf('나래', date, i % 5 ? `${String(i % 24).padStart(2, '0')}:20` : null);
      const text = JSON.stringify(story.acts);
      expect(text).not.toMatch(/undefined|NaN|\{[A-Z]+\}|복삼재|상위 ?\d|2028/);
      if (!story.hasGwimun) expect(text).not.toContain('귀문관살'); // 태어난 시간과만 짝지은 귀문관살도 말하지 않는다
      cutsOf(story).forEach(c => images.add(c.img));
    }
    images.forEach(img => expect(existsSync(`public${img}`), img).toBe(true));
  });

  it('귀문관살이 없는 사주에는 팔지 않고, 합계도 그만큼 줄인다', () => {
    expect(storyOffer(true)).toMatchObject({ originalSum: 164800 });
    expect(storyOffer(false)).toMatchObject({ originalSum: 139800 });
    for (const p of storyOffer(true).items) {
      const off = 1 - p.price / p.originalPrice;
      expect(off, p.title).toBeGreaterThanOrEqual(0.4);
      expect(off, p.title).toBeLessThanOrEqual(0.5);
    }
    expect(storyOffer(true).items.map(p => p.price)).toEqual([39900, 34900, 14900]); // 비싼 것부터
    expect(storyOffer(false).items.map(p => p.id)).not.toContain('prod-saju-gwimun');
  });

  it('첫 화면은 물음 하나로 시작하고, 이야기 끝에서 상품을 고른다', () => {
    const home = HomePage.render({} as Parameters<typeof HomePage.render>[0]);
    expect(home).toContain('왜 꼭 거기서 멈출까요?');
    expect(home).not.toMatch(/희소|등급|상위/);

    const form = { ...INITIAL_GRADE_FUNNEL_FORM, userName: '<b>스카이' };
    const html = renderMainStoryView({ stage: 'webtoon', form, session: sessionOf('1975-12-04', '23:40'), topic: 'work' });
    expect(html).not.toContain('<b>스카이');
    expect(html).toContain(`data-product-id="${STORY_BUNDLE.id}"`);
    expect(html).toContain('164,800원');
    expect(html).toContain('44,900원');
    expect(html.match(/btn-open-oneclick-checkout/g)).toHaveLength(4);
    expect(renderMainStoryView({ stage: 'step4', form, session: null, topic: 'all' })).not.toContain('등급');
  });
});
