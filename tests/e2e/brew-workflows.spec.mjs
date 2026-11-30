import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#page-home h1')).toBeVisible();
  await expect(page.locator('#demo-preview-note')).toBeVisible();
});

test('navigate home, create a brew, edit it, and confirm deletion', async ({ page }) => {
  const historyNav = page.locator('[data-page="history"]:visible');
  await historyNav.click();
  await expect(page.locator('#page-history h1')).toBeVisible();
  await page.locator('.brand').click();
  await expect(page.locator('#page-home h1')).toBeVisible();
  await historyNav.click();

  const rows = page.locator('#history-body tr.history-row');
  const startingCount = await rows.count();
  await page.locator('#page-history').getByRole('button', { name: /新增沖煮紀錄/ }).click();

  const modal = page.locator('#modal');
  const createForm = modal.locator('form');
  await expect(createForm).toBeVisible();
  const minutesInput = createForm.locator('input[name="timeMinutes"]');
  const secondsInput = createForm.locator('input[name="timeSeconds"]');
  await minutesInput.fill('3');
  await expect(minutesInput).toHaveValue('3');
  await secondsInput.fill('7');
  await expect(secondsInput).toHaveValue('7');
  await createForm.locator('textarea[name="note"]').fill('E2E workflow note');

  const modalBox = await modal.boundingBox();
  const viewport = page.viewportSize();
  expect(modalBox).not.toBeNull();
  expect(modalBox.x).toBeGreaterThanOrEqual(0);
  expect(modalBox.y).toBeGreaterThanOrEqual(0);
  expect(modalBox.x + modalBox.width).toBeLessThanOrEqual(viewport.width);
  expect(modalBox.y + modalBox.height).toBeLessThanOrEqual(viewport.height);

  await createForm.getByRole('button', { name: /保存沖煮紀錄/ }).click();
  await expect(rows).toHaveCount(startingCount + 1);
  await rows.first().click();
  await expect(modal.getByText(/3:07/)).toBeVisible();
  await expect(modal.getByText('E2E workflow note')).toBeVisible();

  await modal.getByRole('button', { name: '編輯紀錄' }).click();
  const editForm = modal.locator('form');
  await expect(editForm.locator('input[name="timeMinutes"]')).toHaveValue('3');
  await expect(editForm.locator('input[name="timeSeconds"]')).toHaveValue('7');
  await editForm.locator('textarea[name="note"]').fill('E2E edited note');
  await editForm.getByRole('button', { name: '儲存修改' }).click();
  await expect(rows).toHaveCount(startingCount + 1);
  await rows.first().click();
  await expect(modal.getByText('E2E edited note')).toBeVisible();

  page.once('dialog', dialog => dialog.accept());
  await modal.getByRole('button', { name: '刪除此紀錄' }).click();
  await expect(rows).toHaveCount(startingCount);
  await expect(page.locator('#toast')).toHaveText('沖煮紀錄已刪除');
});

test('save and reload minute-and-second preferences', async ({ page }) => {
  await page.locator('[data-page="settings"]:visible').click();
  const settingsForm = page.locator('#settings-form');
  await settingsForm.locator('input[name="timeMinutes"]').fill('4');
  await settingsForm.locator('input[name="timeSeconds"]').fill('9');
  await settingsForm.getByRole('button', { name: '儲存基本設定' }).click();
  await expect(page.locator('#toast')).toHaveText('基本設定已儲存');

  await page.locator('[data-page="settings"]:visible').click();
  await expect(settingsForm.locator('input[name="timeMinutes"]')).toHaveValue('4');
  await expect(settingsForm.locator('input[name="timeSeconds"]')).toHaveValue('9');
});

test('mobile bottom navigation is visible and opens the settings page', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile-'), 'Mobile-only layout check');
  const mobileNav = page.getByRole('navigation', { name: '手機導覽' });
  await expect(mobileNav).toBeVisible();
  await mobileNav.locator('[data-page="settings"]').click();
  await expect(page.locator('#page-settings h1')).toBeVisible();
});
