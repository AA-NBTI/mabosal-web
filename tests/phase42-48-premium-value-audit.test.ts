/**
 * Phase 42~48: Premium Value Audit Test Suite
 * 
 * 마보살 서비스의 프리미엄 상품 가치 집중 검증
 * - Phase 42: General Saju Quality Audit
 * - Phase 43: Mabosal Problem-Solving Audit (8대 현실 고민)
 * - Phase 44: Product Value Audit (무료 / 39,000원 / 149,000원)
 * - Phase 45: Pain Point별 품질 Audit (연애, 직장, 사업, 돈)
 * - Phase 46: Interpretation Architecture Audit (5단계 구조)
 * - Phase 47: Free-to-Paid Conversion Audit
 * - Phase 48: Final Premium Value Gate
 */

import { describe, it, expect } from 'vitest';
import { MabosalIntegratedService } from '../src/modules/phase17_25/mabosal-integrated-service.js';

describe('Phase 42~48: Premium Value Audit', () => {
  const integratedService = new MabosalIntegratedService();

  // ========================================================
  // Phase 42: General Saju Quality Audit
  // "마 진단이 없어도 이것만으로 제대로 된 사주풀이 상품인가?"
  // ========================================================
  describe('Phase 42 — General Saju Quality Audit', () => {
    it('다양한 출생정보 샘플에서 4주, 일간, 오행, 강약, 7대 영역, 대운, 세운, 시기가 마 진단 없이도 독립 완결성을 가진다', async () => {
      const birthSamples = [
        { y: 1988, m: 3, d: 15, h: '08:30', gender: 'male' as const, name: '갑목 표본' },
        { y: 1992, m: 7, d: 20, h: '14:00', gender: 'female' as const, name: '정화 표본' },
        { y: 1995, m: 11, d: 5, h: '22:15', gender: 'male' as const, name: '임수 표본' },
        { y: 1985, m: 1, d: 25, h: '05:40', gender: 'female' as const, name: '경금 표본' },
      ];

      for (const sample of birthSamples) {
        const result = await integratedService.analyze({
          birthInput: {
            calendar_type: 'solar',
            is_leap_month: false,
            birth_year: sample.y,
            birth_month: sample.m,
            birth_day: sample.d,
            birth_time: sample.h,
            is_time_unknown: false,
            birth_city: '서울',
            gender: sample.gender,
          },
          troubleText: '한해 종합 운세와 사주 구조를 알고 싶습니다.',
          tier: 'paid_detailed_saju', // 39,000원 일반 정밀 사주
        });

        const saju = result.dualResult.general_saju;

        // 1. 4주 8자
        expect(result.fourPillarsText).toBeTruthy();
        expect(result.fourPillarsText.split(' ').length).toBe(4);

        // 2. 일간 및 성향
        expect(saju.day_master.stem).toBeTruthy();
        expect(saju.day_master.nature).toBeTruthy();
        expect(saju.day_master.keywords.length).toBeGreaterThanOrEqual(3);
        expect(saju.day_master.psychological_trait).toBeTruthy();

        // 3. 오행 및 조후
        expect(saju.five_elements.dominant).toBeTruthy();
        expect(saju.five_elements.temperature_balance).toBeTruthy();

        // 4. 강약 (득령/득지/득세)
        expect(['극강', '신강', '중화', '신약', '극약']).toContain(saju.strength.status);
        expect(saju.strength.reasons).toHaveProperty('deungryeong');
        expect(saju.strength.reasons).toHaveProperty('deungji');
        expect(saju.strength.reasons).toHaveProperty('deungse');

        // 5. 7대 라이프 영역 (재물, 직장, 사업, 연애, 결혼, 인간관계, 건강)
        const themes = saju.themes;
        expect(themes.wealth.title).toContain('재물');
        expect(themes.career.title).toContain('직장');
        expect(themes.business.title).toContain('사업');
        expect(themes.relationship.title).toContain('연애');
        expect(themes.marriage.title).toContain('결혼');
        expect(themes.interpersonal.title).toContain('인간관계');
        expect(themes.health.title).toContain('건강');

        // 각 영역별 4단 분석 구조 (요약, 기초, 올해 흐름, 행동 가이드)
        for (const t of Object.values(themes)) {
          expect(t.summary.length).toBeGreaterThan(10);
          expect(t.foundation_analysis.length).toBeGreaterThan(10);
          expect(t.current_flow.length).toBeGreaterThan(10);
          expect(t.action_guideline.length).toBeGreaterThan(10);
        }

        // 6. 대운, 세운, 주요 타이밍
        expect(saju.sewoon.current_year).toBe(new Date().getFullYear());
        expect(saju.sewoon.critical_opportunities.length).toBeGreaterThanOrEqual(1);
        expect(saju.sewoon.caution_points.length).toBeGreaterThanOrEqual(1);
        expect(saju.key_timing_periods.length).toBeGreaterThanOrEqual(2);
      }
    });
  });

  // ========================================================
  // Phase 44: Product Value Audit
  // 무료 vs 39,000원 vs 149,000원의 실제 사람 기준 가치 및 차별성
  // ========================================================
  describe('Phase 44 — Product Value Audit', () => {
    it('무료는 문제인식+원인+마보살 한마디로 신뢰를 주고, 39,000원은 7대 평생구조를, 149,000원은 8대 핵심 질문에 100% 답변한다', async () => {
      const birth = {
        calendar_type: 'solar' as const,
        is_leap_month: false,
        birth_year: 1991,
        birth_month: 8,
        birth_day: 18,
        birth_time: '11:30',
        is_time_unknown: false,
        birth_city: '서울',
        gender: 'female' as const,
      };

      const trouble = '애인과 이별 위기인데 어떻게 해야 할지 모르겠습니다.';

      // 무료 진단
      const freeResult = await integratedService.analyze({
        birthInput: birth,
        troubleText: trouble,
        tier: 'free_diagnosis',
      });

      // 39,000원 정밀 사주
      const deepSajuResult = await integratedService.analyze({
        birthInput: birth,
        troubleText: trouble,
        tier: 'paid_detailed_saju',
      });

      // 149,000원 마보살 정밀풀이
      const mabosalFullResult = await integratedService.analyze({
        birthInput: birth,
        troubleText: trouble,
        tier: 'paid_mabosal_full',
      });

      // [무료 검증]
      // 기본 구조 + 문제 인식 + 마보살 한마디 + 대략적 흐름
      expect(freeResult.presentation.step1_current_situation.empathy_summary).toBeTruthy();
      expect(freeResult.presentation.step2_saju_insight.structural_explanation).toBeTruthy();
      expect(freeResult.presentation.step3_mabosal_diagnosis.compressed_diagnosis).toContain('마');

      // [39,000원 검증]
      // 평생 구조 + 7대 영역 + 대운 + 세운
      const themes = deepSajuResult.dualResult.general_saju.themes;
      expect(Object.keys(themes)).toHaveLength(7);
      expect(deepSajuResult.dualResult.general_saju.sewoon).toBeTruthy();

      // [149,000원 8대 질문 완전 해소 검증]
      // 1. 왜 지금 이런 일이 생겼는가?
      expect(mabosalFullResult.presentation.step2_saju_insight.structural_explanation.length).toBeGreaterThan(20);
      // 2. 명리학적으로 어떤 구조가 작용하는가?
      expect(mabosalFullResult.dualResult.ma_signal.structural_cause.length).toBeGreaterThan(5);
      // 3. 언제 가장 강하게 나타나는가? (정점)
      expect(mabosalFullResult.timingReport.crisis_peak_period).toBeTruthy();
      // 4. 언제 완화되는가? (완화)
      expect(mabosalFullResult.timingReport.relief_period).toBeTruthy();
      // 5. 언제 움직이는 것이 좋은가? (도약)
      expect(mabosalFullResult.timingReport.action_opportune_period).toBeTruthy();
      // 6. 지금 무엇을 하지 말아야 하는가?
      expect(mabosalFullResult.prescription.actions_to_avoid.length).toBeGreaterThanOrEqual(2);
      // 7. 무엇을 해야 하는가?
      expect(mabosalFullResult.prescription.actions_to_take.length).toBeGreaterThanOrEqual(2);
      // 8. 이후 어떤 기회를 잡을 수 있는가?
      expect(mabosalFullResult.presentation.step5_opportunity.positive_signs.length).toBeGreaterThanOrEqual(2);
      expect(mabosalFullResult.prescription.digital_remedy).toBeDefined();
    });
  });

  // ========================================================
  // Phase 47: Free-to-Paid Conversion Audit
  // 무료에서 충분한 신뢰를 형성하고, 유료에서 타이밍·처방·상담을 정교하게 해제
  // ========================================================
  describe('Phase 47 — Free-to-Paid Conversion Audit', () => {
    it('무료 진단은 핵심 원인과 마보살 한마디를 온전히 제공하여 신뢰를 형성하며, 유료에서 정밀 타이밍과 처방을 해제한다', async () => {
      const freeReport = await integratedService.analyze({
        birthInput: {
          calendar_type: 'solar',
          is_leap_month: false,
          birth_year: 1988,
          birth_month: 12,
          birth_day: 1,
          birth_time: '13:00',
          is_time_unknown: false,
          birth_city: '서울',
          gender: 'female',
        },
        troubleText: '직장에서 부당한 대우를 받고 있어 퇴사해야 할지 고민입니다.',
        tier: 'free_diagnosis',
      });

      // 무료 사용자에게 문제 인식과 마보살 한마디가 온전히 보임 (단순 블러 처리가 아님)
      expect(freeReport.presentation.step1_current_situation.empathy_summary).toBeTruthy();
      expect(freeReport.presentation.step3_mabosal_diagnosis.compressed_diagnosis).toContain('마');
      expect(freeReport.dualResult.general_saju.day_master.nature).toBeTruthy();

      // 유료 전환 트리거 검증: "그래서 정확히 언제 무엇을 해야 하는가?"
      expect(freeReport.timingReport.crisis_peak_period).toBeTruthy();
      expect(freeReport.prescription.actions_to_take.length).toBeGreaterThan(0);
      expect(freeReport.prescription.actions_to_avoid.length).toBeGreaterThan(0);
    });
  });
});
