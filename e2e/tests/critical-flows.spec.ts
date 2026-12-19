import { expect, test } from '@playwright/test';
import { register } from '../utils/app';

test.describe('shared pocket lifecycle', () => {
  test.skip(
    process.env.RUN_E2E_FULL !== '1' || process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR !== 'true',
    'Run with the Firebase demo emulators and RUN_E2E_FULL=1.',
  );

  test('pockets stay tappable on narrow Arabic screens and deleting requires a separate action', async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto('/en');
    await page.getByRole('button', { name: 'Get Started' }).click();
    await register(page, 'Sam Brooks', 'compact-' + crypto.randomUUID() + '@example.test');
    const title = 'Home & groceries';
    await page.getByLabel('Pocket Name').fill(title);
    await page.getByRole('button', { name: 'Create Pocket', exact: true }).click();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/ar/pocket-setup');
    const rows = page.locator('.pocket-list-row');
    await expect(rows).toHaveCount(1);
    await expect(page.locator('.pocket-delete')).toBeHidden();
    await page.getByRole('button', { name: 'جيب جديد' }).click();
    const dialog = page.getByRole('dialog');
    const longTitle = 'صندوق المصاريف المدرسية والمنزلية لسنة 2026';
    await dialog.locator('#pocket-name').fill(longTitle);
    await page.setViewportSize({ width: 320, height: 340 });
    await dialog.getByRole('button', { name: 'إنشاء الجيب' }).click();
    await page.setViewportSize({ width: 320, height: 568 });
    await expect(page).toHaveURL(/\/ar\/dashboard$/);
    await expect(page.getByRole('heading', { name: longTitle, level: 1 })).toBeVisible();
    await page.locator('.bnav [data-page="pockets"]').click();
    await expect(rows).toHaveCount(2);
    await page.evaluate(() => document.fonts.ready);
    const home = rows.filter({ hasText: title });
    const open = home.getByRole('button', { name: /Home & groceries/ });
    await expect(open).toBeVisible();
    const size = await home.evaluate(el => ({ height: el.clientHeight, width: el.clientWidth }));
    expect(size.height).toBeLessThan(120);
    expect(await open.evaluate(el => el.clientWidth)).toBeGreaterThanOrEqual(size.width - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(rows.last().locator('.pocket-list-meta')).toBeInViewport({ ratio: 1 });
    await page.getByRole('button', { name: 'تعديل' }).click();
    await home.locator('.pocket-delete').click();
    await expect(dialog.getByRole('button', { name: 'حذف الجيب' })).toBeDisabled();
    await dialog.getByRole('button', { name: 'إلغاء' }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'تم', exact: true }).click();
    await open.click({ position: { x: 220, y: 25 } });
    await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
  });

  test('two members join, write, and sync a shared ledger', async ({ page, browser }, testInfo) => {
    test.setTimeout(90_000);
    const suffix = Date.now() + '-' + testInfo.project.name.replace(/\s+/g, '-').toLowerCase();
    const pocketName = 'Household budget';
    await page.goto('/en');
    await page.getByRole('button', { name: 'Get Started' }).click();
    await register(page, 'Nora Brooks', 'provider-' + suffix + '@example.test');

    await page.getByLabel('Pocket Name').fill(pocketName);
    await page.getByRole('button', { name: 'Create Pocket', exact: true }).click();
    await expect(page.getByRole('heading', { name: pocketName })).toBeVisible();
    await expect(page.locator('.balance-primary')).toHaveAttribute('data-money', 'neutral');
    await page.getByRole('button', { name: 'Add Transaction', exact: true }).click();
    const fundForm = page.getByRole('dialog');
    await fundForm.getByLabel('Amount').fill('3600.50');
    await fundForm.getByLabel('Description').fill('December household money');
    await fundForm.locator('button[type=submit]').click();
    await expect(page.getByText('December household money', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Invite Partner', exact: true }).click();
    const invite = await page.getByRole('textbox', { name: 'Invite Link' }).inputValue();
    const code = invite.match(/code=([A-Z0-9]{6})/)?.[1];
    expect(code).toBeTruthy();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();

    const partner = await browser.newContext({ baseURL: page.url(), viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      const phone = await partner.newPage();
      await phone.goto('/en/join?code=' + code);
      await expect(phone.getByRole('heading', { name: 'Sign In', exact: true })).toBeVisible();
      await phone.getByRole('button', { name: 'Sign Up', exact: true }).click();
      await register(phone, 'Lina Brooks', 'spender-' + suffix + '@example.test');
      await phone.getByRole('button', { name: 'Join Pocket', exact: true }).click();
      await expect(phone.getByRole('heading', { name: pocketName })).toBeVisible();

      await phone.getByRole('button', { name: 'Add', exact: true }).click();
      await phone.getByRole('button', { name: /add expense/i }).click();
      const expenseForm = phone.getByRole('dialog');
      await expenseForm.getByLabel('Amount').fill('235.25');
      await expenseForm.getByLabel('Description').fill('Weekly groceries');
      await expenseForm.getByLabel('Category').selectOption('Groceries');
      await expenseForm.getByRole('button', { name: 'Record Expense', exact: true }).last().click();
      await expect(page.getByText('Weekly groceries', { exact: true })).toBeVisible();
      await expect(phone.locator('.balance-primary')).toContainText('3,365.25');
      await expect(phone.locator('.balance-primary')).toHaveAttribute('data-money', 'positive');
      await expect(phone.locator('.tx-row').filter({ hasText: 'Weekly groceries' })).toHaveAttribute('data-money', 'negative');
      await expect(phone.locator('.tx-row').filter({ hasText: 'December household money' })).toHaveAttribute('data-money', 'positive');

      await phone.goto('/en/all-transactions');
      await expect(phone.getByText('Weekly groceries', { exact: true })).toBeVisible();
      await phone.getByRole('textbox', { name: 'Search' }).fill('Weekly');
      await expect(phone.getByText('December household money', { exact: true })).not.toBeVisible();
      await expect(phone.getByText('Weekly groceries', { exact: true })).toBeVisible();
      await phone.getByRole('button', { name: 'Clear Filters' }).click();
      await expect(phone.getByText('December household money', { exact: true })).toBeVisible();
      await phone.getByRole('button', { name: 'Undo' }).click();
      await expect(phone.getByRole('textbox', { name: 'Search' })).toHaveValue('Weekly');

      const entryActions = phone.getByLabel('Actions for Weekly groceries');
      const row = phone.locator('.tx-row').filter({ hasText: 'Weekly groceries' });
      const touch = { pointerType: 'touch', pointerId: 1, isPrimary: true, clientY: 60 };
      await row.dispatchEvent('pointerdown', { ...touch, clientX: 200 });
      await row.dispatchEvent('pointermove', { ...touch, clientX: 130 });
      await row.dispatchEvent('pointerup', { ...touch, clientX: 110 });
      await expect(phone.getByRole('button', { name: 'Edit transaction' })).toBeVisible();
      await phone.keyboard.press('Escape');
      await expect(phone.getByRole('button', { name: 'Edit transaction' })).toBeHidden();
      await entryActions.focus();
      await entryActions.press('Enter');
      await expect(phone.getByRole('button', { name: 'Edit transaction' })).toBeVisible();
      await entryActions.press('Escape');
      await expect(entryActions).toBeFocused();
      await expect(phone.getByRole('button', { name: 'Edit transaction' })).toBeHidden();
      await entryActions.click();
      await phone.getByRole('button', { name: 'Edit transaction' }).click();
      const editForm = phone.getByRole('dialog');
      await editForm.getByLabel('Amount').fill('3855.50');
      await editForm.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.locator('.balance-primary')).toContainText('255');
      await expect(page.locator('.balance-primary')).toHaveAttribute('data-money', 'negative');
      await expect(phone.locator('.activity-summary [data-money]').last()).toHaveAttribute('data-money', 'negative');
      await page.locator('.dashboard-pocket-switch').click();
      const activeBalance = page.locator('.sheet-row[aria-current="true"] bdi');
      await expect(activeBalance).toContainText('255');
      await expect(activeBalance).toHaveAttribute('data-money', 'negative');

      await phone.getByRole('textbox', { name: 'Search' }).clear();
      await phone.getByRole('button', { name: 'Expenses', exact: true }).click();
      await expect(phone.getByText('Weekly groceries', { exact: true })).toBeVisible();
      await expect(phone.getByText('December household money', { exact: true })).toBeHidden();
      await entryActions.click();
      await phone.getByRole('button', { name: 'Delete transaction' }).click();
      await phone.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
      await expect(phone.getByRole('dialog')).toBeHidden();
      await expect(phone.getByRole('region', { name: 'All Transactions' }).getByText('Weekly groceries', { exact: true })).toBeHidden();
      await expect(page.locator('.balance-primary')).toContainText('3,600.50');
      await expect(page.locator('.balance-primary')).toHaveAttribute('data-money', 'positive');
      await expect(activeBalance).toContainText('3,600.50');
      await expect(activeBalance).toHaveAttribute('data-money', 'positive');
      await page.keyboard.press('Escape');

      // The provider can also spend, using either the desktop action or the mobile menu.
      if (await page.locator('.bnav').isVisible()) {
        await page.getByRole('button', { name: 'Add', exact: true }).click();
        await expect(page.locator('.sheet-row')).toHaveCount(2);
        await page.locator('.sheet-row').filter({ hasText: 'Add Expense' }).click();
      } else {
        await page.getByRole('button', { name: 'Add Expense', exact: true }).click();
      }
      await fundForm.getByLabel('Amount').fill('100');
      await fundForm.getByLabel('Description').fill('Provider groceries');
      await fundForm.getByLabel('Category').selectOption('Groceries');
      await fundForm.locator('button[type=submit]').click();
      await expect(page.locator('.balance-primary')).toContainText('3,500.50');

      await phone.locator('.bnav [data-page=home]').click();
      await phone.getByLabel('Actions for Provider groceries').click();
      await phone.getByRole('button', { name: 'Edit transaction' }).click();
      await editForm.getByLabel('Amount').fill('90');
      await editForm.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.locator('.balance-primary')).toContainText('3,510.50');
      await expect(phone.locator('.tx-row').filter({ hasText: 'Provider groceries' })).toContainText('Nora Brooks');
      await phone.getByRole('button', { name: 'Add', exact: true }).click();
      await phone.locator('.sheet-row').filter({ hasText: 'Add Funds' }).click();
      await expenseForm.getByLabel('Amount').fill('50');
      await expenseForm.getByLabel('Description').fill('Spender funding');
      await expenseForm.locator('button[type=submit]').click();
      await expect(page.getByText('Spender funding')).toBeVisible();
      await expect(page.locator('.balance-primary')).toContainText('3,560.50');

      await page.goto('/en/all-transactions');
      await page.getByLabel('Actions for Spender funding').click();
      await page.getByRole('button', { name: 'Edit transaction' }).click();
      await fundForm.getByLabel('Amount').fill('60');
      await fundForm.getByRole('button', { name: 'Save changes' }).click();
      await expect(phone.locator('.balance-primary')).toContainText('3,570.50');
      await expect(page.locator('.tx-row').filter({ hasText: 'Spender funding' })).toContainText('Lina Brooks');
      await page.getByLabel('Actions for Spender funding').click();
      await page.getByRole('button', { name: 'Delete transaction' }).click();
      await fundForm.getByRole('button', { name: 'Delete', exact: true }).click();
      await expect(phone.locator('.balance-primary')).toContainText('3,510.50');
      await expect(phone.getByText('Spender funding', { exact: true })).toBeHidden();

      await phone.goto('/en/all-transactions');
      await phone.getByLabel('Actions for Provider groceries').click();
      await phone.getByRole('button', { name: 'Delete transaction' }).click();
      await expenseForm.getByRole('button', { name: 'Delete', exact: true }).click();
      await expect(expenseForm).toBeHidden();
      await expect(phone.getByRole('region', { name: 'All Transactions' }).getByText('Provider groceries', { exact: true })).toBeHidden();
      await phone.locator('.bnav [data-page=home]').click();
      await expect(phone.locator('.balance-primary')).toContainText('3,600.50');
      await page.reload();
      await expect(page.getByText('December household money', { exact: true })).toBeVisible();
      await expect(page.getByText('Provider groceries', { exact: true })).toBeHidden();
      await phone.locator('.bnav [data-page=pockets]').click();
      await expect(phone.locator('.pocket-list-balance')).toHaveAttribute('data-money', 'positive');
      await phone.getByRole('button', { name: 'Edit', exact: true }).click();
      await phone.getByRole('button', { name: 'Delete ' + pocketName }).click();
      const confirm = phone.getByRole('dialog');
      const submit = confirm.getByRole('button', { name: 'Delete Pocket', exact: true });
      await expect(submit).toBeDisabled();
      await confirm.locator('#delete-pocket-confirm').fill('DELETE');
      await submit.click();
      await expect(phone.getByLabel('Pocket Name')).toBeVisible();
      await expect(page.getByRole('heading', { name: 'This pocket is no longer available' })).toBeVisible();
      await page.getByRole('button', { name: 'Manage Pockets' }).click();
      await expect(page.getByLabel('Pocket Name')).toBeVisible();
      await expect(page.locator('.pocket-list-row')).toHaveCount(0);
    } finally {
      await partner.close();
    }
  });
});
