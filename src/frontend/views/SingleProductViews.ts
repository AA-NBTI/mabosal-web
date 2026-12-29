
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

import { gunghapEngine, GunghapAnalysisResult } from '../../modules/chemistry/gunghap-engine.js';
/**
 * 2027 정미년(丁未年) 5대 목적형 단품 독립 결과지 모듈
 * (내용 중복 0%, 전용 분석 프레임워크와 실전 산출물 제공)
 */

import { AppStateData } from '../state/app-state.js';
import { renderMiniSajuPillarsCard, renderAffiliatePromoBanner, renderEmptySajuGuideView } from '../components/common-components.js';
import { renderSplineMonthlyChart, renderGoldProgressRing } from '../components/VisualCharts.js';
import { extractReportContext, buildDynamicMonthlyScores, renderReportTocBox } from '../components/tier-templates.js';
import { renderYear2027MasterpieceView } from './Year2027StoryEngine.js';
import { renderTopicYearReport } from './TopicYearReport.js';

/**
 * 1. 2027 정미년 신년운세 완결판 — 8막 마보살 스토리 & 12절기 전월 정밀 비책 (29,900원)
 */
export function renderYear2027SingleProductView(state: AppStateData): string {
 const session = state.sessionState;
 const pillars = session?.fact?.four_pillars || state.productOutputSet?.common?.pillars;
 if (!pillars) {
  return renderEmptySajuGuideView('2027 정미년 신년 총운 비책');
 }
 return renderYear2027MasterpieceView(state);
}

/**
 * 2. 마보살 2인 정밀 궁합 & 갈등 방어 처방전 (29,900원)
 */
export function renderChemistrySingleProductView(state: AppStateData): string {
 // 실제 분석 결과가 없으면 즉시 동적 산출하여 안전 보장
 let result: GunghapAnalysisResult = state.gunghapResult!;
 if (!result) {
 const myName = state.userName || '나 (본인)';
 const myGender = state.gender || 'male';
 const myBirthDate = state.sessionState?.request?.birthDate || 
 state.integratedResult?.standardBirthDate?.solar_date_string || 
 '1992-05-15';
 const myBirthTime = state.sessionState?.request?.birthTime || null;

 const pName = state.partnerInfo?.name || '상대방 (인연)';
 const pGender = state.partnerInfo?.gender || (myGender === 'male' ? 'female' : 'male');
 const pBirthDate = state.partnerInfo?.birthDate || '1993-08-20';
 const pBirthTime = state.partnerInfo?.isHourUnknown ? null : (state.partnerInfo?.birthTime || null);
 const pRelation = state.partnerInfo?.relation || '연인';

 result = gunghapEngine.calculate(
 { name: myName, gender: myGender, birthDate: myBirthDate, birthTime: myBirthTime },
 { name: pName, gender: pGender as any, birthDate: pBirthDate, birthTime: pBirthTime, calendarType: state.partnerInfo?.calendarType, relation: pRelation }
 );
 }

 const pRelation = state.partnerInfo?.relation || '연인';
 const score = result.score;
 const primaryGold = 'var(--primary)'; // #f2ca50
 const goldBorder = 'rgba(242, 202, 80, 0.3)';

 return `
 <div class="result-view-container single-product-view" style="max-width: 900px; margin: 0 auto; padding: 1.5rem 1.25rem 4rem;">
 <!-- 헤더 배너 (마보살 정통 골드 & 네이비 컨셉) -->
 <div style="margin-bottom: 1.5rem;">
 <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.5rem;">
 <span class="card-badge gold-badge" style="font-size: 0.82rem; padding: 0.25rem 0.75rem; background: rgba(242, 202, 80, 0.12); color: var(--primary); border: 1px solid rgba(242, 202, 80, 0.3); border-radius: 9999px; font-weight: 700;">
 2인 정밀 궁합 분석 리포트 · 29,900원 완결본
 </span>
 <span style="font-size: 0.82rem; color: var(--text-muted);">
 산출 기준: 정밀 명리학 원국 대조 엔진
 </span>
 </div>
 <h1 style="font-family: var(--font-serif); font-size: 2rem; font-weight: 800; color: #fff; margin: 0.2rem 0 0.4rem 0; letter-spacing: -0.02em;">
 천명원 2인 정밀 궁합 & 갈등 방어 처방전
 </h1>
 <p style="color: var(--text-secondary); font-size: 0.98rem; margin: 0; line-height: 1.6;">
 ${result.personA.name}님과 ${result.personB.name}님의 사주 원국이 교차할 때 발생하는 기운의 상호작용과 반복되는 갈등의 실전 즉각 대처법 완결본입니다.
 </p>
 </div>

 <!-- 리포트 최상단 숫자 목차 -->
 ${renderReportTocBox([
   { no: 1, title: '종합 궁합 점수 & 티어 진단', targetId: 'sp-chem-1' },
   { no: 2, title: '두 사람의 명리 원국 기운 대조', targetId: 'sp-chem-2' },
   { no: 3, title: '4대 영역별 정밀 궁합 지수', targetId: 'sp-chem-3' },
   { no: 4, title: '3대 감정 폭발 버튼 & 실전 화해 스크립트', targetId: 'sp-chem-4' },
   { no: 5, title: '마보살 실전 궁합 수호 비책 & 처방전', targetId: 'sp-chem-5' },
 ], '2인 정밀 궁합 목차')}

 <!-- 종합 궁합 점수 & 티어 카드 -->
 <div id="sp-chem-1" style="background: var(--surface-container); border: 1px solid ${goldBorder}; border-radius: 16px; padding: 1.75rem; margin-bottom: 1.75rem; box-shadow: var(--shadow-sm); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1.5rem; scroll-margin-top:80px;">
 <div style="display: flex; align-items: center; gap: 1.5rem;">
 <div style="width: 96px; height: 96px; border-radius: 50%; background: conic-gradient(${primaryGold} ${score}%, rgba(255, 255, 255, 0.08) 0); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 15px rgba(242, 202, 80, 0.2);">
 <div style="width: 80px; height: 80px; border-radius: 50%; background: #13141f; display: flex; flex-direction: column; align-items: center; justify-content: center;">
 <span style="font-size: 1.65rem; font-weight: 900; color: #fff; line-height: 1;">${score}</span>
 <span style="font-size: 0.7rem; color: var(--text-muted); font-weight: 600; margin-top: 2px;">/ 100점</span>
 </div>
 </div>
 <div>
 <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem;">
 <span style="font-size: 1.05rem; font-weight: 800; background: var(--primary); color: #1c1500; padding: 0.15rem 0.65rem; border-radius: 6px;">${result.tier}등급</span>
 <h2 style="font-size: 1.25rem; font-weight: 700; color: #fff; margin: 0;">${result.tierTitle}</h2>
 </div>
 <p style="font-size: 0.92rem; color: #cbd5e1; margin: 0; max-width: 520px; line-height: 1.55;">
 ${result.tierSummary}
 </p>
 </div>
 </div>
 </div>

 <!-- 2인 사주 대조 카드 (Person A vs Person B) -->
 <div id="sp-chem-2" style="background: var(--surface-container); border: 1px solid ${goldBorder}; border-radius: 14px; padding: 1.5rem; margin-bottom: 1.75rem; box-shadow: var(--shadow-sm); scroll-margin-top:80px;">
 <div style="font-size: 0.85rem; font-weight: 700; color: var(--primary); margin-bottom: 1rem; display: flex; align-items: center; gap: 0.35rem;">
 <span class="material-symbols-outlined" style="font-size: 18px;">compare_arrows</span>
 두 사람의 명리 원국 기운 대조
 </div>

 <div style="display: grid; grid-template-columns: 1fr auto 1fr; gap: 1rem; align-items: center;">
 <!-- Person A -->
 <div style="background: rgba(0, 0, 0, 0.3); border: 1px solid rgba(242, 202, 80, 0.2); border-radius: 12px; padding: 1.25rem; text-align: center;">
 <span style="font-size: 0.76rem; background: rgba(242, 202, 80, 0.15); color: var(--primary); padding: 0.2rem 0.6rem; border-radius: 4px; font-weight: 700;">본인</span>
 <div style="font-size: 1.2rem; font-weight: 800; color: #fff; margin: 0.5rem 0 0.25rem 0;">${result.personA.name}</div>
 <div style="font-size: 0.92rem; color: var(--primary); font-weight: 700; margin-bottom: 0.25rem;">${result.personA.dayPillarName}</div>
 <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.6rem;">(${result.personA.birthDate})</div>
 <div style="font-size: 0.84rem; color: #cbd5e1; text-align: left; line-height: 1.5; background: rgba(255, 255, 255, 0.03); padding: 0.65rem; border-radius: 6px;">
 ${result.personA.personalitySummary}
 </div>
 </div>

 <!-- 케미 아이콘 -->
 <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.4rem;">
 <div style="width: 44px; height: 44px; border-radius: 50%; background: rgba(251, 207, 232, 0.15); border: 1px solid rgba(251, 207, 232, 0.4); display: flex; align-items: center; justify-content: center;">
 <span class="material-symbols-outlined" style="font-size: 22px; color: rgba(242, 202, 80, 0.15);">favorite</span>
 </div>
 <span style="font-size: 0.74rem; color: rgba(242, 202, 80, 0.15); font-weight: 700;">2인 ${pRelation}</span>
 </div>

 <!-- Person B -->
 <div style="background: rgba(0, 0, 0, 0.3); border: 1px solid rgba(251, 207, 232, 0.3); border-radius: 12px; padding: 1.25rem; text-align: center;">
 <span style="font-size: 0.76rem; background: rgba(251, 207, 232, 0.18); color: rgba(242, 202, 80, 0.15); padding: 0.2rem 0.6rem; border-radius: 4px; font-weight: 700;">상대방 (${pRelation})</span>
 <div style="font-size: 1.2rem; font-weight: 800; color: #fff; margin: 0.5rem 0 0.25rem 0;">${result.personB.name}</div>
 <div style="font-size: 0.92rem; color: rgba(242, 202, 80, 0.15); font-weight: 700; margin-bottom: 0.25rem;">${result.personB.dayPillarName}</div>
 <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.6rem;">(${result.personB.birthDate})</div>
 <div style="font-size: 0.84rem; color: #cbd5e1; text-align: left; line-height: 1.5; background: rgba(255, 255, 255, 0.03); padding: 0.65rem; border-radius: 6px;">
 ${result.personB.personalitySummary}
 </div>
 </div>
 </div>
 </div>

 <!-- 4대 세부 케미 지수 게이지 (기본 컨셉 컬러로 조화롭게 통일) -->
 <div id="sp-chem-3" style="background: var(--surface-container); border: 1px solid var(--border-subtle); border-radius: 14px; padding: 1.5rem; margin-bottom: 1.75rem; scroll-margin-top:80px;">
 <h3 style="font-size: 1.05rem; font-weight: 700; color: #fff; margin: 0 0 1rem 0; display: flex; align-items: center; gap: 0.4rem;">
 <span class="material-symbols-outlined" style="font-size: 20px; color: var(--primary);">equalizer</span>
 4대 영역별 정밀 궁합 지수
 </h3>

 <div style="display: flex; flex-direction: column; gap: 1rem;">
 <div>
 <div style="display: flex; justify-content: space-between; font-size: 0.88rem; margin-bottom: 0.35rem;">
 <span style="color: #e2e8f0; font-weight: 600;">정신적 교감 & 가치관 일치도 (천간 합)</span>
 <span style="color: var(--primary); font-weight: 800;">${result.indices.mentalChemistry}점</span>
 </div>
 <div style="height: 8px; background: rgba(255, 255, 255, 0.08); border-radius: 9999px; overflow: hidden;">
 <div style="width: ${result.indices.mentalChemistry}%; height: 100%; background: linear-gradient(90deg, #f2ca50, #d4af37); border-radius: 9999px;"></div>
 </div>
 </div>

 <div>
 <div style="display: flex; justify-content: space-between; font-size: 0.88rem; margin-bottom: 0.35rem;">
 <span style="color: #e2e8f0; font-weight: 600;">현실 생활 & 속궁합 조화도 (지지 육합/충)</span>
 <span style="color: var(--primary); font-weight: 800;">${result.indices.physicalChemistry}점</span>
 </div>
 <div style="height: 8px; background: rgba(255, 255, 255, 0.08); border-radius: 9999px; overflow: hidden;">
 <div style="width: ${result.indices.physicalChemistry}%; height: 100%; background: linear-gradient(90deg, #e2b342, #b8860b); border-radius: 9999px;"></div>
 </div>
 </div>

 <div>
 <div style="display: flex; justify-content: space-between; font-size: 0.88rem; margin-bottom: 0.35rem;">
 <span style="color: #e2e8f0; font-weight: 600;">오행 상호 결핍 보완도 (부족한 기운 수혈)</span>
 <span style="color: var(--primary); font-weight: 800;">${result.indices.elementComplement}점</span>
 </div>
 <div style="height: 8px; background: rgba(255, 255, 255, 0.08); border-radius: 9999px; overflow: hidden;">
 <div style="width: ${result.indices.elementComplement}%; height: 100%; background: linear-gradient(90deg, #f2ca50, #b8860b); border-radius: 9999px;"></div>
 </div>
 </div>

 <div>
 <div style="display: flex; justify-content: space-between; font-size: 0.88rem; margin-bottom: 0.35rem;">
 <span style="color: #e2e8f0; font-weight: 600;">장기적 인연 지속력 & 방어력 (백년해로 지수)</span>
 <span style="color: var(--primary); font-weight: 800;">${result.indices.longTermStability}점</span>
 </div>
 <div style="height: 8px; background: rgba(255, 255, 255, 0.08); border-radius: 9999px; overflow: hidden;">
 <div style="width: ${result.indices.longTermStability}%; height: 100%; background: linear-gradient(90deg, #d4af37, #996515); border-radius: 9999px;"></div>
 </div>
 </div>
 </div>
 </div>

 <!-- 명리 정밀 상호작용 상세 카드 -->
 <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; margin-bottom: 1.75rem;">
 <div style="background: var(--surface-container); border: 1px solid var(--border-subtle); border-radius: 12px; padding: 1.25rem;">
 <div style="font-size: 0.78rem; color: var(--primary); font-weight: 700; margin-bottom: 0.3rem;">천간(일간) 상호작용</div>
 <div style="font-size: 1.05rem; font-weight: 800; color: #fff; margin-bottom: 0.5rem;">${result.stemInteraction.type}</div>
 <p style="font-size: 0.86rem; color: #94a3b8; margin: 0; line-height: 1.55;">${result.stemInteraction.description}</p>
 </div>

 <div style="background: var(--surface-container); border: 1px solid var(--border-subtle); border-radius: 12px; padding: 1.25rem;">
 <div style="font-size: 0.78rem; color: var(--primary); font-weight: 700; margin-bottom: 0.3rem;">지지(일지) 상호작용</div>
 <div style="font-size: 1.05rem; font-weight: 800; color: #fff; margin-bottom: 0.5rem;">${result.branchInteraction.type}</div>
 <p style="font-size: 0.86rem; color: #94a3b8; margin: 0; line-height: 1.55;">${result.branchInteraction.description}</p>
 </div>

 <div style="background: var(--surface-container); border: 1px solid var(--border-subtle); border-radius: 12px; padding: 1.25rem;">
 <div style="font-size: 0.78rem; color: var(--primary); font-weight: 700; margin-bottom: 0.3rem;">오행 상호 보완성</div>
 <div style="font-size: 1.05rem; font-weight: 800; color: #fff; margin-bottom: 0.5rem;">기운의 상호 조율</div>
 <p style="font-size: 0.86rem; color: #94a3b8; margin: 0 0 0.3rem 0; line-height: 1.45;">• ${result.complementInteraction.aGivesB}</p>
 <p style="font-size: 0.86rem; color: #94a3b8; margin: 0; line-height: 1.45;">• ${result.complementInteraction.bGivesA}</p>
 </div>
 </div>

 <!-- 3대 감정 폭발 버튼 및 실전 화해 스크립트 -->
 <div id="sp-chem-4" class="result-section-box" style="background: var(--surface-container); border: 1px solid rgba(242, 202, 80, 0.35); border-radius: 14px; padding: 1.75rem; margin-bottom: 1.75rem; scroll-margin-top:80px;">
 <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1.25rem;">
 <h3 style="font-family: var(--font-serif); color: var(--primary); font-size: 1.25rem; font-weight: 700; margin: 0; display: flex; align-items: center; gap: 0.5rem;">
 <span class="material-symbols-outlined" style="font-size: 24px; color: var(--primary);">warning</span>
 우리가 반복해서 부딪히는 '3대 감정 폭발 버튼' & 실전 화해 스크립트
 </h3>
 <span style="font-size: 0.76rem; background: rgba(242, 202, 80, 0.15); color: var(--primary); padding: 0.2rem 0.6rem; border-radius: 4px; font-weight: 700;">
 실전 갈등 방어 매뉴얼
 </span>
 </div>

 <div style="display: flex; flex-direction: column; gap: 1.25rem;">
 ${result.conflictButtons.map((btn, idx) => `
 <div style="background: rgba(0, 0, 0, 0.35); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; padding: 1.25rem;">
 <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.5rem;">
 <span style="font-size: 0.76rem; background: rgba(242, 202, 80, 0.15); color: var(--primary); padding: 0.15rem 0.5rem; border-radius: 4px; font-weight: 700;">
 폭발 버튼 ${idx + 1} · ${btn.tag}
 </span>
 <span style="font-size: 0.76rem; color: #94a3b8;">
 ${btn.solution}
 </span>
 </div>
 <h4 style="font-size: 1.05rem; font-weight: 700; color: #fff; margin: 0 0 0.4rem 0;">
 ${btn.title}
 </h4>
 <p style="font-size: 0.88rem; color: #cbd5e1; margin: 0 0 0.6rem 0; line-height: 1.55;">
 ${btn.description}
 </p>
 <div style="font-size: 0.82rem; color: #e2e8f0; background: rgba(242, 202, 80, 0.08); border-left: 3px solid var(--primary); padding: 0.5rem 0.75rem; border-radius: 0 6px 6px 0; margin-bottom: 0.75rem; line-height: 1.45;">
 <strong style="color: var(--primary);">트리거 상황:</strong> ${btn.triggerDetail}
 </div>
 <div style="background: rgba(242, 202, 80, 0.12); border-left: 3px solid var(--primary); padding: 0.65rem 0.9rem; font-size: 0.88rem; color: #fff; border-radius: 0 6px 6px 0;">
 <strong style="color: var(--primary);">즉시 먹히는 실전 화해 멘트:</strong>
 <div style="margin-top: 0.25rem; font-style: italic; color: #fef08a; line-height: 1.5;">
 ${btn.script}
 </div>
 </div>
 </div>
 `).join('')}
 </div>
 </div>

 <!-- [4번 요구사항] 마보살 실전 궁합 수호 비책 & 관계 수호 멘트 -->
 <div id="sp-chem-5" style="background: var(--surface-container); border: 1px solid ${goldBorder}; border-radius: 14px; padding: 1.5rem; margin-bottom: 1.75rem; scroll-margin-top:80px;">
 <h3 style="font-size: 1.15rem; font-weight: 700; color: var(--primary); margin: 0 0 1rem 0; display: flex; align-items: center; gap: 0.4rem;">
 <span class="material-symbols-outlined" style="font-size: 22px;">verified</span>
 마보살 실전 궁합 수호 비책 & 처방전
 </h3>

 <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem;">
 <div style="background: rgba(0, 0, 0, 0.25); padding: 1rem; border-radius: 8px;">
 <div style="font-size: 0.78rem; color: var(--text-muted); font-weight: 700; margin-bottom: 0.25rem;">두 사람의 행운 방위 & 장소</div>
 <div style="font-size: 0.9rem; color: #fff; font-weight: 600;">${result.prescriptions.luckyDirection}</div>
 </div>

 <div style="background: rgba(0, 0, 0, 0.25); padding: 1rem; border-radius: 8px;">
 <div style="font-size: 0.78rem; color: var(--text-muted); font-weight: 700; margin-bottom: 0.25rem;">추천 힐링 액티비티</div>
 <div style="font-size: 0.9rem; color: #fff; font-weight: 600;">${result.prescriptions.luckyActivity}</div>
 </div>

 <div style="background: rgba(0, 0, 0, 0.25); padding: 1rem; border-radius: 8px;">
 <div style="font-size: 0.78rem; color: var(--text-muted); font-weight: 700; margin-bottom: 0.25rem;">절대로 피해야 할 금기 습관</div>
 <div style="font-size: 0.9rem; color: #fca5a5; font-weight: 600;">${result.prescriptions.prohibitedHabit}</div>
 </div>

 <div style="background: rgba(0, 0, 0, 0.25); padding: 1rem; border-radius: 8px; border: 1px solid rgba(242, 202, 80, 0.25);">
 <div style="font-size: 0.78rem; color: var(--primary); font-weight: 700; margin-bottom: 0.25rem;">상대방 기질 인정 & 관계 수호 멘트</div>
 <div style="font-size: 0.9rem; color: #fef08a; font-weight: 600; line-height: 1.5;">${result.prescriptions.secretKeyphrase}</div>
 <div style="font-size: 0.74rem; color: var(--text-muted); margin-top: 0.35rem; line-height: 1.4;">
 * 상대방의 일간 기질과 일지 관계(${result.branchInteraction.type})에서 결핍된 자존감과 안전감을 무조건적으로 채워주는 명리 처방문입니다.
 </div>
 </div>
 </div>
 </div>

 ${renderSingleProductDownloadBar('2인 정밀 궁합 & 갈등 방어 처방전')}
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
