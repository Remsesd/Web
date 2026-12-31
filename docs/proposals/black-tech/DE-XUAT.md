# Black Tech + AI xám than `#242424`

- **Trạng thái:** ĐÃ ÁP DỤNG vào production (chờ commit/push).
- **Ngày:** 31/12/2026
- **Bằng chứng:** [index.html](index.html) (mở bằng trình duyệt để xem before/after cạnh nhau) + ảnh PNG trong cùng thư mục.
- **Ảnh tham chiếu màu:** `{EA736140-6950-42DD-959F-DBB7738C741A}.png` (218×184, RGBA 8-bit).

## 1. Mục tiêu

1. Nâng cấp giao diện Đám Này theo hướng “ngầu kiểu công nghệ, không màu mè”, hỗ trợ di động tốt:
   nền đen/than tối giản + accent `#4d9fff`; AI là **trang chat riêng** kiểu Claude với đủ tính năng
   (mô phỏng cục bộ, backend sau); landing/dashboard giàu nội dung; giữ toàn bộ test Playwright/Obscura pass.
2. **Yêu cầu mới:** giao diện AI quá nhiều màu xanh và bo góc kiểu “AI slop” → tối giản, đẹp hơn;
   màu chủ đạo của phần AI phải lấy theo ảnh tham chiếu.

## 2. Màu chủ đạo lấy từ ảnh tham chiếu

Giải mã PNG bằng zlib + lọc PNG:

| Thuộc tính | Kết quả |
| --- | --- |
| Kích thước | 218×184, RGBA 8-bit, không interlace |
| Pixel đồng nhất | **`#242424`** (RGB 36, 36, 36) — 160.632/160.632 pixel (100%) |

Vì ảnh là một ô màu phẳng duy nhất, `#242424` trở thành **nền canvas của trang AI**; các bề mặt khác
suy ra từ cùng thang xám trung tính (không pha xanh):

| Token trang AI | Mã | Dùng cho |
| --- | --- | --- |
| `--ai-bg` | `#242424` | nền chính (đúng màu ảnh), `meta theme-color` của `ai.html` |
| `--ai-bg-deep` | `#1e1e1e` | sidebar, notice strip |
| `--ai-inset` | `#1a1a1a` | ô tìm kiếm, input, code block, ô đính kèm |
| `--ai-surface` | `#2b2b2b` | composer, menu, thẻ gợi ý, item đang chọn |
| `--ai-surface-2` | `#333333` | bong bóng tin nhắn user, hover |
| `--ai-surface-3` | `#3b3b3b` | trạng thái nhấn / menu hover |
| `--ai-line` / `--ai-line-strong` | `#383838` / `#4a4a4a` | hairline / viền nhấn |
| `--ai-text` / `--ai-text-2` / `--ai-text-3` | `#f0f0f0` / `#b8b8b8` / `#969696` | chữ chính / phụ / mờ |
| `--ai-ink` | `#191919` | chữ trên nút sáng |
| `--ai-danger` | `#e58b84` | xoá / lỗi (dịu, không neon) |

Màu brand site `#4d9fff` **không** còn dùng cho nền, nút, glow, badge hay dot ở trang AI; chỉ còn ở:
- link Markdown trong câu trả lời (`color: var(--brand)` — vẫn để token, không hard-code);
- viền `:focus-visible` khi điều hướng bằng bàn phím.

`ai.css` không khai báo `--brand: #...` (test theme kiểm tra điều này) và vẫn chứa `var(--brand)`.

## 3. Thay đổi giao diện AI (chống “AI slop”)

| Mã | Trước | Sau |
| --- | --- | --- |
| AI-1 | Nền đen `#050607` + radial-gradient xanh | Nền phẳng `#242424` (từ ảnh), không gradient |
| AI-2 | Nút/thẻ gradient, glow xanh, backdrop-blur, inset highlight | Bề mặt phẳng đơn sắc; bỏ toàn bộ gradient/glow/blur |
| AI-3 | Bo góc 9–16px, pill `999px` cho link | 4–8px (menu/input/nút 4px, thẻ/code/table 6px, composer 8px); link 4px |
| AI-4 | Nút Gửi xanh `#4d9fff`, mini-btn primary xanh | Nút Gửi/mini primary trắng `#f0f0f0` chữ đen; chỉ hover sáng lên |
| AI-5 | Dot/model/radio/badge/eyebrow màu xanh | Trung tính (xám/trắng); nhãn mono `#8d8d8d` |
| AI-6 | Bong bóng user bo 14px, label “BẠN” dưới bong bóng, nút bẻ dòng | Bong bóng 6px viền hairline; ẩn meta “Bạn”; `white-space: nowrap` cho nút/nhãn |
| AI-7 | Topbar blur nền đen, sidebar `rgba(8,10,13,.94)` | Topbar phẳng `#242424`; sidebar `#1e1e1e`; hairline `#383838` |
| AI-8 | Mobile drawer nền `#07090c`, bo 14px | Drawer `#1e1e1e`, composer 6px, giữ nguyên bố cục 320–390px không tràn |

Giữ nguyên đầy đủ tính năng + selector/localStorage cho test cũ: `.notice--sim`, `.ai-empty`, `.suggestion`,
`#ai-input`, `#ai-send`, `#ai-form`, `.msg--user`, `.msg--bot`, `.msg--typing`, `.msg__link`,
`.msg__copy[data-copy-rule]`, `#ai-chat-title`, `[data-ai="new"]`, `.ai-history-toggle`, `#ai-layout`, `#ai-list`,
`.ai-list__close`, `.ai-conv`, `#ai-messages`, `#toast`, `damnay:ai:v1`, `damnay:ai:model`.

## 4. Các thay đổi còn lại của site (đợt nâng cấp)

- **Landing `index.html`:** hero console + đồ thị SVG `#lp-grid`, dải thông số, section AI showcase,
  lưới 8 thẻ (AI card → `ai.html`), stack/about/contact, ASCII + footer; script CDN ghim + SRI.
- **Dashboard `dashboard.html` + `app.js`:** dải quick-launch 3 thẻ (AI → `ai.html`), module AI mở `ai.html`,
  `#/ai` là hub (link `ai.html` + `#/ai/tools`), Xưởng ảnh & video `#/ai/tools` giữ nguyên; bỏ chat nhúng cũ.
- **Trang AI `ai.html` / `ai.css` / `ai.js`:** workspace full-screen kiểu Claude — sidebar lịch sử
  (search/pin/rename/delete/export, xác nhận xoá tại chỗ), model mock Core Sim/Core Think/Core Lite,
  đính kèm tệp (ghi tên, tối đa 3 tệp), tools menu, stop/regenerate/edit-resend, Markdown renderer tự viết
  (code fence + copy, bảng, heading, list, link an toàn), drawer mobile, VI/EN.
- **Dữ liệu/i18n:** `i18n.js` đủ key `ai.*`, `home.quick.*`, `landing.*` VI/EN; `data.js` làm giàu Markdown
  cho `aiReplies`; `icons.js` bộ 51 icon SVG dùng chung.
- **Token toàn cục `main.css`:** `--bg:#050607`, `--bg-2:#0a0c0f`, `--surface:#0f1216`, `--surface-2:#14181e`,
  `--surface-3:#1b2027`, `--line:#1b2027`, `--line-strong:#2b323c`, `--text:#f1f4f7`, `--text-2:#a6b0bc`,
  `--text-3:#8c97a5`, `--brand:#4d9fff`; manifest/theme site `#050607`; `ai.html` theme-color `#242424`.
- **Không nới CSP / không thêm lib:** giữ `_headers` (`script-src 'self'` + cdnjs + jsdelivr; `style-src 'self'`),
  không `vendor/`, CDN ghim phiên bản + SRI sha384 + crossorigin anonymous, `[style]` = 0.

## 5. Bằng chứng kiểm chứng

### Ảnh before/after (chụp từ trang thật bằng Obscura)

| Cặp | Trước | Sau |
| --- | --- | --- |
| AI workspace trống (desktop 1440×900) | `before-ai-empty-desktop.png` | `after-ai-empty-desktop.png` |
| AI workspace hội thoại + Markdown | `before-ai-chat-desktop.png` | `after-ai-chat-desktop.png` |
| AI mobile 390×844 | `before-ai-empty-mobile.png` | `after-ai-empty-mobile.png` |
| AI sidebar drawer mobile | `before-ai-sidebar-mobile.png` | `after-ai-sidebar-mobile.png` |
| Landing desktop | `before-landing-desktop.png` | `after-landing-desktop.png` |
| Landing mobile 390 | `before-landing-mobile.png` | `after-landing-mobile.png` |
| Landing 320 | `before-landing-320.png` | `after-landing-320.png` |
| Dashboard desktop | `before-dashboard-desktop.png` | `after-dashboard-desktop.png` |
| Dashboard mobile | `before-dashboard-mobile.png` | `after-dashboard-mobile.png` |
| Dashboard `#/ai` (chat nhúng → hub) | `before-dashboard-ai-old.png` | `after-dashboard-ai-old.png` |
| Toàn trang landing | `before-landing-full.png` | `after-landing-full.png` |
| Toàn trang dashboard | `before-dashboard-full.png` | `after-dashboard-full.png` |

Xem nhanh cạnh nhau: mở [`index.html`](index.html).

### Số đo (sau khi áp dụng)

| Hạng mục | Kết quả |
| --- | --- |
| Pixel ảnh tham chiếu trùng `#242424` | 160.632 / 160.632 (100%) |
| Bán kính bo góc lớn nhất trong `ai.css` | 8px (không còn pill 999px, không radius 9–16px) |
| `linear-gradient` / `radial-gradient` trong `ai.css` | 0 |
| `backdrop-filter` trong `ai.css` | 0 |
| `[style]` + `<style>` + script inline khi tải `/`, `/dashboard.html`, `/ai.html` | 0 |
| Tràn ngang AI page 320 / 360 / 375 / 390px | ≤ 1px |
| Test suite (`npm run go`) | 30/30 pass |

## 6. File đã tác động

- **Mới:** `ai.html`, `ai.css`, `ai.js`, `icons.js`, `docs/proposals/black-tech/*`.
- **Sửa:** `index.html`, `dashboard.html`, `main.css`, `app.js`, `landing.js`, `data.js`, `i18n.js`,
  `manifest.json`, `tests/obscura.spec.mjs`.
- **Không đổi:** `logo/mark.svg`, `damnay.svg`, `_headers`, CSP, không thêm `vendor/`.

## 7. Cách kiểm tra lại

```powershell
npm run go   # 30 test Playwright/Obscura (tự dựng Obscura CDP + static server)
```

Ảnh before/after được chụp bằng một spec tạm (không commit) với `page.screenshot`; mở
[`index.html`](index.html) để xem cạnh nhau.

Ghi chú: test “particle network” được sửa để cuộn thẻ `.lp-card` đầu tiên vào viewport trước khi
`elementFromPoint` — landing mới có thêm section AI showcase nên thẻ đầu tiên nằm dưới màn hình 800px;
bản thân canvas hạt vẫn `pointer-events: none`, `z-index: -1` và không chặn click.
