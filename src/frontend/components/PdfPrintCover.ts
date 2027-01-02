/**
 * 마보살 A4 정본 PDF 인쇄용 표지 및 인쇄 헬퍼 모듈
 * - 평소 웹 화면에서는 .pdf-print-only 로 숨김 처리됨
 * - window.print() 호출 시 @media print 에서 A4 1페이지 정본 표지로 활성화됨
 */

export interface PdfCoverOptions {
  tierLabel: string;
  reportTitle: string;
  reportSubtitle: string;
  userName: string;
  genderTag: string;
  birthSummary: string;
  dayPillar: string;
  chapterCount: number;
  /** 수록 분량을 따로 적을 때 */
  volume?: string;
  documentCode?: string;
  coverImage?: string;
}

function escapePdfHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderPdfReportCover(options: PdfCoverOptions): string {
  const now = new Date();
  const issuedDate = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  const docCode = options.documentCode || `MB-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

  return `
    <section class="pdf-print-only pdf-cover-page" aria-hidden="true">
      <div class="pdf-cover-inner">
        <div class="pdf-cover-top">
          <div class="pdf-cover-emblem">MABOSAL · 天命院 正本 鑑定書</div>
          <div class="pdf-cover-meta-line">
            <span>문서번호 ${escapePdfHtml(docCode)}</span>
            <span>발행일 ${issuedDate}</span>
          </div>
        </div>

        <div class="pdf-cover-center">
          <div class="pdf-cover-portrait-wrap">
            <img src="${escapePdfHtml(options.coverImage || '/assets/webtoon/scene-classic.jpg')}" alt="마보살 정본 표지" class="pdf-cover-portrait-img" />
          </div>
          <div class="pdf-cover-tier-pill">${escapePdfHtml(options.tierLabel)}</div>
          <h1 class="pdf-cover-title">${escapePdfHtml(options.reportTitle)}</h1>
          <div class="pdf-cover-divider"></div>
          <p class="pdf-cover-subtitle">${escapePdfHtml(options.reportSubtitle)}</p>
        </div>

        <div class="pdf-cover-bottom">
          <table class="pdf-cover-client-table">
            <tbody>
              <tr>
                <th>의뢰인 성명</th>
                <td><strong>${escapePdfHtml(options.userName)}</strong> <span class="pdf-cover-gender">(${escapePdfHtml(options.genderTag)})</span></td>
              </tr>
              <tr>
                <th>생년월일시</th>
                <td>${escapePdfHtml(options.birthSummary)}</td>
              </tr>
              <tr>
                <th>타고난 일주</th>
                <td><strong>${escapePdfHtml(options.dayPillar)}</strong></td>
              </tr>
              <tr>
                <th>수록 분량</th>
                <td>${escapePdfHtml(options.volume ?? `총 ${options.chapterCount}개 정밀 분석 챕터 · 원국·오행·운세 시각화 포함`)}</td>
              </tr>
            </tbody>
          </table>

          <div class="pdf-cover-footer-note">
            본 문서는 마보살 정통 명리 엔진을 기반으로 작성된 개인 맞춤형 A4 정본 감정서입니다.<br/>
            © MABOSAL ARCHIVE · All Rights Reserved.
          </div>
        </div>
      </div>
    </section>
  `;
}

/** 인쇄 준비를 기다리는 최대 시간. 네트워크가 느려도 인쇄 창은 반드시 뜨게 한다 */
const PRINT_ASSET_WAIT_MS = 4000;

/**
 * 인쇄 전에 원화와 글꼴을 모두 불러온다.
 * - 화면 아래쪽 원화는 지연 로딩이라, 스크롤하지 않고 인쇄하면 빈칸으로 나올 수 있다
 * - 숨겨져 있던 표지 글자의 글꼴 조각은 화면에서 쓰인 적이 없어 미리 불러와야 한다
 */
async function preparePrintAssets(): Promise<void> {
  const root = document.querySelector('.pdf-preview-sheet') || document.querySelector('.result-view-container');
  if (!root) return;

  const images = Array.from(root.querySelectorAll('img')).map(img => {
    img.loading = 'eager';
    return img.decode().catch(() => undefined);
  });

  const text = Array.from(new Set(root.textContent || '')).join('');
  const fonts = document.fonts
    ? [
        ...['600', '700'].map(w => `${w} 16px "Noto Serif KR"`),
        ...['400', '500', '600', '700'].map(w => `${w} 16px "Noto Sans KR"`),
      ].map(font => document.fonts.load(font, text).catch(() => undefined))
    : [];

  await Promise.race([
    Promise.all([...images, ...fonts]),
    new Promise(resolve => setTimeout(resolve, PRINT_ASSET_WAIT_MS)),
  ]);
}

let isPreparingPrint = false;

export async function printReportWithTitle(reportTitle?: string): Promise<void> {
  // 준비 중에 버튼을 여러 번 눌러도 인쇄 창은 한 번만 연다
  if (isPreparingPrint) return;
  isPreparingPrint = true;
  try {
    await preparePrintAssets();
  } finally {
    isPreparingPrint = false;
  }

  const prevTitle = document.title;
  if (reportTitle) {
    const clean = reportTitle.replace(/[\\/:*?"<>|]/g, '_').trim();
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    document.title = `[마보살]_${clean}_${today}`;
  }

  let restored = false;
  const restoreTitle = () => {
    if (restored) return;
    restored = true;
    document.title = prevTitle;
  };

  // 접어 둔 풀이도 종이에는 모두 나와야 한다
  document.querySelectorAll<HTMLDetailsElement>('details.ls-more').forEach(d => { d.open = true; });
  window.addEventListener('afterprint', restoreTitle, { once: true });
  window.print();
  setTimeout(restoreTitle, 1500);
}

