import type { PowerType, WallSal } from '../../../modules/year-signs/index.js';

/** 그 사람의 사주로 채우는 문단. 나머지는 편마다 써 둔 글이다 */
export type Slot = '@LETTERS' | '@WHY' | '@YEAR' | '@MONTHS' | '@WAY';

/**
 * 해법서 한 편의 글 (뼈대: docs/saju-standard.md 5장 "벽의 해법서 스무 편")
 * 글 속의 {N}은 이름, {AT}은 마의 글자가 놓인 자리, {ANI}는 그 글자의 동물, {PAIR}는 짝을 이루는 두 글자다
 */
export interface WallBook {
  title: string;
  /** 장 이름, 한자, 문단. 여덟 장이다 */
  chapters: ReadonlyArray<readonly [title: string, hanja: string, paragraphs: readonly string[]]>;
  /** 벽이 높은 달과 낮은 달에 하는 말 */
  high: string;
  low: string;
  /** 붙임 달력에 적는 말 */
  marks: readonly [high: string, low: string];
}

export type BookKey = `${PowerType}/${WallSal | 'none'}`;
export type WallBooks = Partial<Record<BookKey, WallBook>>;
