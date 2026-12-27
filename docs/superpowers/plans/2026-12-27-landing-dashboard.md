# Kế hoạch: Landing công khai + Dashboard thu gọn + Media cộng đồng

Spec: `docs/superpowers/specs/2026-12-27-landing-dashboard-design.md`

## Việc

1. **Assets mẫu**: `media/samples/meme-1..3.svg`, `media/samples/chime.wav` (tự tạo, không ngoài).
2. **`i18n.js`**: thêm khóa `landing.*`, `catalog.*`, `tabs.label`, `sub.community.memes|audio|video`, `media.*` cho VI + EN; cập nhật `about.dataBody/resetBody`, `home.community.note`.
3. **`dashboard.html`**: từ `index.html` cũ; bỏ sidebar + bottom-nav; topbar có nút Danh mục + brand + context + search + lang + profile; thêm `#area-tabs`, `#catalog-layer/#catalog-drawer`; nạp thêm `media.js`.
4. **`index.html` + `landing.js`**: landing công khai (topbar, hero, thẻ Đang làm, 2 khu Phát triển / Cộng đồng, Về Đám Này, Liên hệ, footer); dropdown Thông tin + ngôn ngữ; i18n VI/EN dùng `DN.i18n`.
5. **`media.js`**: adapter IndexedDB `DN.media` (`list`, `add`, `remove`, `toggleLike`, `reset`), seed 3 meme + 1 audio, kiểm tra loại/dung lượng ở UI.
6. **`data.js`**: thêm sub `#/memes`, `#/audio`, `#/video` vào khu vực community (cho tabs + catalog).
7. **`app.js`**: `renderCatalog`, `renderTabs`, mở/đóng drawer (Esc, focus trap, trả focus); route `memes|audio|video`; `renderMediaPage` + `bindMediaPage`; search entries; reset xoá IndexedDB media; bỏ code sidebar/bottom-nav.
8. **`main.css`**: token xanh nước biển/tối (bỏ hết xanh lá), CSS catalog drawer + area tabs + media views + landing `.lp-*`, responsive + reduced motion.
9. **Phụ trợ**: `info.html` → `dashboard.html#/about`; `sitemap.xml`, `README.md`, `_headers` (`img-src blob:`, `media-src blob:`), `manifest.json` theme màu mới.
10. **Tests**: cập nhật `tests/obscura.spec.mjs` (dashboard đi qua `/dashboard.html`), thêm test landing, catalog/tabs, media upload/like/delete/persist/reset, mobile; chạy `npm run go`, chụp ảnh kiểm tra.

## Kiểm chứng

- `npm run go` xanh toàn bộ.
- Ảnh chụp 1440×900, 820×1180, 390×844: landing, dashboard, drawer mở, memes/audio/video.
- Không còn `#c6f36a` trong CSS.
