import { expect, test } from '@playwright/test';

test.describe('@smoke UX responsive and locale smoke', () => {
  test('Arabic route sets RTL direction', async ({ page }) => {
    await page.goto('/ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page).toHaveURL(/\/ar/);
  });

  test('mobile landing viewport avoids horizontal document scroll', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/en');

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));

    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
  });

  test('invalid invite link shows a clear recovery action', async ({ page }) => {
    await page.goto('/en/join');
    await expect(page.getByText('Invalid Invite Link')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Go to Dashboard' })).toBeVisible();
  });

  test('loaded app handles browser offline state without layout loss', async ({ page, context }) => {
    await page.goto('/en');
    await context.setOffline(true);

    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
    await expect(page.locator('body')).toBeVisible();

    await context.setOffline(false);
  });
});
