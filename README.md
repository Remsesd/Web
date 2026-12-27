# Đám Này — web

Bản mẫu giao diện tĩnh cho hệ sinh thái Đám Này: Game, AI, Cộng đồng, Dự án và Cập nhật.
Chạy hoàn toàn trong trình duyệt (HTML/CSS/JS thuần, không build, không backend); dữ liệu mẫu lưu trong `localStorage`, riêng meme/âm thanh/video lưu trong IndexedDB trên thiết bị.

## Chạy thử

Mở `index.html` qua một static server bất kỳ, hoặc chạy bộ kiểm thử Obscura:

```bash
npm install
npm run go
```

## Cấu trúc

- `index.html` + `landing.js` — trang chủ công khai (giới thiệu, tách Phát triển / Cộng đồng)
- `dashboard.html` + `app.js` — Dashboard SPA (danh mục dạng drawer, tab khu vực, tìm kiếm, nội dung)
- `media.js` — adapter meme/âm thanh/video (IndexedDB, thay bằng API sau này)
- `brand.js` — tên, khẩu hiệu, logo, liên kết thương hiệu
- `i18n.js` — từ điển Việt/Anh và bộ chọn ngôn ngữ
- `data.js` — nội dung: khu vực, game, dự án, cập nhật mẫu, bài cộng đồng mẫu
- `game.js` — game mẫu Signal Pairs
- `main.css` — hệ thống thiết kế, responsive, reduced-motion
- `media/samples/` — meme và âm thanh mẫu
- `tests/` — kiểm thử Playwright qua Obscura (xem `PLAYWRIGHT-OBSCURA.md`)
- `logo/`, `manifest.json` — nhận diện thương hiệu và icon PWA
- `info.html` — chuyển hướng tĩnh về `dashboard.html#/about`

> Mọi dữ liệu (bài viết, meme, âm thanh, video, hội thoại AI, kỷ lục game) chỉ mang tính mô phỏng cục bộ trên thiết bị, không gửi lên máy chủ.
