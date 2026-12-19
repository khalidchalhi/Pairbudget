import { expect, test } from '@playwright/test';
import { goToLocale, register } from '../utils/app';

test.describe('error paths', () => {
  test.skip(
    process.env.RUN_E2E_FULL !== '1' || process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR !== 'true',
    'Run with the Firebase demo emulators and RUN_E2E_FULL=1.',
  );

  test('shows invalid credentials error', async ({ page }) => {
    await goToLocale(page, 'en');
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await page.getByLabel('Email', { exact: true }).fill('unknown-user@example.test');
    await page.getByLabel('Password', { exact: true }).fill('wrong-password');
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: /invalid|incorrect|account/i })).toBeVisible();
  });

  test('shows an error for a nonexistent invite', async ({ page }, testInfo) => {
    await goToLocale(page, 'en');
    await page.getByRole('button', { name: 'Get Started' }).click();
    await register(page, 'Invite Tester', 'invite-' + Date.now() + '-' + testInfo.project.name.split(' ')[0] + '@example.test');
    await expect(page.getByLabel('Pocket Name')).toBeVisible();
    await page.goto('/en/join?code=BAD999');
    await page.getByRole('button', { name: 'Join Pocket', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: /invalid invite code/i })).toBeVisible();
  });

  test('network disruption explains how to retry', async ({ page, context }) => {
    await goToLocale(page, 'en');
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();
    await page.getByLabel('Email', { exact: true }).fill('offline@example.test');
    await page.getByLabel('Password', { exact: true }).fill('Password123!');
    await context.setOffline(true);
    try {
      await page.getByRole('button', { name: 'Sign In', exact: true }).click();
      await expect(page.getByRole('alert').filter({ hasText: /connection.*try again/i })).toBeVisible();
    } finally {
      await context.setOffline(false);
    }
  });
});
