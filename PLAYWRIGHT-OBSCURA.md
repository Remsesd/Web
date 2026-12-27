# Playwright + Obscura

Playwright chạy trên **Obscura** (headless browser viết bằng Rust) qua CDP, thay cho Chromium mặc định của Playwright.

## Kiến trúc

| File | Vai trò |
| --- | --- |
| `playwright.config.mjs` | timeout, retries (CI), workers, reporters (list + html + junit) |
| `playwright.obscura.mjs` | tìm `obscura.exe`, spawn `obscura serve` (cổng tạm, 127.0.0.1) + static server, lifecycle & cleanup an toàn |
| `playwright.global-setup.mjs` / `playwright.global-teardown.mjs` | gọi `startObscura()` / `stopObscura()` |
| `scripts/static-server.mjs` | static server HTTP tối giản (Node thuần) phục vụ repo cho test |
| `scripts/go.mjs` | `npm run go`: readiness check (Node, deps, binary Obscura) + chạy test |
| `obscura-test.mjs` | fixture `browser`/`context` qua `connectOverCDP()`; export `test`, `expect`, `siteUrl()` |
| `tests/obscura.spec.mjs` | smoke + behavior tests |

## Vì sao có `obscura-test.mjs`

Playwright Test với `use.connectOptions` dùng `browserType.connect()` — handshake CDP với Obscura bị treo vô hạn (fail im lặng). `chromium.connectOverCDP()` hoạt động ổn định, nên fixture `browser` được override trong `obscura-test.mjs`. **Luôn import `test` từ đó, không import từ `@playwright/test`.**

## Chạy

```bash
npm run go            # khuyến nghị: kiểm tra môi trường + chạy test
npm run test:e2e       # chỉ chạy test
npm run obscura        # server CDP thủ công: ws://127.0.0.1:9222/devtools/browser
```

## Cài đặt Obscura (Windows)

1. Tải `obscura-x86_64-windows.zip` từ https://github.com/h4ckf0r0day/obscura/releases
2. Giải vào `%LOCALAPPDATA%\Obscura` (giữ `obscura.exe`, `obscura-worker.exe` và DLL cùng thư mục)
3. Thư mục đó đã được thêm vào PATH người dùng; hoặc đặt `OBSCURA_EXECUTABLE_PATH`.

Playwright's bundled Chromium đã bị xóa khỏi `%LOCALAPPDATA%\ms-playwright` và không dùng nữa.

## Bảo mật

- CDP server bind `127.0.0.1`, cổng tạm theo từng run; state file (PID + endpoint) nằm trong `%TEMP%`, teardown dọn sạch.
- Không dùng `--allow-file-access`: test phục vụ site qua HTTP local (giống production hơn, an toàn hơn).
- `--allow-private-network` chỉ để Obscura truy cập static server trên `127.0.0.1`.
- Không kill PID lạ: chỉ dừng tiến trình do chính run đó sinh ra; server đang chạy sẵn thì tái sử dụng.

## Hạn chế đã biết của Obscura (so với Chromium)

- Playwright `trace`/`video`: chưa hỗ trợ → tắt trong config.
- Không đo được Core Web Vitals thật, không chạy Lighthouse/axe → nếu cần quality gate đó, làm job CI riêng trên Chromium.
- Cùng một connection CDP thì JS các page chạy tuần tự → `workers >= 2` (mặc định local) tạo connection riêng cho từng worker.
- Font rendering / long-tail CSS có thể khác Chromium → screenshot của Obscura không dùng làm chuẩn pixel.
- **Layout sticky topbar bị tính sai** (nav bị đẩy ra ngoài viewport, width=0) → click chuột thật vào `.nav-toggle`, `.language-toggle`... sẽ treo. Dùng `locator.evaluate((el) => el.click())` cho các phần tử trong topbar; click chuột thật vẫn hoạt động tốt với phần tử layout chuẩn (tham khảo `tests/obscura.spec.mjs`).

## Biến môi trường

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `OBSCURA_WS_ENDPOINT` | (không) | Dùng server ngoài, bỏ qua tự khởi động |
| `OBSCURA_CDP_PORT` | 9222 | Cổng CDP mong muốn |
| `OBSCURA_HTTP_PORT` | 4173 | Cổng static server |
| `OBSCURA_EXECUTABLE_PATH` | `%LOCALAPPDATA%\Obscura\obscura.exe` | Binary Obscura |
