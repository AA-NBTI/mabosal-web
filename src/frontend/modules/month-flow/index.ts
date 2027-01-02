/** 한 해의 흐름과 달마다의 까닭을 손님이 읽는 문장으로 옮긴다. 계산은 src/modules/luck 이 맡는다 */

import { BRANCH_INFO } from '../../../core/constants.js';
import type { FiveElement } from '../../../core/types.js';
import type { YearFlow } from '../../../modules/luck/month-flow-engine.js';
import { BRANCH_ANIMAL, type HitType, type MonthCause, type MonthHit, type MonthKindResult, type YearMonthKinds } from '../../../modules/luck/month-kind-engine.js';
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

/** 충의 까닭: 쇠와 나무, 물과 불, 흙과 흙 */
const CLASH_REASON: Record<FiveElement, string> = {
  목: '뻗으려는 힘과 잘라 내려는 힘이 부딪혀요.',
  금: '뻗으려는 힘과 잘라 내려는 힘이 부딪혀요.',
  화: '서두르려는 힘과 멈추려는 힘이 부딪혀요.',
  수: '서두르려는 힘과 멈추려는 힘이 부딪혀요.',
  토: '다져 둔 바닥이 들썩이기 쉬워요.',
};

/** 그달이 무거운 까닭. '…달'로 끝나는 말 */
export function describeBurden({ type, element }: MonthCause): string {
  const word = ELEMENT_WORD[element];
  if (type === 'full') return `이미 넉넉한 힘에 ${word}${pickJosa(word, '이', '가')} 더해져 넘치기 쉬운 달`;
  if (type === 'drain') return `${word} 기운이 힘을 쓰게 해서 지치기 쉬운 달`;
  return '나를 밀어 주는 기운이 적게 들어와 힘이 덜 실리는 달';
}

const BURDEN_ADVICE: Record<MonthCause['type'], string> = {
  need: '', help: '',
  full: '더하기보다 덜어 내면 가벼워져요.',
  drain: '일을 줄이고 쉬는 날을 먼저 정해 두세요.',
  thin: '새로 벌이기보다 하던 일을 이어 가세요.',
};

/** 셋째 기준의 까닭: 기운으로 먼저 말하고, 글자끼리 만나 생기는 일을 덧붙인다 */
function explainByCause(m: MonthKindResult, cause: MonthCause | undefined): string {
  const word = ELEMENT_WORD[cause?.element ?? BRANCH_INFO[m.branch].element];
  const noble = m.helps.some(h => h.type === 'noble');
  const hit = m.hits.find(isHardHit);
  const main = m.kind === 'plain' ? `${word} 기운이 강한 달이에요. 크게 밀어주지도, 크게 무겁지도 않아요.`
    : cause?.type === 'need' ? `나에게 가장 필요한 ${word}${pickJosa(word, '이', '가')} 들어오는 달이에요.`
      : cause?.type === 'help' ? `나를 돕는 ${word} 기운이 들어오는 달이에요.`
        : `${describeBurden(cause!)}이에요. ${BURDEN_ADVICE[cause!.type]}`;
  const helper = !noble ? '' : m.kind === 'magi' ? ' 그래도 돕는 사람을 만나기는 쉬워요.' : ' 돕는 사람을 만나기도 쉬워요.';
  const link = m.kind === 'magi' ? '' : ' 다만';
  const own = hit ? ELEMENT_WORD[BRANCH_INFO[hit.branch].element] : '';
  const left = !hit ? ''
    : hit.type === 'clash' ? `${link} 내 사주의 ${own}${pickJosa(own, '과', '와')} 부딪히는 것이 있으니 서두르지는 마세요.`
      : hit.type === 'gwimun' ? `${link} 생각이 많아질 수 있어요.`
        : `${link} 서운한 일이 끼어들 수 있어요.`;
  return `${main}${helper}${left}`;
}

/**
 * 손님이 읽는 까닭. 오행만 말하고 동물과 글자 이름은 근거 칸으로 보낸다 (기준서 5장).
 * 귀문관살과 원진은 글자끼리의 짝으로 정해진 것이라 오행으로 까닭을 지어내지 않는다.
 */
export function explainMonthKind(m: MonthKindResult): string {
  if (m.byWorth) return explainByCause(m, m.cause);
  const element = BRANCH_INFO[m.branch].element;
  const word = ELEMENT_WORD[element];
  const opening = `${word} 기운이 강한 달이에요.`;
  const ownWord = (hit: MonthHit): string => ELEMENT_WORD[BRANCH_INFO[hit.branch].element];

  if (m.kind === 'plain') return `${opening} 크게 밀어주는 것도, 크게 부딪히는 것도 없어요.`;
  if (m.kind === 'magi') {
    const hit = m.hits[0];
    if (hit.type === 'gwimun') return `${opening} 내 사주와 만나면 생각이 많아지기 쉬운 때로 봐요.`;
    if (hit.type === 'wonjin') return `${opening} 내 사주와 만나면 가까운 사이에 서운함이 생기기 쉬운 때로 봐요.`;
    const own = ownWord(hit);
    const place = own === word ? `내 사주의 ${own}${pickJosa(own, '과', '와')} 마주 보며 부딪혀서`
      : hit.positions.includes('day') ? `내가 선 자리는 ${own}${pickJosa(own, '이라서', '라서')}`
        : `내 사주의 ${own}${pickJosa(own, '과', '와')} 정면으로 맞서서`;
    return `${opening} 그런데 ${place}, ${CLASH_REASON[element]}`;
  }

  const helps = mainHelps(m);
  const has = (type: 'yongshin' | 'noble'): boolean => helps.some(h => h.type === type);
  const helpText = has('yongshin')
    ? `나에게 가장 필요한 ${word}${pickJosa(word, '이', '가')} 들어오는 달이에요.${has('noble') ? ' 돕는 사람을 만나기도 쉬워요.' : ''}`
    : has('noble') ? `${opening} 나를 돕는 사람을 만나기 쉬운 때로 봐요.`
      : `${opening} 내 사주와 손발이 잘 맞는 때예요.`;
  // 행운달에도 남아 있는 마는 숨기지 않는다
  const left = m.hits.find(isHardHit);
  const leftText = !left ? ''
    : left.type === 'clash' ? ` 다만 내 사주의 ${ownWord(left)}${pickJosa(ownWord(left), '과', '와')}는 부딪히니 서두르지는 마세요.`
      : left.type === 'gwimun' ? ' 다만 생각이 많아질 수 있어요.'
        : ' 다만 서운한 일이 끼어들 수 있어요.';
  return `${helpText}${leftText}`;
}

/** 근거 칸에 적는 명리 용어 */
export function citeMonthKind(m: MonthKindResult): string {
  const hits = m.hits.map(h => `${animalWith(h.branch)} ${HIT_LABEL[h.type]}`);
  const helps = m.helps.map(h => h.type === 'yongshin' ? '용신' : h.type === 'noble' ? '천을귀인' : `${animalWith(h.branch!)} 합`);
  const { cause } = m;
  const word = cause ? ELEMENT_WORD[cause.element] : '';
  const reason = !cause ? [] : [{ need: `용신 ${word}`, help: `돕는 기운 ${word}`, full: `넘치게 하는 기운 ${word}`, drain: `힘을 쓰게 하는 기운 ${word}`, thin: '밀어 주는 기운이 적음' }[cause.type]];
  return `${BRANCH_ANIMAL[m.branch]}의 달: ${[...reason, ...helps.filter(h => !cause || h !== '용신'), ...hits].join(', ') || '합도 충도 없음'}`;
}
