import { expect, type Page, test } from '@playwright/test';
import { byTextButton } from '../utils/app';

const expectNoHorizontalScroll = async (page: Page) => {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
};

test.describe('@smoke public routing and auth shell', () => {
  test('landing page loads and auth modal opens', async ({ page }) => {
    await page.goto('/en');

    await expect(page.getByText('PairBudget').first()).toBeVisible();
    await byTextButton(page, /sign in/i).first().click();
    await expect(page.getByRole('heading', { name: 'Sign In' })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test('locale routes set expected document direction', async ({ page }) => {
    await page.goto('/en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

    await page.goto('/fr');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

    await page.goto('/ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  });

  test('privacy and terms pages load', async ({ page }) => {
    await page.goto('/en/privacy');
    await expect(page.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible();
    await expectNoHorizontalScroll(page);

    await page.goto('/en/terms');
    await expect(page.getByRole('heading', { name: 'Terms of Service' })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test('protected dashboard redirects logged-out users', async ({ page }) => {
    await page.goto('/en/dashboard');

    await expect(page).toHaveURL(/\/en(?:$|\?)/, { timeout: 15_000 });
    await expect(byTextButton(page, /sign in/i).first()).toBeVisible();
  });

  test('invalid invite without code shows recovery action', async ({ page }) => {
    await page.goto('/en/join');

    await expect(page.getByRole('heading', { name: 'Invalid Invite Link' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Go to Dashboard' })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test('invite with a code redirects anonymous users to the public landing page', async ({ page }) => {
    await page.goto('/en/join?code=BAD999');

    await expect(page).toHaveURL(/\/en(?:$|\?)/, { timeout: 15_000 });
    await expect(byTextButton(page, /sign in/i).first()).toBeVisible();
  });
});
