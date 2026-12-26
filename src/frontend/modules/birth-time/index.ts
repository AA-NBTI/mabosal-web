/**
 * [birth-time] 고객이 입력한 출생 시간을 읽는 유일한 지점
 *
 * 시간을 모르는 고객에게 '09:20' 같은 기본 시간을 채워 넣으면, 없는 정보를 사실처럼 보여주고
 * 시주·격국·대운까지 그 시간으로 계산하게 된다. 모르면 반드시 null로 두고 '시간 미상'으로 표시한다.
 */
import type { AppStateData } from '../../state/app-state.js';
import { UserSajuStore } from '../../state/user-saju-store.js';

export const UNKNOWN_BIRTH_TIME_LABEL = '시간 미상';

/** 출생 시간. 모르면 null */
export function resolveBirthTime(state: Pick<AppStateData, 'sessionState' | 'productOutputSet'>): string | null {
  // 지금 보고 있는 사주에 시간이 없으면 그것이 답이다. 저장된 회원 사주의 시간으로 메우지 않는다.
  const request = state.sessionState?.request;
  if (request?.birthDate) return request.birthTime || null;

  const input = state.productOutputSet?.common?.input;
  if (input?.solarBirthDate) return input.birthTime || null;

  const saved = UserSajuStore.getProfile();
  if (!saved || saved.isUnknownTime) return null;
  return saved.birthTime || null;
}

/** 화면·문서 표시용 출생 시간 */
export const formatBirthTime = (birthTime: string | null | undefined): string => birthTime || UNKNOWN_BIRTH_TIME_LABEL;
