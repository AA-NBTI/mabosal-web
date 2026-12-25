/**
 * 관리자 대시보드: 18챕터 이미지·움직이는 영상(MP4/WebM)·도사 대사 관리 패널
 * - 각 챕터별 이미지 URL, 루프 영상 URL, 화자, 2줄 대화 멘트를 즉시 수정·미리보기·저장
 */

import { getAllChapterMedia } from '../modules/catalog/ChapterMediaRegistry.js';

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderAdminChapterMediaPanel(): string {
  const items = getAllChapterMedia();

  return `
    <div style="display:flex;flex-direction:column;gap:1rem;width:100%;max-width:100%;box-sizing:border-box;">
      <div style="background:var(--surface-container);border:1px solid rgba(242,202,80,0.3);border-radius:14px;padding:1.15rem 1.25rem;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;">
        <div>
          <h2 style="font-family:var(--font-serif);font-size:1.15rem;font-weight:800;color:#fff;margin:0 0 0.25rem;">29챕터 캐릭터 미디어 · 움직이는 영상(MP4/WebM) 관리</h2>
          <p style="font-size:0.8rem;color:#94a3b8;margin:0;line-height:1.5;">
            모바일 세로형(3:4) 유료 사주풀이 1~29장(입문 13 · 정통 18 · 상충마기 20 · VIP 29) 앞단에 노출되는 이미지, 루프 영상 URL(.mp4/.webm), 도사 대사를 관리합니다.
          </p>
        </div>
        <button type="button" id="btn-reset-all-chapter-media" style="padding:0.5rem 0.9rem;border-radius:8px;border:1px solid rgba(248,113,113,0.45);background:rgba(248,113,113,0.12);color:#fca5a5;font-size:0.78rem;font-weight:700;cursor:pointer;">
          기본값 전체 복원
        </button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(320px, 1fr));gap:1rem;">
        ${items
          .map(
            item => `
          <div class="admin-chapter-media-card" data-chapter-no="${item.chapterNo}" style="background:rgba(14,18,30,0.92);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:1rem;display:flex;flex-direction:column;gap:0.65rem;">
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <div style="width:66px;height:88px;border-radius:10px;overflow:hidden;border:1px solid rgba(242,202,80,0.4);background:#0b0e17;flex-shrink:0;position:relative;">
                ${
                  item.videoUrl
                    ? `<video src="${escapeHtml(item.videoUrl)}" poster="${escapeHtml(item.imageUrl)}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;object-position:center 15%;"></video>`
                    : item.imageUrl
                      ? `<img src="${escapeHtml(item.imageUrl)}" alt="CH.${item.chapterNo}" style="width:100%;height:100%;object-fit:cover;object-position:center 15%;" loading="lazy" />`
                      : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:0.68rem;text-align:center;padding:4px;">텍스트 큐</div>`
                }
                <span style="position:absolute;top:4px;left:4px;background:rgba(11,14,23,0.85);color:var(--primary);font-size:0.65rem;font-weight:800;padding:1px 5px;border-radius:4px;">${String(item.chapterNo).padStart(2, '0')}</span>
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-size:0.84rem;font-weight:800;color:var(--primary);margin-bottom:0.2rem;">${escapeHtml(item.actTag)}</div>
                <div style="font-size:0.74rem;color:#94a3b8;">
                  화자: <strong style="color:#e2e8f0;">${escapeHtml(item.speaker)}</strong>
                  ${item.videoUrl ? ' · <span style="color:#4ade80;font-weight:700;">영상 활성</span>' : ' · 이미지 모드'}
                </div>
              </div>
            </div>

            <label style="display:flex;flex-direction:column;gap:0.2rem;font-size:0.74rem;color:#94a3b8;">
              <span>이미지 URL (3:4 세로 권장)</span>
              <input type="text" class="cm-input-image" value="${escapeHtml(item.imageUrl)}" style="padding:0.45rem 0.6rem;border-radius:7px;border:1px solid rgba(255,255,255,0.14);background:#0b0e17;color:#fff;font-size:0.78rem;" />
            </label>

            <label style="display:flex;flex-direction:column;gap:0.2rem;font-size:0.74rem;color:#94a3b8;">
              <span>움직이는 영상 URL (선택 · .mp4 / .webm)</span>
              <input type="text" class="cm-input-video" placeholder="https://.../ch-${String(item.chapterNo).padStart(2, '0')}.mp4" value="${escapeHtml(item.videoUrl)}" style="padding:0.45rem 0.6rem;border-radius:7px;border:1px solid rgba(255,255,255,0.14);background:#0b0e17;color:#fff;font-size:0.78rem;" />
            </label>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.45rem;">
              <label style="display:flex;flex-direction:column;gap:0.2rem;font-size:0.74rem;color:#94a3b8;">
                <span>화자</span>
                <input type="text" class="cm-input-speaker" value="${escapeHtml(item.speaker)}" style="padding:0.42rem 0.55rem;border-radius:7px;border:1px solid rgba(255,255,255,0.14);background:#0b0e17;color:#fff;font-size:0.78rem;" />
              </label>
              <label style="display:flex;flex-direction:column;gap:0.2rem;font-size:0.74rem;color:#94a3b8;">
                <span>막 배지</span>
                <input type="text" class="cm-input-act" value="${escapeHtml(item.actTag)}" style="padding:0.42rem 0.55rem;border-radius:7px;border:1px solid rgba(255,255,255,0.14);background:#0b0e17;color:#fff;font-size:0.78rem;" />
              </label>
            </div>

            <label style="display:flex;flex-direction:column;gap:0.2rem;font-size:0.74rem;color:#94a3b8;">
              <span>대사 1</span>
              <input type="text" class="cm-input-line1" value="${escapeHtml(item.dialogueLines[0])}" style="padding:0.42rem 0.55rem;border-radius:7px;border:1px solid rgba(255,255,255,0.14);background:#0b0e17;color:#fff;font-size:0.78rem;" />
            </label>

            <label style="display:flex;flex-direction:column;gap:0.2rem;font-size:0.74rem;color:#94a3b8;">
              <span>대사 2</span>
              <input type="text" class="cm-input-line2" value="${escapeHtml(item.dialogueLines[1])}" style="padding:0.42rem 0.55rem;border-radius:7px;border:1px solid rgba(255,255,255,0.14);background:#0b0e17;color:#fff;font-size:0.78rem;" />
            </label>

            <button type="button" class="btn-save-chapter-media" data-chapter-no="${item.chapterNo}" style="margin-top:0.2rem;padding:0.55rem;border-radius:8px;border:none;background:var(--primary);color:#1c1500;font-weight:800;font-size:0.8rem;cursor:pointer;">
              CH.${String(item.chapterNo).padStart(2, '0')} 저장
            </button>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}
