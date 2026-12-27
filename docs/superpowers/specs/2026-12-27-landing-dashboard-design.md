# Landing công khai + Dashboard thu gọn + Khu cộng đồng nhóm

Ngày: 2026-12-27
Trạng thái: đã được người dùng duyệt miệng ("ok làm đi")

## Mục tiêu & lý do

- Người mới vào `/` thấy trang chủ công khai giống ảnh mẫu (hero "Chào bạn, đây là Đám Này.", thẻ "Đang làm / CoreVault", điều hướng đơn giản).
- Toàn bộ giao diện SPA hiện tại (Game, AI, Cộng đồng, Dự án, Cập nhật, Giới thiệu) trở thành **Dashboard**, mở từ nút "Dashboard" trên topbar trang chủ.
- Trang chủ liệt kê rõ từng phần, tách hẳn **Phần phát triển** và **Phần cộng đồng Đám Này**.
- Catalog điều hướng nằm trong Dashboard và thu gọn thành một nút (drawer), không còn sidebar cố định hay bottom nav.
- Thêm ba mục cộng đồng: **Meme**, **Âm thanh**, **Video kỉ niệm** (lưu kỉ niệm nhóm), giao diện sẵn sàng nối backend sau.
- Đổi toàn bộ bảng màu từ xanh lá sang xanh nước biển / tông lạnh, tối; phong cách GitHub / công ty công nghệ, trực quan, dễ dùng.
- Logo mới người dùng đã thay (`logo/damnay.svg`, `logo/mark.svg`) giữ nguyên, không sửa nội dung.

## Phạm vi

**Trong phạm vi (đợt này — giao diện trước):**
- Trang chủ công khai mới tại `index.html` + `landing.js`.
- Chuyển shell SPA hiện tại sang `dashboard.html`; giữ nguyên code nghiệp vụ, chỉ đổi chrome điều hướng + token màu.
- Drawer catalog 2 nhóm, tab khu vực theo từng mục.
- Ba route mới `#/memes`, `#/audio`, `#/video` + lưu trữ IndexedDB cục bộ qua adapter `media.js`.
- Đổi màu toàn bộ dashboard + landing, cập nhật i18n VI/EN, tests, tài liệu ngắn.

**Ngoài phạm vi (đợt sau):**
- Backend thật (Cloudflare Worker + R2/D1 hoặc tương đương), đăng nhập, đồng bộ nhóm, upload thật lên server. Đợt này ghi rõ trong UI là "bản thử nghiệm, lưu trên thiết bị này".
- Không tạo/xoá tài khoản, không gọi API ngoài.

**Không được làm (anti-goals):**
- Không ghi đè/sửa `logo/damnay.svg`, `logo/mark.svg`.
- Không làm hỏng hành vi dashboard hiện có (game, AI mock, cộng đồng, dự án, cập nhật, reset, i18n, tìm kiếm, profile).
- Không thêm dependency mới; giữ site tĩnh, CSP không inline script/style/handler.
- Không còn màu xanh lá thương hiệu trong UI (kể cả logo không đổi; chỉ token/CSS/icon do mình kiểm soát).

## Ràng buộc

- Static hosting (Cloudflare/Pages), build-free, script cổ điển `defer` chia sẻ namespace `window.DN` + `window.DAMNAY_BRAND`.
- Bộ test Playwright chạy trên Obscura (`npm run go`); Obscura không có Tab tuần tự, không có DataTransfer (đã kiểm chứng), nhưng **có** IndexedDB + Blob + FileReader + URL.createObjectURL.
- Không commit/push/deploy.

## Phương án

1. **Hai điểm vào dùng chung tài nguyên (chọn):** `index.html` = landing tĩnh nhẹ + `landing.js`; `dashboard.html` = SPA hiện tại. Rủi ro thấp nhất cho code dashboard, mỗi shell có topbar riêng đúng như yêu cầu, vẫn dùng chung `main.css`, `i18n.js`, `brand.js`.
2. Một SPA hai shell theo route: gọn file nhưng phải bọc lại router + chrome phức tạp, dễ ảnh hưởng code dashboard đang chạy. Loại.
3. Iframe: xấu, phá i18n/focus/lịch sử. Loại.

Lưu trữ media: **IndexedDB** qua adapter `DN.media` (list/add/remove/toggleLike) — chứa được Blob ảnh/audio/video; đợt sau thay adapter bằng HTTP API mà không đổi UI. (localStorage không đủ chỗ và không lưu Blob tốt.)

## Thiết kế chi tiết

### 1. Bảng màu & style (main.css)

- Token mới: `--bg: #0a0e14`, `--bg-2: #0d131c`, `--surface: #111823`, `--surface-2: #161f2d`, `--surface-3: #1c2738`, `--line: #1f2a3a`, `--line-strong: #2c3b52`, `--text: #e6edf3`, `--text-2: #9aa7b8`, `--text-3: #6b7a90`.
- `--brand: #4d9fff` (hover/sky `#79c0ff`), chữ trên nền brand dùng `#06101f`.
- Accent khu vực đều lạnh: games `#56d4dd` (cyan), ai `#8ea6ff` (indigo), community `#7cc4ff` (sky), projects `#9fb4d8` (slate-blue), updates `#5fd6c4` (teal); warn `#f2c879`, danger `#ff8d85`.
- Thay các giá trị rgba/hex xanh lá hardcode trong CSS (kể cả glow/border/logo-tile, preview game nếu có) bằng token lạnh.
- Landing dùng chung token + khối CSS riêng (`.landing`), phong cách GitHub: nền tối, viền hairline, chữ sắc, CTA chính màu sáng `#e6edf3` chữ tối (giống ảnh mẫu) hoặc brand blue cho nút Dashboard.

### 2. Trang chủ công khai — `index.html` + `landing.js`

- Head: title "Đám Này — ...", meta/OG giữ thương hiệu, manifest, favicon `logo/mark.svg`, apple-touch `logo/icon-192.png` (render lại từ logo mới), `main.css`, `brand.js`, `i18n.js`, `landing.js` (defer). Không inline script/style.
- Topbar: logo mới (img `logo/mark.svg`, 36px, không bọc đổi màu) + `Thông tin ▾` dropdown (Về Đám Này → `#about`, Dự án → `#projects`, Liên hệ → `#contact`) + `Discord ↗`; bên phải: chọn ngôn ngữ VI/EN (dropdown) + nút **Dashboard** (`dashboard.html`, accent xanh).
- Hero 2 cột: trái "Chào bạn, đây là / Đám Này." + đoạn giới thiệu + CTA "Xem dự án ↓" (cuộn tới `#projects`) và "Tham gia Discord ↗"; phải thẻ "Đang làm" với trạng thái "Đang phát triển" + CoreVault + link "Xem các dự án ↓".
- `#projects`: hai khối rõ ràng:
  - **Phần phát triển** (eyebrow `DEVELOPMENT`): 4 thẻ/list-item: Dự án (`dashboard.html#/projects`), Game (`dashboard.html#/games`), AI (`dashboard.html#/ai`), Cập nhật (`dashboard.html#/updates`) — mỗi thẻ icon, mô tả 1 dòng, trạng thái thật, mũi tên.
  - **Phần cộng đồng Đám Này** (eyebrow `COMMUNITY`): Bảng tin (`dashboard.html#/community`), Meme (`dashboard.html#/memes`), Âm thanh (`dashboard.html#/audio`), Video kỉ niệm (`dashboard.html#/video`).
  - Dùng grid 2 cột desktop (hoặc 4 cột), responsive 2/1 cột; phân biệt bằng tiêu đề + màu nhấn lạnh + nhãn nhóm, không dùng gradient/glow.
- `#about`: đoạn giới thiệu ngắn + link tới `dashboard.html#/about`.
- `#contact`: panel Discord (Mở Discord, Trang thông tin → `dashboard.html#/about`).
- Footer: logo nhỏ, tagline, links (Dự án, Thông tin, Discord), © năm + "Xây bởi NinhChimTo".
- `landing.js`: đổi ngôn ngữ VI/EN dùng chung `damnay-language` + `data-i18n` (gọi lại `DN.applyLanguage` nếu có, hoặc tự set text), dropdown Thông tin + ngôn ngữ (đóng bằng Esc/click ngoài), năm footer, nút "Xem dự án" cuộn mượt (tôn trọng reduced-motion).

### 3. Dashboard — `dashboard.html` (chuyển từ `index.html` hiện tại)

- Giữ nguyên `app.js`, `data.js`, `game.js`, `i18n.js`, `brand.js`, `game.js`; thêm `media.js` (defer) cho 3 mục mới.
- Shell: bỏ `<aside class="sidebar">` cố định và `#bottom-nav`. Topbar gồm: nút **Danh mục** (`#catalog-toggle`, icon menu, aria-expanded/controls, mở drawer) → logo + tên → breadcrumb context → search trigger → language switch → profile NC + popover. Mobile giữ bố cục tương tự (nút Danh mục luôn thấy, search icon, VI/EN, NC).
- Drawer catalog (`#catalog-drawer` + backdrop, `role="dialog"` aria-modal, Esc đóng, focus trap đơn giản, focus trả về nút mở): tiêu đề thương hiệu + stage; 2 nhóm:
  - **Phát triển**: Tổng quan (`#/`), Game (`#/games`), AI (`#/ai`), Dự án (`#/projects`), Cập nhật (`#/updates`).
  - **Cộng đồng**: Bảng tin (`#/community`), Meme (`#/memes`), Âm thanh (`#/audio`), Video kỉ niệm (`#/video`), Đã lưu (`#/community/saved`).
  - Chân drawer: Giới thiệu & dữ liệu mẫu (`#/about`), Discord ↗, ghi chú bản mẫu. Mục đang active tô nền + vạch brand; đóng drawer khi chọn link.
- Tab khu vực (contextual): thay cho submenu sidebar, mỗi khu vực render một dải tab ngang ngay trên nội dung (hoặc trong `#area-tabs` ngay dưới topbar) ví dụ Game: Khám phá · Signal Pairs · Tải lên (mẫu); AI: Trò chuyện · Công cụ; Cộng đồng: Bảng tin · Meme · Âm thanh · Video kỉ niệm · Đã lưu · Viết bài; Dự án: Tất cả · CoreVault · Website Đám Này; Cập nhật: Dòng thời gian · Sản phẩm · Kỹ thuật · Thiết kế; mobile cuộn ngang không tràn trang. Có thể tái dùng logic `renderNav` hiện có, thay vì sidebar/bottom nav là tabs.
- Route giữ nguyên; thêm `memes`, `audio`, `video` (area `community`). `renderNav` cập nhật cho catalog + tabs + topbar context (Meme → "Cộng đồng / Meme" hoặc nhãn mục). Tìm kiếm toàn cục thêm mục cho 3 route mới. Trang tổng quan (home dashboard) thêm dòng/số liệu cho Meme/Âm thanh/Video trong module Cộng đồng (số lượng mẫu ban đầu) và giữ nguyên phần còn lại.
- `info.html` redirect sang `dashboard.html#/about`; sitemap giữ `/` (và có thể thêm dashboard.html).
- Reset demo data: xoá thêm IndexedDB media + seed lại; giữ ngôn ngữ.

### 4. Media cộng đồng — `media.js` + `data.js` + CSS

- Adapter `DN.media`: mở DB `damnay-media` (version 1), object store `items` keyPath `id`, index `kind`.
  - `list(kind)` trả items thuộc kind (seed lẫn user).
  - `add(kind, { title, description, author, file })` → tạo item `{ id, kind, title, description, author, createdAt, likes: 0, liked: false, seed: false, blob: file, mime, size, name }`.
  - `remove(id)` chỉ cho item `seed: false` (xoá cả seed? không, chỉ user items).
  - `toggleLike(id)` tăng/giảm likes + đổi `liked`.
  - Lần mở đầu: seed dữ liệu mẫu vào DB nếu store trống (hoặc chưa có cờ seed): 3 meme mẫu (src trỏ file SVG nội bộ `media/samples/*.svg`), 1 audio mẫu (`media/samples/chime.wav`), 0 video. Item seed dùng `src` (đường dẫn tĩnh) thay vì blob.
  - Khi có backend: thay phần thân adapter bằng fetch/upload; giao diện giữ nguyên. Ghi chú `shortcut:` trong code.
- Validate upload phía client: loại tệp theo kind (meme: image/png, jpeg, webp, gif, svg? → ảnh raster + webp/gif; tránh SVG do rủi ro script → chỉ png/jpeg/webp/gif; audio: audio/mpeg, wav, ogg, m4a; video: video/mp4, webm, ogg), dung lượng tối đa meme 8 MB, audio 25 MB, video 80 MB; tiêu đề 3–80 ký tự, mô tả ≤ 200 ký tự; tên người đăng ≤ 40 ký tự (mặc định "Thành viên Đám Này" / "Đám Này member"). Báo lỗi rõ cạnh trường, `aria-invalid`.
- Giao diện:
  - **Meme** (`#/memes`): tiêu đề + mô tả + notice local; nút "Thêm meme"; form (hiện trong panel/dialog nội tuyến): ảnh + preview, chú thích, người đăng; lưới card (ảnh tỉ lệ giữ nguyên, caption, author, ngày, nút tim + số, nút xoá cho item user); empty state khi lọc/xoá hết. Seed card có badge "Mẫu".
  - **Âm thanh** (`#/audio`): danh sách card ngang: tiêu đề, mô tả, người đăng, ngày, `<audio controls preload="metadata">`, tim, xoá; form thêm (tệp audio, tiêu đề, mô tả, người đăng).
  - **Video kỉ niệm** (`#/video`): lưới card video `<video controls preload="metadata">`, caption/meta, tim, xoá; form thêm tương tự; empty state đẹp khi chưa có video.
  - Object URL cho blob được tạo khi render và revoke trong cleanup của route; ảnh lỗi có fallback nhẹ.
  - Mọi text người dùng nhập đều escape; không render HTML.
- Dữ liệu mẫu: tạo 3 SVG meme đơn giản trong `media/samples/` (chữ tiếng Việt vui, phong cách tối/đơn giản, ghi rõ "Mẫu") và 1 WAV ngắn tự tạo (giai điệu nhẹ) trong `media/samples/`. Không dùng ảnh/video ngoài.

### 5. i18n

- Thêm khóa landing (`landing.*`) và media (`media.*`, `catalog.*`, `tabs.*`) cho cả VI và EN; các khóa cũ giữ nguyên. Landing dùng `data-i18n` + `DN.i18n` tương thích định dạng hiện có; ngôn ngữ mặc định VI, lưu `damnay-language`, đồng bộ giữa landing và dashboard.

### 6. Kiểm thử & tài liệu

- Cập nhật bộ test hiện có: các test dashboard đổi `page.goto('/')` → `'/dashboard.html'` (hoặc helper), giữ nguyên các assertion nghiệp vụ; thêm test:
  - Landing: title, h1 "Chào bạn, đây là Đám Này.", thẻ CoreVault, topbar có Thông tin/Discord/VI/Dashboard, 2 nhóm Phát triển & Cộng đồng đủ 4+4 thẻ, link đúng `dashboard.html#/...`, nút Dashboard mở dashboard, đổi VI→EN landing, dropdown Thông tin, `logo/mark.svg` + `logo/damnay.svg` là file logo hiện tại (không bị đổi), không còn xanh lá trong CSS token (`#c6f36a` vắng mặt), `info.html` trỏ `dashboard.html#/about`.
  - Dashboard: nút Danh mục mở drawer với 2 nhóm, Esc đóng + trả focus, chọn mục điều hướng; không còn `.sidebar`/`.bottom-nav`; tab khu vực hoạt động; các test cũ pass.
  - Media: mở Meme thấy 3 seed; thêm meme (stub File bằng Blob + đối tượng file giả như test upload cũ hoặc `DataTransfer` không có → gán `input.files` bằng `new File([...])` + dispatch change — Obscura có File/Blob), thấy card mới + ảnh hiển thị, reload còn; like đổi số; xoá item user; Âm thanh thêm file wav nhỏ (tạo buffer WAV tối thiểu hoặc dùng file mẫu) thấy player; Video thêm file webm giả? (nếu khó tạo video hợp lệ, ít nhất kiểm tra validate loại tệp, empty state, seed count & audio/meme upload; video upload test dùng file mp4 giả với tên .mp4 và kiểm tra card xuất hiện — thẻ `<video>` có thể báo lỗi decode, chấp nhận nếu không có pageerror). Reset xoá media user; malformed/IndexedDB unavailable → fallback/thông báo không crash.
  - Mobile 390px: landing không tràn ngang; dashboard drawer hoạt động; tab cuộn ngang trong khung.
  - Ảnh chụp kiểm tra trực quan desktop/tablet/mobile.
- Cập nhật `README.md`, `sitemap.xml`; `AGENTS.md` là file local gitignored — không đụng.

## Việc còn lại cho người triển khai

- Tạo file mẫu SVG/WAV trong `media/samples/`; render lại `logo/icon-192.png`, `logo/icon-512.png` từ `logo/mark.svg` mới (không sửa SVG).
- Chuyển shell hiện tại sang `dashboard.html`, viết landing, drawer catalog + tabs, media adapter/views, đổi token CSS, i18n, tests, chạy `npm run go`, chụp ảnh kiểm tra.
