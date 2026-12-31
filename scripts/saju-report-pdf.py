"""감정서 PDF: python scripts/saju-report-pdf.py <이름> <YYYY-MM-DD> <HH:MM|모름> <male|female> <저장할 곳/파일이름> [해]
두 번 만든다. 첫 번째로 장마다 쪽 번호를 찾고, 두 번째에 차례에 넣는다. (Edge, pymupdf 필요)"""
import html, json, os, re, shutil, subprocess, sys, tempfile
import pymupdf

EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
name, birth, time, gender, out, *rest = sys.argv[1:]
year = rest[0] if rest else '2027'
out = os.path.abspath(out)
squash = lambda s: re.sub(r'\s+', '', s)

def build(pages=None):
    subprocess.run([shutil.which('npx'), 'tsx', 'scripts/saju-report.ts', name, birth, time, gender, out, year, *([pages] if pages else [])], check=True)
    profile = tempfile.mkdtemp()
    subprocess.run([EDGE, '--headless', '--disable-gpu', '--no-pdf-header-footer', f'--user-data-dir={profile}', f'--print-to-pdf={out}.pdf', 'file:///' + f'{out}.html'.replace('\\', '/')], check=True, timeout=60, capture_output=True)

build()
titles = json.load(open(f'{out}.contents.json', encoding='utf8'))
with pymupdf.open(f'{out}.pdf') as doc:
    texts = [squash(p.get_text()) for p in doc]
found, at = {}, 2
main = sum(1 for _ in titles) - 4
for i, title in enumerate(titles):
    number = str(i + 1) if i < main else f'부록{i - main + 1}'
    page = next((k for k in range(at, len(texts)) if number + squash(html.unescape(title)) in texts[k]), None)
    if page is None:
        sys.exit(f'차례에 넣을 쪽을 찾지 못했습니다: {title}')
    found[title] = page + 1
    at = page
pages = f'{out}.pages.json'
json.dump(found, open(pages, 'w', encoding='utf8'), ensure_ascii=False)
build(pages)
for extra in ('.pages.json', '.contents.json'):
    os.remove(out + extra)
print(len(texts), '쪽', out + '.pdf')
