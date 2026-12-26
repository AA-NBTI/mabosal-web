import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { frontendAdapter } from '../src/frontend/adapter/engine-adapter.js';
import { buildDynamicDaewunProps, extractReportContext, generateDownloadableReportText } from '../src/frontend/components/tier-templates.js';
import { resolveBirthTime } from '../src/frontend/modules/birth-time/index.js';
import { createMemoryStorage, setStorageBackend } from '../src/frontend/modules/persistence/index.js';
import { hasFullBirthDigits, INITIAL_GRADE_FUNNEL_FORM, readTimeInput } from '../src/frontend/pages/GradeFunnelPage.js';
import { appState, type AppStateData } from '../src/frontend/state/app-state.js';
import { UserSajuStore } from '../src/frontend/state/user-saju-store.js';
import { renderConflictResultView } from '../src/frontend/views/ConflictResultView.js';
import { renderEntryResultView } from '../src/frontend/views/EntryResultView.js';
import { renderFreeResultView } from '../src/frontend/views/FreeResultView.js';
import { renderGradeFunnelView } from '../src/frontend/views/GradeFunnelView.js';
import { renderPaidResultView } from '../src/frontend/views/PaidResultView.js';
import { renderPremiumResultView } from '../src/frontend/views/PremiumResultView.js';
import { renderYear2027MasterpieceView } from '../src/frontend/views/Year2027StoryEngine.js';
import { LifeAnalysisWarehouseBuilder } from '../src/modules/life-analysis/life-analysis-warehouse.js';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { ProductGenerator } from '../src/modules/product-generator/product-generator.js';
import { SajuDynamicAnalyzer } from '../src/modules/production/saju-dynamic-analyzer.js';

// 결제 권한이 아니라 리포트 본문을 검사하므로, 구매한 고객으로 본다
vi.mock('../src/frontend/modules/entitlement/index.js', async importOriginal => ({
  ...(await importOriginal<typeof import('../src/frontend/modules/entitlement/index.js')>()),
  canViewTier: () => true,
}));

const engine = new MabosalSessionEngine();

const createState = (birthDate: string, birthTime: string | null, gender: 'male' | 'female'): AppStateData => {
  const r = engine.createSession({ birthDate, birthTime, gender, region: '서울', depthMode: 'STANDARD' });
  if (!r.success || !r.data) throw new Error(`세션 생성 실패: ${birthDate}`);
  return { ...appState.getState(), userName: '테스트', gender, calendarType: 'solar', isPaidUser: true, sessionState: r.data };
};

const REPORT_VIEWS: [string, (state: AppStateData) => string][] = [
  ['무료', renderFreeResultView],
  ['입문', renderEntryResultView],
  ['유료', renderPaidResultView],
  ['상충·마·살', renderConflictResultView],
  ['프리미엄', renderPremiumResultView],
  ['2027 신년운세', renderYear2027MasterpieceView],
  ['소장용 TXT', generateDownloadableReportText],
];

/** 생년월일 바로 뒤에 붙는 시각 (예: '1979-11-02 09:20', '11월 2일 09:20') */
const BIRTH_CLOCK = /(?:1979[-.]11[-.]0?2|11월 2일)\s+([0-2]?\d:[0-5]\d)/;

beforeEach(() => setStorageBackend(createMemoryStorage()));
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('태어난 시간을 모르면 시간을 지어내지 않는다', () => {
  it.each(REPORT_VIEWS)('%s 리포트에 "시간 미상"으로 적고 가짜 시각을 넣지 않는다', (_label, render) => {
    const output = render(createState('1979-11-02', null, 'female'));
    expect(output.length).toBeGreaterThan(3000);
    expect(output).toContain('시간 미상');
    expect(output).not.toMatch(/undefined|NaN|null시|\[object Object\]/);
    expect(output.match(BIRTH_CLOCK)?.[1]).toBeUndefined();
  });

  it.each(REPORT_VIEWS)('%s 리포트는 입력한 시간을 그대로 보여준다', (_label, render) => {
    expect(render(createState('1979-11-02', '21:40', 'female')).match(BIRTH_CLOCK)?.[1]).toBe('21:40');
  });

  it('저장된 회원 사주의 시간으로 다른 사주의 빈 시간을 메우지 않는다', () => {
    UserSajuStore.saveProfile({ solarBirthDate: '1988-03-21', birthTime: '14:15', isUnknownTime: false, gender: 'female' });
    expect(resolveBirthTime(createState('1979-11-02', null, 'female'))).toBeNull();
    // 보고 있는 사주가 없을 때만 저장된 시간을 쓴다
    const empty = { ...appState.getState(), sessionState: null, productOutputSet: null };
    expect(resolveBirthTime(empty)).toBe('14:15');
    UserSajuStore.saveProfile({ isUnknownTime: true });
    expect(resolveBirthTime(empty)).toBeNull();
  });

  it('분석기는 세 기둥만 받으면 시주 없이 여섯 글자로 분석한다', () => {
    const { fourPillars, ohaeng } = SajuDynamicAnalyzer.analyze('기미 갑술 계유');
    expect(fourPillars.hour).toBeNull();
    const { wood, fire, earth, metal, water } = ohaeng.distribution;
    expect(wood + fire + earth + metal + water).toBe(6);

    const wh = new LifeAnalysisWarehouseBuilder().buildWarehouse({
      birthYear: 1979, birthMonth: 11, birthDay: 2, birthTimeRaw: null, gender: 'female', calendarType: 'solar',
    });
    expect(wh.metadata.input.birthTime).toBeNull();
    expect(wh.natalLayer.pillars.find(p => p.name === '시주')).toMatchObject({ stem: '미상', branch: '미상' });
  });

  it.each(['21:40', null])('심화 분석은 고객이 입력한 시간(%s)을 그대로 넘긴다', birthTime => {
    const spy = vi.spyOn(ProductGenerator.prototype, 'generateProduct').mockReturnValue({} as ReturnType<ProductGenerator['generateProduct']>);
    vi.spyOn(appState, 'getState').mockReturnValue(createState('1979-11-02', birthTime, 'female'));
    frontendAdapter.runDeepAnalysis({});
    expect(spy.mock.calls[0][0]).toMatchObject({ birthTime, isUnknownTime: birthTime === null });
  });
});

describe('등급 진단의 시간 칸은 고객이 고르기 전까지 비어 있다', () => {
  const renderTimeStep = (birthTime: string) =>
    renderGradeFunnelView({ stage: 'step2', form: { ...INITIAL_GRADE_FUNNEL_FORM, birthTime }, session: null });

  it('처음 들어온 고객에게 시간을 미리 채우거나 시진을 골라 두지 않는다', () => {
    const html = renderTimeStep(INITIAL_GRADE_FUNNEL_FORM.birthTime);
    expect(html).toMatch(/id="gf-time-digits"[^>]*value=""/);
    expect(html).not.toContain('gf-sijin-card active');
    // 고객이 고른 시간은 그대로 보여준다
    expect(renderTimeStep('14:30')).toMatch(/id="gf-time-digits"[^>]*value="14:30"/);
    expect(renderTimeStep('14:30')).toContain('gf-sijin-card active');
  });

  it.each([
    ['', { birthTime: '', isUnknownTime: true }],
    ['   ', { birthTime: '', isUnknownTime: true }],
    ['0920', { birthTime: '09:20', isUnknownTime: false }],
    ['23:59', { birthTime: '23:59', isUnknownTime: false }],
  ])('시간 칸의 "%s"을 올바르게 읽는다', (raw, expected) => {
    expect(readTimeInput(raw)).toEqual(expected);
  });

  it.each(['14', '930', '2460', '1299'])('잘못 적은 시간 "%s"은 넘어가지 않고 알려준다', raw => {
    expect(readTimeInput(raw)).toHaveProperty('error');
  });
});

describe('등급 진단의 생년월일 칸은 고객이 적기 전까지 비어 있다', () => {
  it('처음 들어온 고객에게 다른 사람의 생년월일을 채워 두지 않는다', () => {
    const render = (form: typeof INITIAL_GRADE_FUNNEL_FORM) => renderGradeFunnelView({ stage: 'step1', form, session: null });
    expect(render(INITIAL_GRADE_FUNNEL_FORM)).toMatch(/id="gf-birth-digits"[^>]*value=""/);
    // 고객이 적은 날짜는 그대로 보여준다
    expect(render({ ...INITIAL_GRADE_FUNNEL_FORM, birthYear: '1979', birthMonth: '11', birthDay: '2' })).toContain('value="1979 . 11 . 02"');
  });

  it.each([['', false], ['1993', false], ['1993 . 08 . 1', false], ['1993 . 08 . 15', true], ['19930815', true]])(
    '"%s"을 다 적었는지: %s',
    (raw, complete) => expect(hasFullBirthDigits(raw)).toBe(complete),
  );
});

describe('현재 대운은 오늘 날짜로 고른다', () => {
  // 1993-09-17 10:15 남성은 2026-11-07에 무오 대운에서 정사 대운으로 바뀐다
  it.each([
    ['2026-01-02', '무오'],
    ['2026-11-06', '무오'],
    ['2026-11-08', '정사'],
    ['2026-12-31', '정사'],
  ])('%s에는 %s 대운을 현재로 표시한다', (today, ganji) => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${today}T12:00:00+09:00`) });
    const state = createState('1993-09-17', '10:15', 'male');
    const chart = buildDynamicDaewunProps(state);
    expect(chart.currentDaewun).toContain(ganji);
    expect(chart.nodes?.find(n => n.isCurrent)?.ganji).toContain(ganji);
    expect(extractReportContext(state).currentDaewunTitle).toContain(ganji);
  });

  it('한국 시간으로 날짜가 바뀌는 순간을 기준으로 한다', () => {
    // UTC로는 아직 11월 6일이지만 한국은 11월 7일 0시 30분
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-06T15:30:00Z') });
    expect(buildDynamicDaewunProps(createState('1993-09-17', '10:15', 'male')).currentDaewun).toContain('정사');
  });
});
