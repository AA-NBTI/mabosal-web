import { describe, it, expect } from 'vitest';
import { MabosalSessionEngine } from '../src/modules/phase13/mabosal-session.js';
import { computeSajuGradeProfile, renderGradeFunnelView } from '../src/frontend/views/GradeFunnelView.js';

describe('GradeFunnel 엔진 데이터 직결 및 차별화 검증', () => {
  it('서로 다른 생년월일 2건에 대해 일주·오행·등급·해석 문장이 실제로 다르게 산출된다', () => {
    const engine = new MabosalSessionEngine();

    const r1 = engine.createSession({
      birthDate: '1988-03-10',
      birthTime: '08:30',
      gender: 'male',
      region: '서울',
      depthMode: 'STANDARD',
    });
    const r2 = engine.createSession({
      birthDate: '1996-11-24',
      birthTime: '22:15',
      gender: 'female',
      region: '서울',
      depthMode: 'STANDARD',
    });

    expect(r1.success && r1.data).toBeTruthy();
    expect(r2.success && r2.data).toBeTruthy();

    const p1 = computeSajuGradeProfile(r1.data!);
    const p2 = computeSajuGradeProfile(r2.data!);

    // 일주, 주도/결핍 오행, 등급 또는 상위%가 실제로 다르게 계산되어야 함
    expect(p1.dayPillarText).not.toBe(p2.dayPillarText);
    expect(p1.strongestElementKor).toMatch(/\d+%/);
    expect(p2.strongestElementKor).toMatch(/\d+%/);
    expect(
      p1.strongestElementKor !== p2.strongestElementKor ||
        p1.weakestElementKor !== p2.weakestElementKor ||
        p1.topPercent !== p2.topPercent
    ).toBe(true);

    // 실제 렌더링된 5컷 HTML에도 각자의 일주와 엔진 해석문이 반영되어야 함
    const html1 = renderGradeFunnelView({
      stage: 'webtoon',
      form: {
        calendarType: 'solar',
        isLeapMonth: false,
        birthYear: '1988',
        birthMonth: '3',
        birthDay: '10',
        birthTime: '08:30',
        isUnknownTime: false,
        gender: 'male',
        userName: '홍길동',
      },
      session: r1.data!,
      countdownText: '02:58:00',
    });
    const html2 = renderGradeFunnelView({
      stage: 'webtoon',
      form: {
        calendarType: 'solar',
        isLeapMonth: false,
        birthYear: '1996',
        birthMonth: '11',
        birthDay: '24',
        birthTime: '22:15',
        isUnknownTime: false,
        gender: 'female',
        userName: '김영희',
      },
      session: r2.data!,
      countdownText: '02:58:00',
    });

    expect(html1).toContain(p1.dayPillarText);
    expect(html2).toContain(p2.dayPillarText);
    expect(html1).not.toEqual(html2);
  });
});
