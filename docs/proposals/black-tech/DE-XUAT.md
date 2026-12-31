# Black Tech + AI xám than `#242424`

- **Trạng thái:** ĐÃ ÁP DỤNG vào production (đợt 1 + đợt 2, chờ commit/push).
- **Ngày:** 31/12/2026
- **Bằng chứng:** [index.html](index.html) (mở bằng trình duyệt để xem before/after cạnh nhau) + ảnh PNG trong cùng thư mục.
- **Ảnh tham chiếu màu:** `{EA736140-6950-42DD-959F-DBB7738C741A}.png` (218×184, RGBA 8-bit).

## 1. Mục tiêu

1. Nâng cấp giao diện Đám Này theo hướng “ngầu kiểu công nghệ, không màu mè”, hỗ trợ di động tốt:
   nền đen/than tối giản + accent `#4d9fff`; AI là **trang chat riêng** kiểu Claude với đủ tính năng
   (mô phỏng cục bộ, backend sau); landing/dashboard giàu nội dung; giữ toàn bộ test Playwright/Obscura pass.
2. **Đợt 1:** giao diện AI quá nhiều màu xanh và bo góc kiểu “AI slop” → tối giản, đẹp hơn;
   màu chủ đạo của phần AI phải lấy theo ảnh tham chiếu.
3. **Đợt 2 (theo 6 ảnh ScreenClip):**
   - Bỏ viền xanh khi focus ô chat và ô tìm lịch sử; focus trung tính.
   - Cụm pill kiểu DeepSeek trên topbar AI: thu gọn sidebar / tìm kiếm / chat mới.
   - Settings đầy đủ 5 tab (Theme Light–Dark–System, Language, Voice, API & usage, Profile, Data, About);
     đưa VI/EN vào Settings, bỏ khỏi topbar AI.
   - Thay popover profile cũ (`NinhChimTo` + Giới thiệu/Discord/GitHub/Đặt lại dữ liệu mẫu) bằng
     đăng nhập thật (mock cục bộ) đúng giao diện; thêm auth modal trên AI + Profile tab.
   - Xoá link Trang chủ + Dashboard khỏi sidebar AI (giữ Xưởng ảnh & video), bỏ link Dashboard trên topbar AI.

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
| `--ai-focus` | `#8a8a8a` | viền hairline khi focus form (trung tính) |
| `--ai-text` / `--ai-text-2` / `--ai-text-3` | `#f0f0f0` / `#b8b8b8` / `#969696` | chữ chính / phụ / mờ |
| `--ai-ink` | `#191919` | chữ trên nút sáng |
| `--ai-danger` | `#e58b84` | xoá / lỗi (dịu, không neon) |

**Theme Light / Dark / System (đợt 2):** token được override trong `html[data-ai-theme="light"] .ai-page`
(nền `#f7f7f5`, surface trắng, chữ `#1c1c1a`, focus `#55554f`, overlay/shadow nhẹ hơn) và trong
`@media (prefers-color-scheme: light)` cho `html[data-ai-theme="system"] .ai-page`; `color-scheme`
dark/light đi theo theme; mặc định là `dark`.

Màu brand site `#4d9fff` **không** còn dùng cho nền, nút, glow, badge, dot hay focus ở trang AI; chỉ còn ở:
- link Markdown trong câu trả lời (`color: var(--brand)` ở `.msg__bubble a` — vẫn để token, không hard-code).

`ai.css` không khai báo `--brand: #...` (test theme kiểm tra điều này) và vẫn chứa `var(--brand)`.

## 3. Thay đổi giao diện AI

### 3.1. Đợt 1 — chống “AI slop”

| Mã | Trước | Sau |
| --- | --- | --- |
| AI-1 | Nền đen `#050607` + radial-gradient xanh | Nền phẳng `#242424` (từ ảnh), không gradient |
| AI-2 | Nút/thẻ gradient, glow xanh, backdrop-blur, inset highlight | Bề mặt phẳng đơn sắc; bỏ toàn bộ gradient/glow/blur |
| AI-3 | Bo góc 9–16px, pill `999px` cho link | Bo góc 4–8px cho nút/thẻ/input/menu/composer; link 4px |
| AI-4 | Nút Gửi xanh `#4d9fff`, mini-btn primary xanh | Nút Gửi/mini primary trắng `#f0f0f0` chữ đen; chỉ hover sáng lên |
| AI-5 | Dot/model/radio/badge/eyebrow màu xanh | Trung tính (xám/trắng); nhãn mono `#8d8d8d` |
| AI-6 | Bong bóng user bo 14px, label “BẠN” dưới bong bóng, nút bẻ dòng | Bong bóng 6px viền hairline; ẩn meta “Bạn”; `white-space: nowrap` cho nút/nhãn |
| AI-7 | Topbar blur nền đen, sidebar `rgba(8,10,13,.94)` | Topbar phẳng `#242424`; sidebar `#1e1e1e`; hairline `#383838` |
| AI-8 | Mobile drawer nền `#07090c`, bo 14px | Drawer `#1e1e1e`, composer 6px, bố cục 320–390px không tràn |

### 3.2. Đợt 2 — focus trung tính, pill DeepSeek, Settings, đăng nhập

| Mã | Trước | Sau |
| --- | --- | --- |
| AI-9 | Ô chat / ô tìm lịch sử có outline xanh brand khi focus | Form control (`#ai-input`, composer, `#ai-history-search`, input/select modal): `outline: none`, viền hairline xám `--ai-focus`; link/button focus-visible dùng outline xám trung tính, không xanh |
| AI-10 | Topbar AI không có điều khiển nhanh; sidebar có link Trang chủ + Dashboard; topbar có link Dashboard + VI/EN | Cụm **pill DeepSeek** (`border-radius: 999px`, chỉ dùng cho cụm topbar + nút tài khoản): thu gọn sidebar (desktop, `.is-list-collapsed`), tìm kiếm (mở sidebar + focus `#ai-history-search`), chat mới (`data-ai="new-top"` → `newConversation()`, không tạo `[data-ai="new"]` trùng). Giữ `.ai-history-toggle` ở mobile ≤900px. Bỏ link Trang chủ/Dashboard khỏi sidebar (giữ Xưởng ảnh & video), bỏ link Dashboard trên topbar, bỏ `.lang-switch` khỏi topbar |
| AI-11 | Không có Settings | Modal Settings kiểu Claude, rail trái 5 tab: **Chung** (3 theme card Sáng/Tối/Theo hệ thống, Language VI/EN `.lang-switch`, Voice select), **API & sử dụng** (provider, model, base URL, API key show/hide, usage conversations/messages/files/storage), **Hồ sơ** (trạng thái tài khoản, đăng nhập/đăng xuất), **Dữ liệu** (xuất JSON toàn bộ, xoá lịch sử có xác nhận tại chỗ, đặt lại cài đặt), **Giới thiệu** (version, link). Lưu `damnay:ai:settings`; theme áp qua `html[data-ai-theme="light|dark|system"]`, không inline style |
| AI-12 | Popover profile cũ `NinhChimTo` + link Giới thiệu/Discord/GitHub | `auth.js` dùng chung (mock cục bộ, `damnay:auth:v1`): đăng ký/đăng nhập bằng email + mật khẩu, ẩn/hiện mật khẩu, lỗi validate theo trường, đăng xuất, lưu hash cục bộ (không lưu mật khẩu thô), avatar chữ cái đầu (camelCase tách từ: `NinhChimTo` → `NT`, `Minh` → `MI`), mặc định chưa đăng nhập |
| AI-13 | — | Dashboard `#profile-pop` thành popover auth (tab Đăng nhập/Đăng ký, `#dash-auth-name/email/password`, toggle mật khẩu, `.auth-error`, note local, trạng thái đã đăng nhập có nút đăng xuất + nút Đặt lại dữ liệu mẫu); trigger `#profile-trigger` có avatar + nhãn (ẩn nhãn ở mobile). AI có auth modal (`#ai-auth-modal`) mở từ nút tài khoản topbar và Profile tab; Escape trả focus về opener |
| AI-14 | Modal/toast shadow đậm | Shadow nhẹ cho modal/toast (`--ai-shadow-modal`: tối `0 24px 64px rgba(0,0,0,.45)`, sáng `0 18px 44px rgba(20,20,18,.16)`); vẫn 0 gradient/backdrop-blur trong `ai.css` |
| AI-15 | Test cũ 30 test | Bổ sung coverage: topbar pill (collapse/search/new, nav trim, focus trung tính, mobile fit), Settings (tab/theme/language/voice/API/usage/data), persistence sau reload (`damnay:ai:settings`, `lang`, API fields), AI account dialog, dashboard account popover; cập nhật reset/EN/keyboard/assets test (`auth.js`) |

Giữ nguyên đầy đủ tính năng + selector/localStorage cho test cũ: `.notice--sim`, `.ai-empty`, `.suggestion`,
`#ai-input`, `#ai-send`, `#ai-form`, `.msg--user`, `.msg--bot`, `.msg--typing`, `.msg__link`,
`.msg__copy[data-copy-rule]`, `#ai-chat-title`, `[data-ai="new"]`, `.ai-history-toggle`, `#ai-layout`, `#ai-list`,
`.ai-list__close`, `.ai-conv`, `#ai-messages`, `#toast`, `.lang-switch button[data-lang]`, `damnay:ai:v1`,
`damnay:ai:model`; dashboard/studio giữ `#profile-trigger`, `#profile-pop`, `[data-reset="ask|confirm|cancel"]`,
`.profile-card__name`, `.reset-box__confirm`; studio giữ `damnay:ai-api:v1`.

## 4. Các thay đổi còn lại của site

- **Landing `index.html`:** hero console + đồ thị SVG `#lp-grid`, dải thông số, section AI showcase,
  lưới 8 thẻ (AI card → `ai.html`), stack/about/contact, ASCII + footer; script CDN ghim + SRI.
- **Dashboard `dashboard.html` + `app.js`:** dải quick-launch 3 thẻ (AI → `ai.html`), module AI mở `ai.html`,
  `#/ai` là hub (link `ai.html` + `#/ai/tools`), Xưởng ảnh & video `#/ai/tools` giữ nguyên; bỏ chat nhúng cũ.
  Đợt 2: nạp `auth.js` trước `app.js`; `#profile-pop` là popover auth đặt ngoài `.app` (fixed, tránh lỗi
  compositing mobile); reset demo data vẫn xoá local keys, khôi phục seed, giữ ngôn ngữ và giữ key studio.
- **Trang AI `ai.html` / `ai.css` / `ai.js`:** workspace full-screen kiểu Claude — sidebar lịch sử
  (search/pin/rename/delete/export, xác nhận xoá tại chỗ), model mock Core Sim/Core Think/Core Lite,
  đính kèm tệp (ghi tên, tối đa 3 tệp), tools menu, stop/regenerate/edit-resend, Markdown renderer tự viết
  (code fence + copy, bảng, heading, list, link an toàn), drawer mobile, VI/EN; đợt 2 thêm pill topbar,
  Settings, theme Light/Dark/System, auth modal và tài khoản, Data export/clear/reset.
- **Auth `auth.js` (mới):** module dùng chung cho `dashboard.html` + `ai.html`, expose `window.DN.auth`
  (`getAccount`, `accounts`, `register`, `login`, `logout`, `subscribe`, …); dữ liệu cục bộ trong
  `damnay:auth:v1` (`accounts` + `active`), không gửi mạng.
- **Dữ liệu/i18n:** `i18n.js` đủ key `ai.*`, `home.quick.*`, `landing.*`, `settings.*`, `account.*`, `auth.*`,
  `ai.settings.*`, `ai.account.*`, `ai.topbar.*` VI/EN; `data.js` làm giàu Markdown cho `aiReplies`;
  `icons.js` bổ sung icon gear/user/logout/eye/eyeOff/database/key/sun/moon/monitor/volume.
- **Token toàn cục `main.css`:** `--bg:#050607`, `--bg-2:#0a0c0f`, `--surface:#0f1216`, `--surface-2:#14181e`,
  `--surface-3:#1b2027`, `--line:#1b2027`, `--line-strong:#2b323c`, `--text:#f1f4f7`, `--text-2:#a6b0bc`,
  `--text-3:#8c97a5`, `--brand:#4d9fff`; manifest/theme site `#050607`; `ai.html` theme-color `#242424`.
  Đợt 2 thêm style popover auth dashboard (tabs, form, toggle mật khẩu, lỗi, note, trigger avatar/nhãn).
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

### Ảnh đợt 2 (sau khi áp dụng)

| Nhóm | Ảnh |
| --- | --- |
| Topbar pill + thu gọn sidebar | `after-ai-empty-desktop.png`, `after-ai-sidebar-collapsed.png`, `after-ai-320.png` |
| Settings 5 tab | `after-ai-settings-general.png`, `after-ai-settings-api.png`, `after-ai-settings-profile-guest.png`, `after-ai-settings-data.png`, `after-ai-settings-about.png`, `after-ai-settings-profile-signed.png` |
| Theme Light + Settings light | `after-ai-light-desktop.png`, `after-ai-settings-light.png` |
| Auth modal AI | `after-ai-auth-login.png`, `after-ai-auth-register.png`, `after-ai-auth-signed.png`, `after-ai-auth-mobile.png` |
| Auth popover Dashboard | `after-dashboard-auth-popover.png`, `after-dashboard-auth-register.png`, `after-dashboard-account-signed.png`, `after-dashboard-auth-error.png`, `after-dashboard-auth-mobile.png` |
| Mobile | `after-ai-empty-mobile.png`, `after-ai-sidebar-mobile.png`, `after-ai-settings-mobile.png`, `after-ai-auth-mobile.png`, `after-ai-320.png`, `after-dashboard-mobile.png`, `after-dashboard-auth-mobile.png` |

Xem nhanh cạnh nhau: mở [`index.html`](index.html).

### Số đo (sau khi áp dụng)

| Hạng mục | Kết quả |
| --- | --- |
| Pixel ảnh tham chiếu trùng `#242424` | 160.632 / 160.632 (100%) |
| Bán kính trong `ai.css` | 4–8px cho nút/thẻ/input/menu/composer; `999px` chỉ cho cụm pill topbar + nút tài khoản |
| `linear-gradient` / `radial-gradient` trong `ai.css` | 0 |
| `backdrop-filter` trong `ai.css` | 0 |
| `[style]` + `<style>` + script inline khi tải `/`, `/dashboard.html`, `/ai.html` (và mọi route test) | 0 |
| Tràn ngang AI page 320 / 375 / 390px; dashboard mobile | 0px |
| Focus form AI | `outline: none`, viền hairline `--ai-focus` (không xanh) |
| Test suite (`npm run go`) | 35/35 pass |

## 6. File đã tác động

- **Mới (đợt 1):** `ai.html`, `ai.css`, `ai.js`, `icons.js`, `docs/proposals/black-tech/*`.
- **Mới (đợt 2):** `auth.js`.
- **Sửa:** `index.html`, `dashboard.html`, `main.css`, `app.js`, `landing.js`, `data.js`, `i18n.js`,
  `manifest.json`, `tests/obscura.spec.mjs`; đợt 2 sửa thêm `ai.html`, `ai.css`, `ai.js`, `app.js`,
  `dashboard.html`, `main.css`, `i18n.js`, `icons.js`, `tests/obscura.spec.mjs` + ảnh/tài liệu trong
  `docs/proposals/black-tech/`.
- **Không đổi:** `logo/mark.svg`, `damnay.svg`, `_headers`, CSP, không thêm `vendor/`.

## 7. Cách kiểm tra lại

```powershell
npm run go   # 35 test Playwright/Obscura (tự dựng Obscura CDP + static server)
```

Ảnh before/after được chụp bằng spec tạm (không commit) với `page.screenshot`; mở
[`index.html`](index.html) để xem cạnh nhau.

Ghi chú: test “particle network” được sửa để cuộn thẻ `.lp-card` đầu tiên vào viewport trước khi
`elementFromPoint` — landing mới có thêm section AI showcase nên thẻ đầu tiên nằm dưới màn hình 800px;
bản thân canvas hạt vẫn `pointer-events: none`, `z-index: -1` và không chặn click.
