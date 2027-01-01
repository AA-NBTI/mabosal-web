/** 용신이 된 까닭. 관리자 화면에는 사주 말로, 감정서에는 쉬운 말로 적는다 */

import type { NeedRole, YongshinResult } from './yongshin-resolver.js';

const ROLE_NAME: Record<NeedRole, string> = { peer: '비겁', output: '식상', wealth: '재성', order: '관성', support: '인성' };

const BY_STRENGTH: Record<YongshinResult['strength'], Partial<Record<NeedRole, string>>> = {
  strong: {
    output: '신강한 일간의 힘을 밖으로 쓰게 하는',
    wealth: '신강한 일간의 힘을 쓸 곳이 되어 주는',
    order: '신강한 일간의 힘을 알맞게 다스리는',
  },
  weak: { support: '신약한 일간을 길러 주는', peer: '신약한 일간과 같은 편이 되어 주는' },
  balanced: { output: '강약이 고른 사주에서 가진 힘을 꺼내 주는', support: '강약이 고른 사주에서 바탕을 이어 주는' },
};

export function explainYongshin({ strength, role, reason }: Pick<YongshinResult, 'strength' | 'role' | 'reason'>): string {
  const name = ROLE_NAME[role];
  if (reason === 'scarce') return `강약이 고른 사주라 가장 적은 기운인 ${name}을 용신으로 삼습니다.`;
  const why = reason === 'season' ? undefined : BY_STRENGTH[strength][role];
  return `${why ?? '강약보다 태어난 철의 치우침이 커서, 철을 고르게 해 주는'} ${name}을 용신으로 삼습니다.`;
}

const PLAIN: Record<YongshinResult['strength'], Partial<Record<NeedRole, string>>> = {
  strong: {
    output: '힘이 넉넉한 사주는 그 힘을 밖으로 쓰게 하는 기운이 약입니다. 그래서 내가 낳는 기운을 용신으로 삼습니다.',
    wealth: '힘이 넉넉한 사주는 그 힘을 쏟을 곳이 있어야 합니다. 그래서 내가 다스리는 기운을 용신으로 삼습니다.',
    order: '힘이 넉넉한 사주는 그 힘을 알맞게 잡아 주는 기운이 약입니다. 그래서 나를 다스리는 기운을 용신으로 삼습니다.',
  },
  weak: {
    support: '힘이 모자란 사주는 나를 길러 주는 기운이 약입니다. 그래서 나를 낳는 기운을 용신으로 삼습니다.',
    peer: '힘이 모자란 사주는 곁에서 거들어 주는 기운이 약입니다. 그래서 나와 같은 기운을 용신으로 삼습니다.',
  },
  balanced: {
    output: '힘이 고른 사주는 가진 힘을 꺼내 쓰게 하는 기운이 약입니다. 그래서 내가 낳는 기운을 용신으로 삼습니다.',
    support: '힘이 고른 사주는 그 바탕을 이어 주는 기운이 약입니다. 그래서 나를 낳는 기운을 용신으로 삼습니다.',
  },
};

/** 감정서의 까닭. 태어난 철로 보아도 같으면 그것까지 말한다 */
export function explainYongshinPlainly(y: Pick<YongshinResult, 'strength' | 'role' | 'reason'>, seasonAgrees: boolean): string {
  const why = y.reason === 'strength' ? PLAIN[y.strength][y.role] : undefined;
  if (!why) return '이 사주는 힘이 많고 적은 것보다 태어난 철의 치우침이 큽니다. 그래서 그 철을 고르게 해 주는 기운을 용신으로 삼습니다.';
  return seasonAgrees ? `${why} 태어난 철로 보아도 이 기운을 먼저 씁니다.` : why;
}
