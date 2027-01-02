/**
 * [partner-form] 궁합에서 함께 볼 상대방의 입력칸과 읽기. 분석 화면과 결제창이 같은 것을 쓴다
 * 양력/음력과 성별 단추의 눌림 표시는 main.ts가 바꾸고, 여기서는 눌린 것을 읽는다
 */
import type { PartnerInfo } from '../../state/app-state.js';
import { validateLunarDate } from '../birth-date/convert.js';

const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);

export function renderPartnerFields(partner: PartnerInfo | undefined, myGender: 'male' | 'female'): string {
  return `
 <!-- 상대방 이름 -->
 <div class="form-group" style="margin-bottom: 1rem;">
 <label class="form-label" for="input-partner-name">상대방 이름</label>
 <input type="text" id="input-partner-name" class="form-input" placeholder="예: 이준호" value="${escapeHtml(partner?.name ?? '')}" />
 </div>

 <!-- 상대방과의 관계 -->
 <div class="form-group" style="margin-bottom: 1rem;">
 <label class="form-label" for="select-partner-relation">상대방과의 관계</label>
 <select id="select-partner-relation" class="form-select">
 <option value="연인" ${partner?.relation === '연인' ? 'selected' : ''}>연인 (연애 중)</option>
 <option value="부부" ${partner?.relation === '부부' ? 'selected' : ''}>부부 (결혼 생활)</option>
 <option value="썸·호감" ${partner?.relation === '썸·호감' ? 'selected' : ''}>썸·호감 (시작 단계)</option>
 <option value="헤어진 연인" ${partner?.relation === '헤어진 연인' ? 'selected' : ''}>헤어진 연인 (재회 고민)</option>
 <option value="동업·동료" ${partner?.relation === '동업·동료' ? 'selected' : ''}>동업자 · 직장 동료</option>
 </select>
 </div>

 <!-- 상대방 성별 -->
 <div class="form-group" style="margin-bottom: 1rem;">
 <label class="form-label">상대방 성별</label>
 <div class="gender-toggle-group">
 <button type="button" class="gender-btn ${(partner?.gender || (myGender === 'male' ? 'female' : 'male')) === 'male' ? 'active' : ''}" id="btn-partner-gender-male" data-pgender="male">남성</button>
 <button type="button" class="gender-btn ${(partner?.gender || (myGender === 'male' ? 'female' : 'male')) === 'female' ? 'active' : ''}" id="btn-partner-gender-female" data-pgender="female">여성</button>
 </div>
 </div>

 <!-- 상대방 역법 -->
 <div class="form-group" style="margin-bottom: 1rem;">
 <label class="form-label">상대방 역법 (양력 / 음력)</label>
 <div class="calendar-toggle-group">
 <button type="button" class="calendar-btn ${(partner?.calendarType || 'solar') === 'solar' ? 'active' : ''}" id="btn-partner-cal-solar" data-pcal="solar">양력 (Solar)</button>
 <button type="button" class="calendar-btn ${partner?.calendarType === 'lunar' ? 'active' : ''}" id="btn-partner-cal-lunar" data-pcal="lunar">음력 (Lunar)</button>
 </div>
 </div>

 <!-- 상대방 생년월일 -->
 <div class="form-group" style="margin-bottom: 1rem;">
 <label class="form-label" for="input-partner-birth-date">상대방 생년월일 (8자리 또는 YYYY-MM-DD)</label>
 <input type="text" id="input-partner-birth-date" class="form-input" maxlength="10" placeholder="예: 19930821 또는 1993-08-21" value="${escapeHtml(partner?.birthDate ?? '')}" />
 </div>

 <!-- 상대방 출생시간 -->
 <div class="form-group">
 <label class="form-label" for="input-partner-birth-time">상대방 출생시간 (24시간 기준)</label>
 <input type="text" id="input-partner-birth-time" class="form-input" maxlength="5" placeholder="예: 08:30" value="${escapeHtml(partner?.birthTime ?? '')}" />
 <label class="form-checkbox-row" style="margin-top: 0.45rem;">
 <input type="checkbox" id="check-partner-missing-hour" ${partner?.isHourUnknown ? 'checked' : ''} />
 <span>상대방 출생시간을 정확히 모릅니다 (시간 없이 봅니다)</span>
 </label>
 </div>
 `;
}

const wrong = (error: string): { ok: false; error: string } => ({ ok: false, error });

/** 적힌 상대방을 읽는다. 날짜나 시간이 맞지 않으면 까닭을 돌려준다 */
export function readPartnerForm(root: ParentNode, myGender: 'male' | 'female'): { ok: true; partner: PartnerInfo } | { ok: false; error: string } {
  const valueOf = (id: string): string => root.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)?.value.trim() ?? '';
  let digits = valueOf('input-partner-birth-date').replace(/[^0-9]/g, '');
  if (digits.length === 6) digits = `${Number(digits.slice(0, 2)) <= 26 ? '20' : '19'}${digits}`;
  if (digits.length !== 8) return wrong('상대방 생년월일을 8자리(예: 19930821)로 입력해 주세요.');
  const [year, month, day] = [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)];

  const calendarType = root.querySelector<HTMLElement>('[data-pcal].active')?.dataset.pcal === 'lunar' ? 'lunar' : 'solar';
  if (calendarType === 'lunar') {
    const lunarError = validateLunarDate(Number(year), Number(month), Number(day), false);
    if (lunarError) return wrong(`상대방 생년월일: ${lunarError}`);
  } else {
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    if (date.getUTCMonth() + 1 !== Number(month) || Number(year) < 1900 || Number(year) > 2050) return wrong('상대방 생년월일이 달력에 없는 날입니다. 다시 확인해 주세요.');
  }

  const unknown = root.querySelector<HTMLInputElement>('#check-partner-missing-hour')?.checked;
  const raw = unknown ? '' : valueOf('input-partner-birth-time').replace(/[^0-9]/g, '');
  const time = raw.length === 3 ? `0${raw}` : raw;
  const birthTime = time ? `${time.slice(0, 2)}:${time.slice(2)}` : '';
  if (birthTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(birthTime)) return wrong('상대방 출생시간을 24시간 기준 4자리(예: 23:40)로 입력해 주세요.');

  const gender = root.querySelector<HTMLElement>('[data-pgender].active')?.dataset.pgender;
  return {
    ok: true,
    partner: {
      name: valueOf('input-partner-name') || '상대방',
      relation: valueOf('select-partner-relation') || '연인',
      gender: gender === 'male' || gender === 'female' ? gender : myGender === 'male' ? 'female' : 'male',
      calendarType,
      isLeapMonth: false,
      birthDate: `${year}-${month}-${day}`,
      birthTime,
      // 시간을 비워 두면 임의의 시간 대신 '시간 모름'으로 다룬다
      isHourUnknown: !birthTime,
    },
  };
}
