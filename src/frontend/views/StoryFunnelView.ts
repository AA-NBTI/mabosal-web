/**
 * 독립 실험 트랙 (/story): 《당기시오》 6장 완결 서사 뷰
 * - 첫 화면(찻집 문) -> 고민 선택 -> 사주 입력(빈칸 시작) -> 6장 서사
 * - 판정은 modules/story-engine, 문장은 story-packs/door-pack 에서 고른다 (AI 미사용)
 */

import type { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import type { GradeFunnelFormState, GradeFunnelStage } from './GradeFunnelView.js';
import { AuthService } from '../state/auth-service.js';
import { renderMiniSajuPillarsCard } from '../components/common-components.js';
import { buildDoorStory } from '../modules/story-packs/door-pack.js';
import { renderDoorArt, renderMaArt, renderTeaHouseDoor } from '../modules/story-packs/door-art.js';
import { STORY_CONCERNS, type StoryConcern } from '../modules/story-packs/ma-world.js';

/** /story 는 생년월일보다 고민을 먼저 묻는다 */
export type StoryFunnelStage = GradeFunnelStage | 'concern';

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderStoryIntroStage(isDoorPushed: boolean): string {
  return `
    <section class="gf-stage gf-intro-stage ds-intro">
      <div class="ds-scene-card">
        ${renderTeaHouseDoor(isDoorPushed)}
        <h1 class="ds-intro-title">
          ${
            isDoorPushed
              ? '당기는 문이에요.<br/><span class="gf-gold-text">힘이 모자란 게 아니라.</span>'
              : '안 열리는 문을,<br/><span class="gf-gold-text">너무 오래 밀었네요.</span>'
          }
        </h1>
        <p class="ds-intro-line" aria-live="polite">
          ${
            isDoorPushed
              ? '괜찮아요. 여기 오는 분들, 다 밀어요. 들어와서 내 문은 왜 안 열렸는지 같이 봐요.'
              : '비 오는 밤, 골목 끝 찻집. 문이 닫혀 있습니다.'
          }
        </p>
      </div>

      <button type="button" id="${isDoorPushed ? 'story-btn-start' : 'story-btn-push'}" class="gf-primary-btn gf-pulse-btn ma-clean-cta">
        ${isDoorPushed ? '당겨서 들어가기' : '문 밀어 보기'}
      </button>

      <p class="gf-footnote">무료 · 로그인 없이 볼 수 있어요</p>
    </section>
  `;
}

function renderStoryConcernStage(): string {
  return `
    <section class="gf-stage gf-step-card">
      ${renderStoryStepHeader(1, '요즘 제일 안 열리는 문은?', '하나만 골라 주세요. 바로 다음으로 넘어갑니다.')}
      <div class="gf-gender-grid ds-concern-grid">
        ${STORY_CONCERNS.map(
          c => `
          <button type="button" class="gf-gender-card" data-concern="${c.id}">
            <strong>${c.label}</strong>
            <small>${c.hint}</small>
          </button>
        `
        ).join('')}
      </div>
    </section>
  `;
}

function renderStoryStepHeader(step: number, title: string, subtitle: string): string {
  const pct = (step / 5) * 100;
  return `
    <div class="gf-step-top">
      <button type="button" id="story-btn-back" class="gf-back-btn" aria-label="이전 단계">
        <span class="material-symbols-outlined" style="font-size:18px;">arrow_back</span>
        이전
      </button>
      <span class="gf-step-counter">${step} / 5</span>
    </div>
    <div class="gf-progress-track">
      <div class="gf-progress-fill" style="width:${pct}%;"></div>
    </div>
    <h2 class="gf-step-title">${title}</h2>
    <p class="gf-step-sub">${subtitle}</p>
  `;
}

function formatBirthDigits(y: string, m: string, d: string): string {
  const digits = `${(y || '').slice(0, 4)}${m ? String(m).padStart(2, '0') : ''}${d ? String(d).padStart(2, '0') : ''}`.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)} . ${digits.slice(4)}`;
  return `${digits.slice(0, 4)} . ${digits.slice(4, 6)} . ${digits.slice(6, 8)}`;
}

const SIJIN_LIST = [
  { label: '조자시', hanja: '早子時', range: '새벽 00:00~00:59', sample: '00:30', startMin: 0, endMin: 59, note: '입력하신 당일 일주로 계산됩니다.' },
  { label: '축시', hanja: '丑時', range: '01:00 ~ 02:59', sample: '02:00', startMin: 1 * 60, endMin: 2 * 60 + 59 },
  { label: '인시', hanja: '寅時', range: '03:00 ~ 04:59', sample: '04:00', startMin: 3 * 60, endMin: 4 * 60 + 59 },
  { label: '묘시', hanja: '卯時', range: '05:00 ~ 06:59', sample: '06:00', startMin: 5 * 60, endMin: 6 * 60 + 59 },
  { label: '진시', hanja: '辰時', range: '07:00 ~ 08:59', sample: '08:00', startMin: 7 * 60, endMin: 8 * 60 + 59 },
  { label: '사시', hanja: '巳時', range: '09:00 ~ 10:59', sample: '10:00', startMin: 9 * 60, endMin: 10 * 60 + 59 },
  { label: '오시', hanja: '午時', range: '11:00 ~ 12:59', sample: '12:00', startMin: 11 * 60, endMin: 12 * 60 + 59 },
  { label: '미시', hanja: '未時', range: '13:00 ~ 14:59', sample: '14:00', startMin: 13 * 60, endMin: 14 * 60 + 59 },
  { label: '신시', hanja: '申時', range: '15:00 ~ 16:59', sample: '16:00', startMin: 15 * 60, endMin: 16 * 60 + 59 },
  { label: '유시', hanja: '酉時', range: '17:00 ~ 18:59', sample: '18:00', startMin: 17 * 60, endMin: 18 * 60 + 59 },
  { label: '술시', hanja: '戌時', range: '19:00 ~ 20:59', sample: '20:00', startMin: 19 * 60, endMin: 20 * 60 + 59 },
  { label: '해시', hanja: '亥時', range: '21:00 ~ 22:59', sample: '22:00', startMin: 21 * 60, endMin: 22 * 60 + 59 },
  { label: '야자시', hanja: '夜子時', range: '밤 23:00~23:59', sample: '23:30', startMin: 23 * 60, endMin: 23 * 60 + 59, note: '정통 만세력 기준 다음 날 일주로 전환됩니다.' },
];

function detectSijin(timeStr: string, isUnknown: boolean) {
  if (isUnknown || !/^\d{2}:\d{2}$/.test(timeStr)) return null;
  const [hh, mm] = timeStr.split(':').map(Number);
  const mins = hh * 60 + mm;
  return SIJIN_LIST.find(s => mins >= s.startMin && mins <= s.endMin) || null;
}

function renderStoryStep1(form: GradeFunnelFormState): string {
  const formatted = formatBirthDigits(form.birthYear, form.birthMonth, form.birthDay);
  return `
    <section class="gf-stage gf-step-card">
      ${renderStoryStepHeader(2, '태어난 생년월일 8자리를 알려주세요', '숫자만 연속으로 입력하면 자동으로 정렬됩니다. (예: 19930815)')}
      <div class="gf-cal-toggle">
        <button type="button" class="gf-seg-btn ${form.calendarType === 'solar' ? 'active' : ''}" data-cal="solar">양력</button>
        <button type="button" class="gf-seg-btn ${form.calendarType === 'lunar' ? 'active' : ''}" data-cal="lunar">음력</button>
      </div>
      ${
        form.calendarType === 'lunar'
          ? `<label class="gf-leap-check"><input type="checkbox" id="story-leap-check" ${form.isLeapMonth ? 'checked' : ''} /><span>윤달(閏月) 출생입니다</span></label>`
          : ''
      }
      <div class="gf-onebox-wrap">
        <label for="story-birth-digits" class="gf-field-label">생년월일 8자리 (YYYYMMDD)</label>
        <input id="story-birth-digits" type="text" inputmode="numeric" autocomplete="bday" maxlength="14" class="gf-big-digit-input" placeholder="예: 19930815" value="${escapeHtml(formatted)}" />
        <span class="gf-input-hint">연도 4자리 + 월 2자리 + 일 2자리를 한 번에 입력하세요</span>
      </div>
      <div id="story-step-error" class="gf-error-msg" style="display:none;"></div>
      <button type="button" id="story-btn-next" class="gf-primary-btn">다음으로 <span class="material-symbols-outlined" style="font-size:19px;">arrow_forward</span></button>
    </section>
  `;
}

function renderStoryStep2(form: GradeFunnelFormState): string {
  const activeObj = detectSijin(form.birthTime, form.isUnknownTime);
  const timeDisplay = form.isUnknownTime ? '' : (form.birthTime || '');
  const statusNote = form.isUnknownTime
    ? '시간 미상 선택됨 · 삼주(년·월·일주) 기준으로 이야기를 펼쳐드립니다.'
    : activeObj
      ? `선택됨: ${activeObj.label}(${activeObj.hanja} · ${activeObj.range})${activeObj.note ? ` — ${activeObj.note}` : ''}`
      : '자시는 새벽(조자시 00시)과 밤(야자시 23시)에 따라 일주가 달라지므로 구분해 선택해 주세요.';
  return `
    <section class="gf-stage gf-step-card">
      ${renderStoryStepHeader(3, '태어난 시간대를 선택해 주세요', '정확한 시각 4자리를 적거나 아래 시진 버튼을 누른 뒤 [다음으로]를 눌러주세요.')}
      <div class="gf-time-inline">
        <label for="story-time-digits" class="gf-field-label">정확한 시각 직접 입력 (24시간 4자리)</label>
        <input id="story-time-digits" type="text" inputmode="numeric" maxlength="5" class="gf-time-digit-input" placeholder="예: 00:30 (새벽 자시) 또는 23:30 (밤 야자시)" value="${escapeHtml(timeDisplay)}" />
        <span class="gf-input-hint" style="display:block; margin-top:0.35rem; color:${activeObj ? '#f2ca50' : '#94a3b8'};">${escapeHtml(statusNote)}</span>
      </div>
      <div class="gf-sijin-grid">
        ${SIJIN_LIST.map(
          s => `
          <button type="button" class="gf-sijin-card ${activeObj?.sample === s.sample ? 'active' : ''}" data-sijin-time="${s.sample}">
            <div class="gf-sijin-head"><strong>${s.label}</strong><span>${s.hanja}</span></div>
            <small>${s.range}</small>
          </button>
        `
        ).join('')}
      </div>
      <button type="button" id="story-toggle-unknown-time" class="gf-unknown-btn ${form.isUnknownTime ? 'active' : ''}">
        <span class="material-symbols-outlined" style="font-size:18px;">help_outline</span>
        태어난 시간을 모르겠어요 (바로 다음 단계로)
      </button>
      <div id="story-step-error" class="gf-error-msg" style="display:none;"></div>
      <button type="button" id="story-btn-next" class="gf-primary-btn">다음으로 <span class="material-symbols-outlined" style="font-size:19px;">arrow_forward</span></button>
    </section>
  `;
}

function renderStoryStep3(form: GradeFunnelFormState): string {
  return `
    <section class="gf-stage gf-step-card">
      ${renderStoryStepHeader(4, '성별을 선택해 주세요', '대운의 순행·역행 흐름을 정확히 읽기 위해 필요합니다.')}
      <div class="gf-gender-grid">
        <button type="button" class="gf-gender-card ${form.gender === 'female' ? 'active' : ''}" data-gender="female">
          <span class="gf-gender-hanja">坤</span>
          <strong>여성</strong>
          <small>곤명(坤命)</small>
        </button>
        <button type="button" class="gf-gender-card ${form.gender === 'male' ? 'active' : ''}" data-gender="male">
          <span class="gf-gender-hanja">乾</span>
          <strong>남성</strong>
          <small>건명(乾命)</small>
        </button>
      </div>
      <button type="button" id="story-btn-next" class="gf-primary-btn">다음으로 <span class="material-symbols-outlined" style="font-size:19px;">arrow_forward</span></button>
    </section>
  `;
}

function renderStoryStep4(form: GradeFunnelFormState): string {
  return `
    <section class="gf-stage gf-step-card">
      ${renderStoryStepHeader(5, '어떻게 불러드리면 좋을까요?', '이야기 속에서 이 이름으로 불러 드려요.')}
      <div class="gf-onebox-wrap">
        <label for="story-user-name" class="gf-field-label">이름 또는 별명</label>
        <input id="story-user-name" type="text" maxlength="12" autocomplete="nickname" enterkeyhint="done" class="gf-big-digit-input ds-name-input" placeholder="예: 지현" value="${escapeHtml(form.userName)}" />
        <span class="gf-input-hint">별명도 괜찮아요. 12자까지 쓸 수 있어요.</span>
      </div>
      <div id="story-step-error" class="gf-error-msg" style="display:none;"></div>
      <button type="button" id="story-btn-submit" class="gf-primary-btn gf-pulse-btn">
        <span>✦</span>
        내 문 확인하기
      </button>
      <p class="gf-footnote">입력하신 정보는 사주 풀이와 결과 다시 보기를 위해 저장됩니다.</p>
    </section>
  `;
}

function renderStoryLoadingStage(userName: string, session: MabosalSessionState | null): string {
  const pillars = session?.fact?.four_pillars;
  const cols = pillars
    ? [
        { label: '시주', stem: pillars.hour?.stem || '?', branch: pillars.hour?.branch || '?' },
        { label: '일주', stem: pillars.day.stem, branch: pillars.day.branch, highlight: true },
        { label: '월주', stem: pillars.month.stem, branch: pillars.month.branch },
        { label: '년주', stem: pillars.year.stem, branch: pillars.year.branch },
      ]
    : [
        { label: '시주', stem: '?', branch: '?' },
        { label: '일주', stem: '?', branch: '?', highlight: true },
        { label: '월주', stem: '?', branch: '?' },
        { label: '년주', stem: '?', branch: '?' },
      ];

  return `
    <section class="gf-stage gf-loading-stage">
      <div class="ds-loading-door">${renderTeaHouseDoor(false)}</div>
      <h2 id="story-loading-text" class="gf-loading-title">
        ${escapeHtml(userName.trim() || '손님')}님의 문을 찾고 있습니다...
      </h2>
      <p class="gf-loading-sub">나의 힘 · 막힌 이유 · 2027년 열리기 쉬운 때를 보고 있어요</p>
      <div class="gf-floating-pillars">
        ${cols
          .map(
            (c, idx) => `
          <div class="gf-pillar-tile ${c.highlight ? 'is-day' : ''}" style="animation-delay:${0.35 + idx * 0.28}s;">
            <span class="gf-pillar-lbl">${c.label}</span>
            <strong class="gf-pillar-char">${escapeHtml(c.stem)}</strong>
            <strong class="gf-pillar-char">${escapeHtml(c.branch)}</strong>
          </div>
        `
          )
          .join('')}
      </div>
    </section>
  `;
}

const speech = (lines: readonly string[]): string =>
  lines
    .map(
      (line, i) => `
        <div class="gf-speech-bubble">
          ${i === 0 ? '<span class="gf-speaker-tag">마보살</span>' : ''}
          <p>${line}</p>
        </div>`
    )
    .join('');

const guestSpeech = (name: string, line: string): string => `
        <div class="gf-speech-bubble is-guest">
          <span class="gf-speaker-tag">${name}</span>
          <p>${line}</p>
        </div>`;

const narration = (text: string): string => `<p class="ds-narration">${text}</p>`;

function renderChapter(title: string, media: string, body: string): string {
  return `
    <article class="gf-webtoon-cut ds-chapter">
      <h2 class="ds-chapter-title">${title}</h2>
      ${media}
      <div class="gf-cut-dialogues">${body}</div>
    </article>
  `;
}

const photo = (src: string, alt: string, eager = false): string =>
  `<div class="gf-cut-media"><img src="${src}" alt="${alt}" loading="${eager ? 'eager' : 'lazy'}" /></div>`;

function renderStoryWebtoonStage(
  userName: string,
  session: MabosalSessionState,
  concern: StoryConcern
): string {
  const name = escapeHtml(userName.trim() || '손님');
  const isAdmin = AuthService.isAdmin();
  const pillars = session.fact.four_pillars;
  const story = buildDoorStory(session, concern);
  const { chapters } = story;

  return `
    <section class="gf-stage gf-webtoon-stage">
      <div class="gf-webtoon-header">
        <span>✦</span>
        <span>《당기시오》 · ${name}님의 이야기</span>
      </div>

      <div class="gf-webtoon-feed">
        ${renderChapter(
          '1장. 문 앞',
          photo('/assets/webtoon/ma-unni-v2-01.jpg', '찻집에서 손님을 맞는 마보살', true),
          narration(`비 오는 밤. ${name}님이 찻집에 들어와 앉는다. 마보살이 찻잔을 밀어 준다.`) + speech(chapters.door)
        )}

        ${renderChapter(
          '2장. 손',
          photo('/assets/webtoon/ma-unni-v2-02.jpg', '사주를 펼쳐 짚어 주는 마보살'),
          narration(`마보살이 ${name}님의 사주를 펼친다.`) +
            `<div class="gf-natal-pillars-wrap">${renderMiniSajuPillarsCard({
              year: pillars.year,
              month: pillars.month,
              day: pillars.day,
              hour: pillars.hour,
            })}</div>` +
            speech(chapters.hands)
        )}

        ${renderChapter(
          '3장. 문',
          '',
          speech(chapters.lock.slice(0, 2)) +
            narration(story.doorNarration) +
            speech(chapters.lock.slice(2)) +
            `<div class="ds-result-card" id="story-door-card">
              <span class="ds-result-label">${name}님의 문은</span>
              ${renderDoorArt(story.door, story.doorName)}
              <strong class="ds-result-name">${story.doorName}</strong>
              <p class="ds-result-punch">“${story.punch}”</p>
            </div>`
        )}

        ${renderChapter(
          '4장. 범인',
          '',
          narration('문 옆 어둠이 꿈틀한다. 누가 앉아 있다.') +
            speech(chapters.ma.slice(0, 1)) +
            `<div class="ds-result-card ds-ma-card">${renderMaArt(story.whisper)}</div>` +
            speech(chapters.ma.slice(1)) +
            guestSpeech(name, '…그럼, 제가 모자란 게 아니었네요.') +
            speech(chapters.maReason)
        )}

        ${renderChapter(
          '5장. 때',
          '',
          guestSpeech(name, '그럼 얘는 언제 조용해져요?') +
            speech(chapters.when) +
            `<dl class="ds-when-card">
              <div>
                <dt>마 목소리가 작아지기 쉬운 때</dt>
                <dd><strong>${story.goodPeriod}</strong></dd>
              </div>
              <div>
                <dt>마 목소리가 커지기 쉬운 때</dt>
                <dd><strong>${story.carefulPeriod}</strong><span>${chapters.whenCareful}</span></dd>
              </div>
            </dl>`
        )}

        ${renderChapter(
          '6장. 나가는 길',
          photo('/assets/webtoon/ma-unni-v2-05.jpg', '환하게 웃으며 배웅하는 마보살'),
          narration(`비가 그쳤다. ${name}님이 문고리를 잡고 당긴다. 덜컹. 안 열린다.`) +
            speech(['나갈 땐 <strong>미는</strong> 문이에요.', ...chapters.exit]) +
            narration(`${name}님이 문을 민다. 활짝 열린다. 어두운 골목에 꺼진 등불이 세 개 걸려 있다.`) +
            speech(['길은 제가 짚어 줄게요. 불은 직접 켜면서 가요.']) +
            `<ol class="ds-steps">
              ${story.steps
                .map(
                  (step, i) => `
                <li class="ds-step">
                  <span class="ds-lantern" aria-hidden="true"></span>
                  <div class="ds-step-body">
                    <span class="ds-step-when">${step.when}</span>
                    <strong>${step.title}</strong>
                    <span>${step.note}</span>
                    <button type="button" class="ds-step-btn" data-story-step="${i + 1}" aria-pressed="false" aria-label="${i + 1}번째 걸음 해 볼게요">해 볼게요</button>
                  </div>
                </li>`
                )
                .join('')}
            </ol>
            <p class="ds-narration" id="story-steps-note" aria-live="polite">할 수 있는 것부터 눌러 보세요. 등불이 하나씩 켜져요.</p>`
        )}
      </div>

      ${
        story.timeUnknown
          ? '<p class="gf-footnote">태어난 시간을 빼고 여섯 글자로 본 이야기예요. 시간을 알면 문이 달라질 수 있어요.</p>'
          : ''
      }

      <!-- 유료 완결판 연결 (34,900원 운명 설계서) -->
      <div id="story-upgrade-section" class="gf-upgrade-box">
        <p class="ds-narration">찻잔 아래, 접힌 쪽지가 있다.</p>
        <h3 class="gf-upgrade-title">
          ${story.dayPhrase} 좋은 날,<br/>
          <span class="gf-gold-text">그 한 달 안에 ${story.goodDays}번 있어요.</span>
        </h3>
        <p class="ds-note-line">피할 날도 ${story.avoidDays}번 있고요. 마가 다시 속삭이기 쉬운 달에는 뭘 하면 되는지까지 적어 뒀어요.</p>

        <ul class="ds-note-list">
          <li>2027년 달마다 좋은 날과 피할 날</li>
          <li>달마다 할 일 하나</li>
          <li>타고난 성격 · 일 · 돈 · 사람 전체 풀이</li>
        </ul>

        <div class="gf-plan-cta">
          ${
            isAdmin
              ? `<button type="button" class="gf-primary-btn story-admin-preview-btn" data-admin-tier="PAID">관리자 바로 보기 (34,900원 운명 설계서)</button>`
              : `<button type="button" class="gf-primary-btn btn-open-oneclick-checkout" data-product-id="prod-paid-saju-premium" data-title="마보살 운명 설계서" data-price="34900">내 쪽지 펼치기 · 34,900원</button>`
          }
        </div>
        <div class="gf-trust-pills">
          <span>✓ 로그인 없이 바로 열람</span>
          <span>✓ 다시 볼 수 있는 링크 + PDF</span>
        </div>

        <div class="gf-secondary-actions">
          <button type="button" id="story-btn-retry" class="gf-ghost-btn">
            다른 사람 문도 열어 보기
          </button>
        </div>
      </div>
    </section>
  `;
}

export function renderStoryFunnelView(params: {
  stage: StoryFunnelStage;
  concern: StoryConcern;
  isDoorPushed: boolean;
  form: GradeFunnelFormState;
  session: MabosalSessionState | null;
}): string {
  const { stage, concern, isDoorPushed, form, session } = params;
  let bodyHtml = '';
  if (stage === 'intro') bodyHtml = renderStoryIntroStage(isDoorPushed);
  else if (stage === 'concern') bodyHtml = renderStoryConcernStage();
  else if (stage === 'step1') bodyHtml = renderStoryStep1(form);
  else if (stage === 'step2') bodyHtml = renderStoryStep2(form);
  else if (stage === 'step3') bodyHtml = renderStoryStep3(form);
  else if (stage === 'step4') bodyHtml = renderStoryStep4(form);
  else if (stage === 'loading') bodyHtml = renderStoryLoadingStage(form.userName, session);
  else if (stage === 'webtoon' && session) bodyHtml = renderStoryWebtoonStage(form.userName, session, concern);
  else bodyHtml = renderStoryIntroStage(isDoorPushed);

  return `
    <div class="grade-funnel-root story-funnel-root" id="story-funnel-root">
      ${bodyHtml}
    </div>
  `;
}
