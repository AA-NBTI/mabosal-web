/**
 * 모든 편을 여는 물음: 태어난 날의 윗글자(나)와 태어난 철이 만나 생기는 타고난 모순
 * - question으로 열고, setting으로 처지를 말하고, answer로 맺는다 (무료·총운·신년운이 같은 것을 쓴다)
 * - {ME}는 나를 가리키는 말(큰 나무, 덩굴 …), {GA}는 그 뒤의 이/가, {NEUN}은 은/는
 */

import { STEM_INFO } from '../../../core/constants.js';
import type { EarthlyBranch, HeavenlyStem, FiveElement } from '../../../core/types.js';
import { pickJosa } from '../text/josa.js';
import { STEM_TEXT } from '../year-story/texts-2027.js';

export type Season = '봄' | '여름' | '가을' | '겨울';
export const SEASON_OF: Record<EarthlyBranch, Season> = {
  인: '봄', 묘: '봄', 진: '봄', 사: '여름', 오: '여름', 미: '여름', 신: '가을', 유: '가을', 술: '가을', 해: '겨울', 자: '겨울', 축: '겨울',
};

export interface Opening {
  question: string;
  setting: string;
  answer: string;
}

const OPENINGS: Record<FiveElement, Record<Season, Opening>> = {
  목: {
    겨울: { question: '겨울에 {ME}{GA} 잘 자랄 수 있을까요?', setting: '겨울은 생명이 나는 철이 아닙니다. 땅은 얼고 볕은 짧습니다. 그런 때에, 봄을 기다리지도 못하고 {ME} 하나가 태어났습니다.', answer: '자랄 수 있습니다. 겨울에 난 나무는 위보다 아래를 먼저 키웁니다. 남들이 꽃을 피울 때 뿌리를 내린 사람입니다. 그래서 늦게 보이고, 그래서 쉽게 뽑히지 않습니다.' },
    봄: { question: '모두가 자라는 봄에 난 {ME}{NEUN}, 제 자리를 찾을 수 있을까요?', setting: '봄은 온 들판이 한꺼번에 일어서는 철입니다. 볕을 두고 다투어야 하는 그 한가운데에서 {ME} 하나가 태어났습니다.', answer: '찾을 수 있습니다. 가장 힘센 철의 기운을 타고났으니 밀려날 사람이 아닙니다. 남과 견주던 힘을 한쪽으로 모으면, 그 자리가 곧 내 자리가 됩니다.' },
    여름: { question: '뜨거운 여름에 난 {ME}{NEUN} 마르지 않고 버틸 수 있을까요?', setting: '여름의 볕은 잎을 무성하게 하지만 뿌리의 물을 말립니다. 쉬지 않고 내놓아야 하는 그런 때에 {ME} 하나가 태어났습니다.', answer: '버틸 수 있습니다. 여름 나무는 혼자만 사는 나무가 아닙니다. 그늘을 만들어 남을 쉬게 합니다. 채우는 일을 스스로 챙기면 그 그늘은 해마다 넓어집니다.' },
    가을: { question: '모두가 잎을 떨구는 가을에 난 {ME}{NEUN} 무엇을 남길 수 있을까요?', setting: '가을은 베고 거두는 철입니다. 쇠의 기운이 가장 날카로운 때에 {ME} 하나가 태어났습니다.', answer: '열매를 남깁니다. 가을 나무는 다듬어지며 값이 생깁니다. 깎이는 것 같던 일들이 {ME}{GUL} 쓸모 있는 재목으로 만들었습니다.' },
  },
  화: {
    겨울: { question: '찬 겨울에 난 {ME}{NEUN} 꺼지지 않을 수 있을까요?', setting: '겨울은 물이 왕성한 철입니다. 불에게는 가장 힘든 때에 {ME} 하나가 켜졌습니다.', answer: '꺼지지 않습니다. 추울 때 켜진 불이라 사람들이 먼저 알아보고 모여듭니다. 둘레가 어두울수록 값이 커지는 사람입니다.' },
    봄: { question: '봄날에 난 {ME}{NEUN} 어디까지 밝아질 수 있을까요?', setting: '봄은 땔감이 되는 나무가 한창 자라는 철입니다. 밀어 주는 기운 속에서 {ME} 하나가 켜졌습니다.', answer: '오래, 멀리 밝아집니다. 받은 것이 많은 불입니다. 그 빛을 어디에 둘지만 정하면 됩니다.' },
    여름: { question: '한여름에 난 {ME}{NEUN} 저를 태우지 않고 오래 갈 수 있을까요?', setting: '여름은 온통 불인 철입니다. 뜨거운 때에 뜨거운 {ME} 하나가 태어났습니다.', answer: '오래 갈 수 있습니다. 힘이 모자란 사람이 아니라 넘치는 사람입니다. 쉬는 때를 정해 두면 그 열은 남을 살리는 온기가 됩니다.' },
    가을: { question: '해가 짧아지는 가을에 난 {ME}{NEUN} 제빛을 낼 수 있을까요?', setting: '가을은 볕이 기울고 쇠의 기운이 앞서는 철입니다. 그때 {ME} 하나가 켜졌습니다.', answer: '낼 수 있습니다. 저녁에 켠 불이 가장 또렷합니다. 거둘 것을 비추어 골라내는 눈을 가졌습니다.' },
  },
  토: {
    겨울: { question: '꽁꽁 언 겨울의 {ME}에서 싹이 날 수 있을까요?', setting: '겨울 땅은 단단히 얼어 있습니다. 아무것도 심지 못할 것 같은 때에 {ME} 하나가 생겼습니다.', answer: '날 수 있습니다. 언 땅은 씨를 잃지 않고 품어 둡니다. 온기 하나만 만나면 남들이 놀랄 만큼 키워 냅니다.' },
    봄: { question: '풀뿌리가 헤집는 봄의 {ME}{NEUN} 무너지지 않을 수 있을까요?', setting: '봄은 나무가 흙을 뚫고 올라오는 철입니다. 사방에서 뻗는 뿌리 속에 {ME} 하나가 놓였습니다.', answer: '무너지지 않습니다. 뿌리를 받아 준 흙이라 숲이 됩니다. 사람을 키우고도 제 모양을 지키는 법을 아는 사람입니다.' },
    여름: { question: '뜨거운 여름의 {ME}{NEUN} 갈라지지 않을 수 있을까요?', setting: '여름의 흙은 달아올라 쉽게 마릅니다. 그런 때에 {ME} 하나가 태어났습니다.', answer: '갈라지지 않습니다. 볕을 오래 받은 땅이라 온기가 깊습니다. 물 한 줄기, 곧 쉬는 틈만 있으면 가장 기름진 땅이 됩니다.' },
    가을: { question: '다 내어 주는 가을의 {ME}에는 무엇이 남을까요?', setting: '가을은 땅이 가진 것을 내어 주는 철입니다. 거두고 나가는 것이 많은 때에 {ME} 하나가 태어났습니다.', answer: '다음 해의 씨앗이 남습니다. 내어 준 만큼 솜씨와 믿음이 쌓인 땅입니다. 사람들이 다시 찾아오는 까닭입니다.' },
  },
  금: {
    겨울: { question: '얼어붙은 겨울에 난 {ME}{NEUN} 따뜻한 사람이 될 수 있을까요?', setting: '겨울의 쇠는 차갑습니다. 손대기 어려울 만큼 맑고 찬 때에 {ME} 하나가 태어났습니다.', answer: '될 수 있습니다. 차가운 것은 겉이고 속은 맑습니다. 물에 씻긴 쇠라 말과 솜씨가 빛납니다. 온기를 곁에 두면 사람이 모입니다.' },
    봄: { question: '여린 봄에 난 {ME}{NEUN} 날을 세울 수 있을까요?', setting: '봄은 나무가 힘센 철이라 쇠가 힘을 쓰기 어렵습니다. 그때 {ME} 하나가 태어났습니다.', answer: '세울 수 있습니다. 벨 것이 많은 곳에 놓인 연장입니다. 한 번에 다 하지 않고 하나씩 끝내면 가장 많이 거두는 사람이 됩니다.' },
    여름: { question: '불볕 여름에 난 {ME}{NEUN} 녹지 않고 모양을 지킬 수 있을까요?', setting: '여름은 쇠를 녹이는 불의 철입니다. 가장 뜨거운 때에 {ME} 하나가 태어났습니다.', answer: '지킬 수 있습니다. 불을 지나지 않은 쇠는 그릇이 되지 못합니다. 눌리던 날들이 {ME}{GUL} 쓸모 있는 모양으로 빚었습니다.' },
    가을: { question: '서릿발 같은 가을에 난 {ME}{NEUN} 부러지지 않고 살 수 있을까요?', setting: '가을은 쇠가 가장 단단한 철입니다. 스스로도 다칠 만큼 센 때에 {ME} 하나가 태어났습니다.', answer: '살 수 있습니다. 가장 좋은 쇠는 휘는 법을 압니다. 그 단단함을 사람이 아니라 일에 쓰면 아무도 대신하지 못합니다.' },
  },
  수: {
    겨울: { question: '한겨울의 {ME}{NEUN} 얼지 않고 흐를 수 있을까요?', setting: '겨울은 물이 가장 많고 가장 찬 철입니다. 깊고 어두운 그때에 {ME} 하나가 태어났습니다.', answer: '흐를 수 있습니다. 겉이 얼어도 속은 흐릅니다. 생각이 깊은 사람입니다. 마음을 밖으로 내는 길만 열면 큰 흐름이 됩니다.' },
    봄: { question: '모두에게 물을 대는 봄의 {ME}{NEUN} 마르지 않을 수 있을까요?', setting: '봄은 온갖 것이 물을 달라고 하는 철입니다. 쉴 틈 없이 내주어야 하는 때에 {ME} 하나가 태어났습니다.', answer: '마르지 않습니다. 살려 낸 것이 많은 물입니다. 채우는 시간을 먼저 떼어 두면 내준 것이 모두 돌아옵니다.' },
    여름: { question: '메마른 여름에 난 {ME}{NEUN} 끝까지 흘러갈 수 있을까요?', setting: '여름은 물이 가장 귀한 철입니다. 사방이 뜨거운 때에 {ME} 하나가 솟았습니다.', answer: '흘러갑니다. 귀한 때에 난 물이라 찾는 사람이 많습니다. 다 내주지 말고 샘을 지키면 평생 마르지 않습니다.' },
    가을: { question: '맑은 가을에 난 {ME}{NEUN} 그 깊은 속을 알아줄 사람을 만날 수 있을까요?', setting: '가을은 물이 맑아지는 철입니다. 바닥까지 비칠 만큼 맑은 때에 {ME} 하나가 태어났습니다.', answer: '만날 수 있습니다. 맑아서 속이 보이는 사람입니다. 먼저 한 마디를 꺼내면 오래 갈 사람이 다가옵니다.' },
  },
};

/** seed: 다섯째 기준부터. 나무는 큰 나무로 태어나는 것이 아니라 그렇게 자랄 힘을 품고 태어난다 */
export function openingOf(stem: HeavenlyStem, monthBranch: EarthlyBranch, seed = false): Opening {
  const me = STEM_TEXT[stem].self;
  const fill = (text: string): string => text
    .replaceAll('{ME}{GA}', `${me}${pickJosa(me, '이', '가')}`)
    .replaceAll('{ME}{NEUN}', `${me}${pickJosa(me, '은', '는')}`)
    .replaceAll('{ME}{GUL}', `${me}${pickJosa(me, '을', '를')}`)
    .replaceAll('{ME}', me);
  const raw = OPENINGS[STEM_INFO[stem].element][SEASON_OF[monthBranch]];
  const setting = seed && STEM_INFO[stem].element === '목' ? raw.setting.replace('{ME} 하나가 태어났습니다', '{ME}{GA} 될 씨앗 하나가 눈을 떴습니다') : raw.setting;
  return { question: fill(raw.question), setting: fill(setting), answer: fill(raw.answer) };
}
