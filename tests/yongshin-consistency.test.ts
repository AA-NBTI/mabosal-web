import { describe, expect, it } from 'vitest';
import { BRANCH_INFO, STEM_INFO } from '../src/core/constants.js';
import type { EarthlyBranch, HeavenlyStem } from '../src/core/types.js';
import { buildDynamicDaewunProps, extractReportContext } from '../src/frontend/components/tier-templates.js';
import { resolvePrimaryYongshinEl } from '../src/frontend/components/PaidReportEnhancementSuite.js';
import { toDailyFortuneInput, toDashboardOptions } from '../src/frontend/modules/fortune-adapter/index.js';
import { appState } from '../src/frontend/state/app-state.js';
import { LifeAnalysisWarehouseBuilder } from '../src/modules/life-analysis/life-analysis-warehouse.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { resolveYongshin, resolveYongshinFromFact } from '../src/modules/saju-core/yongshin-resolver.js';

const engine = new MabosalSessionEngine();

/** 강약 7단계를 하나씩 대표하는 생일 (남성, 10:15) */
const BY_STRENGTH = {
  극강: '1996-10-28',
  신강: '1965-01-01',
  중화신강: '1986-04-06',
  중화: '2004-02-20',
  중화신약: '1979-11-23',
  신약: '1972-06-12',
  극약: '1966-08-02',
} as const;

const createSession = (birthDate: string, birthTime: string | null = '10:15') => {
  const r = engine.createSession({ birthDate, birthTime, gender: 'male', region: '서울', depthMode: 'STANDARD' });
  if (!r.success || !r.data) throw new Error(`세션 생성 실패: ${birthDate}`);
  return r.data;
};

/** 리포트에 적힌 용신 문구에서 읽은 값 */
const reportYongshin = (session: ReturnType<typeof createSession>) => {
  const ctx = extractReportContext({ ...appState.getState(), sessionState: session });
  return {
    yongshin: resolvePrimaryYongshinEl(ctx.yongshin, ctx.dayMasterElement),
    heeshin: resolvePrimaryYongshinEl(ctx.heeshin, ctx.dayMasterElement),
    gishin: resolveYongshinFromFact(session.fact).gishin,
  };
};
import { YEAR_POINT_SCALE, pointsOf, readYearRelations, yearRuleFactors } from '../src/modules/saju-core/luck-rule.js';

describe('용신·희신은 모든 화면에서 같다', () => {
  it.each(Object.entries(BY_STRENGTH))('%s 사주의 회원 행운지수 용신이 리포트와 같다', (classification, birthDate) => {
    const session = createSession(birthDate);
    expect(session.fact.day_master_strength.classification).toBe(classification);

    const { yongshin, heeshin } = reportYongshin(session);
    const report = { yongshin, heeshin };

    const adapted = toDailyFortuneInput(session);
    expect({ yongshin: adapted?.yongshin, heeshin: adapted?.heeshin }).toEqual(report);
    // 지수 엔진이 실제로 읽는 자리에도 같은 값이 들어간다
    expect(adapted?.input.sajuCore?.day_master_strength).toMatchObject(report);
    expect(toDashboardOptions(session).yongshin).toBe(report.yongshin);
  });

  it.each([...Object.entries(BY_STRENGTH), ['시간 미상', '1979-11-02'], ['시간 미상(중화권)', '2004-02-20']])(
    '%s 사주의 리포트 대운 점수가 리포트에 적힌 용신으로 계산된다',
    (label, birthDate) => {
      const session = createSession(birthDate, label.startsWith('시간 미상') ? null : '10:15');
      const { yongshin, heeshin } = reportYongshin(session);
      const { dominant } = resolveYongshinFromFact(session.fact);
      const p = session.fact.four_pillars;
      const natal: Array<[string, EarthlyBranch]> = [['년지', p.year.branch], ['월지', p.month.branch], ['일지', p.day.branch]];
      if (p.hour) natal.push(['시지', p.hour.branch]);
            const props = buildDynamicDaewunProps({ ...appState.getState(), gender: 'male', calendarType: 'solar', sessionState: session });
      expect(props.nodes?.length).toBeGreaterThan(0);
      for (const node of props.nodes ?? []) {
        const [stem, branch] = [...(node.ganji ?? '')] as [HeavenlyStem, EarthlyBranch];
        const points = pointsOf(yearRuleFactors({
          stemElement: STEM_INFO[stem].element, branchElement: BRANCH_INFO[branch].element,
          yongshin, heeshin, dominant,
          relations: readYearRelations(branch, natal),
        }));
        const energy = Math.max(-50, Math.min(50, points * YEAR_POINT_SCALE));
        expect(node.score, `${birthDate} ${node.ganji} 대운`).toBe(Math.max(46, Math.min(98, 66 + Math.round(energy * 0.62))));
      }
    }
  );

  it('분석 창고(관리자 화면)의 용신도 리포트와 같다', () => {
    for (const birthDate of Object.values(BY_STRENGTH)) {
      const [birthYear, birthMonth, birthDay] = birthDate.split('-').map(Number);
      const wh = new LifeAnalysisWarehouseBuilder().buildWarehouse({
        birthYear, birthMonth, birthDay, birthTimeRaw: '10:15', gender: 'male', calendarType: 'solar',
      });
      const { yongshin, heeshin } = reportYongshin(createSession(birthDate));
      expect([wh.natalLayer.yongshin.yongshin[0], wh.natalLayer.yongshin.heeshin[0]]).toEqual([yongshin, heeshin]);
      expect(wh.natalLayer.yongshin.reason).toContain(`${yongshin}(용신) / ${heeshin}(희신)`);
    }
  });

  it('첫째 기준(전에 산 글): 신강은 식상·관성, 신약은 인성·비겁, 중화는 부족한 오행', () => {
    const fireDay = { year: { stem: '갑', branch: '인' }, month: { stem: '병', branch: '오' }, day: { stem: '병', branch: '술' }, hour: null };
    const standard = 1;
    for (const c of ['극강', '신강', '중화신강']) {
      expect(resolveYongshin({ pillars: fireDay, classification: c, standard })).toMatchObject({ yongshin: '토', heeshin: '수', gishin: '목' });
    }
    for (const c of ['극약', '신약', '중화신약']) {
      expect(resolveYongshin({ pillars: fireDay, classification: c, standard })).toMatchObject({ yongshin: '목', heeshin: '화', gishin: '수' });
    }
    // 목2 화3 토1 금0 수0 → 가장 적은 금이 용신, 가장 많은 화가 극하는 금이 희신
    expect(resolveYongshin({ pillars: fireDay, classification: '중화', standard })).toMatchObject({
      yongshin: '금', heeshin: '금', dominant: '화', deficient: '금', counts: { 목: 2, 화: 3, 토: 1, 금: 0, 수: 0 },
    });
  });
});
