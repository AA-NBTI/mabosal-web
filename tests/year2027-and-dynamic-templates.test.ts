import { describe, it, expect, vi } from 'vitest';
import { appState } from '../src/frontend/state/app-state.js';
import { AuthService } from '../src/frontend/state/auth-service.js';
import { UserSajuStore } from '../src/frontend/state/user-saju-store.js';
import { getDestinySnapshot } from '../src/frontend/modules/report-snapshot/report-snapshot-store.js';
import { renderYear2027SingleProductView } from '../src/frontend/views/SingleProductViews.js';
import { renderEntryResultView } from '../src/frontend/views/EntryResultView.js';
import { renderPaidResultView } from '../src/frontend/views/PaidResultView.js';
import { renderGradeFunnelView } from '../src/frontend/views/GradeFunnelView.js';
import { computeMaDiagnosisProfile, renderMaFunnelView } from '../src/frontend/views/MaFunnelView.js';
import { FunnelCheckoutHelper } from '../src/frontend/views/pages/FunnelCheckoutHelper.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { renderConflictResultView } from '../src/frontend/views/ConflictResultView.js';
import { renderPremiumResultView } from '../src/frontend/views/PremiumResultView.js';
import {
  extractReportContext,
  generateDownloadableReportText,
  getConflictMalSalReportMarkdown,
  getFreeReportMarkdown,
  getPaidReportMarkdown,
  getPremiumReportMarkdown,
  renderNarrativeReport,
} from '../src/frontend/components/tier-templates.js';

describe('2027 정미년 신년운세 완결판 8막 스토리 & 정통 템플릿 동적 개인화 무결성 검증', () => {
  const buildMockState = (params: {
    userName: string;
    birthDate: string;
    gender: 'male' | 'female';
    pillars: {
      year: { stem: string; branch: string };
      month: { stem: string; branch: string };
      day: { stem: string; branch: string };
      hour: { stem: string; branch: string };
    };
    dominantElement: '목' | '화' | '토' | '금' | '수';
    counts: Record<'목' | '화' | '토' | '금' | '수', number>;
    strength: string;
  }) =>
    ({
      ...appState.getState(),
      userName: params.userName,
      gender: params.gender,
      activeTierTab: 'YEAR_2027' as const,
      sessionState: {
        request: {
          birthDate: params.birthDate,
          birthTime: '10:30',
          gender: params.gender,
        },
        fact: {
          four_pillars: params.pillars,
          five_elements: {
            dominantElement: params.dominantElement,
            distribution: {
              목: { count: params.counts.목 },
              화: { count: params.counts.화 },
              토: { count: params.counts.토 },
              금: { count: params.counts.금 },
              수: { count: params.counts.수 },
            },
          },
          day_master_strength: { classification: params.strength, score: 68 },
        },
      } as any,
    }) as any;

  it('2027 신년운세 완결판이 8막 고유 마보살 비주얼(중복 0%), 5대 지수, 1~12월 전월 카드, 봉인 비책 4종, 호신 개운패를 모두 렌더링한다', () => {
    const stateA = buildMockState({
      userName: '김도현',
      birthDate: '1988-05-17',
      gender: 'male',
      pillars: {
        year: { stem: '무', branch: '진' },
        month: { stem: '정', branch: '사' },
        day: { stem: '갑', branch: '신' },
        hour: { stem: '기', branch: '사' },
      },
      dominantElement: '화',
      counts: { 목: 1, 화: 3, 토: 2, 금: 1, 수: 1 },
      strength: '신약',
    });

    const html = renderYear2027SingleProductView(stateA);

    // 1. 8막 타이틀 및 구버전 가격(19,900원) 미노출 확인
    expect(html).toContain('29,900원 정본');
    expect(html).not.toContain('19,900원 완결본');
    for (let act = 1; act <= 8; act++) {
      expect(html).toContain(`제0${act}막`);
    }

    // 2. 8막 마보살 이미지 중복 0% 검증
    const imgMatches = [...html.matchAll(/<header class="y27-act-stage[\s\S]*?<img[\s\S]*?src="([^"]+)"/g)].map(
      m => m[1]
    );
    expect(imgMatches).toHaveLength(8);
    expect(new Set(imgMatches).size).toBe(8);

    // 3. 1월(壬寅월) ~ 12월(癸丑월) 전월 12개월 카드 완비
    const expectedGanji12 = ['壬寅', '癸卯', '甲辰', '乙巳', '丙午', '丁未', '戊申', '己酉', '庚戌', '辛亥', '壬子', '癸丑'];
    expectedGanji12.forEach((gj, idx) => {
      expect(html).toMatch(new RegExp(`명리의 ${idx + 1}월 [가-힣]{2}월\\(${gj}\\)`));
    });
    expect(html.match(/<article class="sm-card/g)).toHaveLength(12);

    // 4. 4대 터치형 봉인 해제 비책 + 호신 개운패 + AI 생성 버튼이 없는지 확인
    expect(html).toContain('data-y27-seal="wealth-vault"');
    expect(html).toContain('data-y27-seal="career-decision"');
    expect(html).toContain('data-y27-seal="noble-person"');
    expect(html).toContain('data-y27-seal="magi-shield"');
    expect(html).toContain('丁未年 護身開運牌');
    expect(html).not.toMatch(/ai-generate|AI 초장문|심층 첨삭/);

    // 5. 소장용 TXT 다운로드 시 무료 13장이 아닌 2027 정미년 8막 전문이 출력되고 충분한 분량을 갖는다
    const txt = generateDownloadableReportText(stateA);
    expect(txt).toContain('마보살 2027 정미년(丁未年) 신년운세 완결판');
    expect(txt).toContain('[제 01 장] 제1막');
    expect(txt).toContain('[제 08 장] 제8막');
    expect(txt.length).toBeGreaterThan(5500);
  });

  it('서로 다른 사주 원국 입력 시 2027 십신 테마가 다르게 산출되며, 기존 13/18/20/29장 템플릿에 고정 샘플 문구가 유출되지 않는다', () => {
    // 갑신일주 (갑목에게 2027 정화 = 상관)
    const stateWood = buildMockState({
      userName: '이서연',
      birthDate: '1992-09-10',
      gender: 'female',
      pillars: {
        year: { stem: '임', branch: '신' },
        month: { stem: '기', branch: '유' },
        day: { stem: '갑', branch: '인' },
        hour: { stem: '병', branch: '인' },
      },
      dominantElement: '목',
      counts: { 목: 3, 화: 1, 토: 1, 금: 2, 수: 1 },
      strength: '신강',
    });

    // 임자일주 (임수에게 2027 정화 = 정재, 일지 자수 × 미토 = 자미원진)
    const stateWater = buildMockState({
      userName: '박준혁',
      birthDate: '1990-11-22',
      gender: 'male',
      pillars: {
        year: { stem: '경', branch: '오' },
        month: { stem: '정', branch: '해' },
        day: { stem: '임', branch: '자' },
        hour: { stem: '경', branch: '자' },
      },
      dominantElement: '수',
      counts: { 목: 0, 화: 2, 토: 0, 금: 2, 수: 4 },
      strength: '신강',
    });

    const htmlWood = renderYear2027SingleProductView(stateWood);
    const htmlWater = renderYear2027SingleProductView(stateWater);

    expect(htmlWood).toContain('갑인일주');
    expect(htmlWood).toContain('상관');
    expect(htmlWater).toContain('임자일주');
    expect(htmlWater).toContain('정재');
    expect(htmlWater).toContain('자미원진');

    // 정통 4대 마크다운 템플릿에서 과거 샘플 명식(기축일·무인·축진파·인사해·계축대운·임자대운) 하드코딩 유출 0% 검증
    const ctxWood = extractReportContext(stateWood);
    const allTemplates = [
      getFreeReportMarkdown(ctxWood),
      getPaidReportMarkdown(ctxWood),
      getConflictMalSalReportMarkdown(ctxWood),
      getPremiumReportMarkdown(ctxWood),
    ].join('\n');

    expect(allTemplates).not.toContain('축진파');
    expect(allTemplates).not.toContain('인사해');
    expect(allTemplates).not.toContain('일지 축토');
    expect(allTemplates).not.toContain('계축대운');
    expect(allTemplates).not.toContain('연간 무(戊)');
    expect(allTemplates).toContain('갑목(甲木)');
    expect(allTemplates).toContain('인목(寅木)');
  });

  it('새로고침(?tier=YEAR_2027) 시 이전 주문으로 덮어쓰지 않으며, 13·18·20·29장 전 유료 화면에 고정 탭·5대 지수·봉인 비책·호신 개운패가 모두 적용된다', () => {
    const adminSpy = vi.spyOn(AuthService, 'getCurrentUser').mockReturnValue({
      id: 'admin-master',
      username: 'admin',
      name: '최고관리자',
      role: 'admin',
      email: 'admin@mabosal.com',
      createdAt: '2026-01-01T00:00:00Z',
    } as any);

    try {
      // 1) ?tier=YEAR_2027 새로고침 복원 시 activeTierTab이 YEAR_2027로 정확히 유지되는지 검증
      UserSajuStore.restoreLastActiveAnalysis(null, 'YEAR_2027');
      expect(appState.getActiveTierTab()).toBe('YEAR_2027');

      const stateSample = buildMockState({
        userName: '최유진',
        birthDate: '1994-03-21',
        gender: 'female',
        pillars: {
          year: { stem: '갑', branch: '술' },
          month: { stem: '정', branch: '묘' },
          day: { stem: '병', branch: '인' },
          hour: { stem: '계', branch: '사' },
        },
        dominantElement: '화',
        counts: { 목: 3, 화: 3, 토: 1, 금: 0, 수: 1 },
        strength: '신강',
      });

      // 2) 2027 고유 링크 토큰이 YEAR_2027 티어 스냅샷으로 저장되어 /r/:token 진입 시 2027 8막 화면으로 직결되는지 검증
      const y27Html = renderYear2027SingleProductView(stateSample);
      const tokenMatch = y27Html.match(/data-y27-token="([^"]+)"/);
      expect(tokenMatch).not.toBeNull();
      const savedSnap = getDestinySnapshot(tokenMatch![1]);
      if (savedSnap) {
        expect(savedSnap.tier).toBe('YEAR_2027');
        expect(savedSnap.personaId).toBe('mabosal_2027');
      }

      // 3) 13장(ENTRY) · 18장(PAID) · 20장(CONFLICT) · 29장(PREMIUM) 전 유료 리포트 UI 통일 업그레이드 검증
      const entryHtml = renderEntryResultView(stateSample);
      const paidHtml = renderPaidResultView(stateSample);
      const conflictHtml = renderConflictResultView(stateSample);
      const premiumHtml = renderPremiumResultView(stateSample);

      for (const viewHtml of [entryHtml, paidHtml, conflictHtml, premiumHtml]) {
        expect(viewHtml).toContain('paid-sticky-act-bar');
        expect(viewHtml).toContain('paid-kpi-board');
        expect(viewHtml).toContain('天命 護身開運牌');
        expect(viewHtml).not.toContain('동남방 (木·火 기운 합치)');
        expect(viewHtml).not.toContain('양력 5월 12일, 9월 21일');
        expect(viewHtml).not.toContain('인간관계 충돌(축진파/인사해)');
      }

      for (const viewHtml of [paidHtml, conflictHtml, premiumHtml]) {
        expect(viewHtml).not.toMatch(/ai-generate|AI 초장문|심층 풀이 더 보기/);
      }
      expect(paidHtml).toContain('data-y27-seal="paid-wealth"');
      expect(premiumHtml).toContain('data-y27-seal="vip-wealth"');

      // 4) 단일 완결판(PAID, 34,900원): 고정 탭이 첫 화면(쪽지) 바로 위에 배치되고, 서막 3 + 본문 18 + 하단 4 + 2027 고점·저점 2 = 총 27종 비중복 웹툰 원화가 렌더링되며 TXT·ZIP 중복 버튼 없이 하단 단일 소장 바만 노출되는지 검증
      expect(paidHtml.indexOf('paid-sticky-act-bar')).toBeGreaterThan(-1);
      expect(paidHtml.indexOf('paid-sticky-act-bar')).toBeLessThan(paidHtml.indexOf('id="paid-note"'));
      expect(paidHtml).not.toContain('paid-hero-meta-bar');
      expect(paidHtml).toContain('paid-footer-save-bar');
      const chapterImgs = [...paidHtml.matchAll(/class="msb-mobile-chapter-stage[\s\S]*?<img src="([^"]+)"/g)].map(
        m => m[1]
      );
      // 5대단원 통합 레이아웃(중복 일주/아코디언 제거) 기준 24장 100% 비중복 검증
      expect(chapterImgs).toHaveLength(24);
      expect(new Set(chapterImgs).size).toBe(24);
      expect(paidHtml).toContain('PART 01');
      expect(paidHtml).toContain('PART 05');
      expect(paidHtml).not.toContain('암호화 ZIP');
      expect(paidHtml).not.toContain('소장용 TXT');
      expect(paidHtml).not.toContain('TXT 전문 저장');
      expect(paidHtml).toContain('가장 열리기 쉬운 달');
      expect(paidHtml).toContain('가장 조심할 달');
      expect(paidHtml).toContain('id="pr-almanac-2027"');
      expect(paidHtml.match(/<article class="sm-card/g)).toHaveLength(12);
      expect(paidHtml).toContain('임인월(壬寅)');
      expect(paidHtml).toContain('계축월(癸丑)');
      expect(paidHtml).toContain('지금 할 일 하나');
    } finally {
      adminSpy.mockRestore();
    }
  });

  it('A안 외길 웹툰 퍼널이 고민 선택(4종)에 따라 제4·5장 대사를 맞춤 전환하며, 궁합 등 부수 상품을 모두 잠그고 34,900원 단일 완결판 1개만 노출한다', () => {
    const engine = new MabosalSessionEngine();
    const sessRes = engine.createSession({
      birthDate: '1991-07-19',
      birthTime: '14:30',
      gender: 'female',
      region: '서울',
      depthMode: 'STANDARD',
    });
    expect(sessRes.success && sessRes.data).toBeTruthy();

    const baseForm = {
      calendarType: 'solar' as const,
      isLeapMonth: false,
      birthYear: '1991',
      birthMonth: '7',
      birthDay: '19',
      birthTime: '14:30',
      isUnknownTime: false,
      gender: 'female' as const,
      userName: '한소희',
    };

    const htmlWealth = renderGradeFunnelView({
      stage: 'webtoon',
      form: baseForm,
      session: sessRes.data!,
      focusTopic: 'wealth',
    });
    const htmlCareer = renderGradeFunnelView({
      stage: 'webtoon',
      form: baseForm,
      session: sessRes.data!,
      focusTopic: 'career',
    });

    // 고민 매듭 선택에 따라 제4·5장 대사 전환 확인
    expect(htmlWealth).toContain('재물 매듭을 고르셨군요');
    expect(htmlCareer).toContain('일과 거취의 매듭을 짚으셨군요');
    expect(htmlWealth).not.toEqual(htmlCareer);

    // 단일 쇼케이스 슬라이드 1개만 존재 & 궁합/연애재회/입문/VIP 등 분산 상품 미노출 검증
    const slideCount = (htmlWealth.match(/class="gf-showcase-slide/g) || []).length;
    expect(slideCount).toBe(1);
    expect(htmlWealth).toContain('34,900원');
    expect(htmlWealth).not.toContain('2인 궁합보감');
    expect(htmlWealth).not.toContain('연애·재회보감');
    expect(htmlWealth).not.toContain('입문 사주 진단서');
    expect(htmlWealth).not.toContain('VIP 통합 마스터');
  });

  it('유료 본문(4~9장·처방)이 주도 십신·일간·오행에 따라 서로 완전히 다른 고밀도 마보살 문체로 분기 생성되며, 구형 HR 컨설팅 문구가 없다', () => {
    const stateA = buildMockState({
      userName: '김민수',
      birthDate: '1988-02-14',
      gender: 'male',
      pillars: {
        year: { stem: '무', branch: '진' },
        month: { stem: '갑', branch: '인' },
        day: { stem: '갑', branch: '오' },
        hour: { stem: '병', branch: '인' },
      },
      dominantElement: '화',
      counts: { 목: 3, 화: 3, 토: 2, 금: 0, 수: 0 },
      strength: '신강',
    });
    const stateB = buildMockState({
      userName: '박지연',
      birthDate: '1994-11-22',
      gender: 'female',
      pillars: {
        year: { stem: '갑', branch: '술' },
        month: { stem: '을', branch: '해' },
        day: { stem: '경', branch: '신' },
        hour: { stem: '임', branch: '오' },
      },
      dominantElement: '금',
      counts: { 목: 2, 화: 1, 토: 1, 금: 2, 수: 2 },
      strength: '신약',
    });

    const mdA = getPaidReportMarkdown(extractReportContext(stateA));
    const mdB = getPaidReportMarkdown(extractReportContext(stateB));
    const premA = getPremiumReportMarkdown(extractReportContext(stateA));

    // 분량 확장 확인 (기존 ~3,000자대 -> 6,000자 이상 고밀도)
    expect(mdA.length).toBeGreaterThan(5500);
    expect(mdB.length).toBeGreaterThan(5500);

    // 4장(직업) 및 5장(재물) 구간이 사주마다 실제로 다르게 분기되는지 확인
    const extractSec = (md: string, heading: string) => {
      const idx = md.indexOf(heading);
      return idx >= 0 ? md.slice(idx, idx + 700) : '';
    };
    expect(extractSec(mdA, '## 4. 직업과 일')).not.toEqual(extractSec(mdB, '## 4. 직업과 일'));
    expect(extractSec(mdA, '## 5. 재물')).not.toEqual(extractSec(mdB, '## 5. 재물'));
    expect(extractSec(mdA, '## 9. 건강과 생활관리')).not.toEqual(extractSec(mdB, '## 9. 건강과 생활관리'));

    // 구형 직장인 한정 HR/컨설팅 문구 완전 제거 검증
    for (const doc of [mdA, mdB, premA]) {
      expect(doc).not.toContain('R&R');
      expect(doc).not.toContain('파이프라인');
      expect(doc).not.toContain('업무 변경 기록표');
    }
  });

  it('B안 A/B 테스트(/ma, 44,900원 파마 퍼널)가 독립된 마(魔) 진단 웹툰·44,900원 결제 시트·최신 파마 결과지를 정상 렌더링한다', () => {
    const engine = new MabosalSessionEngine();
    const sessRes = engine.createSession({
      birthDate: '1991-07-19',
      birthTime: '14:30',
      gender: 'female',
      region: '서울',
      depthMode: 'STANDARD',
    });
    expect(sessRes.success && sessRes.data).toBeTruthy();

    const baseForm = {
      calendarType: 'solar' as const,
      isLeapMonth: false,
      birthYear: '1991',
      birthMonth: '7',
      birthDay: '19',
      birthTime: '14:30',
      isUnknownTime: false,
      gender: 'female' as const,
      userName: '한소희',
    };

    const introHtml = renderMaFunnelView({ stage: 'intro', form: baseForm, session: null });
    expect(introHtml).toContain('지금 바로 확인하기');
    expect(introHtml).toContain('/assets/webtoon/ma-wealth-01.jpg');

    const webtoonHtml = renderMaFunnelView({ stage: 'webtoon', form: baseForm, session: sessRes.data! });
    const maDiag = computeMaDiagnosisProfile(sessRes.data!);
    expect(maDiag.dominantEl).not.toBe(maDiag.deficientEl);
    expect(webtoonHtml).toContain('마보살 마(魔) 정밀 진단서');
    expect(webtoonHtml).toContain('청담 마보살 · 사주에서 짚은 팩트 메모');
    expect(webtoonHtml).toContain('방금 본 무료 진단');
    expect(webtoonHtml).toContain('20장 파마 해법서 전체 목차 미리보기');
    expect(webtoonHtml).toContain('정가 89,000원');
    expect(webtoonHtml).toContain('2027년');
    expect(webtoonHtml).toContain('나머지 11개월');
    expect(webtoonHtml).not.toContain('귀인마');
    expect(webtoonHtml).not.toContain('집마');
    expect(webtoonHtml).not.toContain('평판길');
    expect(webtoonHtml).toContain('44,900원');
    expect(webtoonHtml).toContain('data-product-id="prod-saju-conflict"');
    expect(webtoonHtml).toContain('/assets/webtoon/ma-unni-v2-01.jpg');
    expect(webtoonHtml).toContain('/assets/webtoon/ma-unni-v2-02.jpg');
    expect(webtoonHtml).toContain('/assets/webtoon/ma-wealth-03.jpg');
    expect(webtoonHtml).toContain('/assets/webtoon/ma-unni-v2-04.jpg');
    expect(webtoonHtml).toContain('/assets/webtoon/ma-unni-v2-05.jpg');
    expect(webtoonHtml).toContain('/assets/webtoon/ma-unni-v2-03.jpg');

    // 44,900원 원클릭 결제 시트 확인
    const checkoutHtml = FunnelCheckoutHelper.renderCheckoutModal('prod-saju-conflict');
    expect(checkoutHtml).toContain('마보살 파마(破魔) 완전 해법서');
    expect(checkoutHtml).toContain('44,900');
    expect(checkoutHtml).toContain('data-product-id="prod-saju-conflict"');

    // 파마 20장 본문에도 구형 직장인 한정 문구(사직서, R&R, 이직할 회사)가 0건인지 검증
    const conflictState = buildMockState({
      userName: '한소희',
      birthDate: '1991-07-19',
      gender: 'female',
      pillars: {
        year: { stem: '신', branch: '미' },
        month: { stem: '을', branch: '미' },
        day: { stem: '임', branch: '술' },
        hour: { stem: '정', branch: '미' },
      },
      dominantElement: '토',
      counts: { 목: 1, 화: 1, 토: 4, 금: 1, 수: 1 },
      strength: '신약',
    });
    const conflictMd = getConflictMalSalReportMarkdown(extractReportContext(conflictState));
    expect(conflictMd).not.toContain('사직서');
    expect(conflictMd).not.toContain('R&R');
    expect(conflictMd).not.toContain('이직할 회사');
    expect(conflictMd).toContain('마보살의 파마(破魔) 결론');

    // 긴 심층 장(4~9장 등) 상단 마보살 2줄 핵심 요약 박스(.msb-chapter-tldr-box) 및 조사·기호 무결성 검증
    const paidHtml = renderNarrativeReport(getPaidReportMarkdown(extractReportContext(conflictState)));
    const tldrMatches = paidHtml.match(/class="msb-chapter-tldr-box"/g) || [];
    expect(tldrMatches.length).toBeGreaterThanOrEqual(8);
    expect(paidHtml).toContain('마보살 2줄 핵심 요약');
    expect(paidHtml).toContain('핵심 진단');
    expect(paidHtml).toContain('행동 포인트');
    expect(paidHtml).toContain('class="msb-five-el-grid"');
    expect(paidHtml).not.toContain('명리학적 근거 —');
    expect(paidHtml).not.toContain('자과 자오충');
    expect(paidHtml).not.toContain('확인하는 것*');
  });
});
