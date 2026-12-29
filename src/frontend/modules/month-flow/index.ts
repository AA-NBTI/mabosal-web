/** 한 해의 흐름과 달마다의 까닭을 손님이 읽는 문장으로 옮긴다. 계산은 src/modules/luck 이 맡는다 */

import { BRANCH_INFO } from '../../../core/constants.js';
import type { FiveElement } from '../../../core/types.js';
import type { YearFlow } from '../../../modules/luck/month-flow-engine.js';
import { BRANCH_ANIMAL, type HitType, type MonthHit, type MonthKindResult, type NatalPosition, type YearMonthKinds } from '../../../modules/luck/month-kind-engine.js';
import { pickJosa } from '../text/josa.js';
import { ELEMENT_WORD } from './self-intro.js';

const COUNT_WORDS = ['없음', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열하나', '열둘'];

/** 예: '행운달 다섯, 마기달 다섯' */
export function formatKindCounts({ counts }: YearMonthKinds): string {
  return `행운달 ${COUNT_WORDS[counts.lucky]}, 마기달 ${COUNT_WORDS[counts.magi]}`;
}

/** 명리의 봄은 인월(2월 초)에 시작하고 석 달씩 바뀐다 */
const SEASONS = ['봄', '여름', '가을', '겨울'];

/** 그래프에 표시한 가장 높은 달과 가장 조심할 달의 계절로 한 해를 한 줄로 부른다 */
export function titleYearFlow({ peak, dip }: YearFlow): string {
  const best = SEASONS[Math.floor(peak / 3)];
  if (dip === null) return `크게 막힘 없이 ${best}에 가장 열리는 해`;
  const hard = SEASONS[Math.floor(dip / 3)];
  if (best === hard) return `${best}에 가장 크게 오르내리는 해`;
  return dip < peak ? `${hard}을 버티면 ${best}이 열리는 해` : `${best}에 움직이고 ${hard}에 지키는 해`;
}

/** '양력 12월 7일~2028년 1월 5일' → ['12월 7일', '2028년 1월 5일']. 그해의 연도는 되풀이하지 않는다 */
export function splitPeriod(label: string | undefined, year: number): [string, string] {
  const [start = '', end = ''] = (label ?? '').match(/(?:\d{4}년 )?\d+월 \d+일/g) ?? [];
  return [start.replace(`${year}년 `, ''), end.replace(`${year}년 `, '')];
}

/** 언제 풀리고 언제 꺾이는지 날짜로 말한다 */
export function describeYearFlow(flow: YearFlow, periodLabels: Array<string | undefined>, year: number): string {
  const start = (i: number): string => splitPeriod(periodLabels[i], year)[0];
  const end = (i: number): string => splitPeriod(periodLabels[i], year)[1];
  const { runs, peak, peakRun, dip, dipRun } = flow;
  const next = (kind: 'lucky' | 'magi', after: number) => runs.find(r => r.kind === kind && r.from > after);

  const peakSpan = `${start(peakRun.from)}부터 ${end(peakRun.to)}까지`;
  if (dip === null || !dipRun) return `${peakSpan}가 한 해에서 가장 크게 움직일 때입니다. 하고 싶던 일을 이때에 맞춰 두세요.`;

  const dipSpan = `${start(dipRun.from)}부터 ${end(dipRun.to)}까지`;
  if (dip > peak) {
    const again = next('lucky', dipRun.to);
    return `${peakSpan}가 한 해에서 가장 크게 움직일 때입니다. ${dipSpan}는 벌이지 말고 지키세요.${again ? ` ${start(again.from)}부터 다시 풀립니다.` : ''}`;
  }
  // 가장 높은 때가 오기 전에 먼저 풀리는 때가 있으면 빼놓지 않는다
  const early = runs.find(r => r.kind === 'lucky' && r.from > dipRun.to && r.to < peakRun.from);
  const earlyText = early ? `${start(early.from)}부터 먼저 한숨 돌립니다. ` : '';
  const rise = earlyText + (peakRun.from === peak
    ? `${start(peak)}부터 한 해에서 가장 높이 오릅니다.`
    : `${start(peakRun.from)}부터 길이 열리고, ${start(peak)}부터 가장 높이 오릅니다.`);
  const bend = next('magi', peakRun.to);
  const again = bend && next('lucky', bend.to);
  const after = !bend ? ''
    : again ? ` ${start(bend.from)}부터 잠시 꺾였다가 ${start(again.from)}부터 다시 풀립니다.`
      : ` ${start(bend.from)}부터는 속도를 줄이세요.`;
  return `${dipSpan}는 힘을 아끼는 때입니다. ${rise}${after}`;
}

const HIT_LABEL: Record<HitType, string> = { clash: '충', gwimun: '귀문관살', wonjin: '원진', punishment: '형', harm: '해' };
const isHardHit = (h: MonthHit): boolean => h.type === 'clash' || h.type === 'gwimun' || h.type === 'wonjin';
const animalWith = (branch: MonthHit['branch']): string => BRANCH_ANIMAL[branch] + pickJosa(BRANCH_ANIMAL[branch], '과', '와');

/** 용신이나 귀인이 있으면 그것이 까닭이고, 없을 때만 합을 말한다 */
function mainHelps({ helps }: MonthKindResult): MonthKindResult['helps'] {
  const strong = helps.filter(h => h.type !== 'harmony');
  return strong.length > 0 ? strong : helps.slice(0, 1);
}

const POSITION_WORD: Record<NatalPosition, string> = { day: '날', month: '달', year: '해', hour: '시간' };

/** '태어난 날의 원숭이'. 같은 동물이 여러 자리에 있으면 '태어난 해와 날의 원숭이' */
function ownAnimal({ branch, positions }: Pick<MonthHit, 'branch' | 'positions'>): string {
  const places = (['year', 'month', 'day', 'hour'] as const).filter(p => positions.includes(p)).map(p => POSITION_WORD[p]);
  const joined = places.reduce((text, place, i) => (i === 0 ? place : `${text}${pickJosa(text, '과', '와')} ${place}`), '');
  return `태어난 ${joined}의 ${BRANCH_ANIMAL[branch]}`;
}

/** 충의 까닭은 오행으로 말한다: 쇠와 나무, 물과 불, 흙과 흙 */
const CLASH_REASON: Partial<Record<FiveElement, string>> = {
  목: '쇠는 나무를 베는 기운이라 둘이 정면으로 부딪혀요. 뻗으려는 마음과 잘라 내려는 마음이 함께 오기 쉬워요.',
  화: '물은 불을 끄는 기운이라 둘이 정면으로 부딪혀요. 서두르려는 마음과 멈추려는 마음이 함께 오기 쉬워요.',
  토: '같은 흙이라도 서로 마주 보는 자리라 정면으로 부딪혀요. 다져 둔 바닥이 들썩이기 쉬워요.',
};

/**
 * 손님이 읽는 까닭. 오행이 까닭이고 동물은 이름이다 (기준서 5장).
 * 귀문관살과 원진은 글자끼리의 짝으로 정해진 것이라 오행으로 지어내지 않는다.
 */
export function explainMonthKind(m: MonthKindResult): string {
  const element = BRANCH_INFO[m.branch].element;
  const word = ELEMENT_WORD[element];
  const opening = `${BRANCH_ANIMAL[m.branch]}의 달은 ${word} 기운이 강해요.`;
  const withOwn = (hit: MonthHit): string => ownAnimal(hit) + pickJosa(BRANCH_ANIMAL[hit.branch], '과', '와');

  if (m.kind === 'plain') return `${opening} 나를 크게 밀어주지도, 내 글자와 크게 부딪히지도 않아요.`;
  if (m.kind === 'magi') {
    const hit = m.hits[0];
    if (hit.type === 'gwimun') return `${opening} ${withOwn(hit)} 만나면 생각이 많아지는 짝으로 봐요.`;
    if (hit.type === 'wonjin') return `${opening} ${withOwn(hit)} 만나면 가까운 사이에 서운함이 생기기 쉬운 짝으로 봐요.`;
    const own = BRANCH_INFO[hit.branch].element;
    const ownWord = ELEMENT_WORD[own];
    const reason = CLASH_REASON[element] ?? CLASH_REASON[own] ?? '둘이 정면으로 부딪혀요.';
    return `${opening} ${ownAnimal(hit)}${element === own ? '도' : pickJosa(BRANCH_ANIMAL[hit.branch], '은', '는')} ${ownWord}${pickJosa(ownWord, '이에요', '예요')}. ${reason}`;
  }

  const helps = mainHelps(m);
  const has = (type: 'yongshin' | 'noble'): boolean => helps.some(h => h.type === type);
  const helpText = [
    ...(has('yongshin') ? [`${word}${pickJosa(word, '은', '는')} 지금 나에게 가장 필요한 기운이에요.`] : []),
    ...(has('noble') ? [has('yongshin') ? '돕는 사람이 들어오는 자리이기도 해요.' : '예부터 나를 돕는 사람이 들어오는 자리로 봐요.'] : []),
    ...(has('yongshin') || has('noble') ? [] : [`내 사주의 ${animalWith(helps[0].branch!)} 손을 잡는 짝이에요.`]),
  ].join(' ');
  // 행운달에도 남아 있는 마는 숨기지 않는다
  const left = m.hits.find(isHardHit);
  const leftName = left ? `${ownAnimal(left)}(${ELEMENT_WORD[BRANCH_INFO[left.branch].element]})` : '';
  const leftText = !left ? ''
    : left.type === 'clash' ? ` 다만 ${leftName}${pickJosa(leftName, '과', '와')}는 부딪히니 서두르지는 마세요.`
      : left.type === 'gwimun' ? ` 다만 ${leftName} 때문에 생각이 많아질 수 있어요.`
        : ` 다만 ${leftName} 때문에 서운한 일이 끼어들 수 있어요.`;
  return `${opening} ${helpText}${leftText}`;
}

/** 근거 칸에 적는 명리 용어 */
export function citeMonthKind(m: MonthKindResult): string {
  const hits = m.hits.map(h => `${animalWith(h.branch)} ${HIT_LABEL[h.type]}`);
  const helps = m.helps.map(h => h.type === 'yongshin' ? '용신' : h.type === 'noble' ? '천을귀인' : `${animalWith(h.branch!)} 합`);
  return `${BRANCH_ANIMAL[m.branch]}의 달: ${[...helps, ...hits].join(', ') || '합도 충도 없음'}`;
}
