import { expect, test } from '../obscura-test.mjs';

test('home page loads with correct title and heading', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Đám Này/);
  await expect(page.locator('h1')).toContainText('Đám Này');
});

test('info page loads and shows the developer profile', async ({ page }) => {
  await page.goto('/info.html');
  await expect(page).toHaveTitle(/Thông tin/);
  await expect(page.locator('.profile__name')).toHaveText('NinhChimTo');
});

// Hạn chế Obscura: engine layout tính sai sticky topbar (đẩy nav ra ngoài
// viewport) nên click chuột thật không tới được. Dùng JS click để kiểm chứng
// logic handler + trạng thái aria; keyboard event vẫn đi qua CDP bình thường.
test('info dropdown toggles aria-expanded and closes on Escape', async ({ page }) => {
  await page.goto('/');
  const toggle = page.locator('.nav-toggle');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.evaluate((el) => el.click());
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

// Topbar có cùng hạn chế layout như trên → JS click cho 2 nút này.
test('switching language updates lang and title', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await page.locator('.language-toggle').evaluate((el) => el.click());
  await page.locator('.language-option[data-language="en"]').evaluate((el) => el.click());
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle(/Projects, community/);
});

// Positive control: click chuột thật hoạt động bình thường với phần tử
// ngoài topbar (layout chuẩn) — xác nhận Obscura xử lý CDP Input tốt.
test('real mouse click on hero CTA navigates to #projects', async ({ page }) => {
  await page.goto('/');
  await page.locator('.btn--primary').first().click();
  await expect(page).toHaveURL(/#projects/);
});
