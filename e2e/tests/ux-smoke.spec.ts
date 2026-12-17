import { expect, test } from '@playwright/test';

test.describe('@smoke UX responsive and locale smoke', () => {
  test('the example ledger switches views with reduced motion and keyboard input', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/en');
    const breakdown = page.getByRole('button', { name: 'Breakdown' });
    await breakdown.press('Enter');
    await expect(breakdown).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Remaining', { exact: true })).toBeVisible();
    await expect(page.getByText('60.1%')).toBeVisible();
    await expect(page.locator('.preview-ledger')).toHaveCSS('transform', 'none');
    const activity = page.getByRole('button', { name: 'Recent activity' });
    await activity.press('Space');
    await expect(activity).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Monthly funding')).toBeVisible();
    await expect(page.locator('.preview-balance [aria-hidden=true]').first()).toContainText('2,165');
  });

  test('signup checklist follows the password rules as the user types', async ({ page }) => {
    await page.goto('/en');
    await page.getByRole('button', { name: 'Get Started' }).click();
    const met = page.locator('#password-rules [data-met=true]');
    await page.locator('#auth-password').fill('abcD');
    await expect(met).toHaveCount(1);
    await page.locator('#auth-password').fill('SampleLong1!');
    await expect(met).toHaveCount(4);
    await page.locator('#auth-password').clear();
    await expect(met).toHaveCount(0);
  });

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
