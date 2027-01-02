/**
 * 감정서 17장: 열 해마다의 풀이 (docs/saju-standard.md "감정서의 대운")
 * 열 해마다 네 가지를 차례로 말한다. 지나온 때와 앞으로 올 때를 같은 깊이로 푼다.
 *   1. 하늘과 땅의 십성  2. 판정의 까닭(어느 기운이 반갑고 무거운가)과 막는 힘·푸는 힘
 *   3. 타고난 글자와의 만남(충이 있으면 충부터, 어느 자리인지까지)  4. 천을귀인·역마 같은 이름 하나
 * 한 사람 안에서 같은 문장을 두 번 쓰지 않는다. 이미 한 말은 다음 벌을 쓰고, 벌이 다하면 말하지 않는다.
 */

import { BRANCH_INFO, STEM_INFO } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement, HeavenlyStem } from '../../core/types.js';
import type { LuckReading } from '../saju-core/luck-rule.js';
import { readCoreTurn, type CoreReading, type PowerType } from '../year-signs/index.js';
import * as D from './decade-texts.js';
import { GROUP_OF, type Group } from './texts.js';

export interface DecadeInput {
  stem: HeavenlyStem;
  branch: EarthlyBranch;
  startAge: number;
  past: boolean;
  skyGod: string;
  groundGod: string;
  luck: LuckReading;
  /** 타고난 글자와의 관계. letter 는 한자를 붙인 타고난 글자 */
  meets: Array<{ kind: string; position: 'year' | 'month' | 'day' | 'hour'; letter: string }>;
  /** 이때 이루어지는 세 글자 모임 */
  triples: Array<{ name: string; kind: string; element: FiveElement; group: Group; full: boolean; letter: string }>;
  stars: string[];
}

export interface DecadeWriterInput {
  name: string;
  core: CoreReading | null;
  /** 기운의 이름. 예: 불(火) */
  element: (el: FiveElement) => string;
  josa: (word: string, pair: '은는' | '이가' | '을를' | '과와') => string;
}

const SEAT_NAME = { year: '태어난 해', month: '태어난 달', day: '태어난 날', hour: '태어난 시간' } as const;
const ORDER = ['충', '원진', '천간충', '형', '귀문', '육합', '천간합', '삼합(반합)', '해', '파', '방합(반합)'];
const GROUP_OF_POWER: Record<PowerType, Group> = { endure: '비겁', nurture: '식상', build: '재성', guard: '관성', learn: '인성' };
const CHILD_TO = 12;
const OLD_FROM = 66;

/** 열 해를 차례대로 넘기면 글을 돌려준다. 한 말을 기억하므로 한 사람에 하나를 만든다 */
export function createDecadeWriter({ name, core, element, josa }: DecadeWriterInput): (d: DecadeInput) => string[] {
  const told = new Map<string, number>();
  /** 아직 하지 않은 말을 고른다. 다 했으면 빈 글이다 */
  const take = (key: string, sets: D.Tense[], past: boolean): string => {
    const n = told.get(key) ?? 0;
    told.set(key, n + 1);
    return sets[n]?.[past ? 0 : 1] ?? '';
  };
  const fill = (text: string, e?: FiveElement, f?: FiveElement): string => {
    const put = (out: string, mark: string, el?: FiveElement): string => el === undefined ? out : out
      .replaceAll(`{${mark}이}`, josa(element(el), '이가')).replaceAll(`{${mark}은}`, josa(element(el), '은는')).replaceAll(`{${mark}을}`, josa(element(el), '을를'));
    return put(put(text, 'E', e), 'F', f).replaceAll('{N}', `${name}님`);
  };
  const has = (key: string, sets: unknown[]): boolean => (told.get(key) ?? 0) < sets.length;

  return d => {
    const { past, skyGod, groundGod } = d;
    const child = d.startAge < CHILD_TO, old = !past && d.startAge >= OLD_FROM;
    const tense = past ? 0 : 1;

    // 1. 하늘과 땅
    const gods = child
      ? [...new Set([skyGod, groundGod])].map(god => take(`child/${god}`, [D.CHILD[god]!], past))
      : old
        ? [D.OLD_SKY[skyGod]!, take(`old/${groundGod}`, [[D.OLD_GROUND[groundGod]!, D.OLD_GROUND[groundGod]!]], past)]
        : [take(`sky/${skyGod}`, [D.SKY[skyGod]!], past), take(`ground/${groundGod}`, D.GROUND[groundGod]!, past)];

    // 2. 판정의 까닭
    const skyEl = STEM_INFO[d.stem].element as FiveElement, groundEl = BRANCH_INFO[d.branch].element as FiveElement;
    const worth = (from: 'stem' | 'branch'): number => d.luck.factors.find(f => 'from' in f && f.from === from)?.points ?? 0;
    const sides = [{ el: skyEl, god: skyGod, points: worth('stem') }, { el: groundEl, god: groundGod, points: worth('branch') }];
    let why = '', whyGroup = '';
    if (child) {
      const lead = [...sides].sort((a, b) => d.luck.outlook === 'good' ? b.points - a.points : a.points - b.points)[0]!;
      why = fill(take(`child/${d.luck.outlook}`, D.CHILD_WHY[d.luck.outlook], past), lead.el);
    } else if (d.luck.outlook === 'steady') {
      const [sky, ground] = [sides[0]!.points, sides[1]!.points];
      const kind = sky > 0 && ground < 0 ? 'sky' : sky < 0 && ground > 0 ? 'ground' : 'even';
      why = fill(take(`steady/${kind}`, D.STEADY[kind], past), kind === 'sky' ? skyEl : groundEl, kind === 'sky' ? groundEl : skyEl);
    } else {
      const good = d.luck.outlook === 'good';
      const table = good ? D.GOOD : D.CAUTION;
      const lead = sides.filter(s => (good ? s.points > 0 : s.points < 0))
        .sort((a, b) => Math.abs(b.points) - Math.abs(a.points))
        .map(s => ({ ...s, group: GROUP_OF[s.god]! }))
        .find(s => has(`${d.luck.outlook}/${s.group}`, table[s.group]));
      if (lead) why = fill(take(`${d.luck.outlook}/${lead.group}`, table[lead.group], past), lead.el);
      if (lead && good) whyGroup = lead.group;
    }
    const turn = core ? readCoreTurn(core, d.stem, d.branch) : 'plain';
    const coreText = !core || turn === 'plain' || child ? '' : turn === 'key'
      ? take(`key/${tense}`, [D.KEY_COMES[core.key]], past) : take(`over/${tense}`, [D.OVER_COMES[core.over]], past);

    // 푸는 힘이 곧 반가운 기운이면 같은 말이 되므로 한쪽만 말한다
    if (coreText && turn === 'key' && GROUP_OF_POWER[core!.key] === whyGroup) why = '';

    // 3. 타고난 글자와의 만남
    const meets: string[] = [];
    for (const t of d.triples) {
      const text = take(`triple/${t.element}`, [D.TRIPLE[t.full ? 'full' : 'fresh'][t.group]], past);
      meets.push(`타고난 두 글자에 ${josa(t.letter, '이가')} 더해져 <strong>${t.name} ${t.kind}</strong>이 이루어${past ? '진 때입니다' : '집니다'}.${text ? ` ${fill(text, t.element)}` : ''}`);
    }
    const rows = d.meets.filter(m => !d.triples.some(t => m.kind.startsWith(t.kind)))
      // 손을 잡은 두 글자가 함께 어긋난다고 말하지 않는다
      .filter(m => !((m.kind === '형' || m.kind === '파') && d.meets.some(o => o.kind === '육합' && o.position === m.position)))
      .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
    const seats = new Set<string>(), kinds = new Set<string>();
    for (const m of rows) {
      if (meets.length >= 2) break;
      if (seats.has(m.position) || kinds.has(m.kind)) continue;
      const own = child ? D.MEET_CHILD : d.startAge >= OLD_FROM && m.position === 'month' ? D.MEET_OLD_MONTH : null;
      const key = `meet/${m.kind}/${own ? (child ? 'child' : 'old') : m.position}`;
      if (!has(key, [0])) continue;
      told.set(key, 1);
      seats.add(m.position); kinds.add(m.kind);
      const [event, advice] = own ? own[m.kind]! : D.MEET[m.kind]![m.position];
      const good = D.KIND_JOIN.includes(m.kind);
      const label = m.kind.replace('(반합)', '');
      meets.push(`${SEAT_NAME[m.position]}의 ${josa(m.letter, '과와')} <strong>${label}</strong>${josa(label, '을를').slice(label.length)} 이루어, ${event}기 ${good ? (past ? '좋았던 때입니다.' : '좋습니다.') : (past ? '쉬웠던 때입니다.' : '쉽습니다.')}${past ? '' : ` ${advice}`}`);
    }

    // 4. 이름 하나
    const star = D.STAR.find(([n, texts]) => d.stars.includes(n) && has(`star/${n}`, texts));
    const starText = star ? take(`star/${star[0]}`, star[1], past) : '';

    return [gods, [why, fill(coreText)], [...meets, starText]].map(list => list.filter(Boolean).join(' ')).filter(Boolean);
  };
}
