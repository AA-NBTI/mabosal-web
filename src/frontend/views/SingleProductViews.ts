
/** [요청 4 반영]: 특화 비책 전 상품 공통 소장용 TXT 및 PDF 다운로드 바 */
function renderSingleProductDownloadBar(productTitle: string): string {
 return `
 <div class="single-product-download-action-bar" style="background: var(--surface-container); border: 1px solid rgba(242, 202, 80, 0.25); border-radius: 12px; padding: 1.25rem 1.5rem; margin: 2rem 0 1rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; box-shadow: var(--shadow-sm);">
 <div>
 <div style="font-size: 0.8rem; font-weight: 700; color: var(--primary); margin-bottom: 0.2rem;">
 분석 결과 리포트 저장 &amp; 인쇄
 </div>
 <div style="font-size: 0.95rem; font-weight: 800; color: #fff;">
 ${productTitle} 결과를 소장하세요
 </div>
 </div>
 <div style="display: flex; gap: 0.65rem; flex-wrap: wrap;">
 <button type="button" class="btn-cta-secondary btn-download-txt" style="display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; padding: 0.6rem 1.15rem; font-size: 0.85rem; font-weight: 700; border-radius: 8px;">
 <span class="material-symbols-outlined" style="font-size: 17px;">description</span>
 소장용 TXT 다운로드
 </button>
 <button type="button" class="btn-cta-secondary btn-download-pdf" style="display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem; padding: 0.6rem 1.15rem; font-size: 0.85rem; font-weight: 700; border-radius: 8px;">
 <span class="material-symbols-outlined" style="font-size: 17px;">picture_as_pdf</span>
 PDF 리포트 저장
 </button>
 </div>
 </div>
 `;
}

import { gunghapEngine, type GunghapAnalysisResult, type GunghapPerson, type GunghapSide } from '../../modules/chemistry/gunghap-engine.js';
/**
 * 2027 정미년(丁未年) 5대 목적형 단품 독립 결과지 모듈
 * (내용 중복 0%, 전용 분석 프레임워크와 실전 산출물 제공)
 */

import { AppStateData } from '../state/app-state.js';
import { renderAffiliatePromoBanner, renderEmptySajuGuideView, renderPartnerGuideView } from '../components/common-components.js';
import { renderReportTocBox } from '../components/tier-templates.js';
import { getCoupleBookMarkdown, renderCoupleBookView, usesCoupleBook } from './CoupleBookView.js';
import { escapeHtml, renderYearStoryView } from './YearStoryView.js';
import { renderTopicYearReport } from './TopicYearReport.js';

/**
 * 1. 2027 정미년 신년운
 */
export function renderYear2027SingleProductView(state: AppStateData): string {
 const session = state.sessionState;
 const pillars = session?.fact?.four_pillars;
 if (!pillars) {
  return renderEmptySajuGuideView('2027 정미년 신년 총운 비책');
 }
 return renderYearStoryView(state);
}

/** 두 사람의 생년월일을 모두 알아야 풀이한다. 없는 상대를 지어내지 않는다 */
function readGunghap(state: AppStateData): GunghapAnalysisResult | null {
 const me = state.sessionState?.request;
 const partner = state.partnerInfo;
 if (!me?.birthDate || !partner?.birthDate) return null;
 return gunghapEngine.calculate(
 { name: state.userName || '나 (본인)', gender: state.gender, birthDate: me.birthDate, birthTime: me.birthTime || null },
 { name: partner.name, gender: partner.gender, birthDate: partner.birthDate, birthTime: partner.isHourUnknown ? null : partner.birthTime || null, calendarType: partner.calendarType, relation: partner.relation },
 undefined,
 state.sessionState?.fact?.saju_standard
 );
}

const SIDE_LABEL: Record<GunghapSide, string> = { help: '돕는 자리', hard: '부딪히는 자리', mixed: '함께 있음', plain: '담담한 자리' };

/** 받아 두는 글. 화면과 같은 엔진 결과를 쓴다 */
export function getChemistryMarkdown(state: AppStateData): string {
 if (usesCoupleBook(state)) return getCoupleBookMarkdown(state);
 const result = readGunghap(state);
 if (!result) return '## 두 사람의 궁합\n\n상대방의 생년월일을 입력하시면 풀이해 드립니다.';
 const [a, b] = [result.personA, result.personB];
 return [
 `## ${result.verdictLabel}`, result.summary,
 '## 두 사람의 바탕', ...[a, b].flatMap(p => [`### ${p.name} (${p.dayPillarName})`, p.nature]),
 '## 다섯 자리 풀이', ...result.seats.flatMap(s => [`### ${s.title} (${SIDE_LABEL[s.side]})`, ...(s.found.length ? [s.found.join(' · ')] : []), s.text]),
 '## 부딪히는 까닭과 푸는 법',
 ...(result.frictions.length
 ? result.frictions.flatMap(f => [`### ${f.title}`, f.ask, f.todo, `이렇게 말해 보세요. "${f.say}"`])
 : ['두 사람의 태어난 날과 띠에는 서로 부딪히는 글자가 없습니다. 없는 걱정을 만들지 않으셔도 됩니다.']),
 '## 함께하면 좋은 일과 건네는 말',
 ...[[a, b], [b, a]].flatMap(([to, from]) => [`### ${to.name}님에게`, `함께하면 좋은 일은 ${to.together}입니다.`, `${from.name}님이 건네면 좋은 말. "${to.hear}"`]),
 '## 두 사람에게 함께 좋은 날', result.goodDays.map(m => `- ${m.periodLabel}: ${m.days.map(d => d.label).join(', ')}`).join('\n'),
 ].join('\n\n');
}

/**
 * 2. 두 사람의 궁합. 엔진이 준 값을 보여 주기만 한다
 */
export function renderChemistrySingleProductView(state: AppStateData): string {
 const book = usesCoupleBook(state) ? renderCoupleBookView(state) : null;
 if (book) return book;
 const result = readGunghap(state);
 if (!result) {
 return state.sessionState ? renderPartnerGuideView() : renderEmptySajuGuideView('두 사람의 궁합');
 }

 const relation = state.partnerInfo?.relation || '연인';
 const [a, b] = [result.personA, result.personB];
 const box = 'background: var(--surface-container); border: 1px solid var(--border-subtle); border-radius: 14px; padding: 1.5rem; margin-bottom: 1.75rem; scroll-margin-top: 80px;';
 const heading = (id: string, text: string): string => `<h3 id="${id}" style="font-family: var(--font-serif); font-size: 1.2rem; font-weight: 700; color: var(--primary); margin: 0 0 1rem 0; scroll-margin-top: 80px;">${text}</h3>`;
 const text = 'font-size: 0.95rem; color: #cbd5e1; margin: 0; line-height: 1.7; word-break: keep-all;';
 const personCard = (person: GunghapPerson, who: string): string => `
 <div style="background: rgba(0, 0, 0, 0.3); border: 1px solid rgba(242, 202, 80, 0.2); border-radius: 12px; padding: 1.25rem;">
 <div style="font-size: 0.8rem; color: var(--text-muted);">${escapeHtml(who)}</div>
 <div style="font-size: 1.2rem; font-weight: 800; color: #fff; margin: 0.3rem 0;">${escapeHtml(person.name)}</div>
 <div style="font-size: 0.92rem; color: var(--primary); font-weight: 700; margin-bottom: 0.6rem;">${person.dayPillarName}</div>
 <p style="${text}">${person.nature}</p>
 </div>`;

 return `
 <div class="result-view-container single-product-view" style="max-width: 900px; margin: 0 auto; padding: 1.5rem 1.25rem 4rem;">
 <div style="margin-bottom: 1.5rem;">
 <h1 style="font-family: var(--font-serif); font-size: 2rem; font-weight: 800; color: #fff; margin: 0.2rem 0 0.4rem 0;">두 사람의 궁합</h1>
 <p style="${text}">${escapeHtml(a.name)}님과 ${escapeHtml(b.name)}님의 사주를 나란히 놓고, 서로 돕는 자리와 부딪히는 자리를 하나씩 보았습니다.</p>
 </div>

 ${renderReportTocBox([
   { no: 1, title: '어떤 사이인가', targetId: 'sp-chem-1' },
   { no: 2, title: '두 사람의 바탕', targetId: 'sp-chem-2' },
   { no: 3, title: '다섯 자리 풀이', targetId: 'sp-chem-3' },
   { no: 4, title: '부딪히는 까닭과 푸는 법', targetId: 'sp-chem-4' },
   { no: 5, title: '함께하면 좋은 일과 건네는 말', targetId: 'sp-chem-5' },
   { no: 6, title: '두 사람에게 함께 좋은 날', targetId: 'sp-chem-6' },
 ], '궁합 풀이 목차')}

 <div style="${box} border-color: rgba(242, 202, 80, 0.3);">
 ${heading('sp-chem-1', result.verdictLabel)}
 <p style="${text}">${result.summary}</p>
 </div>

 <div style="${box}">
 ${heading('sp-chem-2', '두 사람의 바탕')}
 <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem;">
 ${personCard(a, '본인')}
 ${personCard(b, `상대방 (${relation})`)}
 </div>
 </div>

 <div style="${box}">
 ${heading('sp-chem-3', '다섯 자리 풀이')}
 ${result.seats.map(seat => `
 <div style="padding: 0.9rem 0; border-top: 1px solid rgba(255, 255, 255, 0.08);">
 <div style="display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 0.35rem;">
 <strong style="color: #fff; font-size: 1rem;">${escapeHtml(seat.title)}</strong>
 <span style="font-size: 0.85rem; font-weight: 700; color: ${seat.side === 'hard' ? '#fca5a5' : seat.side === 'help' ? 'var(--primary)' : '#94a3b8'};">${SIDE_LABEL[seat.side]}</span>
 </div>
 ${seat.found.length ? `<div style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 0.3rem;">${seat.found.join(' · ')}</div>` : ''}
 <p style="${text}">${escapeHtml(seat.text)}</p>
 </div>`).join('')}
 </div>

 <div style="${box}">
 ${heading('sp-chem-4', '부딪히는 까닭과 푸는 법')}
 ${result.frictions.length ? result.frictions.map(f => `
 <div style="padding: 0.9rem 0; border-top: 1px solid rgba(255, 255, 255, 0.08);">
 <strong style="color: #fff; font-size: 1rem;">${f.title}</strong>
 <p style="${text} margin-top: 0.35rem;">${f.ask}</p>
 <p style="${text} margin-top: 0.35rem;">${f.todo}</p>
 <p style="${text} margin-top: 0.35rem; color: #fef08a;">이렇게 말해 보세요. "${f.say}"</p>
 </div>`).join('') : `<p style="${text}">두 사람의 태어난 날과 띠에는 서로 부딪히는 글자가 없습니다. 없는 걱정을 만들지 않으셔도 됩니다.</p>`}
 </div>

 <div style="${box}">
 ${heading('sp-chem-5', '함께하면 좋은 일과 건네는 말')}
 ${[[a, b], [b, a]].map(([to, from]) => `
 <div style="padding: 0.9rem 0; border-top: 1px solid rgba(255, 255, 255, 0.08);">
 <strong style="color: #fff; font-size: 1rem;">${escapeHtml(to.name)}님에게</strong>
 <p style="${text} margin-top: 0.35rem;">함께하면 좋은 일은 ${to.together}입니다.</p>
 <p style="${text} margin-top: 0.35rem;">${escapeHtml(from.name)}님이 건네면 좋은 말. <span style="color: #fef08a;">"${to.hear}"</span></p>
 </div>`).join('')}
 </div>

 <div style="${box}">
 ${heading('sp-chem-6', '두 사람에게 함께 좋은 날')}
 <p style="${text} margin-bottom: 0.6rem;">두 사람 모두에게 부딪힘이 없는 날 가운데 골랐습니다. 약속이나 상견례, 혼인처럼 함께하는 날을 정할 때 참고하세요.</p>
 ${result.goodDays.map(m => `<div style="display: flex; flex-wrap: wrap; gap: 0.3rem 1rem; padding: 0.55rem 0; border-top: 1px solid rgba(255, 255, 255, 0.08); font-size: 0.92rem;"><span style="color: var(--text-muted); min-width: 11rem;">${m.periodLabel}</span><span style="color: #fff;">${m.days.map(d => d.label).join(', ')}</span></div>`).join('')}
 </div>

 <p style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.6;">궁합은 두 사람이 어디서 편하고 어디서 부딪히는지 알아보는 풀이입니다. 만남과 헤어짐을 정해 주지 않습니다.</p>
 ${renderSingleProductDownloadBar('두 사람의 궁합')}
 ${renderAffiliatePromoBanner()}
 </div>
 `;
}

/**
 * 3. 직장·이직 운세
 */
export function renderCareerSingleProductView(state: AppStateData): string {
  return renderTopicYearReport(state, 'career', `${renderSingleProductDownloadBar('2027년 직장운세')}${renderAffiliatePromoBanner()}`);
}

/**
 * 4. 재물 운세
 */
export function renderWealthSingleProductView(state: AppStateData): string {
  return renderTopicYearReport(state, 'wealth', `${renderSingleProductDownloadBar('2027년 재물운세')}${renderAffiliatePromoBanner()}`);
}

/**
 * 5. 연애·재회 운세
 */
export function renderLoveReunionSingleProductView(state: AppStateData): string {
  return renderTopicYearReport(state, 'love', `${renderSingleProductDownloadBar('2027년 연애·재회운세')}${renderAffiliatePromoBanner()}`);
}

/**
 * 6. 2027 정미년 귀문관살 단품 (장·문·살·마 · 해·법·지·미)
 */
export { renderGwimunSingleProductView } from './GwimunSingleProductView.js';
