# BÁO CÁO AUDIT PLAYWRIGHT + OBSCURA
**Workspace:** C:\Users\admin\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\CoreVault\web  
**Ngày:** Sat Dec 26 2026  
**Mục đích:** SDET/Test Architect review cho "ultimate agent web development"

---

## 1. Server lifecycle

| # | Vấn đề | File:Đoạ | Mức độ | Fix chuyên gia |
|---|--------|----------|--------|----------------|
| 1 | `globalSetup`/`globalTeardown` **không có xử lý lỗi** — nếu `startObscura()` ném lỗi, test process thoát không cleanup; `stopObscura()` im lặng bỏ qua file state bị thiếu. | `playwright.global-setup.mjs:3-4`, `playwright.global-teardown.mjs:3-4` | **Cao** | Bọc `startObscura()` trong try/catch trong `globalSetup`, ghi log lỗi. Trong `globalTeardown`, luôn thử cleanup bất kể state file có tồn tại không, dùng `process.kill` với SIGTERM sau bởi SIGKILL sau giai đoạn dừng. |
| 2 | **Race condition khi cleanup quá trình lỗi cũ** — `startObscuda()` đọc PID từ state file, kill, sau đó chờ 3s kiểm tra `isServing()`. Nếu process đã thoát, `killPid` ném (được catch im lặng), sau đó `isServier()` có thể fetch HTTP từ port do process khác sở hữu, sai lầm cho Obscura đang chạy. | `playwright.obscura.mjs:49-59` | **Cao** | Sau khi kill PID, xác nhận process đã chết với `proc.killed` hay `process.kill(pid, 0)` trước khi xét đây vẫn đang chạy. Thêm delay nhỏ sau kill trước vòng chờ. |
| 3 | **Không có xử lý xung đột port** — nếu port 9222 đã được sử dụng, Obscura thất bại bind nhưng code chỉ kiểm tra `isServier()` (HTTP 200), không kiểm tra Obscura có thực sự bind port không. CI runner có thể đã dùng port 9222. | `playwright.obscura.mjs:83-96`, `package.json:9` | **Trung bình** | Cho port có thể cấu hình qua `OBSCURA_CDP_PORT`. Trước khi start Obscura, kiểm tra port đã được dùng (ví dụ `net.connect` hay thử fetch version endpoint — nếu phản hồi với server không phải Obscura, báo lỗi). Cho `OBSCURA_CDP_PORT` ghi đè trong CI. |
| 4 | **An toàn cho parallel test không được xem xét** — `globalSetup`/`globalTeardown` chạy một lần trên mỗi test process. Với `--workers > 1`, có thể nhiều instance Obscura start cùng port, hoặc một worker start chặn worker khác. Không có cơ chế phối soát. | `playwright.config.mjs:3-6`, `playwright.obscura.mjs:45-97` | **Trung bình** | Sử dụng pattern `globalSetup`/`globalTeardown` với `expect.workers`: chỉ start Obscura trên main worker (`process.env.PW_WORKER_ID === undefined`), hoặc dùng file lock/docutex. Đặt ghi chú rằng workers chia sẻ một instance Obscura. |
| 5 | **Holes友好 CI** — không có cấu hình headless, kiểm tra `isServier()` HTTP có thể thất bại trong CI mạng bị giới hạn. Không có artifact giữ log Obscura. | `playwright.obscura.mjs:64-75`, `AGENTS.md:8` | **Thấp** | Thêm cờ `--headless` dựa trên biến `CI`. Giữ lại stdout/stderr Obscura thành file tạm cho debug. Kiểm tra biến môi trường `CI` trong `startObscura()`. |

---

## 2. CDP/Obscura compatibility

| # | Vấn đề | File:Đoạ | Mức độ | Fix chuyên gia |
|---|--------|----------|--------|----------------|
| 1 | **Timeout `connectOverCDP` cố định 30s** — có thể quá ngắn trên máy chậm/mạng chậm, quá dài trên CI. Không có điều chỉnh động. | `obscura-test.mjs:9` | **Cao** | Trích timeout ra `OBSCURA_CDP_TIMEOUT` env variable, mặc định 60s. Thêm vòng kiểm tra sức khỏe sau khi connect thay vì timeout cố định. |
| 2 | **Trace/screenshot/video không được hỗ trợ** — `connectOverCDP` kết nối đến session CDP có sẵn; `browser.newContext()` và `page` chưa có cấu hình trace/video/screenshot. Trace sẽ rỗng, video không capture, screenshot có thể thất bại trên một số hoạt động. | `obscura-test.mjs:8-22`, `playwright.config.mjs:3-6` | **Cao** | Nếu trace/video cần thiết, launch browser thật thay vì CDP. Nếu CDP bắt buộc, chấp nhận các chỗ trống này và cấu hình `page.screenshot({ path })` thủ công. cho dự án mới xem xét xem CDP + Obscura có phù hợp không. |
| 3 | **`--allow-private-network` và `--allow-file-access` có tác dụng bảo mật** — các cờ này mở rộng cho toàn bộ processus Obscura. `--allow-private-network` tung ra các dịch vụ LAN; `--allow-file-access` cho phép đọc bất kỳ file local nào. Nếu Obscura được expose qua mạng, đây là lỗ hổng. | `playwright.obscura.mjs:70-71`, `package.json:9` | **Trung bình** | Thêm ghi chú Obscura `--no-allow-private-network`/`--no-allow-file-access` khi không cần. Ghi chép tại sao các cờ này cần thiết (test `file://` và `localhost`). Trong CI sản xuất, cân cứ chạy Obscura không có các cờ này và dùng dữ liệu mock thay vào. |
| 4 | **Không có kiểm tra phiên bản protococol CDP** — Obscura 0.2.9 protococol CDP có thể khác chromium-core dùng bởi Playwright 1.66.1. Thiếu `goaway`/setup session có thể gây silent failures. | `playwright.obscura.mjs:8-9`, `obscura-test.mjs:9` | **Trung bình** | Thêm `connectOverCDP`probe: sau khi connect, gửi `Page.getVersion` và validate chuỗi version khớp mong đợi. Log cảnh báo nếu không khớp. |
| 5 | **Không có trace mặc định** — Không có `trace: 'on'` hay `trace: 'on-first-retry'`, debug test thất bại khi dùng CDP là khó khăn. | `playwright.config.mjs:3-6` | **Trung bình** | Thêm `trace: 'on-first-retry'` vào `use` config trong `playwright.config.mjs`. Kết hợp với `outputDir` để giữ trace. |

---

## 3. Test architecture

| # | Vấn đề | File:Đoạ | Mức độ | Fix chuyên gia |
|---|--------|----------|--------|----------------|
| 1 | **Không có reporters được cấu hình** — chỉ reporter console mặc định. Không có JUnit XML cho CI, không có HTML report (`playwright-report`). | `playwright.config.mjs:1-6` | **Cao** | Thêm reporters: `['list', ['junit', { outputFile: 'test-results/results.xml' }], ['html', { outputDir: 'test-results/html' }]]`. Đã có `outputDir: 'test-results/'` đang tồn tại. |
| 2 | **Chưa có timeout test hay estrategia retry** — test thất bại sẽ treo cho đến timeout hệ thống. Không có cấu hình `retries`. | `playwright.config.mjs:1-6` | **Cao** | Thêm `retries: process.env.CI ? 2 : 0` và `testTimeout: 30_000` và `expectTimeout: 5_000` vào `use` config. |
| 3 | **Workers không được cấu hình** — chỉ thực thi đơn luồng. Không có parallelism cho feedback nhanh. | `playwright.config.mjs:1-6` | **Trung bình** | Thiết lập `workers: process.env.CI ? 4 : 1` hoặc `workers: '80%'` của CPU cores. Đảm bảo ràng buộc single-port Obscura được hiểu. |
| 4 | **Trace khi thất bại đang bị thiếu** — Không có trace, không thể debug test thất bại khi dùng CDP. | `playwright.config.mjs:1-6` | **Trung bình** | Thêm `trace: 'on-first-retry'` vào `use`. Kết hợp với `outputDir` để giữ trace. |
| 5 | **Cấu hình video vắng vẻ** — Video có thể không hoạt động với `connectOverCDP`; không có config `off`/`skip` rõ ràng. | `playwright.config.mjs:1-6` | **Thấp** | Thiết lập `video: 'off'` (tiết kiệm tài nguyên) hoặc `video: 'retain-on-failure'` nếu cần cho debug. |

---

## 4. Dependency hygiene

| # | Vấn đề | File:Đoạ | Mức độ | Fix chuyên gia |
|---|--------|----------|--------|----------------|
| 1 | **`@playwright/test` v1.66.1 quá cũ (xuất phát năm 2024, nay là cuối 2026)** — bỏ lỡ patch bảo mật, tính năng mới, các fix tương thích Obscura. | `package.json:24` | **Cao** | Nâng cấp lên `@playwright/test` phiên bản mới nhất (ví dụ `^1.47.x` -- kiểm tra phiên bản mới nhất tương thích Node 24). Chạy `npm update @playwright/test` và kiểm tra test vẫn chạy với Obscura. |
| 2 | **Không có `optionalDependencies`** — nếu binary Obscura bị thiếu, install có thể thành công im lặng nhưng test sẽ thất bại. | `package.json:18` | **Trung bình** | Thêm `optionalDependencies` nếu phân phối dự án, hoặc đảm bảo `OBSCURA_EXECUTABLE_PATH` là bắt buộc theo docs. |
| 3 | **Không có audit lockfile** — `package-lock.json` có tồn tại nhưng `"type": "commonjs"` có thể ảnh hưởng giải quyết module của `.mjs` files. Xác nhận `import` syntax hoạt động. | `package.json:18` | **Thấp** | Giữ `"type": "module"` (`.mjs` files đã dùng import) hoặc đảm bảo tất cả imports tương thích. File `.mjs` hiện tại dùng `import` đã hoạt động với `"type": "commonjs"` nhờ phần mở rộng `.mjs`. |
| 4 | **Scripts chỉ cơ bản** — chỉ `test`, `test:e2e`, `obscura`. Không có `build`, `lint`, `typecheck` hoặc `prepare`. | `package.json:6-9` | **Thấp** | Thêm `build`, `lint`, `test:only` scripts cho ergonomics developer. |
| 5 | **Không có `engines` field** — không có chỉ định phiên bản Node.js. Node 24 có thể có vấn đề tương thích với các deps cũ. | `package.json:1-2` | **Thấp** | Thêm `"engines": { "node": ">=20.0.0" }` hoặc điều chỉnh Node version. |

---

## 5. Agent ergonomics

| # | Vấn đề | File:Đoạ | Mức độ | Fix chuyên gia |
|---|--------|----------|--------|----------------|
| 1 | **AGENTS.md chưa đầy đủ** — thiếu yêu cầu phiên bản Node.js, hướng dẫn download/install Obscura, cách override `OBSCURA_EXECUTABLE_PATH`. New agent không thểตั้ง up environment từ con số. | `AGENTS.md:1-15` | **Cao** | Mở rộng AGENTS.md với: `Node.js >= 20`, cách download Obscura 0.2.9 (`%LOCALAPPDATA%\Obscura\obscura.exe`), `OBSCURA_EXECUTABLE_PATH` override, `OBSCURA_CDP_PORT`, `OBSCURA_WS_ENDPOINT`. Thêm phần "Getting Started". |
| 2 | **Import pattern là "bí mật"** — new agent phải biết import `{ test, expect }` từ `./obscura-test.mjs` chứ không phải `@playwright/test`. Lý do (`browserType.connect()` treo khi tay CDP Obscura) chỉ có trong code comment, không có trong docs onboarding. | `obscura-test.mjs:1`, `AGENTS.md:11` | **Cao** | Thêm phần "Test Import Pattern" trong AGENTS.md: Luôn import từ `./obscura-test.mjs`. Nếu dùng Playwright thuần, dùng `chromium.connectOverCDP()` chứ không dùng `browserType.connect()`. |
| 3 | **Đường Obscura phụ thuộc `%LOCALAPPDATA%\Obscura` trong PATH** — nếu PATH new agent không có Obscura, họ phải set `OBSCURA_EXECUTABLE_PATH`. Không có fallback hay script detection. | `playwright.obscura.mjs:28-31`, `AGENTS.md:8` | **Trung bình** | Thêm script kiểm tra Obscura và in ra WS endpoint. Ghi rõ `OBSCURA_EXECUTABLE_PATH` trong docs. |
| 4 | **Không có "environment setup" onboarding** — new agent clone repo, chạy `npm install`, rồi làm sao? Obscura có thể chưa chạy. Không có `npm run setup` hay `npm run doctor`. | `package.json:6-10`, `AGENTS.md:5-14` | **Trung bình** | Thêm `npm run setup` kiểm tra Obscura existence, install nếu cần, in ra connection info. Thêm `npm run doctor` cho diagnostics. |
| 5 | **Skills system thiếu hướng dẫn Obscura/Playwright** — `skills-lock.json` có skills frontend/GSAP nhưng không có skill web-automation/Playwright/Obscura. | `skills-lock.json` | **Thấp** | Xét thêm skill `playwright-obscura` hoặc tham chiếu audit này vào các skills có sẵn. |

---

## TỔNG KẾT: Top-5 Ưu tiên cho "Ultimate Agent Web Automation Setup"

1. **Xử lý lỗi & độ tin cậy CI trong globalSetup/globalTeardown** — Thêm try/catch, cleanup process đúng đắn, phát hiện xung đột port. (Critical cho tính tin cậy CI)
2. **Reporters, timeout, và estrategia retry** — Cấu hình JUnit XML, HTML report, `retries`, `testTimeout`, `trace: 'on-first-retry'`. (Critical cho feedback loop CI)
3. **Nâng cấp `@playwright/test` lên phiên bản mới nhất** — Patch bảo mật, cải API, tương thích Obscura. (High — cho phép các fix trong tương lai)
4  **Mở rộng AGENTS.md và onboarding** — Đặt phiên bản Node, hướng dẫn cài Obscura, import patterns, diagnostics môi trường cho new agent. (High — giảm nghịch mặt onboarding)
5. **Hàng rào tương thích CDP/Obscura** — Timeout `connectOverCDP` có thể cấu hình, tài liệu bảo mật cho `--allow-private-network`/`--allow-file-access`, và đánh giá strategy trace/video. (Medium — ngăn chặn silent failures và bảo mật surprises)