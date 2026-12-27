import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Cổng CDP để tái sử dụng server có sẵn (đổi bằng OBSCURA_CDP_PORT).
const REUSE_PORT = Number(process.env.OBSCURA_CDP_PORT || 9222);
// Cổng HTTP cố định phục vụ site tĩnh cho test (đổi bằng OBSCURA_HTTP_PORT).
export const HTTP_PORT = Number(process.env.OBSCURA_HTTP_PORT || 4173);
const START_TIMEOUT_MS = 20_000;

const STATE_FILE = path.join(
  os.tmpdir(),
  `playwright-obscura-${createHash('sha1').update(process.cwd()).digest('hex').slice(0, 8)}.json`,
);

const staticServerScript = fileURLToPath(new URL('./scripts/static-server.mjs', import.meta.url));

let cdpChild = null; // tiến trình obscura do run này sinh ra
let httpChild = null; // tiến trình static server do run này sinh ra

function cdpWs(port) {
  return `ws://127.0.0.1:${port}/devtools/browser`;
}

function readState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return null;
  }
}

function writeState(data) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(data), 'utf8');
}

function clearState() {
  fs.rmSync(STATE_FILE, { force: true });
}

function killPid(pid) {
  try {
    process.kill(pid);
  } catch {
    /* tiến trình đã thoát */
  }
}

function killChildren() {
  if (cdpChild) {
    cdpChild.kill();
    cdpChild = null;
  }
  if (httpChild) {
    httpChild.kill();
    httpChild = null;
  }
}

// Crash-safety: dọn tiến trình con nếu runner thoát đột ngột.
process.once('exit', killChildren);

function resolveBinary() {
  if (process.env.OBSCURA_EXECUTABLE_PATH) return process.env.OBSCURA_EXECUTABLE_PATH;
  const local = path.join(process.env.LOCALAPPDATA || '', 'Obscura', 'obscura.exe');
  return fs.existsSync(local) ? local : 'obscura';
}

async function cdpAlive(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/json/version`, {
      signal: AbortSignal.timeout(500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function httpAlive() {
  try {
    const res = await fetch(`http://127.0.0.1:${HTTP_PORT}/`, {
      signal: AbortSignal.timeout(500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

async function startCdpServer() {
  if (process.env.OBSCURA_WS_ENDPOINT) {
    console.log(`[obscura] dùng server ngoài: ${process.env.OBSCURA_WS_ENDPOINT}`);
    return { wsEndpoint: process.env.OBSCURA_WS_ENDPOINT, pid: null };
  }

  // Tái sử dụng server Obscura đang chạy (ví dụ `npm run obscura`) — không kill PID lạ.
  if (await cdpAlive(REUSE_PORT)) {
    console.log(`[obscura] tái dùng server đang chạy tại ${cdpWs(REUSE_PORT)}`);
    return { wsEndpoint: cdpWs(REUSE_PORT), pid: null };
  }

  const port = process.env.OBSCURA_CDP_PORT ? REUSE_PORT : await freePort();
  const binary = resolveBinary();
  console.log(`[obscura] khởi động: ${binary} serve --port ${port} --allow-private-network`);

  let stderrTail = '';
  cdpChild = spawn(binary, ['serve', '--port', String(port), '--allow-private-network'], {
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  cdpChild.stderr?.on('data', (chunk) => {
    stderrTail = (stderrTail + chunk.toString()).slice(-2000);
  });

  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (cdpChild.exitCode !== null) {
      const code = cdpChild.exitCode;
      killChildren();
      throw new Error(
        `[obscura] server thoát ngay khi khởi động (code ${code}).\n` +
          `Stderr: ${stderrTail.trim() || '(trống)'}\n` +
          `Gợi ý: kiểm tra OBSCURA_EXECUTABLE_PATH, hoặc tải Obscura từ ` +
          `https://github.com/h4ckf0r0day/obscura/releases (bản Windows x86_64, giải vào %LOCALAPPDATA%\\Obscura).`,
      );
    }
    if (await cdpAlive(port)) {
      console.log(`[obscura] CDP sẵn sàng: ${cdpWs(port)}`);
      return { wsEndpoint: cdpWs(port), pid: cdpChild.pid };
    }
    await new Promise((r) => setTimeout(r, 100));
  }

  killChildren();
  throw new Error(
    `[obscura] không kết nối được CDP sau ${START_TIMEOUT_MS / 1000}s.\n` +
      `Stderr: ${stderrTail.trim() || '(trống)'}`,
  );
}

async function startStaticServer() {
  if (await httpAlive()) {
    console.log(`[static-server] tái dùng http://127.0.0.1:${HTTP_PORT}/`);
    return { pid: null };
  }

  httpChild = spawn(process.execPath, [staticServerScript, String(HTTP_PORT)], {
    stdio: 'ignore',
  });

  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const code = httpChild.exitCode;
    if (code !== null) {
      httpChild = null;
      throw new Error(
        `[static-server] thoát ngay khi khởi động (code ${code}). ` +
          `Cổng ${HTTP_PORT} có thể bị chiếm — đặt OBSCURA_HTTP_PORT sang cổng khác rồi chạy lại.`,
      );
    }
    if (await httpAlive()) {
      console.log(`[static-server] http://127.0.0.1:${HTTP_PORT}/ sẵn sàng`);
      return { pid: httpChild.pid };
    }
    await new Promise((r) => setTimeout(r, 100));
  }

  killChildren();
  throw new Error(`[static-server] không sẵn sàng sau ${START_TIMEOUT_MS / 1000}s trên cổng ${HTTP_PORT}`);
}

/** globalSetup: khởi động CDP server + static server, ghi state file cho test worker đọc. */
export async function startObscura() {
  try {
    const cdp = await startCdpServer();
    const http = await startStaticServer();
    writeState({
      wsEndpoint: cdp.wsEndpoint,
      cdpPid: cdp.pid,
      httpPid: http.pid,
      httpPort: HTTP_PORT,
    });
  } catch (err) {
    killChildren();
    clearState();
    throw err;
  }
}

/** globalTeardown: chỉ dừng tiến trình do run này sinh ra; server có sẵn thì giữ nguyên. */
export function stopObscura() {
  const state = readState();
  killChildren();
  if (state) {
    if (state.cdpPid) killPid(state.cdpPid);
    if (state.httpPid) killPid(state.httpPid);
  }
  clearState();
}

/** Cho test worker đọc endpoint sau khi globalSetup đã chạy xong. */
export async function getObscuraInfo() {
  if (process.env.OBSCURA_WS_ENDPOINT) {
    return { wsEndpoint: process.env.OBSCURA_WS_ENDPOINT, httpPort: HTTP_PORT };
  }
  const state = readState();
  if (state?.wsEndpoint) {
    return { wsEndpoint: state.wsEndpoint, httpPort: state.httpPort ?? HTTP_PORT };
  }
  return { wsEndpoint: cdpWs(REUSE_PORT), httpPort: HTTP_PORT };
}
