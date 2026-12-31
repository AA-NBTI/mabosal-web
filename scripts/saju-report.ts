/**
 * 감정서 뽑기: npx tsx scripts/saju-report.ts <이름> <YYYY-MM-DD> <HH:MM|모름> <male|female> <저장할 곳/파일이름> [해] [쪽번호.json]
 * 결과: <파일이름>.html, .txt, .contents.json. PDF는 scripts/saju-report-pdf.py 로 만든다.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { buildSajuReport } from '../src/modules/saju-report/index.js';

const [name, birthDate, time, gender, out, year = '2027', pages] = process.argv.slice(2);
if (!name || !/^\d{4}-\d\d-\d\d$/.test(birthDate ?? '') || !time || (gender !== 'male' && gender !== 'female') || !out) {
  console.error('쓰는 법: npx tsx scripts/saju-report.ts 이름 YYYY-MM-DD HH:MM|모름 male|female 저장할파일 [해] [쪽번호.json]');
  process.exit(1);
}
const report = buildSajuReport({
  name, birthDate, birthTime: time === '모름' ? null : time, gender, year: Number(year),
  pages: pages ? JSON.parse(readFileSync(pages, 'utf8')) as Record<string, number> : undefined,
});
writeFileSync(`${out}.html`, report.html, 'utf8');
writeFileSync(`${out}.txt`, report.text, 'utf8');
writeFileSync(`${out}.contents.json`, JSON.stringify(report.contents), 'utf8');
console.log(report.summary.pillars.join(' '), report.summary.strength, report.summary.geokguk, report.summary.yongshin, '글자', report.text.length);
