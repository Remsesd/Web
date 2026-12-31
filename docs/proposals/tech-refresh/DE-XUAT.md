# Đề xuất thiết kế: “Engineering Blueprint”

- **Trạng thái:** CHỜ DUYỆT — chưa sửa file production nào.
- **Ngày:** 29/12/2026
- **Bằng chứng:** [index.html](index.html) (mở bằng trình duyệt để xem before/after cạnh nhau), ảnh PNG trong cùng thư mục.
- **Mockup:** [proposal.css](proposal.css) + [proposal-dom.js](proposal-dom.js) (chỉ dùng để chụp ảnh bằng chứng, sẽ gộp vào code thật nếu được duyệt).

## 1. Mục tiêu

Làm site “ngầu kiểu công nghệ” nhưng **không màu mè**:

- Chất kỹ thuật đến từ **cấu trúc** (số thứ tự, nhãn mono, hairline, bề mặt phẳng, thông số thật),
  không đến từ hiệu ứng (neon, glitch, gradient chạy, 3D).
- Giữ nguyên: palette biển xanh, logo, nền hạt tsParticles, GSAP reveal, vanilla-tilt,
  CDN + SRI + CSP hiện tại, 28 test Playwright.
- Bớt noise để nội dung là nhân vật chính.

## 2. Vấn đề hiện tại (có bằng chứng)

1. **Lưới chấm sau hero** (`.lp-hero::before` dùng `radial-gradient(... 1px ...)` + `mask-image`):
   trong engine chụp bằng chứng (Obscura) nó render thành các đốm xanh lớn phủ kín hero, đè lên chữ —
   xem `before-landing-desktop.png`. Trên trình duyệt khác có thể nhạt hơn, nhưng bỏ hẳn thì nhất quán
   mọi engine và giảm nhiễu (nền hạt đã đủ chất “tech”).
2. **Chữ shimmer** trên “Đám Này.” chạy gradient liên tục — hơi “marketing”, giảm độ sắc của tiêu đề.
3. **Ngôn ngữ thị giác còn pha SaaS**: thẻ có gradient + glow, badge bo tròn kiểu pill, nút hover có
   box-shadow màu, thẻ “Đang làm”/contact có quầng radial-gradient.
4. **Thiếu dấu ấn kỹ thuật có cấu trúc**: chưa có đánh số section/thẻ, chưa có dải thông số kỹ thuật
   (static site, CDN + SRI, VI/EN, lưu cục bộ) — toàn là dữ kiện thật của site.

## 3. Đề xuất (A1–A6)

| Mã | Thay đổi | Chi tiết |
| --- | --- | --- |
| **A1** | Bỏ shimmer chữ + bỏ lưới chấm sau hero | `.lp-hero__name` trắng tĩnh, giữ nguyên font/độ lớn; `.lp-hero::before` bỏ hẳn. Nền hạt tsParticles là lớp không khí duy nhất. |
| **A2** | Dải thông số mono dưới CTA hero | `STATIC SITE / CDN + SRI / VI / EN / LOCAL DATA` — chữ mono 10.5px, uppercase, cách nhau bằng `/` hairline; đúng dữ kiện thật, đọc như thông số thiết bị. Có bản tương ứng ở hero dashboard (`SYSTEM OVERVIEW / LOCAL-FIRST / CDN + SRI / VI / EN`). |
| **A3** | Đánh số section kiểu bản vẽ | Eyebrow mono trước tiêu đề: `01 — DEVELOPMENT`, `02 — COMMUNITY`, `03 — ABOUT`, `04 — CONTACT`. Số màu brand, gạch nối hairline, chữ phụ màu `--text-3`. |
| **A4** | Thẻ landing thành “spec sheet” | Bỏ gradient + inset highlight + glow; nền phẳng `#101722`, radius 14 → 10px; số `01–08` góc phải (mono); icon tile 34px radius 8px; metadata chân thẻ dùng mono; hover chỉ đổi viền + vạch accent trên + mũi tên (bỏ shadow). |
| **A5** | Đồng bộ control & panel | Badge/pill/tag chuyển mono, radius 5px; nút phẳng, bỏ glow khi hover; “Đang làm” bỏ quầng radial + label mono; facts/contact bỏ gradient; footer meta mono. |
| **A6** | Dashboard cùng ngôn ngữ | Snapshot phẳng, radius 12px, bỏ shadow; pill/area-tag mono; nút phẳng; `.closing` và `.feature-game` bỏ gradient; thêm spec strip ở hero. |

### Tùy chọn thêm (duyệt riêng)

- **B1 — Thanh trạng thái chân dashboard:** một dòng mono
  `STATIC BUILD · LOCAL DATA · CDN + SRI · VI / EN` ở đáy dashboard. Không cần JS.
- **B2 — Phím tắt `D` mở Dashboard trên landing:** bấm `D` để đi tới `dashboard.html` (bỏ qua khi đang
  gõ trong input/textarea/contenteditable); nút Dashboard thêm `<kbd>D</kbd>` gợi ý (ẩn trên mobile).

## 4. Không đề xuất (để tránh màu mè)

- Glitch text, scanline toàn màn hình, neon glow nhiều màu, gradient chạy liên tục.
- Nền 3D/WebGL, blob/aurora, custom cursor, marquee chữ, âm thanh tự phát.
- Thêm thư viện mới hoặc nới CSP — giữ đúng stack CDN + SRI hiện tại.
- Đổi logo, đổi nội dung chữ, đổi route/hành vi.

## 5. Bằng chứng kiểm chứng

### Ảnh before/after (chụp từ trang thật bằng Obscura)

| Cặp | Trước | Sau |
| --- | --- | --- |
| Landing desktop 1440×900 | `before-landing-desktop.png` | `after-landing-desktop.png` |
| Landing toàn trang | `before-landing-full.png` | `after-landing-full.png` |
| Landing mobile 390×844 | `before-landing-mobile.png` | `after-landing-mobile.png` |
| Dashboard tổng quan 1440×900 | `before-dashboard-desktop.png` | `after-dashboard-desktop.png` |
| Dashboard toàn trang | `before-dashboard-full.png` | `after-dashboard-full.png` |
| Game Signal Pairs | `before-game-desktop.png` | `after-game-desktop.png` |

Xem nhanh cạnh nhau: mở [`index.html`](index.html).

### Số đo (từ lần chụp bằng chứng, sau khi áp proposal)

| Hạng mục | Kết quả |
| --- | --- |
| `[style]` trong DOM khi tải trang (landing & dashboard) | `0` |
| Tràn ngang desktop 1440px | `scrollWidth = 1440 = innerWidth` |
| Tràn ngang mobile 390px | `scrollWidth = 390 = innerWidth` |
| Tương phản `--text` trên `--bg` | `16.37:1` |
| Tương phản `--text-2` trên nền phẳng | `7.36:1` |
| Tương phản `--text-3` (chữ mono nhỏ) trên nền phẳng | `5.61:1` (AA ≥ 4.5) |
| Tương phản badge dev / community trên nền phẳng | `10.85:1` / `12.43:1` |
| Test suite hiện tại (HEAD `c002527`, trước khi sửa) | `28/28` pass (`npm run go`) |

### Phạm vi đã tác động lúc làm bằng chứng

- Chỉ thêm thư mục `docs/proposals/tech-refresh/` (tài liệu + ảnh + CSS mockup).
- Không sửa `index.html`, `dashboard.html`, `main.css`, JS, `_headers` hay test.
- File mockup `proposal.css` viết theo hướng “gộp thẳng được vào `main.css`”, không phải file production.

## 6. Nếu được duyệt

- Gộp rule từ `proposal.css` vào `main.css` (không ship file override).
- Thêm markup tĩnh: `.lp-spec` + `.lp-eyebrow` vào `index.html`; `.hero__spec` vào template `renderHome()`
  trong `app.js`; thêm khoá i18n VI/EN vào `i18n.js` (nhãn mono giữ nguyên thuật ngữ kỹ thuật).
- B1 (nếu chọn): thêm footer dashboard. B2 (nếu chọn): listener phím trong `landing.js`.
- Cập nhật test: assert spec strip/eyebrow xuất hiện; giữ `[style]` = 0; chạy `npm run go`.
- Ước tính: 1 commit, rủi ro thấp, rollback = revert commit.

## 7. Checklist phê duyệt

- [ ] **A1–A6** — duyệt trọn gói (khuyên dùng), hoặc ghi rõ mã muốn bỏ.
- [ ] **B1** — thanh trạng thái chân dashboard.
- [ ] **B2** — phím tắt `D` mở Dashboard.

Trả lời gợi ý: “Duyệt A1–A6 + B2” hoặc “Duyệt hết”.
