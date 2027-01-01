/**
 * 두 사람의 궁합 (docs/saju-standard.md 4장)
 * - 점수와 등급을 매기지 않는다. 다섯 자리를 하나씩 보고 돕는 자리와 부딪히는 자리를 센다.
 * - 네 기둥, 용신, 글자의 관계는 모두 공용 엔진에서 가져온다. 여기에 표를 두지 않는다.
 */

import { BRANCH_INFO, STEM_INFO } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement, FourPillars, HeavenlyStem, Pillar } from '../../core/types.js';
import { CalendarEngine } from '../calendar/calendar-engine.js';
import { convertLunarToSolar } from '../phase17_25/lunar-calendar.js';
import { PillarEngine } from '../pillar/pillar-engine.js';
import { ELEMENT_PRODUCES } from '../saju-core/ten-gods.js';
import type { SajuStandard } from '../saju-core/saju-standard.js';
import { resolveYongshinFromPillars } from '../saju-core/yongshin-resolver.js';
import { ganjiLabel } from '../saju-ledger/ledger.js';
import { HARD_KINDS, PAIR_ORDER, branchRelations, stemRelations, type RelationKind } from '../saju-ledger/relations.js';
import { pickCoupleDays, type TaekilMonth, type TaekilPerson } from '../taekil/index.js';
import { BRANCH_TEXT, FRICTION_TEXT, PERSON_TEXT, STEM_TEXT, TOGETHER_TEXT, VERDICT_TEXT } from './gunghap-texts.js';

export interface PersonBirthInput {
  name: string;
  gender: 'male' | 'female';
  birthDate: string; // YYYY-MM-DD
  birthTime?: string | null; // HH:mm or null
  calendarType?: 'solar' | 'lunar';
  relation?: string; // 연인, 부부, 동업·동료, 썸·호감, 헤어진 연인
}

export interface PillarP {
  stem: HeavenlyStem;
  branch: EarthlyBranch;
  stemElement: FiveElement;
  branchElement: FiveElement;
}

export interface PersonFourPillars {
  year: PillarP;
  month: PillarP;
  day: PillarP;
  hour?: PillarP;
  elementCounts: Record<FiveElement, number>;
  dayMaster: HeavenlyStem;
  dayBranch: EarthlyBranch;
}

/** help: 돕는 자리, hard: 부딪히는 자리, mixed: 둘이 함께 있음, plain: 어느 쪽도 아님 */
export type GunghapSide = 'help' | 'hard' | 'mixed' | 'plain';

export interface GunghapSeat {
  id: 'stem' | 'seat' | 'zodiac' | 'toMe' | 'toPartner';
  title: string;
  side: GunghapSide;
  /** 찾은 관계. 예: '갑기 천간합' */
  found: string[];
  text: string;
}

export interface GunghapFriction {
  title: string;
  ask: string;
  todo: string;
  say: string;
}

export interface GunghapPerson {
  name: string;
  gender: 'male' | 'female';
  birthDate: string;
  dayPillarName: string;
  nature: string;
  /** 이 사람이 듣고 싶어 하는 말 */
  hear: string;
  yongshin: FiveElement;
  /** 이 사람에게 필요한 기운을 함께 채우는 일 */
  together: string;
}

export interface GunghapAnalysisResult {
  personA: GunghapPerson;
  personB: GunghapPerson;
  verdict: 'help' | 'plain' | 'adjust';
  verdictLabel: string;
  summary: string;
  seats: GunghapSeat[];
  /** 실제로 있는 부딪힘만. 없으면 빈 목록 */
  frictions: GunghapFriction[];
  /** 두 사람 모두에게 좋은 날. 기준 날짜 뒤로 여섯 절기달 */
  goodDays: TaekilMonth[];
}

const ELEMENT_LABEL: Record<FiveElement, string> = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
const HELP_KINDS: readonly RelationKind[] = ['천간합', '육합', '삼합(반합)'];
const ZODIAC_KINDS: readonly RelationKind[] = ['육합', '삼합(반합)', '충', '원진'];
const GOOD_DAY_MONTHS = 6;

interface Reader {
  input: PersonBirthInput;
  pillars: FourPillars;
  counts: Record<FiveElement, number>;
  yongshin: FiveElement;
  gishin: FiveElement;
  taekil: TaekilPerson;
}

const plainKind = (kind: RelationKind): string => kind.replace('(반합)', '');
const pillarsOf = (p: FourPillars): Pillar[] => [p.year, p.month, p.day, ...(p.hour ? [p.hour] : [])];
const sideOf = (help: boolean, hard: boolean): GunghapSide => (help && hard ? 'mixed' : help ? 'help' : hard ? 'hard' : 'plain');

export class GunghapEngine {
  private calendarEngine = new CalendarEngine();
  private pillarEngine = new PillarEngine();

  private pillarsFor(input: PersonBirthInput): FourPillars {
    const [y, m, d] = input.birthDate.split('-').map(Number);
    const cal = this.calendarEngine.execute({
      birth_date: input.calendarType === 'lunar' ? convertLunarToSolar(y, m, d).dateString : input.birthDate,
      birth_time: input.birthTime || null,
    });
    return this.pillarEngine.execute(cal.data).data.four_pillars;
  }

  private countElements(pillars: FourPillars): Record<FiveElement, number> {
    const counts: Record<FiveElement, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    for (const p of pillarsOf(pillars)) {
      counts[STEM_INFO[p.stem].element]++;
      counts[BRANCH_INFO[p.branch].element]++;
    }
    return counts;
  }

  /** 사주 산출. 다른 화면과 어긋나지 않도록 본 엔진(역법·기둥)을 그대로 쓴다 */
  public deriveFourPillars(input: PersonBirthInput): PersonFourPillars {
    const pillars = this.pillarsFor(input);
    const read = (p: Pillar): PillarP => ({
      stem: p.stem, branch: p.branch, stemElement: STEM_INFO[p.stem].element, branchElement: BRANCH_INFO[p.branch].element,
    });
    return {
      year: read(pillars.year),
      month: read(pillars.month),
      day: read(pillars.day),
      hour: pillars.hour ? read(pillars.hour) : undefined,
      elementCounts: this.countElements(pillars),
      dayMaster: pillars.day.stem,
      dayBranch: pillars.day.branch,
    };
  }

  private read(input: PersonBirthInput, standard?: SajuStandard): Reader {
    const pillars = this.pillarsFor(input);
    const { yongshin, heeshin, gishin } = resolveYongshinFromPillars(pillars, standard);
    return {
      input,
      pillars,
      counts: this.countElements(pillars),
      yongshin,
      gishin,
      taekil: {
        gender: input.gender,
        dayStem: pillars.day.stem,
        dayBranch: pillars.day.branch,
        otherBranches: [pillars.year, pillars.month, ...(pillars.hour ? [pillars.hour] : [])].map(p => p.branch),
        yongshin,
        heeshin,
      },
    };
  }

  private readStem(a: Reader, b: Reader): GunghapSeat {
    const [sa, sb] = [a.pillars.day.stem, b.pillars.day.stem];
    const kinds = stemRelations(sa, sb);
    const base = { id: 'stem' as const, title: '마음이 만나는 자리 (태어난 날 윗글자)' };
    if (kinds.includes('천간합')) return { ...base, side: 'help', found: [`${sa}${sb} 천간합`], text: STEM_TEXT.union };
    if (kinds.includes('천간충')) return { ...base, side: 'hard', found: [`${sa}${sb} 천간충`], text: STEM_TEXT.clash };
    const [ea, eb] = [STEM_INFO[sa].element, STEM_INFO[sb].element];
    if (ea === eb) return { ...base, side: 'plain', found: [`같은 ${ELEMENT_LABEL[ea]}`], text: STEM_TEXT.same };
    const giver = ELEMENT_PRODUCES[ea] === eb ? a : ELEMENT_PRODUCES[eb] === ea ? b : null;
    if (giver) {
      const [from, to] = giver === a ? [a, b] : [b, a];
      const [ef, et] = [STEM_INFO[from.pillars.day.stem].element, STEM_INFO[to.pillars.day.stem].element];
      return { ...base, side: 'help', found: [`${ELEMENT_LABEL[ef]} → ${ELEMENT_LABEL[et]} 상생`], text: `${from.input.name}님의 기운이 ${to.input.name}님을 길러 주는 모양입니다. 주는 쪽이 지치지 않도록, 받는 쪽이 고마움을 말로 표현하면 오래갑니다.` };
    }
    return { ...base, side: 'plain', found: [`${ELEMENT_LABEL[ea]}·${ELEMENT_LABEL[eb]} 상극`], text: STEM_TEXT.control };
  }

  private readBranch(id: 'seat' | 'zodiac', title: string, a: EarthlyBranch, b: EarthlyBranch): { seat: GunghapSeat; hard: RelationKind[] } {
    const all = branchRelations(a, b);
    const kinds = id === 'zodiac' ? all.filter(k => ZODIAC_KINDS.includes(k)) : all;
    const hard = kinds.filter(k => HARD_KINDS.includes(k));
    const text = kinds.map(k => BRANCH_TEXT[k]).filter(Boolean).join(' ')
      || (a === b ? '두 사람의 글자가 같습니다. 닮은 데가 많아 편하고, 약한 곳도 닮아 있습니다.' : '서로 끌거나 부딪히는 관계가 없습니다. 조용하고 담담한 자리입니다.');
    return {
      hard,
      seat: { id, title, side: sideOf(kinds.some(k => HELP_KINDS.includes(k)), hard.length > 0), found: kinds.map(k => `${PAIR_ORDER[k]?.find(p => p === a + b || p === b + a) ?? a + b} ${plainKind(k)}`), text },
    };
  }

  /** giver의 사주가 receiver에게 필요한 기운을 얼마나 지녔는가 */
  private readNeed(id: 'toMe' | 'toPartner', giver: Reader, receiver: Reader): GunghapSeat {
    const need = ELEMENT_LABEL[receiver.yongshin];
    const have = giver.counts[receiver.yongshin];
    const over = giver.counts[receiver.gishin];
    const [g, r] = [`${giver.input.name}님`, `${receiver.input.name}님`];
    const base = { id, title: `${g}이 ${r}에게 주는 기운` };
    if (have >= 2) return { ...base, side: 'help', found: [`${need} ${have}개`], text: `${r}에게 가장 필요한 ${need}의 기운을 ${g}이 넉넉히 지녔습니다. 함께 있으면 기운을 얻는다고 봅니다.` };
    if (have === 0 && over >= 3) return { ...base, side: 'hard', found: [`${need} 없음`, `${ELEMENT_LABEL[receiver.gishin]} ${over}개`], text: `${r}에게 필요한 ${need}의 기운이 ${g}에게는 보이지 않고, 이미 넘치는 기운이 더해집니다. 필요한 기운은 함께하는 일로 채우면 됩니다.` };
    return { ...base, side: 'plain', found: [have ? `${need} ${have}개` : `${need} 없음`], text: have ? `${r}에게 필요한 ${need}의 기운을 ${g}이 하나 지녔습니다. 힘들 때 작은 도움이 됩니다.` : `${r}에게 필요한 ${need}의 기운이 ${g}에게는 보이지 않습니다. 필요한 기운은 함께하는 일로 채우면 됩니다.` };
  }

  private describe(r: Reader): GunghapPerson {
    const { stem, branch } = r.pillars.day;
    return {
      name: r.input.name,
      gender: r.input.gender,
      birthDate: r.input.birthDate,
      dayPillarName: `${ganjiLabel(stem, branch)}일주`,
      nature: PERSON_TEXT[stem].nature,
      hear: PERSON_TEXT[stem].hear,
      yongshin: r.yongshin,
      together: TOGETHER_TEXT[r.yongshin],
    };
  }

  private goodDays(a: Reader, b: Reader, today: string): TaekilMonth[] {
    const year = Number(today.slice(0, 4));
    return [year - 1, year, year + 1]
      .flatMap(y => pickCoupleDays(y, a.taekil, b.taekil))
      .map(m => ({ ...m, days: m.days.filter(d => d.date >= today) }))
      .filter(m => m.days.length > 0)
      .slice(0, GOOD_DAY_MONTHS);
  }

  /** 두 사람의 궁합. today는 좋은 날을 고르기 시작하는 날(YYYY-MM-DD) */
  public calculate(personA: PersonBirthInput, personB: PersonBirthInput, today: string = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10), standard?: SajuStandard): GunghapAnalysisResult {
    const a = this.read(personA, standard);
    const b = this.read(personB, standard);
    const stem = this.readStem(a, b);
    const day = this.readBranch('seat', '함께 사는 자리 (태어난 날 아랫글자)', a.pillars.day.branch, b.pillars.day.branch);
    const zodiac = this.readBranch('zodiac', '두 사람의 띠', a.pillars.year.branch, b.pillars.year.branch);
    const seats = [stem, day.seat, zodiac.seat, this.readNeed('toMe', b, a), this.readNeed('toPartner', a, b)];

    const balance = seats.filter(s => s.side === 'help').length - seats.filter(s => s.side === 'hard').length;
    const verdict = balance >= 2 ? 'help' : balance < 0 ? 'adjust' : 'plain';
    const hardKinds = new Set<RelationKind>([...(stem.side === 'hard' ? ['천간충' as const] : []), ...day.hard, ...zodiac.hard]);

    return {
      personA: this.describe(a),
      personB: this.describe(b),
      verdict,
      verdictLabel: VERDICT_TEXT[verdict].label,
      summary: VERDICT_TEXT[verdict].summary,
      seats,
      frictions: [...hardKinds].flatMap(k => FRICTION_TEXT[k] ?? []),
      goodDays: this.goodDays(a, b, today),
    };
  }
}

export const gunghapEngine = new GunghapEngine();
