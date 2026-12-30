/**
 * 사주 원장: 사주에 보이는 것을 있는 것도 없는 것도 빠짐없이 적는다
 * - 타고난 글자(총운), 열 해의 글자(대운), 한 해의 글자(세운)를 같은 규칙으로 읽는다
 * - 여기서는 지어내지 않는다. 계산한 값과 그 뜻 한 줄만 둔다
 */

import { BRANCH_INFO, STEM_INFO } from '../../core/constants.js';
import type { EarthlyBranch, FiveElement, FourPillars, HeavenlyStem } from '../../core/types.js';
import { calculateGongmang, getTwelveStage } from '../life-analysis/life-analysis-warehouse.js';
import { ELEMENT_CONTROLS, ELEMENT_PRODUCES } from '../saju-core/ten-gods.js';
import { SINSAL_DEFINITIONS } from '../sinsal/sinsal-db.js';
import { readNatalSals } from '../year-signs/index.js';
import { RELATION_MEANING, branchRelations, stemRelations, type RelationKind } from './relations.js';

export interface LedgerRow {
  name: string;
  value: string;
  /** 있는 것만 뜻을 붙인다 */
  note: string;
  present: boolean;
}

export interface LedgerSection {
  title: string;
  rows: LedgerRow[];
}

type Position = 'year' | 'month' | 'day' | 'hour';
const POSITIONS: Position[] = ['year', 'month', 'day', 'hour'];
export const POSITION_NAME: Record<Position, string> = { year: '태어난 해', month: '태어난 달', day: '태어난 날', hour: '태어난 시간' };
const POSITION_SEAT: Record<Position, string> = {
  year: '집안과 뿌리, 어린 시절의 자리', month: '부모 형제와 일터의 자리', day: '나와 짝의 자리', hour: '자식과 뒷날, 속마음의 자리',
};
const STEM_HANJA: Record<HeavenlyStem, string> = { 갑: '甲', 을: '乙', 병: '丙', 정: '丁', 무: '戊', 기: '己', 경: '庚', 신: '辛', 임: '壬', 계: '癸' };
const BRANCH_HANJA: Record<EarthlyBranch, string> = { 자: '子', 축: '丑', 인: '寅', 묘: '卯', 진: '辰', 사: '巳', 오: '午', 미: '未', 신: '申', 유: '酉', 술: '戌', 해: '亥' };
const ELEMENTS: FiveElement[] = ['목', '화', '토', '금', '수'];
const ELEMENT_NAME: Record<FiveElement, string> = { 목: '나무(木)', 화: '불(火)', 토: '흙(土)', 금: '쇠(金)', 수: '물(水)' };
const ELEMENT_ROLE: Record<FiveElement, string> = {
  목: '뻗어 나가고 새로 시작하는 기운', 화: '드러내고 알리는 기운', 토: '품고 가운데를 잡는 기운', 금: '맺고 끊는 기운', 수: '생각하고 저장하는 기운',
};

export type TenGod = '비견' | '겁재' | '식신' | '상관' | '편재' | '정재' | '편관' | '정관' | '편인' | '정인';
export const TEN_GODS: TenGod[] = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
export const TEN_GOD_MEANING: Record<TenGod, string> = {
  비견: '내 힘으로 서려는 마음, 동료와 형제',
  겁재: '지지 않으려는 마음, 경쟁자이자 같은 편',
  식신: '차분히 만들어 내는 재주, 먹고사는 솜씨',
  상관: '틀을 넘는 표현력, 말과 아이디어',
  편재: '크게 움직이는 돈, 사업 감각, 넓은 발',
  정재: '차곡차곡 모으는 돈, 성실함',
  편관: '압박을 뚫는 담력, 책임이 무거운 일',
  정관: '규칙과 명예, 믿고 맡기는 자리',
  편인: '남다르게 파고드는 배움, 직감',
  정인: '정식으로 익히는 배움, 도와주는 어른과 문서',
};
const STAGE_MEANING: Record<string, string> = {
  장생: '새로 태어나 도움을 받는 힘', 목욕: '꾸미고 시험해 보는 힘', 관대: '어른 옷을 입고 나서는 힘', 건록: '제 힘으로 벌어 서는 힘', 제왕: '가장 왕성한 힘', 쇠: '원숙하게 지키는 힘',
  병: '남을 헤아리는 마음의 힘', 사: '깊이 생각하는 힘', 묘: '모아 간직하는 힘', 절: '끊고 새로 시작하는 힘', 태: '새것을 품는 힘', 양: '보살핌 속에서 기르는 힘',
};

export function tenGodOf(me: HeavenlyStem, element: FiveElement, yinYang: string): TenGod {
  const self = STEM_INFO[me];
  const same = self.yinYang === yinYang;
  if (self.element === element) return same ? '비견' : '겁재';
  if (ELEMENT_PRODUCES[self.element] === element) return same ? '식신' : '상관';
  if (ELEMENT_CONTROLS[self.element] === element) return same ? '편재' : '정재';
  if (ELEMENT_CONTROLS[element] === self.element) return same ? '편관' : '정관';
  return same ? '편인' : '정인';
}
export const stemGod = (me: HeavenlyStem, stem: HeavenlyStem): TenGod => tenGodOf(me, STEM_INFO[stem].element, STEM_INFO[stem].yinYang);
/** 지지는 속에 든 으뜸 글자로 본다 (체와 용이 다른 글자를 바로잡는다) */
const BRANCH_MAIN: Record<EarthlyBranch, HeavenlyStem> = { 자: '계', 축: '기', 인: '갑', 묘: '을', 진: '무', 사: '병', 오: '정', 미: '기', 신: '경', 유: '신', 술: '무', 해: '임' };
export const branchGod = (me: HeavenlyStem, branch: EarthlyBranch): TenGod => stemGod(me, BRANCH_MAIN[branch]);

export const ganjiLabel = (stem: HeavenlyStem, branch: EarthlyBranch): string => `${stem}${branch}(${STEM_HANJA[stem]}${BRANCH_HANJA[branch]})`;

const row = (name: string, value: string, note = '', present = true): LedgerRow => ({ name, value, note: present ? note : '', present });

interface Seat { position: Position; stem: HeavenlyStem; branch: EarthlyBranch }
const seatsOf = (pillars: FourPillars): Seat[] => POSITIONS.flatMap(position => {
  const p = pillars[position];
  return p ? [{ position, stem: p.stem, branch: p.branch }] : [];
});

/** 살과 귀인. 앞의 것이 손님이 많이 묻는 것이다 */
const SAL_IDS = [
  'cheoneul_guiin', 'cheondeok_guiin', 'woldeok_guiin', 'munchang_guiin',
  'dohwa_major', 'yeok_ma', 'hwa_gae', 'hong_yeom', 'baek_ho', 'goe_gang', 'yang_in', 'gwi_mun', 'won_jin', 'hyeon_chim',
  'geob_sal', 'jae_sal', 'cheon_sal', 'ji_sal', 'nyeon_sal', 'wol_sal', 'mang_sin', 'jang_seong', 'ban_an', 'yuk_hae',
];
const salName = (id: string): string => SINSAL_DEFINITIONS[id]?.name ?? id;
const SAL_NOTE: Record<string, string> = {
  cheoneul_guiin: '막힐 때 길을 열어 주는 사람이 나타나는 별', cheondeok_guiin: '큰 탈이 작은 탈로 줄어드는 하늘의 덕', woldeok_guiin: '사람의 도움과 덕이 따르는 달의 덕',
  munchang_guiin: '글과 배움에 밝은 별', dohwa_major: '사람을 끄는 매력', yeok_ma: '움직여야 풀리는 기운, 이사와 출장과 먼 곳', hwa_gae: '혼자 깊이 파고드는 예술과 공부의 기운',
  hong_yeom: '은근히 사람을 끄는 다정함', baek_ho: '한번 붙으면 끝을 보는 센 기운', goe_gang: '우두머리의 강단', yang_in: '칼처럼 매서운 결단', gwi_mun: '예민한 직감과 떨어지지 않는 생각',
  won_jin: '가까운 사이가 괜히 거슬리는 기운', hyeon_chim: '바늘처럼 정밀한 눈과 손', geob_sal: '갑자기 빼앗기지 않게 살필 기운, 결단력', jae_sal: '갇히고 다투는 일을 살피는 기운, 꾀',
  cheon_sal: '내 힘 밖의 일 앞에서 낮추는 기운', ji_sal: '제 발로 터를 옮겨 여는 기운', nyeon_sal: '눈에 띄고 사랑받는 기운', wol_sal: '메마른 때를 지나 채우는 기운',
  mang_sin: '속이 드러나는 일을 살피는 기운, 승부', jang_seong: '무리의 중심에 서는 기운', ban_an: '안장에 오르듯 자리를 얻는 기운', yuk_hae: '자잘하게 발목 잡는 일을 살피는 기운',
};

const relationKinds: RelationKind[] = ['천간합', '천간충', '육합', '삼합(반합)', '방합(반합)', '충', '형', '파', '해', '원진', '귀문'];

/** 타고난 글자끼리의 관계 */
export function natalRelations(pillars: FourPillars): Array<{ kind: RelationKind; letters: string; positions: [Position, Position] }> {
  const seats = seatsOf(pillars);
  return seats.flatMap((a, i) => seats.slice(i + 1).flatMap(b => [
    ...stemRelations(a.stem, b.stem).map(kind => ({ kind, letters: `${a.stem}·${b.stem}`, positions: [a.position, b.position] as [Position, Position] })),
    ...branchRelations(a.branch, b.branch).map(kind => ({ kind, letters: `${a.branch}·${b.branch}`, positions: [a.position, b.position] as [Position, Position] })),
  ]));
}

/** 들어온 한 기둥(대운이나 해)이 타고난 글자와 맺는 관계 */
export function incomingRelations(pillars: FourPillars, stem: HeavenlyStem, branch: EarthlyBranch): Array<{ kind: RelationKind; letters: string; position: Position }> {
  return seatsOf(pillars).flatMap(seat => [
    ...stemRelations(stem, seat.stem).map(kind => ({ kind, letters: `${stem}·${seat.stem}`, position: seat.position })),
    ...branchRelations(branch, seat.branch).map(kind => ({ kind, letters: `${branch}·${seat.branch}`, position: seat.position })),
  ]);
}

export function buildNatalLedger(input: FourPillars, strengthText: string): LedgerSection[] {
  const pillars = { ...input, hour: input.hour ?? null } as FourPillars;
  const seats = seatsOf(pillars);
  const me = pillars.day.stem;
  const [voidA, voidB] = calculateGongmang(me, pillars.day.branch);

  const letters = seats.map(s => row(
    `${POSITION_NAME[s.position]} ${ganjiLabel(s.stem, s.branch)}`,
    `${s.position === 'day' ? '나' : stemGod(me, s.stem)} · ${branchGod(me, s.branch)} · ${getTwelveStage(me, s.branch)}`,
    `${POSITION_SEAT[s.position]}. ${STAGE_MEANING[getTwelveStage(me, s.branch)] ?? ''}`,
  ));
  if (!pillars.hour) letters.push(row('태어난 시간', '모름', '', false));

  const elements = [...seats.map(s => STEM_INFO[s.stem].element), ...seats.map(s => BRANCH_INFO[s.branch].element)];
  const elementRows = ELEMENTS.map(el => {
    const count = elements.filter(e => e === el).length;
    return row(ELEMENT_NAME[el], count === 0 ? '없음' : `${count}개${count >= 3 ? ' · 넉넉함' : ''}`, ELEMENT_ROLE[el], count > 0);
  });

  const gods = [...seats.filter(s => s.position !== 'day').map(s => stemGod(me, s.stem)), ...seats.map(s => branchGod(me, s.branch))];
  const godRows = TEN_GODS.map(god => {
    const count = gods.filter(g => g === god).length;
    return row(god, count === 0 ? '없음' : `${count}개`, TEN_GOD_MEANING[god], count > 0);
  });

  const found = natalRelations(pillars);
  const relationRows = relationKinds.flatMap(kind => {
    const hits = found.filter(f => f.kind === kind);
    return hits.length
      ? hits.map(h => row(kind, `${h.letters} (${h.positions.map(p => POSITION_NAME[p]).join(' · ')})`, RELATION_MEANING[kind]))
      : [row(kind, '없음', '', false)];
  });

  const sals = readNatalSals(pillars);
  const salRows = SAL_IDS.filter(id => SINSAL_DEFINITIONS[id]).map(id => {
    const at = sals.get(id);
    return row(salName(id), at ? at.map(p => POSITION_NAME[p as Position] ?? p).join(' · ') : '없음', SAL_NOTE[id] ?? '', !!at);
  });

  return [
    { title: '타고난 글자 (십성 · 십이운성)', rows: letters },
    { title: '오행', rows: elementRows },
    { title: '십성', rows: godRows },
    {
      title: '힘의 세기와 빈자리',
      rows: [
        row('신강·신약', strengthText, '나를 돕는 글자와 쓰는 글자의 균형으로 봅니다'),
        row('공망', `${voidA}·${voidB}`, `비워 두고 태어난 두 글자입니다. ${seats.some(s => s.branch === voidA || s.branch === voidB) ? '타고난 글자 가운데 이 빈자리에 든 것이 있습니다.' : '타고난 글자 가운데 빈자리에 든 것은 없습니다.'}`),
      ],
    },
    { title: '글자끼리의 관계 (합·충·형·파·해·원진·귀문)', rows: relationRows },
    { title: '살과 귀인', rows: salRows },
  ];
}

/** 태어난 날의 윗글자마다 천을귀인이 되는 아랫글자 */
export const NOBLE_BRANCHES: Record<HeavenlyStem, EarthlyBranch[]> = {
  갑: ['축', '미'], 을: ['자', '신'], 병: ['해', '유'], 정: ['해', '유'], 무: ['축', '미'], 기: ['자', '신'], 경: ['축', '미'], 신: ['인', '오'], 임: ['사', '묘'], 계: ['사', '묘'],
};

/** 태어난 해의 띠를 기준으로, 같은 무리마다 삼재 세 해와 도화·역마·화개의 글자 */
const GROUPS: Array<{ members: string; samjae: string; dohwa: EarthlyBranch; yeokma: EarthlyBranch; hwagae: EarthlyBranch }> = [
  { members: '신자진', samjae: '인묘진', dohwa: '유', yeokma: '인', hwagae: '진' },
  { members: '인오술', samjae: '신유술', dohwa: '묘', yeokma: '신', hwagae: '술' },
  { members: '사유축', samjae: '해자축', dohwa: '오', yeokma: '해', hwagae: '축' },
  { members: '해묘미', samjae: '사오미', dohwa: '자', yeokma: '사', hwagae: '미' },
];
const SAMJAE_NAMES = ['들삼재(들어오는 해)', '눌삼재(머무는 해)', '날삼재(나가는 해)'];

/** 열 해나 한 해의 기둥을 읽는 줄 */
export function buildIncomingLedger(input: FourPillars, stem: HeavenlyStem, branch: EarthlyBranch, isYear = false): LedgerRow[] {
  const pillars = { ...input, hour: input.hour ?? null } as FourPillars;
  const me = pillars.day.stem;
  const [voidA, voidB] = calculateGongmang(me, pillars.day.branch);
  const stage = getTwelveStage(me, branch);
  const hits = incomingRelations(pillars, stem, branch);
  const group = GROUPS.find(g => g.members.includes(pillars.year.branch))!;
  const phase = group.samjae.indexOf(branch);
  const noble = NOBLE_BRANCHES[me].includes(branch);
  const named = (name: string, here: boolean, note: string): LedgerRow => row(name, here ? '들어옴' : '없음', note, here);
  return [
    row('들어오는 글자', ganjiLabel(stem, branch), ''),
    row('윗글자의 십성', stemGod(me, stem), TEN_GOD_MEANING[stemGod(me, stem)]),
    row('아랫글자의 십성', branchGod(me, branch), TEN_GOD_MEANING[branchGod(me, branch)]),
    row('십이운성', stage, STAGE_MEANING[stage] ?? ''),
    row('공망', branch === voidA || branch === voidB ? '빈자리의 글자' : '아님', '힘이 덜 실리니 결과보다 준비에 씁니다', branch === voidA || branch === voidB),
    // 삼재는 해에만 따진다
    ...(isYear ? [row('삼재', phase < 0 ? '아님' : SAMJAE_NAMES[phase]!, '옛사람들이 벌이는 일을 조심하라고 한 세 해', phase >= 0)] : []),
    named('천을귀인', noble, SAL_NOTE.cheoneul_guiin!),
    named('도화', branch === group.dohwa, SAL_NOTE.dohwa_major!),
    named('역마', branch === group.yeokma, SAL_NOTE.yeok_ma!),
    named('화개', branch === group.hwagae, SAL_NOTE.hwa_gae!),
    ...(hits.length
      ? hits.map(h => row(h.kind, `${h.letters} (${POSITION_NAME[h.position]})`, RELATION_MEANING[h.kind]))
      : [row('타고난 글자와의 관계', '없음', '', false)]),
  ];
}
