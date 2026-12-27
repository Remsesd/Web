// Onboarding 1 lệnh: kiểm tra môi trường rồi chạy toàn bộ Playwright test qua Obscura.
// Cách chạy: npm run go  (hoặc npm run go -- --reporter=line)
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const problems = [];

const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor < 18) problems.push(`Cần Node >= 18 (đang dùng ${process.versions.node}).`);

const playwrightCli = path.join(process.cwd(), 'node_modules', 'playwright', 'cli.js');
if (!existsSync(playwrightCli)) problems.push('Chưa cài dependencies — chạy: npm install');

let obscura = process.env.OBSCURA_EXECUTABLE_PATH;
if (!obscura && process.platform === 'win32') {
  const local = path.join(process.env.LOCALAPPDATA || '', 'Obscura', 'obscura.exe');
  if (existsSync(local)) obscura = local;
}
if (!obscura) {
  const probe = spawnSync('obscura', ['--version'], { shell: process.platform === 'win32' });
  if (probe.status === 0) obscura = 'obscura (trên PATH)';
}
if (!obscura) {
  problems.push(
    'Không tìm thấy obscura.exe — tải bản Windows x86_64 từ ' +
      'https://github.com/h4ckf0r0day/obscura/releases, giải vào %LOCALAPPDATA%\\Obscura, ' +
      'hoặc đặt biến OBSCURA_EXECUTABLE_PATH.',
  );
}

if (problems.length > 0) {
  console.error('❌ Chưa sẵn sàng:');
  for (const p of problems) console.error(`   - ${p}`);
  process.exit(1);
}

console.log('✅ Môi trường sẵn sàng:');
console.log(`   Node ${process.versions.node}`);
console.log(`   Obscura: ${obscura}`);
console.log(`   Static server test: http://127.0.0.1:${process.env.OBSCURA_HTTP_PORT || 4173}/`);
console.log('▶ Chạy Playwright test...\n');

const result = spawnSync(process.execPath, [playwrightCli, 'test', ...process.argv.slice(2)], {
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
