import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * 화면은 엔진 결과를 보여 주기만 한다 (docs/saju-standard.md '새 계산을 만드는 차례').
 * 오행표·합충표·가짜 기본값이 화면 폴더에 다시 생기면 여기서 멈춘다.
 * 새 계산이 필요하면 src/modules 에 만들고 결과를 시험으로 잠근 뒤 화면에서 부른다.
 */
const FOLDERS = ['src/frontend', 'src/today'];

const FORBIDDEN: Array<[string, RegExp]> = [
  ['천간 오행표 → saju-core/lookup.ts 의 STEM_ELEMENT_OF', /['"]?갑['"]?\s*:\s*['"]목/],
  ['지지 오행표 → saju-core/lookup.ts 의 BRANCH_ELEMENT_OF', /['"]?인['"]?\s*:\s*['"]목|branch:\s*['"]인['"],\s*element/],
  ['상생표 → ELEMENT_PRODUCES', /['"]?목['"]?\s*:\s*['"]화['"]/],
  ['상극표 → ELEMENT_CONTROLS', /['"]?목['"]?\s*:\s*['"][토금수]['"]/],
  ['충표 → relations.ts 의 CLASH_OF', /['"]?자['"]?\s*:\s*(\{\s*)?['"]?오['"]?\b/],
  ['합표 → relations.ts 의 UNION_OF', /['"]?자['"]?\s*:\s*(\{\s*)?['"]축['"]/],
  ['형·삼합 묶음 → relations.ts 의 branchRelations', /\[\s*'(인'\s*,\s*'사'\s*,\s*'신|축'\s*,\s*'술'\s*,\s*'미|신'\s*,\s*'자'\s*,\s*'진|해'\s*,\s*'묘'\s*,\s*'미|인'\s*,\s*'오'\s*,\s*'술|사'\s*,\s*'유'\s*,\s*'축)'\s*\]\.includes/],
  ['사주가 없을 때 지어낸 글자', /(stem|branch)\)?\s*(\|\||\?\?)\s*'[갑을병정무기경신임계자축인묘진사오미유술해]'/i],
  ['용신을 모를 때 지어낸 기운', /(yongshin|heeshin)[^\n]{0,20}(\|\||\?\?)\s*'[목화토금수]/],
  ['생일이 없을 때 지어낸 날짜', /(resolveBirthDate|readDaewoonRecords)\([^\n]*'(19|20)\d\d-/],
];

/** 고객 화면에 연결되지 않은 옛 화면. 고쳐 쓰지 말고, 다시 연결하지도 않는다 */
const QUARANTINED = ['src/frontend/views/pages/FunnelResultView.ts', 'src/frontend/views/pages/FunnelLandingView.ts'];

const slash = (p: string): string => p.split('\\').join('/');
const files = (folder: string): string[] => readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.ts')).map(f => slash(join(folder, f)));

describe('화면에서 사주를 계산하지 않는다', () => {
  const all = FOLDERS.flatMap(files).filter(f => !QUARANTINED.includes(f)).map(path => ({ path, lines: readFileSync(path, 'utf8').split(/\r?\n/) }));

  it.each(FORBIDDEN)('%s', (_name, pattern) => {
    const found = all.flatMap(({ path, lines }) => lines.flatMap((line, i) => (pattern.test(line) ? [`${path}:${i + 1} ${line.trim().slice(0, 90)}`] : [])));
    expect(found).toEqual([]);
  });

  it('가짜 값이 박힌 옛 화면을 다시 연결하지 않는다', () => {
    const names = QUARANTINED.map(p => p.split('/').pop()!.replace('.ts', '.js'));
    const linked = files('src').filter(f => !QUARANTINED.includes(f)).filter(f => { const body = readFileSync(f, 'utf8'); return names.some(n => body.includes(`/${n}'`)); });
    expect(linked).toEqual([]);
  });
});
