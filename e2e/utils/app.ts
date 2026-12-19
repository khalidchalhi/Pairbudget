import { expect, type Locator, type Page } from '@playwright/test';

export const byTextButton = (page: Page, text: string | RegExp): Locator =>
  page.getByRole('button', { name: text });

export const goToLocale = async (page: Page, locale = 'en') => {
  await page.goto(`/${locale}`);
  await expect(page).toHaveURL(new RegExp(`/${locale}`));
};

export const register = async (page: Page, name: string, email: string) => {
  const password = 'BudgetFixture!8734';
  await page.getByLabel('Full Name').fill(name);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm Password', { exact: true }).fill(password);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Sign Up', exact: true }).click();
};
