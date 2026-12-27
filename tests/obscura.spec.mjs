import { expect, test } from '../obscura-test.mjs';

test.setTimeout(45_000);

// Fixed/sticky chrome can be mis-laid-out in Obscura for real mouse clicks.
// JS click still exercises the handler and aria state; real clicks are used on
// normal-flow content (hero CTA, game board, forms, post cards).
async function jsClick(locator) {
  await locator.evaluate((el) => el.click());
}

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push('console: ' + msg.text());
  });
  return errors;
}

// Obscura lacks DataTransfer, so locator.setInputFiles() cannot run here.
// Build a real File in the page and dispatch change like a file picker would.
async function chooseFile(page, selector, options) {
  await page.evaluate(
    async ({ selector, options }) => {
      const input = document.querySelector(selector);
      let file;
      if (options.fetchUrl) {
        const buf = await (await fetch(options.fetchUrl)).arrayBuffer();
        file = new File([buf], options.name, { type: options.type });
      } else if (options.base64) {
        const bin = atob(options.base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        file = new File([bytes], options.name, { type: options.type });
      } else {
        file = new File([new Uint8Array(options.size || 16)], options.name, { type: options.type });
      }
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      input.dispatchEvent(new Event('change', { bubbles: true }));
    },
    { selector, options }
  );
}

const PNG_1PX =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=';

test('dashboard home: shell, catalog, ecosystem overview and real CTA click', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/dashboard.html');

  await expect(page).toHaveTitle(/Đám Này/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.locator('.brand--top .brand__name')).toHaveText('Đám Này');
  await expect(page.locator('#catalog-toggle')).toBeVisible();
  await expect(page.locator('h1')).toContainText('Game, AI, cộng đồng');
  await expect(page.locator('.snapshot__row')).toHaveCount(5);
  await expect(page.locator('.feature-grid .module')).toHaveCount(5);

  for (const area of ['games', 'ai', 'community', 'projects', 'updates']) {
    await expect(page.locator(`.module--${area}`)).toBeVisible();
  }
  await expect(page.locator('.game-preview__tile')).toHaveCount(8);
  await expect(page.locator('.mini-media__row')).toHaveCount(3);
  await expect(page.locator('#catalog-nav .catalog-group')).toHaveCount(2);
  await expect(page.locator('#catalog-nav .catalog-link')).toHaveCount(10);
  await expect(page.locator('#catalog-nav .catalog-link[href="#/"]')).toHaveClass(/is-active/);
  await expect(page.locator('#catalog-nav .catalog-link[href="#/"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#area-tabs')).toBeHidden();
  await expect(page.locator('#catalog-layer')).toBeHidden();

  // Positive control: real mouse click on normal-flow content.
  await page.locator('.hero .btn--primary').click();
  await expect(page).toHaveURL(/#\/games\/signal-pairs$/);
  await expect(page.locator('#game-mount .sp__board')).toBeVisible();
  await expect(page.locator('#area-tabs a.is-active')).toHaveText('Signal Pairs');
  expect(errors).toEqual([]);
});

test('language: VI → EN translates UI and replies, persists after reload', async ({ page }) => {
  await page.goto('/dashboard.html');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');

  await jsClick(page.locator('.lang-switch button[data-lang="en"]'));
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toContainText('Games, AI, community and software');
  await expect(page.locator('.catalog-link[href="#/games"]')).toContainText('Games');
  await expect(page.locator('.snapshot__head h2')).toHaveText('Ecosystem map');
  await expect(page.locator('.lang-switch button[data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toContainText('Games, AI, community and software');
  await expect(page.locator('.topbar__context')).toContainText('Overview');

  // AI mock replies are re-rendered in the selected language.
  await page.goto('/dashboard.html#/ai');
  await page.locator('.suggestion').first().click();
  await expect(page.locator('.msg--bot:not(.msg--typing) .msg__bubble')).toHaveCount(1);
  await expect(page.locator('.msg--bot:not(.msg--typing) .msg__bubble').first()).toContainText('Đám Này is an independent technology ecosystem');
  await jsClick(page.locator('.lang-switch button[data-lang="vi"]'));
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.locator('.msg--bot:not(.msg--typing) .msg__bubble').first()).toContainText('Đám Này là hệ sinh thái công nghệ độc lập');
  // User message is kept verbatim.
  await expect(page.locator('.msg--user .msg__bubble').first()).toContainText('What is Đám Này?');
});

test('navigation: catalog drawer groups, area tabs and topbar context', async ({ page }) => {
  await page.goto('/dashboard.html');

  // Catalog drawer opens from the topbar button and splits dev / community.
  await jsClick(page.locator('#catalog-toggle'));
  await expect(page.locator('#catalog-layer')).toBeVisible();
  await expect(page.locator('#catalog-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#catalog-nav .catalog-group')).toHaveCount(2);
  await expect(page.locator('#catalog-nav .catalog-label').nth(0)).toHaveText('Phát triển');
  await expect(page.locator('#catalog-nav .catalog-label').nth(1)).toHaveText('Cộng đồng');
  await expect(page.locator('#catalog-nav .catalog-link[href="#/memes"]')).toBeVisible();

  const expectations = [
    ['#/games', 'Game'],
    ['#/ai', 'AI'],
    ['#/community', 'Cộng đồng'],
    ['#/projects', 'Dự án'],
    ['#/updates', 'Cập nhật'],
  ];
  for (const [href, title] of expectations) {
    if (await page.locator('#catalog-layer').isHidden()) await jsClick(page.locator('#catalog-toggle'));
    await jsClick(page.locator(`#catalog-nav .catalog-link[href="${href}"]`));
    await expect(page.locator('#catalog-layer')).toBeHidden();
    await expect(page).toHaveURL(new RegExp(href.replace(/[#/]/g, '\\$&') + '$'));
    await expect(page.locator('#view h1')).toHaveText(title);
    await expect(page.locator(`#catalog-nav .catalog-link[href="${href}"]`)).toHaveClass(/is-active/);
    await expect(page.locator('.topbar__where')).toHaveText(title);
    await expect(page.locator('#area-tabs')).toBeVisible();
  }

  // Area tabs replace the per-area submenu; they follow the current area.
  await page.goto('/dashboard.html#/community');
  await expect(page.locator('#area-tabs .area-tab')).toHaveCount(6);
  await expect(page.locator('#area-tabs .area-tab.is-active')).toHaveText('Bảng tin');
  await jsClick(page.locator('#area-tabs a[href="#/memes"]'));
  await expect(page).toHaveURL(/#\/memes$/);
  await expect(page.locator('#view h1')).toHaveText('Meme');
  await expect(page.locator('#area-tabs a[href="#/memes"]')).toHaveClass(/is-active/);
  await expect(page.locator('#catalog-nav .catalog-link[href="#/memes"]')).toHaveClass(/is-active/);
  await expect(page.locator('.topbar__where')).toHaveText('Cộng đồng');

  await page.goto('/dashboard.html#/games/upload');
  await expect(page.locator('#view h1')).toContainText('Tải game lên');
  await expect(page.locator('#area-tabs a[href="#/games/upload"]')).toHaveClass(/is-active/);
  await expect(page.locator('#area-tabs a[href="#/games/upload"]')).toHaveAttribute('aria-current', 'page');

  await page.goto('/dashboard.html#/about');
  await expect(page.locator('#view h1')).toHaveText('Giới thiệu & dữ liệu mẫu');
  await expect(page.locator('#catalog-about')).toHaveClass(/is-active/);
  await expect(page.locator('#area-tabs')).toBeHidden();
  await expect(page.locator('#catalog-nav .catalog-link.is-active')).toHaveCount(0);

  await page.goto('/dashboard.html#/does-not-exist/nope');
  await expect(page.locator('.notfound-code')).toHaveText('404');
  await expect(page.locator('#view h2')).toHaveText('Không tìm thấy trang');
});

test('search: opens, filters all content, Enter opens first result, Esc closes', async ({ page }) => {
  await page.goto('/dashboard.html');
  await jsClick(page.locator('#search-open'));
  await expect(page.locator('#search-layer')).toBeVisible();
  await expect(page.locator('#search-input')).toBeFocused();
  await expect(page.locator('.search-result').first()).toBeVisible();

  await page.locator('#search-input').fill('corevault');
  await expect(page.locator('.search-result')).toHaveCount(2);
  await expect(page.locator('.search-result').first()).toContainText('CoreVault');

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/projects\/corevault$/);
  await expect(page.locator('#search-layer')).toBeHidden();
  await expect(page.locator('#view h1')).toHaveText('CoreVault');

  await jsClick(page.locator('#search-open'));
  await page.locator('#search-input').fill('zzzz-nothing');
  await expect(page.locator('.empty-state')).toContainText('Không tìm thấy kết quả');
  await page.keyboard.press('Escape');
  await expect(page.locator('#search-layer')).toBeHidden();
});

test('games library: search, category/status filters, empty state, unavailable game', async ({ page }) => {
  await page.goto('/dashboard.html#/games');
  await expect(page.locator('.game-row')).toHaveCount(3);
  await expect(page.locator('#games-count')).toHaveText('3 game');
  await expect(page.locator('.feature-game')).toContainText('Signal Pairs');

  await page.locator('#games-search').fill('signal');
  await expect(page.locator('.game-row')).toHaveCount(1);
  await expect(page.locator('.game-row h3')).toHaveText('Signal Pairs');
  await page.locator('#games-search').fill('');

  await page.locator('[data-gcat="experimental"]').click();
  await expect(page.locator('.game-row')).toHaveCount(1);
  await expect(page.locator('.game-row h3')).toHaveText('Ý tưởng game tiếp theo');
  await expect(page.locator('.game-row .pill')).toContainText('Ý tưởng');

  await page.locator('#games-search').fill('khong-co-game-nay');
  await expect(page.locator('.empty-state')).toContainText('Không tìm thấy game');
  await page.locator('[data-gclear]').click();
  await expect(page.locator('.game-row')).toHaveCount(3);
  await expect(page.locator('#games-search')).toHaveValue('');

  await page.locator('#games-status').selectOption('planned');
  await expect(page.locator('.game-row')).toHaveCount(1);
  await expect(page.locator('.game-row h3')).toHaveText('Khu game cộng đồng');

  await page.goto('/dashboard.html#/games/community-games');
  await expect(page.locator('#view h1')).toHaveText('Khu game cộng đồng');
  await expect(page.locator('.unavailable-panel')).toContainText('Chưa có bản chơi');
  await expect(page.locator('.sp__board')).toHaveCount(0);
  await expect(page.locator('.view-game .pill')).toContainText('Đang lên kế hoạch');
});

test('game: playable Signal Pairs, matching, win state, best score persistence, restart', async ({ page }) => {
  await page.goto('/dashboard.html#/games/signal-pairs');
  const cards = page.locator('.sp-card');
  await expect(cards).toHaveCount(16);
  await expect(page.locator('[data-sp="best"]')).toHaveText('Chưa có');

  // Work out the shuffled layout from data-symbol and match by symbol.
  const layout = await cards.evaluateAll((els) => els.map((el) => el.dataset.symbol));
  const groups = {};
  layout.forEach((sym, i) => (groups[sym] = groups[sym] || []).push(i));
  const pairs = Object.values(groups);
  expect(pairs).toHaveLength(8);
  pairs.forEach((g) => expect(g).toHaveLength(2));

  // Real clicks for the first pair.
  await cards.nth(pairs[0][0]).click();
  await cards.nth(pairs[0][1]).click();
  await expect(page.locator('[data-sp="moves"]')).toHaveText('1');
  await expect(page.locator('[data-sp="pairs"]')).toHaveText('1/8');
  await expect(cards.nth(pairs[0][0])).toHaveClass(/is-matched/);
  await expect(cards.nth(pairs[0][0])).toHaveAttribute('aria-label', /đã ghép/);

  // A mismatched pair should not count as a match.
  await cards.nth(pairs[1][0]).click();
  await cards.nth(pairs[2][0]).click();
  await expect(page.locator('[data-sp="moves"]')).toHaveText('2');
  await expect(page.locator('[data-sp="pairs"]')).toHaveText('1/8');
  // Wait for cards to flip back (750ms in normal motion).
  await page.waitForTimeout(900);
  await expect(cards.nth(pairs[1][0])).not.toHaveClass(/is-up/);

  // Finish the remaining pairs (first pair already matched).
  for (let p = 1; p < pairs.length; p++) {
    await jsClick(cards.nth(pairs[p][0]));
    await jsClick(cards.nth(pairs[p][1]));
  }
  await expect(page.locator('[data-sp="pairs"]')).toHaveText('8/8');
  await expect(page.locator('.sp__win')).toBeVisible();
  await expect(page.locator('.sp__win-title')).toHaveText('Hoàn thành!');
  // Moves = 1 match + 1 mismatch + 7 matches = 9.
  await expect(page.locator('[data-sp="moves"]')).toHaveText('9');
  await expect(page.locator('.sp__win-best')).toBeVisible();
  await expect(page.locator('[data-sp="best"]')).toHaveText('9 lượt');

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('damnay:game:v1')));
  expect(stored).toMatchObject({ moves: 9 });
  expect(typeof stored.time).toBe('number');

  await page.reload();
  await expect(page.locator('[data-sp="best"]')).toHaveText('9 lượt');
  await expect(page.locator('[data-sp="pairs"]')).toHaveText('0/8');
  await expect(page.locator('.sp__win')).toBeHidden();
});

test('upload simulation: file validation, metadata, progress, preview never publishes', async ({ page }) => {
  await page.goto('/dashboard.html#/games/upload');
  await expect(page.locator('.notice--local')).toContainText('không có tệp nào rời khỏi thiết bị');
  await expect(page.locator('[data-upload="start"]')).toBeDisabled();

  // Obscura lacks DataTransfer, so locator.setInputFiles() cannot run here.
  // Stub the FileList for the handler the same way a file picker would.
  const chooseFile = (name, size, lastModified) =>
    page.evaluate(
      ({ name, size, lastModified }) => {
        const input = document.querySelector('#upload-file');
        Object.defineProperty(input, 'files', {
          value: [{ name, size, lastModified, type: 'application/octet-stream' }],
          configurable: true,
        });
        input.dispatchEvent(new Event('change', { bubbles: true }));
      },
      { name, size, lastModified }
    );

  // Invalid extension is rejected.
  await chooseFile('malware.exe', 64, Date.now());
  await expect(page.locator('[data-upload-error]')).toBeVisible();
  await expect(page.locator('[data-upload-error]')).toContainText('Định dạng không được hỗ trợ');
  await expect(page.locator('[data-upload="start"]')).toBeDisabled();

  // Oversized file is rejected.
  await chooseFile('huge.zip', 26 * 1024 * 1024, Date.now());
  await expect(page.locator('[data-upload-error]')).toContainText('Tệp vượt quá 25 MB');
  await expect(page.locator('[data-upload="start"]')).toBeDisabled();

  // Valid file fills metadata and default title.
  await chooseFile('memory-demo.html', 4096, Date.now());
  await expect(page.locator('[data-file-name]')).toHaveText('memory-demo.html');
  await expect(page.locator('[data-file-meta]')).toContainText('memory-demo.html');
  await expect(page.locator('#upload-title')).toHaveValue('memory-demo');
  await expect(page.locator('[data-upload="start"]')).toBeEnabled();

  // Too-short description blocks submission.
  await page.locator('#upload-desc').fill('ngắn');
  await page.locator('[data-upload="start"]').click();
  await expect(page.locator('[data-upload-error]')).toContainText('Nhập mô tả ngắn từ 10 đến 160 ký tự');
  await expect(page.locator('#upload-desc')).toHaveAttribute('aria-invalid', 'true');

  await page.locator('#upload-title').fill('Memory Demo');
  await page.locator('#upload-desc').fill('Một game ghi nhớ nhỏ dùng để thử quy trình mô phỏng.');
  await page.locator('#upload-cat').selectOption('memory');
  await page.locator('[data-upload="start"]').click();
  await expect(page.locator('[data-upload-step]')).toContainText('Đang kiểm tra tệp');
  await expect(page.locator('[data-preview]')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('[data-upload-step]')).toHaveText('Hoàn tất (chưa gửi đi đâu)');
  await expect(page.locator('[data-upload-pct]')).toHaveText('100%');
  await expect.poll(() => page.locator('#upload-progress').evaluate((el) => Number(el.value))).toBe(100);
  await expect(page.locator('.upload-preview__head')).toContainText('Chưa được đăng');
  await expect(page.locator('[data-preview-title]')).toHaveText('Memory Demo');
  await expect(page.locator('[data-preview-meta]')).toContainText('memory-demo.html');
  await expect(page.locator('.upload-preview')).toContainText('không có gì được gửi tới máy chủ', { ignoreCase: true });

  // Nothing is stored/published.
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys.filter((k) => k.includes('upload'))).toEqual([]);
  const gameRows = await page.evaluate(() => document.querySelectorAll('.game-row').length);
  expect(gameRows).toBe(0);

  await page.locator('[data-upload="clear"]').click();
  await expect(page.locator('[data-preview]')).toBeHidden();
  await expect(page.locator('[data-file-name]')).toHaveText('Chưa chọn tệp');
});

test('AI mock chat: suggestions, typing, rules, copy, history, tools, persistence', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/dashboard.html#/ai');
  await expect(page.locator('.notice--sim')).toContainText('không phải AI thật');
  await expect(page.locator('.ai-empty')).toBeVisible();
  await expect(page.locator('.ai-list__empty')).toBeVisible();

  // Suggestion sends a message, shows typing state, then a rule-based reply.
  await page.locator('.suggestion').nth(0).click();
  await expect(page.locator('.msg--user .msg__bubble')).toHaveText('Đám Này là gì?');
  await expect(page.locator('.msg--typing')).toBeVisible();
  await expect(page.locator('.msg--bot:not(.msg--typing) .msg__bubble')).toHaveCount(1);
  await expect(page.locator('.msg--bot:not(.msg--typing) .msg__bubble').first()).toContainText('Đám Này là hệ sinh thái');
  await expect(page.locator('.msg__link')).toContainText('Dự án');
  await expect(page.locator('.ai-conv')).toHaveCount(1);
  await expect(page.locator('#ai-chat-title')).toHaveText('Đám Này là gì?');

  // Custom question matched by a different rule, sent with Enter.
  await page.locator('#ai-input').fill('CoreVault là gì?');
  await page.locator('#ai-input').press('Enter');
  await expect(page.locator('.msg--user')).toHaveCount(2);
  await expect(page.locator('.msg--bot:not(.msg--typing) .msg__bubble')).toHaveCount(2, { timeout: 5000 });
  await expect(page.locator('.msg--bot:not(.msg--typing) .msg__bubble').nth(1)).toContainText('CoreVault');
  await expect(page.locator('#ai-input')).toHaveValue('');

  // Unknown question falls back.
  await page.locator('#ai-input').fill('qwertyuiop asdfghjkl');
  await page.locator('#ai-send').click();
  await expect(page.locator('.msg--bot:not(.msg--typing) .msg__bubble')).toHaveCount(3, { timeout: 5000 });
  await expect(page.locator('.msg--bot:not(.msg--typing) .msg__bubble').nth(2)).toContainText('chỉ trả lời được vài chủ đề');

  // Copy action shows feedback toast (clipboard or textarea fallback).
  await page.locator('.msg__copy').last().click();
  await expect(page.locator('#toast')).toBeVisible();
  await expect(page.locator('#toast')).toContainText(/Đã sao chép|Không thể sao chép/);

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('damnay:ai:v1')));
  expect(saved.conversations).toHaveLength(1);
  expect(saved.conversations[0].messages).toHaveLength(6);

  // New conversation gives a clean empty state, old one stays in history.
  await page.locator('[data-ai="new"]').click();
  await expect(page.locator('.ai-empty')).toBeVisible();
  await expect(page.locator('.ai-conv')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.ai-conv')).toHaveCount(1);
  await expect(page.locator('.msg--user .msg__bubble')).toHaveCount(3);
  await expect(page.locator('.msg--bot:not(.msg--typing)')).toHaveCount(3);

  // History switch works.
  await page.locator('[data-ai="new"]').click();
  await page.locator('.ai-conv').first().click();
  await expect(page.locator('.msg--user')).toHaveCount(3);

  await page.goto('/dashboard.html#/ai/tools');
  await expect(page.locator('#view h1')).toHaveText('Công cụ AI');
  await expect(page.locator('.empty-state')).toContainText('Chưa có công cụ nào');
  expect(errors).toEqual([]);
});

test('community: feed search/filter, like, bookmark, saved list, persisted', async ({ page }) => {
  await page.goto('/dashboard.html#/community');
  await expect(page.locator('.post-card')).toHaveCount(4);
  await expect(page.locator('.notice--local')).toContainText('không được đồng bộ');

  // Like first post.
  const first = page.locator('.post-card').first();
  const likeBtn = first.locator('[data-act="like"]');
  await expect(likeBtn).toHaveAttribute('aria-pressed', 'false');
  await likeBtn.click();
  await expect(likeBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(likeBtn.locator('[data-like-count]')).toHaveText('6');

  // Bookmark and check saved page.
  const bookmarkBtn = first.locator('[data-act="bookmark"]');
  await bookmarkBtn.click();
  await expect(bookmarkBtn).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/dashboard.html#/community/saved');
  await expect(page.locator('.post-card')).toHaveCount(1);
  await expect(page.locator('.post-card__title')).toContainText('Chào mừng');

  await page.reload();
  await expect(page.locator('.post-card')).toHaveCount(1);

  // Category filter, search and empty state.
  await page.goto('/dashboard.html#/community');
  await expect(page.locator('.post-card')).toHaveCount(4);
  await page.locator('[data-ccat="question"]').click();
  await expect(page.locator('.post-card')).toHaveCount(1);
  await page.locator('[data-ccat="all"]').click();
  await page.locator('#community-search').fill('signal');
  await expect(page.locator('.post-card')).toHaveCount(1);
  await expect(page.locator('.post-card__title')).toContainText('Signal Pairs');
  await page.locator('#community-search').fill('khong-bao-gio-khop');
  await expect(page.locator('.empty-state')).toContainText('Không có bài viết phù hợp');
  await page.locator('[data-cclear]').click();
  await expect(page.locator('.post-card')).toHaveCount(4);

  // Unbookmark from saved list shows empty state.
  await page.goto('/dashboard.html#/community/saved');
  await page.locator('.post-card [data-act="bookmark"]').click();
  await expect(page.locator('.empty-state')).toContainText('Chưa có bài nào được lưu');
});

test('community: create post validation, detail, comments, HTML escaping, reload persistence', async ({ page }) => {
  await page.goto('/dashboard.html#/community/new');

  // Empty submit shows both field errors.
  await page.locator('#post-form button[type="submit"]').click();
  await expect(page.locator('[data-error="title"]')).toContainText('Nhập tiêu đề từ 3 đến 100 ký tự');
  await expect(page.locator('[data-error="body"]')).toContainText('Nhập nội dung từ 10 đến 2000 ký tự');
  await expect(page.locator('#post-title')).toHaveAttribute('aria-invalid', 'true');

  await page.locator('#post-title').fill('Bài thử nghiệm cục bộ');
  await page.locator('#post-cat').selectOption('question');
  await page.locator('#post-body').fill('Nội dung bài viết thử nghiệm được lưu trên trình duyệt này.');
  await page.locator('#post-form button[type="submit"]').click();

  await expect(page).toHaveURL(/#\/community\/post\/local-/);
  await expect(page.locator('.post-detail h1')).toHaveText('Bài thử nghiệm cục bộ');
  await expect(page.locator('.post-detail .tag--local')).toHaveText('Lưu cục bộ');
  await expect(page.locator('.post-detail__body')).toContainText('Nội dung bài viết thử nghiệm');
  await expect(page.locator('.comments-empty')).toBeVisible();

  // Empty comment is rejected.
  await page.locator('#comment-form button[type="submit"]').click();
  await expect(page.locator('[data-comment-error]')).toContainText('Nhập bình luận trước khi gửi');

  // HTML in content is escaped, not rendered.
  await page.locator('#comment-input').fill('Bình luận <b>không phải HTML</b> & <script>bad()</script>');
  await page.locator('#comment-form button[type="submit"]').click();
  await expect(page.locator('.comment')).toHaveCount(1);
  await expect(page.locator('.comment p')).toContainText('<b>không phải HTML</b>');
  await expect(page.locator('.comment b')).toHaveCount(0);
  await expect(page.locator('.comment script')).toHaveCount(0);
  await expect(page.locator('[data-comment-count]').first()).toContainText('1 bình luận');
  await expect(page.locator('#toast')).toContainText('Đã thêm bình luận cục bộ');

  // Reload keeps the local post and comment; feed shows it first.
  await page.reload();
  await expect(page.locator('.post-detail h1')).toHaveText('Bài thử nghiệm cục bộ');
  await expect(page.locator('.comment')).toHaveCount(1);
  await page.goto('/dashboard.html#/community');
  await expect(page.locator('.post-card')).toHaveCount(5);
  await expect(page.locator('.post-card').first().locator('.post-card__title')).toContainText('Bài thử nghiệm cục bộ');
  await expect(page.locator('.post-card').first().locator('.post-card__meta')).toContainText('Bạn');
});

test('projects: filters, details, real repo link, honest statuses, not found', async ({ page }) => {
  await page.goto('/dashboard.html#/projects');
  await expect(page.locator('.project-row')).toHaveCount(3);
  await expect(page.locator('.project-row[data-project-row="corevault"]')).toContainText('Đang phát triển');
  await expect(page.locator('.project-row[data-project-row="damnay-web"]')).toContainText('Đang hoạt động');
  await expect(page.locator('.project-row[data-project-row="ecosystem-platform"]')).toContainText('Ý tưởng');

  await page.locator('#projects-search').fill('corevault');
  await expect(page.locator('.project-row')).toHaveCount(1);
  await page.locator('#projects-search').fill('');

  await page.locator('[data-pcat="web"]').click();
  await expect(page.locator('.project-row')).toHaveCount(1);
  await expect(page.locator('.project-row h3')).toHaveText('Website Đám Này');
  await page.locator('[data-pcat="all"]').click();

  await page.locator('#projects-status').selectOption('concept');
  await expect(page.locator('.project-row')).toHaveCount(1);
  await expect(page.locator('.project-row h3')).toHaveText('Nền tảng Đám Này');
  await page.locator('#projects-status').selectOption('all');
  await page.locator('#projects-search').fill('zzz');
  await expect(page.locator('.empty-state')).toContainText('Không tìm thấy dự án');
  await page.locator('[data-pclear]').click();
  await expect(page.locator('.project-row')).toHaveCount(3);

  await page.goto('/dashboard.html#/projects/corevault');
  await expect(page.locator('#view h1')).toHaveText('CoreVault');
  await expect(page.locator('.info-rows')).toContainText('Chưa có liên kết công khai');
  await expect(page.locator('.info-rows')).toContainText('Đang phát triển');
  await expect(page.locator('.project-lists')).toContainText('Chưa có bản phát hành');
  await expect(page.locator('.view-project a[href^="http"]')).toHaveCount(0);

  await page.goto('/dashboard.html#/projects/damnay-web');
  await expect(page.locator('#view h1')).toHaveText('Website Đám Này');
  const repoLink = page.locator('.project-aside a[href="https://github.com/Remsesd/Web"]');
  await expect(repoLink).toHaveAttribute('target', '_blank');
  await expect(repoLink).toHaveAttribute('rel', /noopener/);

  await page.goto('/dashboard.html#/projects/khong-ton-tai');
  await expect(page.locator('.empty-state h2')).toHaveText('Không tìm thấy dự án');
});

test('updates: timeline, sample labels, category filter via subnav/query, detail navigation', async ({ page }) => {
  await page.goto('/dashboard.html#/updates');
  await expect(page.locator('.timeline-item')).toHaveCount(4);
  await expect(page.locator('.notice--sample')).toContainText('Nội dung mẫu');
  await expect(page.locator('.timeline-item .pill--sample')).toHaveCount(4);
  await expect(page.locator('.timeline-item').first()).toContainText('Bản xem trước hệ sinh thái Đám Này');

  await page.locator('[data-ucat="design"]').click();
  await expect(page.locator('.timeline-item')).toHaveCount(1);
  await expect(page.locator('.timeline-item__title')).toHaveText('Game mẫu Signal Pairs');
  await expect(page.locator('#updates-count')).toHaveText('1 mục');

  await page.locator('#updates-search').fill('khong-co');
  await expect(page.locator('.empty-state')).toContainText('Không có cập nhật phù hợp');
  await page.locator('[data-uclear]').click();
  await expect(page.locator('.timeline-item')).toHaveCount(4);

  await page.goto('/dashboard.html#/updates?cat=engineering');
  await expect(page.locator('.timeline-item')).toHaveCount(2);
  await expect(page.locator('[data-ucat="engineering"]')).toHaveClass(/is-active/);
  await expect(page.locator('.timeline-item__title')).toContainText(['Cộng đồng lưu cục bộ', 'Trò chuyện AI mô phỏng']);

  await page.locator('.timeline-item__title a').first().click();
  await expect(page).toHaveURL(/#\/updates\/sample-local-community$/);
  await expect(page.locator('.update-detail h1')).toHaveText('Cộng đồng lưu cục bộ');
  await expect(page.locator('.update-detail .notice--sample')).toContainText('không phải thông báo phát hành thật');
  await expect(page.locator('.update-detail .pill--sample')).toContainText('Mẫu');
  await expect(page.locator('.update-nav__link')).toHaveCount(2);
  await expect(page.locator('.update-nav')).toContainText('Mới hơn');
  await expect(page.locator('.update-nav')).toContainText('Cũ hơn');

  await page.locator('.update-nav__link--older').click();
  await expect(page.locator('.update-detail h1')).toHaveText('Trò chuyện AI mô phỏng');

  await page.goto('/dashboard.html#/updates/khong-co');
  await expect(page.locator('.empty-state h2')).toHaveText('Không tìm thấy cập nhật');
});

test('about, legacy info redirect, guardrails: no accounts, no fake external calls', async ({ page }) => {
  await page.goto('/dashboard.html#/about');
  await expect(page.locator('#view h1')).toHaveText('Giới thiệu & dữ liệu mẫu');
  await expect(page.locator('.about-grid')).toContainText('localStorage');
  await expect(page.locator('.about-areas .about-area')).toHaveCount(5);
  await expect(page.locator('.about-owner')).toContainText('NinhChimTo');
  await expect(page.locator('.info-block--reset')).toContainText('Đặt lại dữ liệu mẫu');
  const discord = page.locator('.about-links a[href="https://discord.gg/Zbd288JtP7"]');
  await expect(discord).toHaveAttribute('rel', /noopener/);

  // Legacy URL stays reachable via a static redirect page pointing at #/about.
  const legacy = await page.evaluate(async () => {
    const res = await fetch('info.html');
    return res.text();
  });
  expect(legacy).toContain('url=dashboard.html#/about');
  expect(legacy).toContain('href="dashboard.html#/about"');
});

test('reset demo data: clears local keys, restores seeds, keeps language', async ({ page }) => {
  await page.goto('/dashboard.html');
  await page.evaluate(() => {
    localStorage.setItem('damnay-language', 'en');
    localStorage.setItem(
      'damnay:community:v1',
      JSON.stringify({
        posts: [
          {
            id: 'local-test',
            seed: false,
            authorRole: 'you',
            category: 'discussion',
            createdAt: new Date().toISOString(),
            title: 'Local only post',
            body: 'Local body text that is long enough.',
            likes: 1,
            liked: true,
            bookmarked: true,
            comments: [],
          },
        ],
      })
    );
    localStorage.setItem(
      'damnay:ai:v1',
      JSON.stringify({ conversations: [{ id: 'c1', createdAt: Date.now(), updatedAt: Date.now(), messages: [{ role: 'user', text: 'hello', at: Date.now() }] }] })
    );
    localStorage.setItem('damnay:game:v1', JSON.stringify({ moves: 9, time: 12 }));
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await jsClick(page.locator('#profile-trigger'));
  await expect(page.locator('#profile-pop')).toBeVisible();
  await expect(page.locator('#profile-pop .profile-card__name')).toHaveText('NinhChimTo');
  await jsClick(page.locator('#profile-pop [data-reset="ask"]'));
  await expect(page.locator('#profile-pop .reset-box__confirm')).toBeVisible();
  await jsClick(page.locator('#profile-pop [data-reset="cancel"]'));
  await expect(page.locator('#profile-pop .reset-box__confirm')).toBeHidden();
  // Data still there after cancel.
  const still = await page.evaluate(() => JSON.parse(localStorage.getItem('damnay:community:v1')));
  expect(still.posts[0].id).toBe('local-test');

  await jsClick(page.locator('#profile-pop [data-reset="ask"]'));
  await jsClick(page.locator('#profile-pop [data-reset="confirm"]'));
  await expect(page.locator('#toast')).toHaveText('Demo data has been reset.');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  const after = await page.evaluate(() => ({
    community: JSON.parse(localStorage.getItem('damnay:community:v1')),
    ai: localStorage.getItem('damnay:ai:v1'),
    game: localStorage.getItem('damnay:game:v1'),
    language: localStorage.getItem('damnay-language'),
  }));
  expect(after.community.posts).toHaveLength(4);
  expect(after.community.posts.every((p) => p.seed)).toBe(true);
  expect(after.ai).toBeNull();
  expect(after.game).toBeNull();
  expect(after.language).toBe('en');

  await page.goto('/dashboard.html#/community');
  await expect(page.locator('.post-card')).toHaveCount(4);
  await page.goto('/dashboard.html#/ai');
  await expect(page.locator('.ai-empty')).toBeVisible();
});

test('malformed localStorage is handled without crashing the prototype', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto('/dashboard.html');
  await page.evaluate(() => {
    localStorage.setItem('damnay:community:v1', '{not json');
    localStorage.setItem('damnay:ai:v1', JSON.stringify({ conversations: 'broken' }));
    localStorage.setItem('damnay:game:v1', JSON.stringify({ moves: 'many', time: -1 }));
  });
  await page.reload();
  await expect(page.locator('h1')).toContainText('Game, AI, cộng đồng');

  await page.goto('/dashboard.html#/community');
  await expect(page.locator('.post-card')).toHaveCount(4);

  await page.goto('/dashboard.html#/ai');
  await expect(page.locator('.ai-empty')).toBeVisible();
  await expect(page.locator('.ai-conv')).toHaveCount(0);

  await page.goto('/dashboard.html#/games/signal-pairs');
  await expect(page.locator('[data-sp="best"]')).toHaveText('Chưa có');
  await expect(page.locator('.sp-card')).toHaveCount(16);

  // Corrupt entries were replaced with valid seed data.
  const repaired = await page.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('damnay:community:v1'));
    return Array.isArray(c.posts) && c.posts.length === 4;
  });
  expect(repaired).toBe(true);
  expect(errors).toEqual([]);
  // AI key with non-array conversations is left untouched but treated as empty; no crash.
  await expect(page.locator('#view')).toBeVisible();
});

test('keyboard: skip link, "/" search, Escape focus restore, catalog drawer focus', async ({ page }) => {
  await page.goto('/dashboard.html');
  // Obscura does not implement sequential Tab traversal or native Enter
  // activation for links/buttons, so those two steps use JS click; keyboard
  // driven shortcuts (/, typing, Escape) are still exercised with CDP keys.
  await expect(page.locator('.skip-link')).toHaveAttribute('href', '#main');
  await page.locator('.skip-link').focus();
  await expect(page.locator('.skip-link')).toBeFocused();
  await jsClick(page.locator('.skip-link'));
  await expect(page.locator('#main')).toBeFocused();
  expect(page.url()).not.toContain('#main');

  await page.keyboard.press('/');
  await expect(page.locator('#search-layer')).toBeVisible();
  await expect(page.locator('#search-input')).toBeFocused();
  await page.keyboard.type('Signal');
  await expect(page.locator('.search-result').first()).toContainText('Signal Pairs');
  await page.keyboard.press('Escape');
  await expect(page.locator('#search-layer')).toBeHidden();
  await expect(page.locator('#main')).toBeFocused();

  const toggle = page.locator('#catalog-toggle');
  await toggle.focus();
  await expect(toggle).toBeFocused();
  await jsClick(toggle);
  await expect(page.locator('#catalog-layer')).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#catalog-close')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#catalog-layer')).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();

  await jsClick(page.locator('#profile-trigger'));
  await expect(page.locator('#profile-pop')).toBeVisible();
  await expect(page.locator('#profile-pop a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#profile-pop')).toBeHidden();
  await expect(page.locator('#profile-trigger')).toBeFocused();
});

test('mobile: catalog drawer, area tabs strip, AI drawer, game fit, no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard.html');
  await expect(page.locator('.sidebar')).toHaveCount(0);
  await expect(page.locator('.bottom-nav')).toHaveCount(0);
  await expect(page.locator('#catalog-toggle')).toBeVisible();
  await expect(page.locator('#catalog-layer')).toBeHidden();
  await expect(page.locator('#area-tabs')).toBeHidden();

  let overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);

  // Drawer is a left slide-over that fits the viewport and navigates on click.
  await jsClick(page.locator('#catalog-toggle'));
  await expect(page.locator('#catalog-drawer')).toBeVisible();
  await page.waitForTimeout(300);
  const drawerBox = await page.locator('#catalog-drawer').boundingBox();
  expect(drawerBox.x).toBeGreaterThanOrEqual(-1);
  expect(drawerBox.width).toBeLessThanOrEqual(390);
  await expect(page.locator('#catalog-nav .catalog-link[href="#/memes"]')).toBeVisible();
  const linkHeight = await page.locator('#catalog-nav .catalog-link[href="#/games"]').evaluate((el) => el.getBoundingClientRect().height);
  expect(linkHeight).toBeGreaterThanOrEqual(36);
  await jsClick(page.locator('#catalog-nav .catalog-link[href="#/games"]'));
  await expect(page).toHaveURL(/#\/games$/);
  await expect(page.locator('#catalog-layer')).toBeHidden();

  // Area tabs are a horizontal strip below the topbar.
  await expect(page.locator('#area-tabs')).toBeVisible();
  await expect(page.locator('#area-tabs .area-tab')).toHaveCount(3);
  await expect(page.locator('#area-tabs .area-tab.is-active')).toHaveText('Khám phá');
  overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);

  await page.goto('/dashboard.html#/games/signal-pairs');
  await expect(page.locator('.sp__board')).toBeVisible();
  overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  const boardBox = await page.locator('.sp__board').boundingBox();
  expect(boardBox.x).toBeGreaterThanOrEqual(0);
  expect(boardBox.x + boardBox.width).toBeLessThanOrEqual(391);

  await page.goto('/dashboard.html#/ai');
  await expect(page.locator('.ai-history-toggle')).toBeVisible();
  await page.locator('.ai-history-toggle').click();
  await expect(page.locator('#ai-layout')).toHaveClass(/is-list-open/);
  await expect(page.locator('.ai-history-toggle')).toHaveAttribute('aria-expanded', 'true');
  await page.waitForTimeout(350);
  const listBox = await page.locator('#ai-list').boundingBox();
  expect(listBox.x).toBeGreaterThanOrEqual(-1);
  await page.locator('.ai-list__close').click();
  await expect(page.locator('#ai-layout')).not.toHaveClass(/is-list-open/);

  await page.goto('/dashboard.html#/community');
  await expect(page.locator('#area-tabs .area-tab')).toHaveCount(6);
  const strip = await page.locator('#area-tabs .area-tabs__inner').evaluate((el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
  }));
  expect(strip.scrollWidth).toBeGreaterThan(strip.clientWidth);
  overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('reduced motion: media query matches, CSS ships overrides, game flip delay shortens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/dashboard.html');
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  expect(reduced).toBe(true);

  // Obscura's getComputedStyle does not expose animation/transition/scroll
  // properties, so verify the shipped stylesheet contains the reduced-motion
  // override block and the JS game path shortens its flip delay.
  const css = await page.evaluate(async () => (await fetch('main.css')).text());
  expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  expect(css).toMatch(/animation-duration:\s*0\.001ms/);
  expect(css).toContain('scroll-behavior: auto');

  await page.goto('/dashboard.html#/games/signal-pairs');
  const cards = page.locator('.sp-card');
  await expect(cards).toHaveCount(16);
  const layout = await cards.evaluateAll((els) => els.map((el) => el.dataset.symbol));
  // Find a mismatched pair.
  let a = 0;
  let b = layout.findIndex((s, i) => i !== a && s !== layout[a]);
  await jsClick(cards.nth(a));
  await jsClick(cards.nth(b));
  await expect(cards.nth(a)).toHaveClass(/is-up/);
  // Reduced delay is 350ms; normal motion would still show them at ~500ms.
  await page.waitForTimeout(520);
  await expect(cards.nth(a)).not.toHaveClass(/is-up/);
  await expect(cards.nth(b)).not.toHaveClass(/is-up/);
});

test('assets & console: all routes load with no errors, failed requests or CSP violations', async ({ page }) => {
  const errors = [];
  const failed = [];
  page.on('pageerror', (err) => errors.push('pageerror: ' + err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push('console: ' + msg.text());
  });
  page.on('requestfailed', (req) => failed.push(req.url() + ' ' + (req.failure()?.errorText || '')));

  await page.goto('/');
  await expect(page.locator('.lp-hero')).toBeVisible();
  await expect(page.locator('.lp-card')).toHaveCount(8);

  const routes = ['/dashboard.html', '/dashboard.html#/games', '/dashboard.html#/games/signal-pairs', '/dashboard.html#/games/upload', '/dashboard.html#/ai', '/dashboard.html#/ai/tools', '/dashboard.html#/community', '/dashboard.html#/memes', '/dashboard.html#/audio', '/dashboard.html#/video', '/dashboard.html#/community/saved', '/dashboard.html#/community/new', '/dashboard.html#/community/post/seed-welcome', '/dashboard.html#/projects', '/dashboard.html#/projects/corevault', '/dashboard.html#/updates', '/dashboard.html#/updates/sample-ecosystem-preview', '/dashboard.html#/about', '/dashboard.html#/missing-route'];
  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator('#view')).toBeVisible();
    const text = await page.locator('#view').innerText();
    expect(text.trim().length).toBeGreaterThan(20);
  }
  expect(errors).toEqual([]);
  expect(failed).toEqual([]);

  const manifest = await page.evaluate(async () => {
    const res = await fetch('manifest.json');
    return res.json();
  });
  expect(manifest.name).toBe('Đám Này');
  expect(manifest.theme_color).toBe('#0a0e14');
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  const assets = await page.evaluate(async () => {
    const urls = ['logo/mark.svg', 'logo/icon-192.png', 'logo/icon-512.png', 'brand.js', 'i18n.js', 'data.js', 'game.js', 'media.js', 'app.js', 'landing.js', 'dashboard.html', 'media/samples/meme-1.svg', 'media/samples/meme-2.svg', 'media/samples/meme-3.svg', 'media/samples/chime.wav'];
    const out = {};
    for (const u of urls) {
      const r = await fetch(u);
      out[u] = r.status;
    }
    return out;
  });
  Object.values(assets).forEach((status) => expect(status).toBe(200));
});

test('landing: public home hero, split groups, menus, language and Dashboard entry', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');

  await expect(page).toHaveTitle(/Đám Này/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.locator('.lp-brand__name')).toHaveText('Đám Này');
  await expect(page.locator('h1')).toContainText('Chào bạn, đây là');
  await expect(page.locator('h1')).toContainText('Đám Này.');
  await expect(page.locator('.lp-now')).toContainText('CoreVault');
  await expect(page.locator('.lp-group')).toHaveCount(2);

  // Development and community are clearly separated groups with 4 cards each.
  await expect(page.locator('.lp-group[data-group="dev"] .lp-card')).toHaveCount(4);
  await expect(page.locator('.lp-group[data-group="community"] .lp-card')).toHaveCount(4);
  await expect(page.locator('.lp-group[data-group="dev"] h2')).toHaveText('Phần phát triển');
  await expect(page.locator('.lp-group[data-group="community"] h2')).toHaveText('Cộng đồng Đám Này');
  const hrefs = await page.locator('.lp-card').evaluateAll((els) => els.map((el) => el.getAttribute('href')));
  expect(hrefs).toEqual([
    'dashboard.html#/projects',
    'dashboard.html#/games',
    'dashboard.html#/ai',
    'dashboard.html#/updates',
    'dashboard.html#/community',
    'dashboard.html#/memes',
    'dashboard.html#/audio',
    'dashboard.html#/video',
  ]);
  await expect(page.locator('.lp-group__note')).toContainText('chỉ lưu trên thiết bị này');
  await expect(page.locator('.lp-header a[href="dashboard.html"]')).toBeVisible();
  await expect(page.locator('.lp-header .lp-nav__discord')).toHaveAttribute('rel', /noopener/);
  await expect(page.locator('.lp-header .lp-nav__discord')).toHaveAttribute('href', 'https://discord.gg/Zbd288JtP7');
  await expect(page.locator('.lp-facts')).toContainText('NinhChimTo');

  // Info dropdown toggles, scrolls to anchor, closes on Escape and restores focus.
  const infoBtn = page.locator('.lp-menu-btn[aria-controls="info-menu"]');
  await jsClick(infoBtn);
  await expect(page.locator('#info-menu')).toBeVisible();
  await expect(infoBtn).toHaveAttribute('aria-expanded', 'true');
  await jsClick(page.locator('#info-menu a[href="#projects"]'));
  await expect(page.locator('#info-menu')).toBeHidden();
  await expect(infoBtn).toHaveAttribute('aria-expanded', 'false');
  expect(page.url()).toContain('#projects');
  await expect(page.locator('#projects')).toBeFocused();
  await jsClick(infoBtn);
  await expect(page.locator('#info-menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#info-menu')).toBeHidden();
  await expect(infoBtn).toBeFocused();

  // Language dropdown switches VI → EN, persists, and switches back.
  const langBtn = page.locator('.lp-menu-btn[aria-controls="lang-menu"]');
  await jsClick(langBtn);
  await expect(page.locator('#lang-menu')).toBeVisible();
  await expect(page.locator('[data-set-lang="vi"]')).toHaveAttribute('aria-checked', 'true');
  await jsClick(page.locator('[data-set-lang="en"]'));
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#lang-menu')).toBeHidden();
  await expect(page.locator('h1')).toContainText('Hi, this is');
  await expect(page.locator('.lp-brand__name')).toHaveText('Đám Này');
  await expect(langBtn.locator('[data-lp-lang-code]')).toHaveText('EN');
  await expect(page.locator('.lp-group[data-group="community"] h2')).toHaveText('Đám Này community');
  expect(await page.evaluate(() => localStorage.getItem('damnay-language'))).toBe('en');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toContainText('Hi, this is');
  await expect(langBtn).toHaveAttribute('aria-label', 'Language');

  await jsClick(langBtn);
  await jsClick(page.locator('[data-set-lang="vi"]'));
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page.locator('h1')).toContainText('Chào bạn, đây là');

  // Dashboard button enters the SPA; topbar brand returns to the public home.
  await jsClick(page.locator('.lp-header a[href="dashboard.html"]'));
  await expect(page).toHaveURL(/\/dashboard\.html$/);
  await expect(page.locator('#view h1')).toContainText('Game, AI, cộng đồng');
  await expect(page.locator('.brand--top')).toHaveAttribute('href', 'index.html');
  await expect(page.locator('.brand--top')).toHaveAttribute('aria-label', /Trang chủ/);
  expect(errors).toEqual([]);
});

test('media: memes seeds, validation, upload, like, delete, persistence', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/dashboard.html#/memes');

  await expect(page.locator('#view h1')).toHaveText('Meme');
  await expect(page.locator('.notice--local')).toContainText('chưa được chia sẻ');
  await expect(page.locator('.media-card')).toHaveCount(3);
  await expect(page.locator('#media-count')).toHaveText('3 mục');
  await expect(page.locator('.media-card .tag').first()).toHaveText('Mẫu');
  await expect(page.locator('.media-card .media-action--danger')).toHaveCount(0);
  await expect.poll(() => page.locator('.media-card__img').first().evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(true);

  await page.locator('#media-add-toggle').click();
  await expect(page.locator('#media-form')).toBeVisible();
  await expect(page.locator('#media-add-toggle')).toHaveAttribute('aria-expanded', 'true');

  // Empty submit shows file + title errors.
  await page.locator('#media-form button[type="submit"]').click();
  await expect(page.locator('[data-error="file"]')).toContainText('Chọn một tệp');
  await expect(page.locator('[data-error="title"]')).toContainText('3 đến 80');
  await expect(page.locator('#media-file')).toHaveAttribute('aria-invalid', 'true');

  // Wrong type and oversize are rejected before saving.
  await chooseFile(page, '#media-file', { name: 'notes.txt', type: 'text/plain', size: 32 });
  await page.locator('#media-title').fill('Meme thử nghiệm');
  await page.locator('#media-form button[type="submit"]').click();
  await expect(page.locator('[data-error="file"]')).toContainText('Định dạng ảnh không được hỗ trợ');
  await chooseFile(page, '#media-file', { name: 'big.png', type: 'image/png', size: 8 * 1024 * 1024 + 1 });
  await page.locator('#media-form button[type="submit"]').click();
  await expect(page.locator('[data-error="file"]')).toContainText('vượt quá 8 MB');
  expect(await page.locator('.media-card').count()).toBe(3);

  // Valid upload with HTML-looking title (escaped in the card).
  await chooseFile(page, '#media-file', { name: 'ok.png', type: 'image/png', base64: PNG_1PX });
  await expect(page.locator('[data-media-preview]')).not.toHaveAttribute('hidden', '');
  // Obscura cannot decode blob: images (real browsers can), so only the blob URL is asserted.
  await expect(page.locator('[data-media-preview] img')).toHaveAttribute('src', /^blob:/);
  await page.locator('#media-title').fill('Meme <b>thử</b> nghiệm');
  await page.locator('#media-desc').fill('Ảnh một điểm ảnh.');
  await page.locator('#media-author').fill('Tester');
  await page.locator('#media-form button[type="submit"]').click();
  await expect(page.locator('#toast')).toContainText('Đã lưu vào bộ sưu tập');
  await expect(page.locator('#media-form')).toBeHidden();
  await expect(page.locator('.media-card')).toHaveCount(4);
  await expect(page.locator('#media-count')).toHaveText('4 mục');

  const card = page.locator('.media-card[data-media-id^="media-"]');
  await expect(card).toHaveCount(1);
  await expect(card.locator('.media-card__title')).toHaveText('Meme <b>thử</b> nghiệm');
  await expect(card.locator('.media-card__title b')).toHaveCount(0);
  await expect(card.locator('.tag--local')).toHaveText('Lưu trên máy');
  await expect(card.locator('.media-card__meta')).toContainText('Tester');
  // Uploaded images are blob-only; Obscura swaps the undecodable blob for the fallback,
  // real browsers keep the blob <img>. Either state is valid.
  await expect
    .poll(() =>
      card.locator('.media-card__frame').evaluate((el) => {
        const img = el.querySelector('.media-card__img');
        const fb = el.querySelector('.media-card__fallback');
        return Boolean(fb && fb.textContent.trim()) || Boolean(img && /^blob:/.test(img.getAttribute('src') || ''));
      })
    )
    .toBe(true);

  // Like toggles and increments the count.
  const likeBtn = card.locator('[data-media-act="like"]');
  await expect(likeBtn).toHaveAttribute('aria-pressed', 'false');
  await expect(likeBtn.locator('[data-media-like-count]')).toHaveText('0');
  await likeBtn.click();
  await expect(likeBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(likeBtn.locator('[data-media-like-count]')).toHaveText('1');

  // IndexedDB persists across reload.
  await page.reload();
  await expect(page.locator('.media-card')).toHaveCount(4);
  const persisted = page.locator('.media-card[data-media-id^="media-"]');
  await expect(persisted.locator('.media-card__title')).toHaveText('Meme <b>thử</b> nghiệm');
  await expect(persisted.locator('[data-media-act="like"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(persisted.locator('[data-media-like-count]')).toHaveText('1');

  // Delete has an inline confirm; seeds cannot be deleted.
  await persisted.locator('[data-media-act="delete"]').click();
  await expect(persisted.locator('.media-confirm')).toContainText('Xác nhận xoá?');
  await persisted.locator('[data-media-act="delete-cancel"]').click();
  await expect(persisted.locator('.media-confirm')).toHaveCount(0);
  await persisted.locator('[data-media-act="delete"]').click();
  await persisted.locator('[data-media-act="delete-confirm"]').click();
  await expect(page.locator('#toast')).toContainText('Đã xoá khỏi bộ sưu tập');
  await expect(page.locator('.media-card')).toHaveCount(3);
  await expect(page.locator('.media-card .media-action--danger')).toHaveCount(0);
  await expect(page.locator('#media-count')).toHaveText('3 mục');

  expect(errors).toEqual([]);
});

test('media: audio seed + upload, reset clears uploaded media and restores seeds', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/dashboard.html#/audio');
  await expect(page.locator('#view h1')).toHaveText('Âm thanh');
  await expect(page.locator('.media-audio')).toHaveCount(1);
  await expect(page.locator('.media-audio audio')).toHaveAttribute('src', 'media/samples/chime.wav');
  await expect(page.locator('.media-audio .tag')).toHaveText('Mẫu');

  await page.locator('#media-add-toggle').click();
  await chooseFile(page, '#media-file', { fetchUrl: 'media/samples/chime.wav', name: 'copied.wav', type: 'audio/wav' });
  await expect(page.locator('[data-media-preview] audio')).toBeVisible();
  await page.locator('#media-title').fill('Chuông bản sao');
  await page.locator('#media-form button[type="submit"]').click();
  await expect(page.locator('#toast')).toContainText('Đã lưu vào bộ sưu tập');
  await expect(page.locator('.media-audio')).toHaveCount(2);
  await expect(page.locator('#media-count')).toHaveText('2 mục');

  // Reset demo data also clears uploaded media and restores the sample seed.
  await jsClick(page.locator('#profile-trigger'));
  await jsClick(page.locator('#profile-pop [data-reset="ask"]'));
  await jsClick(page.locator('#profile-pop [data-reset="confirm"]'));
  await expect(page.locator('#toast')).toContainText('Đã đặt lại dữ liệu mẫu');
  await expect(page.locator('.media-audio')).toHaveCount(1);
  await expect(page.locator('.media-audio .tag')).toHaveText('Mẫu');

  // Dashboard home strip reflects counts from the media adapter.
  await page.goto('/dashboard.html');
  await expect(page.locator('[data-media-count="meme"]')).toHaveText('3');
  await expect(page.locator('[data-media-count="audio"]')).toHaveText('1');
  await expect(page.locator('[data-media-count="video"]')).toHaveText('0');
  await expect(page.locator('.mini-media__row[href="#/memes"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('media: video empty state, upload card and invalid type', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/dashboard.html#/video');
  await expect(page.locator('#view h1')).toHaveText('Video kỉ niệm');
  await expect(page.locator('.empty-state')).toContainText('Chưa có video kỉ niệm');
  await expect(page.locator('#media-count')).toHaveText('0 mục');

  await page.locator('.empty-state [data-media-add]').click();
  await expect(page.locator('#media-form')).toBeVisible();
  await page.locator('#media-title').fill('Kỉ niệm mở đầu');
  await chooseFile(page, '#media-file', { name: 'clip.mp4', type: 'video/mp4', size: 128 });
  await expect(page.locator('[data-media-preview] video')).toBeVisible();
  await page.locator('#media-form button[type="submit"]').click();
  await expect(page.locator('#toast')).toContainText('Đã lưu vào bộ sưu tập');
  await expect(page.locator('.media-card')).toHaveCount(1);
  await expect(page.locator('.media-card__video')).toHaveAttribute('controls', '');
  await expect(page.locator('.media-card__title')).toHaveText('Kỉ niệm mở đầu');
  await expect(page.locator('.media-card .tag--local')).toHaveText('Lưu trên máy');
  await expect(page.locator('#media-count')).toHaveText('1 mục');
  await expect(page.locator('.notice--local')).toContainText('chưa được chia sẻ');

  // Wrong type is rejected; existing video card stays.
  await page.locator('#media-add-toggle').click();
  await chooseFile(page, '#media-file', { name: 'clip.png', type: 'image/png', size: 64 });
  await page.locator('#media-title').fill('Sai định dạng');
  await page.locator('#media-form button[type="submit"]').click();
  await expect(page.locator('[data-error="file"]')).toContainText('Định dạng video không được hỗ trợ');
  await page.locator('#media-cancel').click();
  await expect(page.locator('.media-card')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('theme: ocean palette, no lime leftovers, static-only pages', async ({ page }) => {
  await page.goto('/');
  const css = await page.evaluate(async () => (await fetch('main.css')).text());
  expect(css).not.toMatch(/#c6f36a/i);
  expect(css).not.toMatch(/198,\s*243,\s*106/);
  expect(css).toContain('--brand: #4d9fff');
  expect(css).toContain('--bg: #0a0e14');
  expect(css).toContain('--surface: #111823');
  expect(css).toContain('--line: #1f2a3a');

  const headers = await page.evaluate(async () => (await fetch('_headers')).text());
  expect(headers).toContain("img-src 'self' data: blob:");
  expect(headers).toContain("media-src 'self' blob:");

  for (const path of ['/', '/dashboard.html']) {
    await page.goto(path);
    const inlineCount = await page.evaluate(
      () =>
        Array.from(document.querySelectorAll('script')).filter((s) => !s.getAttribute('src')).length +
        Array.from(document.querySelectorAll('style')).length +
        Array.from(document.querySelectorAll('[style]')).length
    );
    expect(inlineCount).toBe(0);
    await expect(page.locator('link[href="logo/mark.svg"]')).toHaveCount(1);
  }
});

test('mobile landing: no horizontal overflow and menus fit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('Chào bạn, đây là');
  await expect(page.locator('.lp-card')).toHaveCount(8);

  let overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);

  await jsClick(page.locator('.lp-menu-btn[aria-controls="info-menu"]'));
  const menu = page.locator('#info-menu');
  await expect(menu).toBeVisible();
  const box = await menu.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(391);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();

  await jsClick(page.locator('.lp-menu-btn[aria-controls="lang-menu"]'));
  const langMenu = page.locator('#lang-menu');
  await expect(langMenu).toBeVisible();
  const langBox = await langMenu.boundingBox();
  expect(langBox.x).toBeGreaterThanOrEqual(0);
  expect(langBox.x + langBox.width).toBeLessThanOrEqual(391);

  overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
