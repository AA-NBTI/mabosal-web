/**
 * 출생 시간표 — 모든 입력 화면이 함께 쓰는 단 하나의 목록.
 *
 * 서비스 기준 (CalendarEngine과 같다. 바꾸려면 두 곳을 함께 바꾼다)
 * 1. 밤 11시대(야자시)는 태어난 날의 일주를 쓴다. 밤 12시부터 새 일주다.
 * 2. 출생 기록의 시계 시각을 그대로 쓴다. (서머타임만 엔진이 보정)
 * 3. 시간을 모르면 짐작해 넣지 않고 여섯 글자로만 푼다.
 */

export interface SijinOption {
  code: string;
  name: string;
  hanja: string;
  range: string;
  /** 시진을 골랐을 때 넣는 대표 시각 (HH:mm) */
  sampleTime: string;
  startMin: number;
  endMin: number;
  note?: string;
}

export const DAY_BOUNDARY_NOTICE =
  '마보살은 밤 11시대에 태어난 분도 태어난 날의 일주로 봅니다. 밤 12시부터 다음 날입니다.';

const row = (code: string, name: string, hanja: string, startHour: number): SijinOption => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    code,
    name,
    hanja,
    range: `${pad(startHour)}:00 ~ ${pad(startHour + 1)}:59`,
    sampleTime: `${pad(startHour + 1)}:00`,
    startMin: startHour * 60,
    endMin: (startHour + 1) * 60 + 59,
  };
};

export const SIJIN_OPTIONS: SijinOption[] = [
  { code: 'joja', name: '조자시', hanja: '早子時', range: '새벽 00:00~00:59', sampleTime: '00:30', startMin: 0, endMin: 59, note: '밤 12시가 지났으니 새 날짜의 일주로 봅니다.' },
  row('chuk', '축시', '丑時', 1),
  row('in', '인시', '寅時', 3),
  row('myo', '묘시', '卯時', 5),
  row('jin', '진시', '辰時', 7),
  row('sa', '사시', '巳時', 9),
  row('o', '오시', '午時', 11),
  row('mi', '미시', '未時', 13),
  row('sin', '신시', '申時', 15),
  row('yu', '유시', '酉時', 17),
  row('sul', '술시', '戌時', 19),
  row('hae', '해시', '亥時', 21),
  { code: 'yaja', name: '야자시', hanja: '夜子時', range: '밤 23:00~23:59', sampleTime: '23:30', startMin: 23 * 60, endMin: 23 * 60 + 59, note: '태어난 날의 일주로 봅니다.' },
];

export function detectSijin(time: string, isUnknown = false): SijinOption | null {
  if (isUnknown || !/^\d{2}:\d{2}$/.test(time)) return null;
  const [hh, mm] = time.split(':').map(Number);
  const mins = hh * 60 + mm;
  return SIJIN_OPTIONS.find(s => mins >= s.startMin && mins <= s.endMin) ?? null;
}
