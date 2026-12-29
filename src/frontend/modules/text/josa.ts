/** 앞말의 받침에 맞는 조사를 고른다. 끝의 괄호 설명은 읽지 않는다. 예: pickJosa('백호', '은', '는') → '는' */
export function pickJosa(word: string, withFinal: string, withoutFinal: string): string {
  const core = word.replace(/\s*\([^)]*\)\s*$/, '').replace(/[^가-힣]+$/, '');
  if (!core) return withoutFinal;
  const final = (core.charCodeAt(core.length - 1) - 0xac00) % 28;
  // '으로/로'는 ㄹ 받침 뒤에서도 '로'를 쓴다
  if (withFinal === '으로' && final === 8) return withoutFinal;
  return final > 0 ? withFinal : withoutFinal;
}

const JOSA_PAIRS: Array<[string, string]> = [['은', '는'], ['이', '가'], ['을', '를'], ['과', '와']];

/** '화(火)은'처럼 오행·간지 표기 뒤에 잘못 붙은 조사를 받침에 맞게 고친다. 굵은 글씨 표시가 끼어 있어도 찾는다 */
export function fixHanjaJosa(text: string): string {
  return text.replace(
    /([가-힣]\([一-龥]+\))(\*\*|<\/strong>)?([은는이가을를과와])(?![가-힣])/g,
    (whole, word: string, mark: string | undefined, josa: string) => {
      const pair = JOSA_PAIRS.find(p => p.includes(josa));
      return pair ? `${word}${mark || ''}${pickJosa(word, pair[0], pair[1])}` : whole;
    }
  );
}
