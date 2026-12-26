/**
 * 천기문 스타일 "당신의 운명 설계서" 전용 탭 웹 리포트 뷰어 (/r/:token)
 * - 상단 고정 부(Part) 탭 네비게이션 (운명 프로필 · 1부~4부 · 전체 목차)
 * - 핵심 능력치 점수 바 그래프 + 4주 8자 원국표 + 오행 분포 시각화
 * - 챕터별 움직이는 일러스트 배너(CSS 루프 애니메이션) + 클릭형 처방 카드
 * - 고유 결과 링크 복사 & A4 PDF 저장 지원
 * - 2차 LLM 초장문 생성 시 snapshot.llmSections를 자동 우선 렌더링
 */

import type { MabosalSessionState } from '../../modules/phase13/phase13-types.js';
import type { DestinyReportSnapshot } from '../modules/report-snapshot/report-snapshot-store.js';
import { computeSajuGradeProfile } from './GradeFunnelView.js';
import { RARITY_SAMPLE_NOTE, getRarityBadgeText } from '../modules/rarity/rarity-distribution.js';
import { canViewTier } from '../modules/entitlement/index.js';
import { AuthService } from '../state/auth-service.js';
import { renderStoreProductButton } from './pages/CategoryCommon.js';
import { renderMiniSajuPillarsCard } from '../components/common-components.js';
import {
  buildDynamicVisualChartProps,
  extractReportContext,
  getFreeReportMarkdown,
  renderNarrativeReport,
} from '../components/tier-templates.js';
import { renderCheonmyeongwonFiveElementsMultiBar } from '../components/VisualCharts.js';
import { renderYear2027MasterpieceView } from './Year2027StoryEngine.js';
import { appState } from '../state/app-state.js';

export type DestinyViewerTab = 'profile' | 'year2027' | 'part1' | 'part2' | 'part3' | 'part4' | 'toc';

const TAB_ITEMS: { id: DestinyViewerTab; label: string; short: string; lockedForFree?: boolean }[] = [
  { id: 'profile', label: '운명 프로필', short: '프로필' },
  { id: 'year2027', label: '2027 정미년 신년운세', short: '2027 신년', lockedForFree: true },
  { id: 'part1', label: '1부 · 나라는 사람', short: '1부 본원' },
  { id: 'part2', label: '2부 · 재물과 일', short: '2부 재물', lockedForFree: true },
  { id: 'part3', label: '3부 · 인연과 귀인', short: '3부 인연', lockedForFree: true },
  { id: 'part4', label: '4부 · 전환점과 방비', short: '4부 방비', lockedForFree: true },
  { id: 'toc', label: '전체 설계 목차', short: '목차' },
];

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLockedPartGate(partTitle: string, previewLine: string): string {
  return `
    <div class="drv-lock-card">
      <div class="drv-lock-preview">
        <p>${previewLine}</p>
        <div class="drv-blur-lines" aria-hidden="true">
          <span></span><span></span><span></span>
        </div>
      </div>
      <div class="drv-lock-cta">
        <span class="material-symbols-outlined" style="font-size:32px;color:var(--primary);">lock</span>
        <h3>${escapeHtml(partTitle)} 봉인 해제</h3>
        <p>정통 사주 설계서를 열람하시면 전체 14부 핵심 풀이와 월별 승부처, 마(魔) 방비 처방까지 모두 확인하실 수 있습니다.</p>
        <div class="drv-lock-btns">
          ${renderStoreProductButton({
            productId: 'prod-paid-saju-premium',
            label: '마보살 정통사주 전체 열기 (34,900원)',
            style: 'padding:0.85rem 1.35rem; font-weight:800; font-size:0.9rem; border-radius:10px;',
            extraAttrs: 'data-title="마보살 정통 심층 사주 리포트 (18개 정밀 분석)" data-price="34900"',
          })}
          ${renderStoreProductButton({
            productId: 'prod-saju-entry-promo',
            label: '정통 입문 진단서 (19,900원)',
            style: 'padding:0.78rem 1.2rem; font-weight:700; font-size:0.85rem; border-radius:10px; background:rgba(255,255,255,0.08); color:#e2e8f0; border:1px solid rgba(255,255,255,0.2);',
            extraAttrs: 'data-title="마보살 정통 사주 진단서 (입문 13개 정밀 분석)" data-price="19900"',
          })}
        </div>
      </div>
    </div>
  `;
}

function renderInteractiveRevealCard(title: string, hint: string, secretBody: string, cardId: string): string {
  return `
    <div class="drv-reveal-card" data-reveal-id="${cardId}">
      <button type="button" class="drv-reveal-trigger" data-reveal-target="${cardId}">
        <div>
          <span class="drv-reveal-badge">핵심 비책 · 눌러서 확인</span>
          <strong>${escapeHtml(title)}</strong>
          <small>${escapeHtml(hint)}</small>
        </div>
        <span class="material-symbols-outlined drv-reveal-icon">touch_app</span>
      </button>
      <div class="drv-reveal-body" id="drv-reveal-${cardId}" style="display:none;">
        ${secretBody}
      </div>
    </div>
  `;
}

export function renderDestinyReportViewer(params: {
  snapshot: DestinyReportSnapshot;
  session: MabosalSessionState;
  activeTab: DestinyViewerTab;
  copiedLink?: boolean;
  generatingPart?: string | null;
  generationNote?: string | null;
}): string {
  const { snapshot, session, activeTab, copiedLink, generatingPart, generationNote } = params;
  const profile = computeSajuGradeProfile(session);
  const pillars = session.fact.four_pillars;
  const name = escapeHtml(snapshot.userName || '의뢰인');
  const genderLabel = snapshot.gender === 'female' ? '坤命 · 여성' : '乾命 · 남성';
  const timeLabel = snapshot.birthTime ? snapshot.birthTime : '시간 미상';
  const calLabel = snapshot.calendarType === 'lunar' ? '음력' : '양력';

  const hasFullAccess =
    AuthService.isAdmin() ||
    canViewTier('YEAR_2027') ||
    canViewTier('PAID') ||
    canViewTier('PREMIUM') ||
    canViewTier('ENTRY') ||
    canViewTier('CONFLICT_MALSAL');

  const dominantNames = (session.signalSet?.dominantSignals || [])
    .slice(0, 3)
    .map(s => s.koreanName)
    .join(', ') || profile.dominantMaName;

  const activeMaList = (session.signalSet?.activeSignals || []).slice(0, 6);
  const sharedReportCtx = extractReportContext(appState.getState());
  const visualProps = buildDynamicVisualChartProps(sharedReportCtx, `${profile.dayPillarText} 일주`);

  const renderAiPartHeader = (partKey: 'part1' | 'part2' | 'part3' | 'part4') => {
    const modelUsed = snapshot.generationMeta?.modelsUsed?.[partKey];
    const hasLlm = Boolean(snapshot.llmSections?.[partKey]);
    const isBusy = generatingPart === partKey;

    return `
      <div class="no-print" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;padding:0.75rem 1rem;margin-bottom:1rem;border-radius:12px;background:rgba(242,202,80,0.08);border:1px solid rgba(242,202,80,0.28);">
        <div style="display:flex;align-items:center;gap:0.45rem;font-size:0.8rem;color:#e2e8f0;">
          <span class="material-symbols-outlined" style="font-size:17px;color:var(--primary);">auto_awesome</span>
          ${
            hasLlm
              ? `<span><strong>마보살 AI 심층 초장문 풀이</strong> 적용됨${modelUsed ? ` <small style="color:#94a3b8;">(${escapeHtml(modelUsed)})</small>` : ''}</span>`
              : `<span>현재 정통 엔진 기본 풀이가 표시 중입니다. AI 심층 초장문으로 확장할 수 있습니다.</span>`
          }
        </div>
        <button type="button" class="drv-tool-btn primary btn-generate-ai-part" data-ai-part="${partKey}" ${isBusy ? 'disabled' : ''}>
          <span class="material-symbols-outlined" style="font-size:15px;">${isBusy ? 'hourglass_top' : 'bolt'}</span>
          ${isBusy ? '심층 풀이 생성 중...' : hasLlm ? '다시 생성' : 'AI 심층 초장문 생성'}
        </button>
      </div>
      ${generationNote ? `<div class="gf-error-msg" style="margin-bottom:0.9rem;">${escapeHtml(generationNote)}</div>` : ''}
    `;
  };

  let tabBodyHtml = '';

  if (activeTab === 'profile') {
    tabBodyHtml = `
      <div class="drv-panel">
        <div class="drv-motion-banner">
          <img src="/assets/webtoon/scene-classic.jpg" alt="운명 프로필 비주얼" class="drv-kenburns-img" />
          <div class="drv-motion-caption">
            <span class="drv-cap-tag">DESTINY PROFILE · 운명 설계서</span>
            <h2>${name}님의 사주 완전 분석판</h2>
            <p>${escapeHtml(snapshot.birthDate)} (${calLabel} · ${escapeHtml(timeLabel)}) · ${genderLabel}</p>
          </div>
        </div>

        <div class="gf-grade-card" style="margin-top:1.25rem;">
          <div class="gf-grade-top">
            <span class="gf-grade-eyebrow">정통 명리 희소성 판정</span>
            <span class="gf-grade-pill">${getRarityBadgeText(profile.topPercent)}</span>
          </div>
          <div class="gf-grade-main">
            <div class="gf-grade-emblem">
              <span class="gf-grade-code">${profile.gradeCode}</span>
              <small>등급</small>
            </div>
            <div class="gf-grade-info">
              <h2>${escapeHtml(profile.gradeTitle)}</h2>
              <p>${escapeHtml(profile.gradeTagline)}</p>
            </div>
          </div>

          <div class="gf-ability-grid">
            ${profile.abilities
              .map(
                ab => `
              <div class="gf-ability-row">
                <div class="gf-ability-head">
                  <span class="gf-ability-name">${ab.label}</span>
                  <span class="gf-ability-score"><strong>${ab.score}점</strong></span>
                </div>
                <div class="gf-ability-track">
                  <div class="gf-ability-bar" style="width:${ab.score}%; background:${ab.color};"></div>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
          <p class="gf-grade-note">${RARITY_SAMPLE_NOTE}</p>
        </div>

        ${renderMiniSajuPillarsCard({
          year: pillars.year,
          month: pillars.month,
          day: pillars.day,
          hour: pillars.hour,
        })}

        <div style="margin-top:1.25rem;">
          ${renderCheonmyeongwonFiveElementsMultiBar(visualProps.fiveElements)}
        </div>

        ${renderInteractiveRevealCard(
          `${name}님 원국에 각인된 핵심 한 줄 요약`,
          '한번 눌러서 마보살의 핵심 총평을 열어보세요',
          `<p><strong>${escapeHtml(profile.dayPillarText)} 일주(${escapeHtml(profile.dayElementKor)})</strong>는 <em>${escapeHtml(profile.coreTraitHook)}</em>을 바탕으로 판을 이끄는 구조입니다. 현재 원국에서 가장 강하게 깨어난 신호는 <strong>${escapeHtml(dominantNames)}</strong>이며, <strong>${escapeHtml(profile.weakestElementKor)}</strong> 기운을 보강할 때 재물과 인연의 결실이 배가됩니다.</p>`,
          'profile-core'
        )}
      </div>
    `;
  } else if (activeTab === 'year2027') {
    tabBodyHtml = hasFullAccess
      ? renderYear2027MasterpieceView(appState.getState())
      : renderLockedPartGate(
          '2027 정미년(丁未年) 신년운세 8막 · 12절기 완결판',
          `${name}님의 ${profile.dayPillarText} 일주 원국과 2027 정미년 화·조토 기운이 맞물리는 1~12월 승부처·귀인·호신 개운패가 준비되어 있습니다...`
        );
  } else if (activeTab === 'part1') {
    const llmText = snapshot.llmSections?.part1;
    const reportCtx = extractReportContext(appState.getState());
    const fallbackHtml = renderNarrativeReport(getFreeReportMarkdown(reportCtx));
    tabBodyHtml = `
      <div class="drv-panel">
        <div class="drv-motion-banner">
          <img src="/assets/webtoon/scene-entry.jpg" alt="1부 나라는 사람" class="drv-kenburns-img" />
          <div class="drv-motion-caption">
            <span class="drv-cap-tag">PART 01 · 나라는 사람</span>
            <h2>${escapeHtml(profile.dayPillarText)} 일주의 본원과 숨은 기질</h2>
            <p>일간 신강·신약 판정: ${escapeHtml(profile.strengthLabel)}</p>
          </div>
        </div>

        ${renderAiPartHeader('part1')}
        <div class="drv-article-card">
          ${llmText ? renderNarrativeReport(llmText) : fallbackHtml}
        </div>
      </div>
    `;
  } else if (activeTab === 'part2') {
    tabBodyHtml = `
      <div class="drv-panel">
        <div class="drv-motion-banner">
          <img src="/assets/webtoon/scene-wealth.jpg" alt="2부 재물과 일" class="drv-kenburns-img" />
          <div class="drv-motion-caption">
            <span class="drv-cap-tag">PART 02 · 돈과 일, 사업의 그릇</span>
            <h2>재물이 모이는 통로와 승부처 분석</h2>
            <p>핵심 활성 신호: ${escapeHtml(profile.dominantMaName)} · 주도 오행 ${escapeHtml(profile.strongestElementKor)}</p>
          </div>
        </div>

        ${
          hasFullAccess
            ? `
          ${renderAiPartHeader('part2')}
          <div class="drv-article-card">
            ${
              snapshot.llmSections?.part2
                ? renderNarrativeReport(snapshot.llmSections.part2)
                : `
            <h3>1. 타고난 재물 구조와 수익 패턴</h3>
            <p>${name}님의 원국은 <strong>${escapeHtml(profile.rareTalentHook)}</strong>을 통해 가치를 만들어내는 구조입니다. 단순히 고정 수입에만 머무르기보다 자신의 기준과 전문성이 직접 보상으로 연결되는 환경에서 재물마(財物魔)의 에너지가 극대화됩니다.</p>
            <h3>2. 일과 사업에서의 승부 전략</h3>
            <p>주도 오행인 <strong>${escapeHtml(profile.strongestElementKor)}</strong>의 추진력이 강하게 작동할 때 큰 성과를 냅니다. 반대로 부족한 <strong>${escapeHtml(profile.weakestElementKor)}</strong>의 기운을 보완하는 파트너·시스템을 옆에 두면 손재수를 크게 줄일 수 있습니다.</p>
            `
            }
          </div>
          ${renderInteractiveRevealCard(
            '재물 누수를 막는 현실 행동 처방',
            '눌러서 금전·계약 시 반드시 지켜야 할 3원칙을 확인하세요',
            `<ul><li><strong>원칙 1:</strong> 충동적인 단기 베팅보다 검증된 자산·역량에 집중 배치하세요.</li><li><strong>원칙 2:</strong> 계약·동업 시 구두 약속을 피하고 문서와 정산 기준을 선명히 남기세요.</li><li><strong>원칙 3:</strong> ${escapeHtml(profile.cautionMaName)}가 강해지는 시기에는 현금 비중을 30% 이상 유지하세요.</li></ul>`,
            'part2-wealth'
          )}
        `
            : renderLockedPartGate(
                '2부 · 재물과 일, 사업의 그릇',
                `${name}님의 원국은 ${profile.rareTalentHook}이 돋보이는 구조로, 재물마와 사업마가 교차하는 특정 시점에 큰 도약이 열립니다...`
              )
        }
      </div>
    `;
  } else if (activeTab === 'part3') {
    tabBodyHtml = `
      <div class="drv-panel">
        <div class="drv-motion-banner">
          <img src="/assets/webtoon/scene-love.jpg" alt="3부 인연과 귀인" class="drv-kenburns-img" />
          <div class="drv-motion-caption">
            <span class="drv-cap-tag">PART 03 · 인연·연애·귀인의 지도</span>
            <h2>나를 살리는 귀인과 피해야 할 인연</h2>
            <p>귀인마 활성 상태: ${profile.nobleActivated ? '강하게 활성화됨' : '잠재 감응 상태'}</p>
          </div>
        </div>

        ${
          hasFullAccess
            ? `
          ${renderAiPartHeader('part3')}
          <div class="drv-article-card">
            ${
              snapshot.llmSections?.part3
                ? renderNarrativeReport(snapshot.llmSections.part3)
                : `
            <h3>1. 귀인이 들어오는 방향과 특징</h3>
            <p>${name}님에게 귀인은 부족한 <strong>${escapeHtml(profile.weakestElementKor)}</strong> 기운을 채워주는 차분하고 신뢰감 있는 인연으로 다가옵니다. 내가 먼저 기준을 분명히 세울수록 귀인의 도움이 빠르게 현실화됩니다.</p>
            <h3>2. 관계에서 반복되는 패턴과 해법</h3>
            <p>겉으로 드러나는 자존심 때문에 속마음을 숨기다 오해가 쌓이기 쉽습니다. 중요한 인연 앞에서는 방어적인 침묵보다 핵심 의도를 간결하게 전달하는 것이 관계를 오래 지키는 비책입니다.</p>
            `
            }
          </div>
          ${renderInteractiveRevealCard(
            '올해 귀인을 알아보는 결정적 신호',
            '눌러서 귀인의 특징과 다가오는 계기를 확인하세요',
            `<p><strong>${escapeHtml(profile.weakestElementKor)}</strong> 기운이 강해지는 계절과 새로운 배움·프로젝트 모임에서 결정적 조력자가 나타날 가능성이 높습니다. 첫인상보다 <strong>약속을 지키는 일관성</strong>을 기준으로 인연을 선별하세요.</p>`,
            'part3-noble'
          )}
        `
            : renderLockedPartGate(
                '3부 · 인연·연애·귀인의 지도',
                `${name}님의 사주에는 부족한 ${profile.weakestElementKor} 기운을 채워줄 귀인의 자리가 분명히 존재합니다. 특히 그 귀인은...`
              )
        }
      </div>
    `;
  } else if (activeTab === 'part4') {
    tabBodyHtml = `
      <div class="drv-panel">
        <div class="drv-motion-banner">
          <img src="/assets/webtoon/scene-conflict.jpg" alt="4부 전환점과 마기 방비" class="drv-kenburns-img" />
          <div class="drv-motion-caption">
            <span class="drv-cap-tag">PART 04 · 올해 전환점 & 마(魔) 방비 처방</span>
            <h2>흐름을 막는 마기를 걷어내는 현실 전략</h2>
            <p>주의 신호: ${escapeHtml(profile.cautionMaName)}</p>
          </div>
        </div>

        ${
          hasFullAccess
            ? `
          ${renderAiPartHeader('part4')}
          <div class="drv-article-card">
            <h3>1. 감지된 마(魔) 신호 브리핑</h3>
            <div class="drv-signal-chips">
              ${activeMaList
                .map(
                  s => `
                <span class="drv-signal-chip">${escapeHtml(s.koreanName)} · ${escapeHtml(s.activation.state)}</span>
              `
                )
                .join('')}
            </div>
            ${
              snapshot.llmSections?.part4
                ? renderNarrativeReport(snapshot.llmSections.part4)
                : `
            <h3>2. 마보살의 핵심 방비 처방</h3>
            <p>현재 가장 주의해야 할 <strong>${escapeHtml(profile.cautionHook)}</strong>은 과도한 에너지 소진이나 성급한 결정에서 촉발됩니다. 중요한 결정을 앞두고는 최소 48시간 숙고 규칙을 두고, 수면·체력 리듬을 일정하게 지키는 것만으로도 흉한 기운의 70% 이상을 차단할 수 있습니다.</p>
            `
            }
          </div>
          ${renderInteractiveRevealCard(
            '마보살의 30일 개운 실천 체크리스트',
            '눌러서 오늘 바로 시작할 수 있는 3가지 개운 행동을 확인하세요',
            `<ol><li>아침 기상 직후 10분 정리 루틴으로 <strong>${escapeHtml(profile.weakestElementKor)}</strong> 기운을 안정화하세요.</li><li>감정이 달아오를 때 즉답을 피하고 메모 후 다음 날 회신하세요.</li><li>한 달에 한 번 내 재무·일정 흐름을 숫자로 점검해 마기(魔氣)의 틈을 닫으세요.</li></ol>`,
            'part4-action'
          )}
        `
            : renderLockedPartGate(
                '4부 · 올해 전환점 & 마(魔) 방비 처방',
                `지금 ${name}님의 귀한 팔자를 가로막고 있는 ${profile.cautionMaName}의 기운을 꺾고 올해 승부를 뒤집는 구체적 방비법은...`
              )
        }
      </div>
    `;
  } else {
    const chapters = [
      { no: '서장', title: '여덟 글자에 담긴 천명과 희소성 등급 해설', free: true },
      { no: '1부', title: '나라는 사람 — 일간 본원·기질·숨은 그림자', free: true },
      { no: '2부', title: '마음의 구조 — 감정 기복과 스트레스 방어선', free: false },
      { no: '3부', title: '돈의 지도 — 재물마·손재수 방어·자산 축적법', free: false },
      { no: '4부', title: '일과 사업 — 승진·이직·독립 승부 타이밍', free: false },
      { no: '5부', title: '연애와 끌림 — 반복되는 사랑의 패턴 해독', free: false },
      { no: '6부', title: '결혼과 배우자 — 평생을 함께할 인연의 조건', free: false },
      { no: '7부', title: '사람과 귀인 — 나를 살리는 조력자와 피할 인연', free: false },
      { no: '8부', title: '올해 전환점 — 12개월 월별 승부처와 마(魔) 방비', free: false },
    ];
    tabBodyHtml = `
      <div class="drv-panel">
        <div class="drv-article-card">
          <h3 style="margin-top:0;">${name}님 전용 운명 설계서 전체 목차</h3>
          <p style="color:#9aa7bd; font-size:0.86rem; margin-bottom:1rem;">
            정통 만세력 원국 데이터와 21개 마(魔) 신호를 바탕으로 구성된 개인 맞춤 리포트 목차입니다.
          </p>
          <div class="drv-toc-grid">
            ${chapters
              .map(
                ch => `
              <div class="drv-toc-row ${ch.free || hasFullAccess ? 'unlocked' : 'locked'}">
                <span class="drv-toc-no">${ch.no}</span>
                <span class="drv-toc-title">${ch.title}</span>
                <span class="drv-toc-status">${ch.free || hasFullAccess ? '열람 가능' : '봉인됨'}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="drv-root" id="destiny-report-viewer">
      <!-- 상단 툴바 -->
      <div class="drv-topbar no-print">
        <div class="drv-topbar-left">
          <span class="drv-token-badge">고유 감정서 · ${escapeHtml(snapshot.token)}</span>
          <span class="drv-access-badge ${hasFullAccess ? 'full' : 'preview'}">
            ${hasFullAccess ? '전체 열람 활성화' : '무료 체험판'}
          </span>
        </div>
        <div class="drv-topbar-actions">
          <button type="button" id="drv-btn-copy-link" class="drv-tool-btn">
            <span class="material-symbols-outlined" style="font-size:16px;">link</span>
            ${copiedLink ? '링크 복사됨!' : '고유 링크 복사'}
          </button>
          <button type="button" id="drv-btn-print" class="drv-tool-btn primary">
            <span class="material-symbols-outlined" style="font-size:16px;">picture_as_pdf</span>
            PDF 저장
          </button>
        </div>
      </div>

      <!-- 부(Part) 선택 탭 (화면을 따라다니지 않음) -->
      <nav class="drv-tabs no-print" aria-label="리포트 목차 탭">
        ${TAB_ITEMS.map(
          t => `
          <button type="button" class="drv-tab-btn ${activeTab === t.id ? 'active' : ''}" data-drv-tab="${t.id}">
            ${t.lockedForFree && !hasFullAccess ? '<span class="material-symbols-outlined" style="font-size:14px;">lock</span>' : ''}
            <span>${t.short}</span>
          </button>
        `
        ).join('')}
      </nav>

      <!-- 본문 영역 -->
      <div class="drv-body">
        ${tabBodyHtml}
      </div>
    </div>
  `;
}
