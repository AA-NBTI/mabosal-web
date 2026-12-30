/**
 * 2027 정미년 귀문관살 단품 리포트 (장·문·살·마 · 해·법·지·미)
 * - 사물·장면 범용 3:4 삽화 8장(/assets/stories/gwimun/gwimun-01~08.jpg)으로 분위기를 열고,
 *   마보살 캐릭터 화자가 직접 사주 풀이와 처방을 이어가는 교차 구성
 * - 본문과 달력은 src/frontend/modules/sal-story/gwimun-story.ts 엔진 결과를 그대로 사용
 * - 해·달·날에 귀문관 짝이 없는 사주에는 없는 마를 지어내지 않고 정직하게 안내(기준서 5장 원칙 5)
 */

import { AppStateData } from '../state/app-state.js';
import { UserSajuStore } from '../state/user-saju-store.js';
import { AuthService } from '../state/auth-service.js';
import { resolveBirthDate } from '../modules/birth-date/index.js';
import { formatBirthTime, resolveBirthTime } from '../modules/birth-time/index.js';
import { BRANCH_ANIMAL } from '../../modules/luck/month-kind-engine.js';
import { renderMiniSajuPillarsCard, renderEmptySajuGuideView } from '../components/common-components.js';
import { renderPdfReportCover } from '../components/PdfPrintCover.js';
import { renderMabosalStoryBanner } from '../components/MabosalStoryBanner.js';
import { buildGwimunStory, GWIMUN_STORY_YEAR, type SalStoryChapter } from '../modules/sal-story/gwimun-story.js';
import { readGwimunFacts, type DoorPosition } from '../modules/sal-story/gwimun-facts.js';
import type { SelfIntroFact } from '../modules/month-flow/self-intro.js';

interface ChapterVisualConfig {
  image: string;
  subtitle: string;
  tone: 'night' | 'dawn';
  mabosalAvatar?: string;
  mabosalCue: (userName: string) => string;
}

const POSITION_LABEL: Record<DoorPosition, string> = {
  year: '태어난 해',
  month: '태어난 달',
  day: '태어난 날',
};

const CHAPTER_VISUALS: ChapterVisualConfig[] = [
  {
    image: '/assets/stories/gwimun/gwimun-01.jpg',
    subtitle: '담 — 나를 지켜 온 단단한 경계',
    tone: 'night',
    mabosalAvatar: '/assets/webtoon/cut-01-greet.jpg',
    mabosalCue: (name) =>
      `${name}님, 먼저 집의 담부터 살펴보지요. 그동안 혼자 애쓰며 쌓아 올린 이 담이 왜 자꾸 앞을 막는 것처럼 느껴졌는지부터 풀어드리겠습니다.`,
  },
  {
    image: '/assets/stories/gwimun/gwimun-02.jpg',
    subtitle: '귀문관 — 담 끝에 자리한 특별한 문',
    tone: 'night',
    mabosalCue: () =>
      `담을 따라 걸어오면 사주 속 두 글자가 맞물려 만든 문 하나가 나타납니다. 이 문 자체는 흉이 아니라, 남보다 먼저 알아채는 눈입니다.`,
  },
  {
    image: '/assets/stories/gwimun/gwimun-03.jpg',
    subtitle: '살 — 닫히지 않은 문이 밤을 길게 만들 때',
    tone: 'night',
    mabosalCue: () =>
      `문제는 문이 있다는 사실이 아니라, 밤이 되어도 닫히지 않는 데 있습니다. 낮의 결심이 밤마다 다시 흔들렸던 까닭을 짚어보지요.`,
  },
  {
    image: '/assets/stories/gwimun/gwimun-04.jpg',
    subtitle: '마 — 마지막 한 걸음 앞에서 멈추게 하는 힘',
    tone: 'night',
    mabosalAvatar: '/assets/webtoon/cut-04-warning.jpg',
    mabosalCue: (name) =>
      `여기까지 오셨다면 아마 고개가 끄덕여지실 겁니다. ${name}님의 의지가 약해서가 아니라, 타고난 기운의 자리가 그렇게 놓여 있었을 뿐입니다.`,
  },
  {
    image: '/assets/stories/gwimun/gwimun-05.jpg',
    subtitle: '해 — 2027 정미년, 흐름이 바뀌는 물때',
    tone: 'dawn',
    mabosalAvatar: '/assets/webtoon/cut-02-read.jpg',
    mabosalCue: () =>
      `이제 밤에서 새벽으로 넘어갈 차례입니다. 2027년 정미년에 문이 언제 열리고, 나를 살리는 기운이 언제 들어오는지 물때를 짚어드리겠습니다.`,
  },
  {
    image: '/assets/stories/gwimun/gwimun-06.jpg',
    subtitle: '법 — 문을 등으로 막지 않고 손잡이를 잡는 법',
    tone: 'dawn',
    mabosalCue: () =>
      `생각을 억지로 끊으려 할수록 문은 더 세게 열립니다. 머릿속의 일을 종이 위로 꺼내고, 세상 밖으로 내보내는 세 가지 법을 기억하십시오.`,
  },
  {
    image: '/assets/stories/gwimun/gwimun-07.jpg',
    subtitle: '지 — 오늘 꺼낸 종이 한 장이 바꾸는 겨울',
    tone: 'dawn',
    mabosalCue: () =>
      `풀이를 다 읽고 덮으면 내일 밤 또 같은 문 앞에 서게 됩니다. 지금 바로 종이 한 장을 꺼내 딱 하나에만 동그라미를 쳐 보시지요.`,
  },
  {
    image: '/assets/stories/gwimun/gwimun-08.jpg',
    subtitle: '미 — 아직 오지 않은 날, 내 손으로 닫는 문',
    tone: 'dawn',
    mabosalAvatar: '/assets/webtoon/scene-classic.jpg',
    mabosalCue: (name) =>
      `타고난 문은 없어지지 않지만, 주인은 바꿀 수 있습니다. 오늘 밤부터는 문에 끌려가지 말고 ${name}님이 직접 고리를 잡아 닫으시길 바랍니다.`,
  },
];

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatStoryParagraph(raw: string): string {
  const escaped = escapeHtml(raw);
  return escaped.replace(/\*\*(.+?)\*\*/g, '<strong class="gw-em">$1</strong>');
}

function renderChapterBlock(chapter: SalStoryChapter, index: number, userName: string): string {
  const visual = CHAPTER_VISUALS[index] || CHAPTER_VISUALS[0];
  const chapterNo = index + 1;
  const cueText = visual.mabosalCue(userName);

  const mabosalCueHtml = visual.mabosalAvatar
    ? `
      <div class="gw-mabosal-cue has-avatar tone-${visual.tone}">
        <div class="gw-mabosal-avatar">
          <img src="${visual.mabosalAvatar}" alt="마보살" loading="lazy" decoding="async" />
        </div>
        <div class="gw-mabosal-bubble">
          <span class="gw-speaker-tag">마보살의 풀이</span>
          <p>"${escapeHtml(cueText)}"</p>
        </div>
      </div>
    `
    : `
      <div class="gw-mabosal-cue tone-${visual.tone}">
        <div class="gw-mabosal-bubble">
          <span class="gw-speaker-tag">마보살</span>
          <p>"${escapeHtml(cueText)}"</p>
        </div>
      </div>
    `;

  return `
    <article id="gw-ch-${chapterNo}" class="gw-chapter tone-${visual.tone}">
      <header class="gw-chapter-head">
        <span class="gw-chapter-no">제${chapterNo}장</span>
        <h2 class="gw-chapter-title">${escapeHtml(chapter.title)}<span class="gw-chapter-hanja">(${escapeHtml(chapter.hanja)})</span></h2>
        <p class="gw-chapter-sub">${escapeHtml(visual.subtitle)}</p>
      </header>

      <figure class="gw-scene-frame">
        <img src="${visual.image}" alt="제${chapterNo}장 ${escapeHtml(chapter.title)}(${escapeHtml(chapter.hanja)}) 장면 삽화" loading="${chapterNo <= 2 ? 'eager' : 'lazy'}" decoding="async" />
      </figure>

      ${mabosalCueHtml}

      <div class="gw-chapter-body">
        ${chapter.paragraphs.map(p => `<p>${formatStoryParagraph(p)}</p>`).join('')}
      </div>
    </article>
  `;
}

function renderNoGwimunGuide(
  userName: string,
  pillars: NonNullable<SelfIntroFact['four_pillars']>,
): string {
  return `
    <div class="result-view-container single-product-view gw-report">
      ${renderMabosalStoryBanner({
        image: '/assets/webtoon/cut-02-read.jpg',
        badge: '마보살 정직 진단 · 귀문관살 확인',
        speaker: '마보살',
        title: `${userName}님의 사주에는 타고난 귀문관살이 없습니다`,
        dialogue: `"${escapeHtml(userName)}님의 태어난 해·달·날을 모두 살폈습니다. 귀문관살을 이루는 짝이 보이지 않습니다. 없는 마를 지어내어 겁을 드리지 않는 것이 마보살의 원칙입니다."`,
      })}

      <section class="gw-empty-card">
        <p class="gw-empty-lead">
          귀문관살은 태어난 해·달·날 사이에 특정 두 글자 짝이 맞물릴 때만 나타납니다.
          ${escapeHtml(userName)}님은 이 문이 열려 있지 않으므로, 귀문관살 대신 올해의 행운달·마기달 흐름이나 평생 원국 설계서를 보시는 편이 훨씬 정확합니다.
        </p>
        ${renderMiniSajuPillarsCard({
          year: pillars.year,
          month: pillars.month,
          day: pillars.day,
          hour: pillars.hour,
        })}
        <div class="gw-empty-actions">
          <button type="button" class="btn-select-product gw-btn-primary" data-tier="YEAR_2027">
            2027 신년운세 보러가기
          </button>
          <button type="button" class="btn-select-product gw-btn-secondary" data-tier="PAID">
            마보살 운명 설계서 보기
          </button>
        </div>
      </section>
    </div>
  `;
}

export function renderGwimunSingleProductView(state: AppStateData): string {
  const session = state.sessionState;
  const fact = session?.fact as SelfIntroFact | undefined;
  const pillars = fact?.four_pillars || state.productOutputSet?.common?.pillars;
  if (!pillars || !fact) {
    return renderEmptySajuGuideView('2027 정미년 귀문관살');
  }

  const savedProf = UserSajuStore.getProfile();
  const user = AuthService.getCurrentUser();
  const userName = state.userName || savedProf?.userName || (user.role !== 'guest' ? user.name : '의뢰인');
  const curGender = state.gender || savedProf?.gender || 'female';
  const genderTag = curGender === 'female' ? '坤命 · 陰' : '乾命 · 陽';
  const birth = resolveBirthDate(state, '1995-04-12');
  const bTime = formatBirthTime(resolveBirthTime(state));
  const birthSummary = `${birth.birthDate} ${bTime} · ${birth.calendarLabel}`;

  const story = buildGwimunStory(fact, userName, GWIMUN_STORY_YEAR);
  const gwFacts = readGwimunFacts(fact, { year: GWIMUN_STORY_YEAR, stem: '정', branch: '미' });

  if (!story || !gwFacts) {
    return renderNoGwimunGuide(userName, pillars);
  }

  const [pairA, pairB] = gwFacts.pair;
  const pairBadgeText = `${POSITION_LABEL[pairA.position]} ${BRANCH_ANIMAL[pairA.branch]}(${pairA.branch}) × ${POSITION_LABEL[pairB.position]} ${BRANCH_ANIMAL[pairB.branch]}(${pairB.branch})`;

  return `
  <div class="result-view-container single-product-view gw-report">
    ${renderPdfReportCover({
      tierLabel: '마보살 살 풀이 단품 · 2027 정미년',
      reportTitle: '정미년 귀문관살 — 내 손으로 닫는 문',
      reportSubtitle: `${userName}님의 사주에 자리한 귀문관살을 장·문·살·마 · 해·법·지·미 여덟 장으로 풀어낸 마보살 단독 풀이본입니다.`,
      userName,
      genderTag,
      birthSummary,
      dayPillar: `${pillars.day.stem}${pillars.day.branch} 일주`,
      chapterCount: story.chapters.length,
    })}

    <!-- 상단 고정 8장 빠른 이동 바 -->
    <nav class="gw-sticky-nav no-print" aria-label="귀문관살 8장 바로가기">
      <div class="gw-sticky-track">
        ${story.chapters
          .map(
            (ch, idx) =>
              `<a href="#gw-ch-${idx + 1}" class="gw-nav-pill">${escapeHtml(ch.title)}<span>${escapeHtml(ch.hanja)}</span></a>`
          )
          .join('')}
        <a href="#gw-calendar" class="gw-nav-pill is-accent">달력</a>
      </div>
    </nav>

    <!-- 마보살 오프닝 배너 -->
    ${renderMabosalStoryBanner({
      image: '/assets/webtoon/cut-02-read.jpg',
      badge: '마보살 살 풀이 단품 · 2027 정미년',
      speaker: '마보살',
      title: `${story.title} — ${userName}님의 이야기`,
      dialogue: `"어서 오세요, ${escapeHtml(userName)}님. 남들보다 밤이 유난히 길고, 다 정해 놓고도 문턱 앞에서 자꾸 멈춰 섰던 이유—그 담 끝에 있는 문 하나를 오늘 저와 함께 차근차근 열어 보지요."`,
    })}

    <!-- 사주 원국 & 귀문관 짝 근거 카드 -->
    <section class="gw-origin-card">
      <div class="gw-origin-meta">
        <span class="gw-origin-badge">귀문관 짝 확인</span>
        <strong>${escapeHtml(pairBadgeText)}</strong>
      </div>
      ${renderMiniSajuPillarsCard({
        year: pillars.year,
        month: pillars.month,
        day: pillars.day,
        hour: pillars.hour,
      })}
    </section>

    <!-- 8장 본문: 장면 삽화 + 마보살 화자 풀이 교차 -->
    <div class="gw-chapters-wrap">
      ${story.chapters.map((ch, idx) => renderChapterBlock(ch, idx, userName)).join('')}
    </div>

    <!-- 붙임: 2027년 흐름의 달력 -->
    <section id="gw-calendar" class="gw-calendar-card">
      <div class="gw-calendar-head">
        <span class="gw-chapter-no">붙임</span>
        <h3>2027년 귀문 흐름의 달력</h3>
        <p>문이 열리는 때와 나를 돕는 기운이 들어오는 때만 추려 두었습니다.</p>
      </div>
      <ul class="gw-calendar-list">
        ${story.calendar
          .map(
            (row) => `
          <li>
            <span class="gw-cal-period">${escapeHtml(row.period)}</span>
            <strong class="gw-cal-text">${escapeHtml(row.text)}</strong>
          </li>`
          )
          .join('')}
      </ul>
    </section>

    <!-- 오늘의 종이 한 장 (인쇄/PDF 소장 시 함께 남는 메모 칸) -->
    <section class="gw-paper-note">
      <div class="gw-paper-head">
        <span class="gw-speaker-tag">마보살의 마지막 당부</span>
        <h3>오늘 동그라미 칠 딱 한 가지</h3>
      </div>
      <p class="gw-paper-desc">
        머릿속에만 두면 밤마다 모양이 바뀝니다. 올해 꼭 세상에 꺼내 놓을 단 한 가지를 지금 아래에 적어 두세요.
      </p>
      <textarea
        class="gw-paper-input"
        rows="3"
        placeholder="예: 미뤄 두었던 기획서 초안을 5월 안에 한 사람에게 보여 주기"
        aria-label="올해 동그라미 칠 한 가지"
      ></textarea>
    </section>

    <!-- 하단 소장 바 -->
    <section class="no-print gw-save-bar">
      <p>이 귀문관살 풀이는 PDF로 저장하거나 인쇄해 2027년 겨울에 다시 펼쳐 보실 수 있습니다.</p>
      <div class="gw-save-actions">
        <button type="button" class="btn-cta-secondary btn-download-txt">
          <span class="material-symbols-outlined" style="font-size: 17px;">description</span>
          소장용 TXT 저장
        </button>
        <button type="button" class="btn-cta-secondary btn-download-pdf">
          <span class="material-symbols-outlined" style="font-size: 17px;">picture_as_pdf</span>
          PDF 저장 · 인쇄
        </button>
      </div>
    </section>
  </div>
  `;
}
