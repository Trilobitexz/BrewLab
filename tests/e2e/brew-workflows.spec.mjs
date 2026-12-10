import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#page-home h1')).toBeVisible();
  await expect(page.locator('#demo-preview-note')).toBeVisible();
});

test('dashboard routes full flavor analysis into the brew lab', async ({ page }) => {
  const chart = page.locator('#brew-activity-card');
  await expect(chart.locator('svg[role="img"]')).toBeVisible();
  await expect(chart.locator('#brew-activity-svg-title')).toHaveText('近 7 天每日沖煮杯數');
  await expect(chart.locator('.activity-column')).toHaveCount(7);
  await expect(chart.locator('.activity-chart-summary strong')).toHaveText(/\d+/);
  await expect(chart.locator('[data-activity-date], [data-activity-detail], [role="button"]')).toHaveCount(0);
  const home = page.locator('#page-home');
  await expect(home.locator('#flavor-analysis')).toHaveCount(0);
  const labEntry = home.locator('.dashboard-lab');
  const entryPoints = labEntry.locator('.lab-entry-points li');
  await expect(entryPoints).toHaveText(['風味與參數分析', '雙杯比較', '保存實驗組']);
  const entryLayout = await labEntry.evaluate((card) => {
    const description = card.querySelector('.card-head p').getBoundingClientRect();
    const title = card.querySelector('#lab-entry-title').getBoundingClientRect();
    const featureList = card.querySelector('.lab-entry-points');
    const features = featureList.getBoundingClientRect();
    const featureInset = parseFloat(getComputedStyle(featureList).paddingLeft);
    const button = card.querySelector('.lab-entry-cta').getBoundingClientRect();
    return {
      alignSelf: getComputedStyle(card).alignSelf,
      descriptionBottom: description.bottom,
      titleFontSize: parseFloat(getComputedStyle(card.querySelector('#lab-entry-title')).fontSize),
      descriptionFontSize: parseFloat(getComputedStyle(card.querySelector('.card-head p')).fontSize),
      featureFontSizes: [...card.querySelectorAll('.lab-entry-points li')].map((item) => parseFloat(getComputedStyle(item).fontSize)),
      buttonFontSize: parseFloat(getComputedStyle(card.querySelector('.lab-entry-cta')).fontSize),
      buttonHeight: button.height,
      visual: card.querySelector('.lab-entry-visual').getBoundingClientRect().toJSON(),
      illustration: card.querySelector('.lab-drip-svg').getBoundingClientRect().toJSON(),
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth,
      titleLeft: title.left,
      featuresTop: features.top,
      featureTextInset: features.left + featureInset,
      featuresBottom: features.bottom,
      buttonTop: button.top,
      buttonLeft: button.left
    };
  });
  expect(entryLayout.alignSelf).toBe('stretch');
  expect(entryLayout.featuresTop).toBeGreaterThan(entryLayout.descriptionBottom);
  expect(entryLayout.buttonTop).toBeGreaterThan(entryLayout.featuresBottom);
  expect(entryLayout.featureTextInset).toBeCloseTo(entryLayout.titleLeft, 0);
  expect(entryLayout.buttonLeft).toBeCloseTo(entryLayout.titleLeft, 0);
  expect(entryLayout.titleFontSize).toBeGreaterThanOrEqual(18);
  expect(entryLayout.descriptionFontSize).toBeGreaterThanOrEqual(14);
  expect(entryLayout.featureFontSizes.every((size) => size >= 14)).toBe(true);
  expect(entryLayout.buttonFontSize).toBeGreaterThanOrEqual(14);
  expect(entryLayout.buttonHeight).toBeGreaterThanOrEqual(44);
  expect(entryLayout.illustration.width).toBeGreaterThanOrEqual(page.viewportSize().width <= 680 ? 200 : 175);
  expect(entryLayout.illustration.left).toBeGreaterThanOrEqual(entryLayout.visual.left);
  expect(entryLayout.illustration.right).toBeLessThanOrEqual(entryLayout.visual.right);
  expect(entryLayout.documentWidth).toBeLessThanOrEqual(entryLayout.viewportWidth);
  await home.getByRole('button', { name: /查看實驗室/ }).click();
  const lab = page.locator('#page-history');
  await expect(lab.getByRole('heading', { name: '沖煮實驗室' })).toBeVisible();
  await expect(lab.locator('#lab-panel-records')).toBeVisible();
  await expect(lab.locator('#lab-panel-compare')).toBeHidden();
  await expect(lab.locator('#lab-panel-charts')).toBeHidden();
  await expect(lab.locator('#lab-tab-records')).toHaveAttribute('aria-selected', 'true');
  await expect(lab.locator('#lab-open-compare')).toBeHidden();
  await lab.getByRole('tab', { name: /風味圖表/ }).click();
  const analysis = page.locator('#flavor-analysis');
  await expect(lab.locator('#lab-panel-charts')).toBeVisible();
  await expect(analysis.getByRole('heading', { name: '風味與參數分析' })).toBeVisible();
  await expect(analysis.locator('.analysis-chart')).toHaveCount(3);
  await expect(analysis).toContainText('不是因果結論');
  await lab.getByRole('tab', { name: /比較與實驗/ }).click();
  await expect(lab.locator('#lab-panel-compare')).toBeVisible();
  await expect(lab.locator('#brew-compare-slot')).toContainText('雙杯對比');
  await expect(lab.locator('#lab-panel-compare')).toContainText('已保存的實驗');
  await expect(lab.locator('#lab-panel-records')).toBeHidden();
});

test('dashboard Bento layout adapts to the viewport and respects reduced motion', async ({ page }) => {
  const bento = page.locator('.dashboard-bento');
  const dashboardCards = bento.locator('[data-scroll-reveal]');
  await expect(dashboardCards).toHaveCount(4);
  await expect(page.locator('.topbar')).toBeVisible();
  for (const card of await dashboardCards.all()) {
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveClass(/reveal-visible/);
  }

  const layout = await bento.evaluate((element) => {
    const get = (selector) => {
      const { x, y, width } = element.querySelector(selector).getBoundingClientRect();
      return { x, y, width };
    };
    return {
      activity: get('.dashboard-activity'),
      recipes: get('.dashboard-recipes'),
      lab: get('.dashboard-lab'),
      recent: get('.dashboard-recent')
    };
  });
  const isMobile = (page.viewportSize()?.width || 0) <= 680;
  if (isMobile) {
    expect(layout.activity.x).toBeCloseTo(layout.recent.x, 0);
    expect(layout.activity.x).toBeCloseTo(layout.recipes.x, 0);
    expect(layout.activity.y).toBeLessThan(layout.recent.y);
    expect(layout.recent.y).toBeLessThan(layout.recipes.y);
    expect(layout.recipes.y).toBeLessThan(layout.lab.y);
    await expect(page.locator('.mobile-nav')).toBeVisible();
  } else {
    expect(layout.recent.x).toBeGreaterThan(layout.activity.x);
    expect(layout.activity.width).toBeGreaterThan(layout.recent.width);
    expect(layout.lab.y).toBeGreaterThan(layout.activity.y);
    expect(layout.recipes.y).toBeCloseTo(layout.lab.y, 0);
    expect(layout.lab.x).toBeLessThan(layout.recipes.x);
    await expect(page.locator('.mobile-nav')).toBeHidden();
  }

  const navigationBlur = await page.locator(isMobile ? '.mobile-nav' : '.topbar').evaluate((element) => getComputedStyle(element).backdropFilter);
  expect(navigationBlur).toContain('blur');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('#page-home h1')).toBeVisible();
  const revealClasses = await page.locator('[data-scroll-reveal]').evaluateAll((elements) => elements.map((element) => element.classList.contains('reveal-pending') || element.classList.contains('reveal-visible')));
  expect(revealClasses.every((hasRevealClass) => !hasRevealClass)).toBe(true);
});

test('brew lab segmented views support keyboard navigation', async ({ page }) => {
  await page.locator('[data-page="history"]:visible').click();
  const records = page.locator('#lab-tab-records');
  const compare = page.locator('#lab-tab-compare');
  const charts = page.locator('#lab-tab-charts');
  await records.focus();
  await page.keyboard.press('End');
  await expect(charts).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#lab-panel-charts')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(compare).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#lab-panel-compare')).toBeVisible();
  await page.keyboard.press('Home');
  await expect(records).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#lab-panel-records')).toBeVisible();
});

test('advanced sensory mode keeps preference separate and records hierarchical flavor descriptors', async ({ page }) => {
  await page.locator('[data-page="settings"]:visible').click();
  await page.locator('#settings-sensory-mode').selectOption('advanced');
  await page.locator('#settings-form').getByRole('button', { name: '儲存基本設定' }).click();
  await expect(page.locator('#toast')).toHaveText('基本設定已儲存');

  await page.locator('[data-page="history"]:visible').click();
  await page.locator('#page-history').getByRole('button', { name: /新增沖煮紀錄/ }).click();
  const form = page.locator('#modal form');
  await expect(form.getByText('個人喜好評分')).toBeVisible();
  await expect(form.getByText('感受強度（個人自評）')).toBeVisible();
  const picker = form.locator('.sensory-descriptor-picker');
  await expect(picker).toBeVisible();
  await picker.locator(':scope > summary').click();
  await picker.locator('.sensory-descriptor-category').filter({ hasText: '果香' }).locator(':scope > summary').click();
  await picker.locator('input[name="sensoryDescriptors"][value="sensory:fruit/citrus/lemon"]').check();
  await form.locator('input[name="tags"]').fill('橘皮');
  await form.getByRole('button', { name: /保存沖煮紀錄/ }).click();
  await expect(page.locator('#toast')).toHaveText('沖煮紀錄已保存');

  const row = page.locator('#history-body tr.history-row').first();
  await row.click();
  await expect(page.locator('#modal').getByText('檸檬', { exact: true })).toBeVisible();
  await expect(page.locator('#modal').getByText('橘皮', { exact: true })).toBeVisible();
  await page.locator('#modal [data-modal-close]').click();
  const analysis = page.locator('#flavor-analysis');
  await page.locator('#lab-tab-charts').click();
  await expect(analysis.getByRole('heading', { name: '風味描述分布' })).toBeVisible();
  await expect(analysis.locator('.descriptor-frequency-row small').filter({ hasText: /喜好均值/ }).first()).toBeVisible();
});

test('dashboard recent brews open details with click and keyboard interaction', async ({ page }) => {
  const recent = page.locator('#recent-list .brew-item').first();
  const beanName = await recent.locator('.brew-title').innerText();
  await recent.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#modal .brew-detail-title h3')).toHaveText(beanName);

  await page.locator('#modal .close').click();
  await recent.click();
  await expect(page.locator('#modal .brew-detail-title h3')).toHaveText(beanName);
});

test('dashboard bean and recipe statistics navigate to their pages, including by keyboard', async ({ page }) => {
  const beansLink = page.locator('#stats button[data-navigate-page="beans"]');
  await expect(beansLink).toHaveAccessibleName(/目前豆款.*前往咖啡豆/);
  await beansLink.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#page-beans h1')).toBeVisible();

  await page.locator('[data-page="home"]:visible').click();
  const recipesLink = page.locator('#stats button[data-navigate-page="recipes"]');
  await expect(recipesLink).toHaveAccessibleName(/沖煮模板.*前往模板/);
  await recipesLink.click();
  await expect(page.locator('#page-recipes h1')).toBeVisible();
});

test('knowledge library supports category, search, bookmark, glossary, comparison, and brewing advice', async ({ page }) => {
  await page.locator('[data-page="knowledge"]:visible').click();
  await page.locator('[data-knowledge-panel="browse"]').click();
  await page.locator('[data-knowledge-category="烘焙與處理"]').click();
  await expect(page.locator('#knowledge-grid')).toContainText('水洗處理法');
  await expect(page.locator('#knowledge-grid')).not.toContainText('手沖濾杯：以注水控制流速');

  await page.locator('#knowledge-search').fill('淺焙');
  const card = page.locator('#knowledge-grid .knowledge-card').first();
  await expect(card).toContainText('淺焙、中焙、深焙的差異');
  await card.locator('summary').click();
  await card.getByRole('button', { name: /收藏：/ }).click();
  await page.locator('#knowledge-bookmarks-filter').click();
  await expect(page.locator('#knowledge-grid .knowledge-card')).toHaveCount(1);
  await expect(page.locator('#knowledge-grid')).toContainText('★ 已收藏');

  await page.locator('[data-knowledge-panel="learn"]').click();
  await page.locator('#glossary-search').fill('Channeling');
  await expect(page.locator('#glossary-grid .glossary-card')).toHaveCount(1);
  await page.locator('#glossary-grid [data-knowledge-query]').click();
  await expect(page.locator('[data-knowledge-panel="browse"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#knowledge-search')).toHaveValue(/研磨粗細/);

  await page.locator('[data-knowledge-panel="browse"]').click();
  await page.locator('#comparison-tabs [data-knowledge-comparison="process"]').click();
  await expect(page.locator('#comparison-display')).toContainText('常見咖啡處理法');
  await page.locator('[data-knowledge-panel="quick"]').click();
  await page.locator('#brew-symptom').selectOption('bitter');
  await expect(page.locator('#troubleshooter-result')).toContainText('苦味可能來自豆子');
});

test('renaming a bean updates its linked template while preserving brew history snapshots', async ({ page }) => {
  const oldName = '衣索比亞 谷吉・烏拉嘎';
  const newName = '衣索比亞 谷吉・烏拉嘎（改名驗證）';

  await page.locator('[data-page="beans"]:visible').click();
  const beanCard = page.locator('.bean-card').filter({ hasText: oldName });
  await expect(beanCard).toBeVisible();
  await beanCard.getByRole('button', { name: `編輯 ${oldName}` }).click();
  const form = page.locator('#modal form[data-catalog-form="edit-bean"][data-record-id="b1"]');
  await expect(page.locator('#modal')).toContainText('既有沖煮紀錄保留當時名稱');
  await form.locator('[name="name"]').fill(newName);
  await form.getByRole('button', { name: '儲存資料' }).click();
  await expect(page.locator('#toast')).toContainText('既有沖煮紀錄保留當時名稱');
  await expect(page.locator('.bean-card').filter({ hasText: newName })).toBeVisible();

  await page.locator('[data-page="recipes"]:visible').click();
  await expect(page.locator('.recipe-card').filter({ hasText: '清透明亮・V60' })).toContainText(newName);

  await page.locator('[data-page="history"]:visible').click();
  const historicRows = page.locator('#history-body tr.history-row').filter({ hasText: oldName });
  await expect(historicRows).toHaveCount(2);
  await expect(page.locator('#history-body tr.history-row').filter({ hasText: newName })).toHaveCount(0);
  await historicRows.first().click();
  await expect(page.locator('#modal .brew-detail-title h3')).toHaveText(oldName);
});

test('bean archive and restore preserve existing brew history', async ({ page }) => {
  const beanName = '衣索比亞 谷吉・烏拉嘎';
  const newBeanName = 'E2E 新增豆款';

  await page.locator('[data-page="beans"]:visible').click();
  const beanCard = page.locator('.bean-card').filter({ hasText: beanName });
  await beanCard.getByRole('button', { name: `編輯 ${beanName}` }).click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#modal [data-brewlab-action="archive-bean"]').click();
  await expect(beanCard).toHaveCount(0);

  await page.locator('#show-archived-beans').click();
  const archivedCard = page.locator('.bean-card').filter({ hasText: beanName });
  await expect(archivedCard).toContainText('已封存');
  await archivedCard.getByRole('button', { name: '恢復豆款' }).click();
  await expect(page.locator('.bean-card').filter({ hasText: beanName })).toBeVisible();

  await page.getByRole('button', { name: '＋ 新增咖啡豆' }).click();
  const createForm = page.locator('#modal form');
  await createForm.locator('[name="name"]').fill(newBeanName);
  await createForm.locator('[name="origin"]').fill('E2E 產區');
  await createForm.getByRole('button', { name: '保存豆款' }).click();
  await expect(page.locator('.bean-card').filter({ hasText: newBeanName })).toBeVisible();

  await page.locator('[data-page="history"]:visible').click();
  await expect(page.locator('#history-body tr.history-row').filter({ hasText: beanName })).toHaveCount(2);
});

test('catalog service creates and removes a custom recipe from the recipe form', async ({ page }) => {
  const recipeName = 'E2E 自訂模板';

  await page.locator('[data-page="recipes"]:visible').click();
  await page.getByRole('button', { name: '＋ 建立模板' }).click();
  const form = page.locator('#modal form');
  await form.locator('[name="name"]').fill(recipeName);
  await form.locator('[name="dose"]').fill('15');
  await form.locator('[name="water"]').fill('240');
  await form.locator('[name="temp"]').fill('92');
  await form.locator('[name="timeMinutes"]').fill('2');
  await form.locator('[name="timeSeconds"]').fill('45');
  await form.locator('[name="dripper"]').fill('Hario V60');
  await form.getByRole('button', { name: '保存模板' }).click();

  const recipe = page.locator('.recipe-card').filter({ hasText: recipeName });
  await expect(page.locator('#toast')).toHaveText('沖煮模板已保存', { timeout: 10_000 });
  await expect(recipe).toBeVisible({ timeout: 10_000 });
  await recipe.getByRole('button', { name: '編輯' }).click();
  await page.locator('#modal [data-brewlab-action="delete-recipe"]').click();
  await expect(page.locator('.recipe-card').filter({ hasText: recipeName })).toHaveCount(0);
});

test('create an experiment from same-bean brews and show baseline deltas', async ({ page }) => {
  await page.locator('[data-page="history"]:visible').click();
  await page.locator('#lab-tab-compare').click();
  await page.getByRole('button', { name: '＋ 建立實驗' }).click();
  const modal = page.locator('#modal');
  await modal.locator('[name="name"]').fill('同豆水溫比較');
  await modal.locator('[name="variable"]').selectOption('temperature');
  await expect(modal.locator('#experiment-brew-choices input:checked')).toHaveCount(2);
  await modal.getByRole('button', { name: '建立並查看結果' }).click();
  const experiment = page.locator('#experiment-list .experiment-card').filter({ hasText: '同豆水溫比較' });
  await expect(experiment).toBeVisible();
  await expect(experiment).toContainText('基準杯');
  await expect(experiment).toContainText('不代表因果結論');
  page.once('dialog', dialog => dialog.accept());
  await experiment.getByRole('button', { name: '刪除實驗 同豆水溫比較' }).click();
  await expect(page.locator('#experiment-list')).toContainText('建立第一組沖煮實驗');
});

test('brew simulator advances one step without creating a brew', async ({ page }) => {
  await page.clock.install();
  await page.locator('[data-page="history"]:visible').click();
  const historyRows = page.locator('#history-body tr.history-row');
  const originalCount = await historyRows.count();
  await page.locator('[data-page="recipes"]:visible').click();
  const recipe = page.locator('.recipe-card').filter({ hasText: '清透明亮・V60' });
  await recipe.getByRole('button', { name: '手沖模擬' }).click();

  const modal = page.locator('#modal');
  await expect(modal.getByRole('heading', { name: '手沖沖煮模擬' })).toBeVisible();
  await expect(modal.locator('[data-sim-step-count]')).toHaveText('1 / 3');
  await modal.locator('[data-sim-next]').click();
  await expect(modal.locator('[data-sim-water-label]')).toHaveText('72 / 240 g');
  await page.clock.fastForward(1_500);
  await expect(modal.locator('[data-sim-step-count]')).toHaveText('2 / 3');
  await modal.getByRole('button', { name: '關閉模擬' }).click();
  await page.locator('[data-page="history"]:visible').click();
  await expect(historyRows).toHaveCount(originalCount);
});

test('navigate home, create a brew, edit it, and confirm deletion', async ({ page }) => {
  const historyNav = page.locator('[data-page="history"]:visible');
  await historyNav.click();
  await expect(page.locator('#page-history h1')).toBeVisible();
  await page.locator('.brand').click();
  await expect(page.locator('#page-home h1')).toBeVisible();
  await historyNav.click();

  const rows = page.locator('#history-body tr.history-row');
  await page.locator('#history-search').fill('');
  await page.locator('#filter-dripper').selectOption('');
  await page.locator('#filter-time').selectOption('all');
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
  await expect(page.locator('#toast')).toHaveText('沖煮紀錄已保存');
  const createdRow = rows.first();
  await expect(createdRow).toContainText('3:07');
  const createdBrewId = await createdRow.getAttribute('data-brew-id');
  await createdRow.click();
  await expect(modal.getByText(/3:07/)).toBeVisible();
  await expect(modal.getByText('E2E workflow note')).toBeVisible();

  await modal.getByRole('button', { name: '編輯紀錄' }).click();
  const editForm = modal.locator('form');
  await expect(editForm.locator('input[name="timeMinutes"]')).toHaveValue('3');
  await expect(editForm.locator('input[name="timeSeconds"]')).toHaveValue('7');
  await editForm.locator('textarea[name="note"]').fill('E2E edited note');
  await editForm.getByRole('button', { name: '儲存修改' }).click();
  const editedRow = page.locator(`#history-body tr.history-row[data-brew-id="${createdBrewId}"]`);
  await expect(editedRow).toContainText('3:07');
  await editedRow.click();
  await expect(modal.getByText('E2E edited note')).toBeVisible();

  page.once('dialog', dialog => {
    expect(dialog.message()).toContain('僅保留最小版本標記');
    dialog.accept();
  });
  await modal.getByRole('button', { name: '刪除此紀錄' }).click();
  await expect(page.locator(`#history-body tr.history-row[data-brew-id="${createdBrewId}"]`)).toHaveCount(0);
  await expect(page.locator('#toast')).toContainText('沖煮紀錄已刪除');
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

test('Bodum Bistro is the default grinder and its rotary dial updates the brew setting', async ({ page }) => {
  await page.locator('[data-page="settings"]:visible').click();
  const settings = page.locator('#settings-form');
  const grinder = settings.locator('[name="grinder"]');
  const grind = settings.locator('[name="grind"]');
  const dial = settings.getByRole('slider', { name: 'Bodum Bistro 10903 研磨位置參考' });
  await expect(grinder).toHaveValue('Bodum Bistro 10903');
  await expect(grind).toHaveValue('6/12');
  await expect(dial).toHaveAttribute('aria-valuenow', '6');
  await expect(dial.locator('.grinder-machine-body')).toBeVisible();
  await expect(dial.locator('.grinder-dial-center')).toBeVisible();
  await expect(dial.locator('.grinder-dial-tick')).toHaveCount(12);
  const machineBounds = await dial.locator('.grinder-machine-body').boundingBox();
  const centerBounds = await dial.locator('.grinder-dial-center').boundingBox();
  expect(Math.abs(machineBounds.width - machineBounds.height)).toBeLessThanOrEqual(1);
  expect(centerBounds.x).toBeGreaterThan(machineBounds.x);
  expect(centerBounds.y).toBeGreaterThan(machineBounds.y);
  expect(centerBounds.x + centerBounds.width).toBeLessThanOrEqual(machineBounds.x + machineBounds.width);
  expect(centerBounds.y + centerBounds.height).toBeLessThanOrEqual(machineBounds.y + machineBounds.height);
  const tickBounds = await dial.locator('.grinder-dial-tick').evaluateAll(ticks => ticks.map(tick => {
    const { x, y, width, height } = tick.getBoundingClientRect();
    return { x, y, right: x + width, bottom: y + height };
  }));
  for (const tick of tickBounds) {
    expect(tick.x).toBeGreaterThanOrEqual(machineBounds.x);
    expect(tick.y).toBeGreaterThanOrEqual(machineBounds.y);
    expect(tick.right).toBeLessThanOrEqual(machineBounds.x + machineBounds.width);
    expect(tick.bottom).toBeLessThanOrEqual(machineBounds.y + machineBounds.height);
  }

  await dial.press('ArrowRight');
  await expect(dial).toHaveAttribute('aria-valuenow', '7');
  await expect(grind).toHaveValue('7/12');
  await dial.locator('[data-dial-tick="9"]').click();
  await expect(dial).toHaveAttribute('aria-valuenow', '9');
  await expect(grind).toHaveValue('9/12');
  await dial.locator('.grinder-dial-center').click();
  await expect(dial).toHaveAttribute('aria-valuenow', '9');
  await expect(grind).toHaveValue('9/12');
  await settings.getByRole('button', { name: '儲存基本設定' }).click();

  await page.locator('[data-page="history"]:visible').click();
  await page.locator('#page-history').getByRole('button', { name: /新增沖煮紀錄/ }).click();
  const brewForm = page.locator('#modal form');
  page.once('dialog', dialog => dialog.accept('測試用新豆'));
  await brewForm.locator('[name="beanId"]').selectOption('__new');
  await expect(brewForm.locator('[name="grinder"]')).toHaveValue('Bodum Bistro 10903');
  await expect(brewForm.locator('[name="grind"]')).toHaveValue('9/12');
  await expect(brewForm.getByRole('slider', { name: 'Bodum Bistro 10903 研磨位置參考' })).toHaveAttribute('aria-valuenow', '9');
});

test('a recipe for another grinder starts from the personal grinder preset without scale conversion', async ({ page }) => {
  await page.locator('[data-page="recipes"]:visible').click();
  const recipe = page.locator('.recipe-card').filter({ hasText: 'Switch 惡魔手沖 2.0' });
  await recipe.getByRole('button', { name: '套用模板' }).click();
  const form = page.locator('#modal form');
  await expect(form.locator('[name="grinder"]')).toHaveValue('Bodum Bistro 10903');
  await expect(form.locator('[name="grind"]')).toHaveValue('6/12');
  await expect(form.locator('#brew-default-hint')).toContainText('K-Ultra · 8.5');
  await expect(form.locator('#brew-default-hint')).toContainText('不做數值換算');
  await expect(form.getByRole('slider', { name: 'Bodum Bistro 10903 研磨位置參考' })).toBeVisible();
});

test('brew timer ring completes a lap each minute and center control pauses and resumes', async ({ page }) => {
  await page.clock.install();
  await page.locator('[data-page="history"]:visible').click();
  await page.locator('#page-history').getByRole('button', { name: /新增沖煮紀錄/ }).click();
  const timer = page.locator('#modal .timer-card');
  const display = timer.locator('[data-timer-display]');
  const center = timer.locator('[data-timer-start]');
  await expect(timer.locator('[data-timer-ring]')).toBeVisible();
  await expect(timer.locator('.timer-heading-copy strong')).toHaveText('吧台沖煮計時器');
  await expect(timer.locator('[data-timer-state]')).toHaveText('待開始');
  const centerBounds = await center.boundingBox();
  expect(Math.abs(centerBounds.width - centerBounds.height)).toBeLessThanOrEqual(1);
  expect(centerBounds.width).toBeGreaterThanOrEqual(70);
  await expect(center).toHaveCSS('border-radius', '50%');
  await expect(center).toHaveAttribute('aria-label', '開始計時');
  await center.click();
  await expect(timer.locator('[data-timer-state]')).toHaveText('計時中');
  await expect(center).toHaveAttribute('aria-label', '暫停計時');
  await page.clock.fastForward(60_000);
  await expect(display).toHaveText('1:00');
  await expect(timer.locator('[data-timer-lap]')).toContainText('第 2 圈');
  await center.click();
  await expect(center).toHaveAttribute('aria-label', '繼續計時');
  await center.click();
  await expect(center).toHaveAttribute('aria-label', '暫停計時');
  await timer.locator('[data-timer-reset]').click();
  await expect(display).toHaveText('0:00');
  await expect(center).toHaveAttribute('aria-label', '開始計時');
});

test('settings explain data storage, offline sync, export, and account deletion limits', async ({ page }) => {
  await page.locator('[data-page="settings"]:visible').click();
  const privacy = page.locator('#page-settings details.data-privacy');
  await expect(privacy).toBeVisible();
  await expect(privacy).not.toHaveAttribute('open', '');
  await privacy.locator('summary').click();
  await expect(privacy).toContainText('不會自動把本機資料合併上傳');
  await expect(privacy).toContainText('待同步佇列先保存在此裝置');
  await expect(privacy).toContainText('外觀主題');
  await expect(privacy).toContainText('只保留建立時間、更新時間、刪除標記和同步版本等中繼資料');
  await expect(privacy).toContainText('刪除整個 Firebase 帳號');
});

test('settings about section shows version, release summary, and opens privacy information', async ({ page }) => {
  const version = (await readFile(new URL('../../VERSION', import.meta.url), 'utf8')).trim();
  await page.locator('[data-page="settings"]:visible').click();

  const about = page.locator('#page-settings .about-panel');
  await expect(about.getByRole('heading', { name: '關於 BrewLab' })).toBeVisible();
  await expect(about.locator('#app-version')).toHaveText(`v${version}`);
  await expect(about).toContainText(`最新更新 · v${version}`);
  await expect(about).toContainText('更新摘要');

  const changelog = about.getByRole('link', { name: /完整更新紀錄/ });
  await expect(changelog).toHaveAttribute('href', /CHANGELOG\.md$/);
  await expect(changelog).toHaveAttribute('target', '_blank');
  const issueLink = about.getByRole('link', { name: /回報問題/ });
  await expect(issueLink).toHaveAttribute('href', 'https://github.com/Trilobitexz/BrewLab/issues/new');
  await expect(issueLink).toHaveAttribute('rel', 'noopener noreferrer');

  const privacy = page.locator('#page-settings details.data-privacy');
  await expect(privacy).not.toHaveAttribute('open', '');
  await about.getByRole('link', { name: /資料儲存與隱私說明/ }).click();
  await expect(privacy).toHaveAttribute('open', '');
  await expect(privacy).toContainText('未登入時，豆款、模板、沖煮紀錄和實驗保存在這個瀏覽器');
});

test('settings change units and time zone throughout the brew workflow', async ({ page }) => {
  await page.locator('[data-page="history"]:visible').click();
  const originalClock = await page.locator('#history-body tr.history-row').first().locator('td').nth(1).locator('.brew-meta').textContent();
  await page.locator('[data-page="settings"]:visible').click();
  const settings = page.locator('#settings-form');
  await settings.locator('[name="weightUnit"]').selectOption('oz');
  await settings.locator('[name="temperatureUnit"]').selectOption('F');
  await settings.locator('[name="timezone"]').selectOption('UTC');
  await expect(settings.locator('[name="dose"]')).toHaveValue('0.529');
  await expect(settings.locator('[name="water"]')).toHaveValue('8.466');
  await expect(settings.locator('[name="temp"]')).toHaveValue('197.6');
  await settings.getByRole('button', { name: '儲存基本設定' }).click();

  await page.locator('[data-page="history"]:visible').click();
  const changedClock = await page.locator('#history-body tr.history-row').first().locator('td').nth(1).locator('.brew-meta').textContent();
  expect(changedClock).not.toBe(originalClock);
  const firstBrewParameters = page.locator('#history-body tr.history-row').first().locator('td').nth(3).locator('.brew-meta');
  await expect(firstBrewParameters).toContainText('oz 粉');
  await expect(firstBrewParameters).toContainText('°F');
  await page.locator('#history-body tr.history-row').first().click();
  await expect(page.locator('#modal .brew-detail-specs')).toContainText('oz');
  await expect(page.locator('#modal .brew-detail-specs')).toContainText('°F');
  await page.locator('#modal .close').click();
  await page.locator('[data-page="knowledge"]:visible').click();
  await expect(page.locator('#troubleshooter-brew-context')).toContainText('oz');
  await page.locator('[data-page="history"]:visible').click();
  await page.locator('#page-history').getByRole('button', { name: /新增沖煮紀錄/ }).click();
  const form = page.locator('#modal form');
  await expect(form.locator('input[name="dose"]')).toHaveValue('0.529');
  await expect(form.locator('input[name="temp"]')).toHaveValue('197.6');
  await form.locator('input[name="dose"]').fill('0.600');
  await form.locator('input[name="water"]').fill('9.600');
  await expect(form.locator('#ratio-value')).toHaveText('1 : 16.0');
  await form.getByRole('button', { name: '取消' }).click();

  await page.reload();
  await page.locator('[data-page="settings"]:visible').click();
  await expect(settings.locator('[name="weightUnit"]')).toHaveValue('oz');
  await expect(settings.locator('[name="temperatureUnit"]')).toHaveValue('F');
  await expect(settings.locator('[name="timezone"]')).toHaveValue('UTC');

  await page.locator('[data-page="recipes"]:visible').click();
  await page.locator('#page-recipes').getByRole('button', { name: '＋ 建立模板' }).click();
  const recipeForm = page.locator('#modal form');
  await expect(recipeForm.locator('[name="dose"]')).toHaveValue('0.529');
  await expect(recipeForm.locator('[name="water"]')).toHaveValue('8.466');
  await expect(recipeForm.locator('[name="temp"]')).toHaveValue('197.6');
  await recipeForm.locator('[name="name"]').fill('E2E unit template');
  await recipeForm.locator('[name="dripper"]').fill('Hario V60');
  await recipeForm.getByRole('button', { name: '保存模板' }).click();
  const savedTemplateCard = page.locator('.recipe-card').filter({ hasText: 'E2E unit template' });
  await expect(savedTemplateCard).toContainText('0.529 oz');
  await expect(savedTemplateCard).toContainText('197.6 °F');
  const savedRecipe = await page.evaluate(() => JSON.parse(localStorage.getItem('brewlab-recipes')).find(recipe => recipe.name === 'E2E unit template'));
  expect(savedRecipe.dose).toBeCloseTo(15, 1);
  expect(savedRecipe.water).toBeCloseTo(240, 1);
  expect(savedRecipe.temp).toBe(92);
});

test('compare two brews and highlight different parameters', async ({ page }) => {
  await page.locator('[data-page="history"]:visible').click();
  const selections = page.locator('.brew-compare-select');
  await selections.nth(0).check();
  await selections.nth(1).check();
  await expect(page.locator('#lab-open-compare')).toBeVisible();
  await expect(page.locator('#lab-open-compare')).toContainText('2/2');
  await page.locator('#lab-open-compare').click();
  const comparison = page.locator('#brew-compare-slot');
  await expect(comparison.getByText('雙杯對比')).toBeVisible();
  await expect(comparison.locator('tr.is-different').first()).toBeVisible();
  await expect(comparison.locator('.brew-compare-table')).toContainText('喜好評分');
  await expect(comparison.locator('.brew-compare-table')).toContainText('風味標籤');
  await page.locator('#lab-back-records').click();
  await selections.nth(2).check();
  await expect(selections.nth(0)).not.toBeChecked();
  await expect(selections.nth(1)).toBeChecked();
  await page.locator('#lab-open-compare').click();
  await expect(comparison.locator('.brew-compare-table')).toBeVisible();
  await expect(selections.nth(2)).toBeChecked();
});

test('brew history search and dripper filters update through the history controller', async ({ page }) => {
  await page.locator('[data-page="history"]:visible').click();
  const rows = page.locator('#history-body tr.history-row');
  const firstBean = (await rows.first().locator('td').nth(2).innerText()).replace('☕', '').trim();

  await page.locator('#history-search').fill(firstBean);
  await expect(rows).not.toHaveCount(0);
  for (const row of await rows.all()) await expect(row.locator('td').nth(2)).toContainText(firstBean);

  await page.locator('#history-search').fill('沒有這款豆名');
  await expect(page.locator('#history-body')).toContainText('找不到符合條件的紀錄');
  await page.locator('#history-search').fill('');

  const dripper = page.locator('#filter-dripper');
  const options = await dripper.locator('option').allTextContents();
  if (options.length > 2) {
    const chosen = options[1];
    await dripper.selectOption({ label: chosen });
    await expect(rows).not.toHaveCount(0);
    for (const row of await rows.all()) await expect(row.locator('td').nth(3)).toContainText(chosen);
  }
});

test('timer reminds at bloom and fills elapsed time into the brew form', async ({ page }) => {
  await page.clock.install();
  await page.locator('#page-home').getByRole('button', { name: /新增沖煮紀錄/ }).click();
  const modal = page.locator('#modal');
  const timer = modal.locator('.timer-card');
  await timer.getByRole('button', { name: '開始計時' }).click();
  await page.clock.fastForward(30_000);
  await expect(timer.locator('[data-timer-status]')).toContainText('悶蒸完成');
  await expect(timer.locator('[data-timer-stage-label]')).toContainText('悶蒸完成');
  await expect(timer.locator('[data-timer-stage-progress]')).toHaveAttribute('aria-valuenow', '100');
  await timer.getByRole('button', { name: '結束並帶入時間' }).click();
  await expect(modal.locator('input[name="timeMinutes"]')).toHaveValue('0');
  const recordedSeconds = Number(await modal.locator('input[name="timeSeconds"]').inputValue());
  expect(recordedSeconds).toBeGreaterThanOrEqual(30);
  // Keep a small tolerance for timer interaction and scheduling on mobile WebKit.
  expect(recordedSeconds).toBeLessThanOrEqual(35);
  await expect(timer.locator('[data-timer-status]')).toContainText('填入沖煮紀錄草稿');
});

test('bean roast-date filter narrows and restores the active bean list', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-09T04:00:00.000Z') });
  await page.evaluate(() => localStorage.setItem('brewlab-theme', 'dark'));
  await page.reload();
  await page.locator('[data-page="beans"]:visible').click();
  const filter = page.locator('#bean-freshness-filter');
  await expect(filter).toBeVisible();
  const allBeans = page.locator('#bean-grid .bean-card');
  const initialCount = await allBeans.count();
  const choice = await filter.locator('option').evaluateAll(options => {
    const option = options.find(item => item.value !== 'all' && Number(item.textContent.match(/（(\d+)）/)?.[1]) > 0);
    return option?.value || '';
  });
  expect(choice).not.toBe('');
  await filter.selectOption(choice);
  const filteredCount = await allBeans.count();
  expect(filteredCount).toBeGreaterThan(0);
  expect(filteredCount).toBeLessThan(initialCount);
  await filter.selectOption('all');
  await expect(allBeans).toHaveCount(initialCount);
  const toolbarLayout = await page.locator('.bean-toolbar').evaluate(element => {
    const box = element.getBoundingClientRect();
    const search = element.querySelector('#bean-search').getBoundingClientRect();
    const select = element.querySelector('#bean-freshness-filter').getBoundingClientRect();
    const archive = element.querySelector('#show-archived-beans').getBoundingClientRect();
    const count = element.querySelector('#bean-count').getBoundingClientRect();
    return {
      cornerRadii: ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius']
        .map(property => parseFloat(getComputedStyle(element)[property])),
      countRadius: parseFloat(getComputedStyle(element.querySelector('#bean-count')).borderTopLeftRadius),
      searchBottom: search.bottom,
      selectBottom: select.bottom,
      archiveBottom: archive.bottom,
      rightInset: box.right - count.right,
      mobileLayout: document.documentElement.clientWidth <= 760,
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: document.documentElement.clientWidth
    };
  });
  expect(toolbarLayout.cornerRadii[0]).toBeGreaterThanOrEqual(16);
  expect(new Set(toolbarLayout.cornerRadii).size).toBe(1);
  expect(toolbarLayout.countRadius).toBeGreaterThanOrEqual(99);
  if (toolbarLayout.mobileLayout) {
    expect(toolbarLayout.searchBottom).toBeLessThan(toolbarLayout.selectBottom);
    expect(toolbarLayout.archiveBottom).toBeGreaterThan(toolbarLayout.selectBottom);
  } else {
    expect(Math.abs(toolbarLayout.searchBottom - toolbarLayout.selectBottom)).toBeLessThanOrEqual(1);
    expect(Math.abs(toolbarLayout.archiveBottom - toolbarLayout.selectBottom)).toBeLessThanOrEqual(1);
  }
  expect(toolbarLayout.rightInset).toBeGreaterThanOrEqual(10);
  expect(toolbarLayout.documentWidth).toBeLessThanOrEqual(toolbarLayout.viewportWidth);
  const darkSurface = await page.locator('.bean-toolbar').evaluate(element => getComputedStyle(element).backgroundColor);
  await page.evaluate(() => localStorage.setItem('brewlab-theme', 'light'));
  await page.reload();
  await page.locator('[data-page="beans"]:visible').click();
  const lightLayout = await page.locator('.bean-toolbar').evaluate(element => ({
    surface: getComputedStyle(element).backgroundColor,
    cornerRadii: ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius']
      .map(property => parseFloat(getComputedStyle(element)[property])),
    noOverflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth
  }));
  expect(lightLayout.surface).not.toBe(darkSurface);
  expect(lightLayout.cornerRadii).toEqual(toolbarLayout.cornerRadii);
  expect(lightLayout.noOverflow).toBe(true);
});

test('brew timer reads template stages and provides wake-lock control', async ({ page }) => {
  await page.locator('[data-page="recipes"]:visible').click();
  const recipe = page.locator('.recipe-card').filter({ hasText: 'Switch 惡魔手沖 2.0' });
  await recipe.getByRole('button', { name: '套用模板' }).click();
  const timer = page.locator('#modal .timer-card');
  await expect(timer.locator('[data-timer-steps] li')).toHaveCount(4);
  await expect(timer.locator('[data-timer-steps]')).toContainText('累計 120 g');
  await expect(timer.locator('[data-wake-lock]')).toContainText(/計時時避免休眠|螢幕保持亮起|不支援防休眠|防休眠不可用/);
  await page.locator('#modal').getByRole('button', { name: '取消' }).click();
});

test('restore a JSON backup only adds new local records after preview', async ({ page }) => {
  const backup = {
    app: 'BrewLab', schemaVersion: 2, exportedAt: '2026-12-01T00:00:00.000Z',
    data: { beans: [{ id: 'restore-bean-1', name: '備份匯入測試豆', roaster: '', origin: '', process: '', roastLevel: '', roastDate: '', flavorNotes: '', note: '' }], recipes: [], brews: [], experiments: [], preferences: {} }
  };
  await page.locator('[data-page="settings"]:visible').click();
  await page.locator('#backup-file').setInputFiles({ name: 'brewlab-backup-test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  const preview = page.locator('#backup-import-preview');
  await expect(preview).toContainText('將新增 1 款豆');
  await expect(preview).toContainText('現有資料不會被覆寫');
  await preview.getByRole('button', { name: '確認新增資料' }).click();
  await expect(page.locator('#toast')).toContainText('安全新增');
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('brewlab-beans')));
  expect(restored.some(bean => bean.id === 'restore-bean-1')).toBe(true);
});

test('untrusted record IDs stay inert when rendered as template actions', async ({ page }) => {
  const maliciousId = "x');window.__brewlabXss=true;//";
  await page.evaluate((id) => {
    const recipes = JSON.parse(localStorage.getItem('brewlab-recipes') || '[]');
    recipes.unshift({ id, name: '安全渲染檢查', beanId: '', dose: 15, water: 240, temp: 92, time: 165, dripper: 'Hario V60', grinder: '', grind: '' });
    localStorage.setItem('brewlab-recipes', JSON.stringify(recipes));
  }, maliciousId);
  await page.reload();
  await page.locator('[data-page="recipes"]:visible').click();
  const card = page.locator('.recipe-card').filter({ hasText: '安全渲染檢查' });
  await expect(card).toBeVisible();
  expect(await card.getByRole('button', { name: '套用模板' }).getAttribute('data-record-id')).toBe(maliciousId);
  await card.getByRole('button', { name: '套用模板' }).click();
  expect(await page.evaluate(() => Boolean(window.__brewlabXss))).toBe(false);
  await expect(page.locator('#modal form')).toBeVisible();
});

test('download a flavor card and JSON/CSV data exports', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile-iphone-webkit' && process.platform === 'win32') {
    await page.locator('[data-page="settings"]:visible').click();
    await expect(page.getByRole('button', { name: '下載 JSON 完整備份' })).toBeVisible();
    await expect(page.getByRole('button', { name: '下載沖煮紀錄 CSV' })).toBeVisible();
    test.skip(true, 'Playwright WebKit on Windows does not reliably report programmatic Blob downloads; file content is verified in Chromium E2E and export unit tests.');
  }

  await page.locator('[data-page="history"]:visible').click();
  await page.locator('#history-body tr.history-row').first().click();
  const cardDownloadPromise = page.waitForEvent('download');
  await page.locator('#modal').getByRole('button', { name: '分享風味卡' }).click();
  const cardDownload = await cardDownloadPromise;
  expect(cardDownload.suggestedFilename()).toMatch(/^brewlab-.*\.png$/);

  await page.locator('#modal .close').click();
  await page.locator('[data-page="settings"]:visible').click();
  const jsonDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: '下載 JSON 完整備份' }).click();
  const jsonDownload = await jsonDownloadPromise;
  expect(jsonDownload.suggestedFilename()).toMatch(/^brewlab-backup-.*\.json$/);
  const backup = JSON.parse(await readFile(await jsonDownload.path(), 'utf8'));
  expect(backup.app).toBe('BrewLab');
  expect(backup.schemaVersion).toBe(2);
  expect(Array.isArray(backup.data.experiments)).toBe(true);
  expect(backup.data.brews.length).toBeGreaterThan(0);

  const csvDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: '下載沖煮紀錄 CSV' }).click();
  const csvDownload = await csvDownloadPromise;
  expect(csvDownload.suggestedFilename()).toMatch(/^brewlab-brews-.*\.csv$/);
  expect(await readFile(await csvDownload.path(), 'utf8')).toContain('沖煮日期');
});

test('opens native flavor-card sharing during the active click gesture', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: function (payload) { return this === navigator && payload?.files?.[0]?.type === 'image/png'; }
    });
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: function (payload) {
        if (this !== navigator) throw new TypeError('Illegal invocation');
        if (navigator.userActivation && !navigator.userActivation.isActive) {
          return Promise.reject(new DOMException('User activation is required', 'NotAllowedError'));
        }
        window.__brewlabSharedFlavorCard = { filename: payload.files[0].name, active: navigator.userActivation?.isActive ?? null };
        return Promise.resolve();
      }
    });
  });
  await page.reload();
  await page.locator('[data-page="history"]:visible').click();
  await page.locator('#history-body tr.history-row').first().click();
  await page.locator('#modal').getByRole('button', { name: '分享風味卡' }).click();
  await expect(page.locator('#toast')).toHaveText('風味分享卡已開啟分享');
  const shared = await page.evaluate(() => window.__brewlabSharedFlavorCard);
  expect(shared.filename).toMatch(/^brewlab-.*\.png$/);
  expect(shared.active).not.toBe(false);
});

test('sourced brewing templates show steps and allow updating source details', async ({ page }) => {
  await page.locator('[data-page="recipes"]:visible').click();
  const sourceChecks = [
    ['粕谷哲 4:6 法', /youtu\.be/, 2],
    ['Switch 惡魔手沖 2.0', /adcafe\.com\.tw/, 2],
    ['AD Cafe 厚實甜感', /1zpresso\.com\.tw/, 2],
    ['伊藤篤臣深焙甜感', /youtube\.com\/watch/, 1]
  ];
  for (const [title, expectedHref, sourceCount] of sourceChecks) {
    const card = page.locator('.recipe-card').filter({ hasText: title });
    await expect(card).toBeVisible();
    await card.getByText('沖煮步驟與來源').click();
    await expect(card.locator('.recipe-sources a')).toHaveCount(sourceCount);
    await expect(card.locator('.recipe-sources a').first()).toHaveAttribute('href', expectedHref);
  }
  const recipe = page.locator('.recipe-card').filter({ hasText: 'Switch 惡魔手沖 2.0' });
  await expect(recipe.getByText(/00:40.*120 g/)).toBeVisible();

  await recipe.getByRole('button', { name: '編輯' }).click();
  const modal = page.locator('#modal');
  const form = modal.locator('form');
  await expect(form.locator('textarea[name="brewSteps"]')).toHaveValue(/00:40/);
  await expect(form.locator('input[name="sourceUrl"]')).toHaveValue(/adcafe\.com\.tw/);
  await form.locator('textarea[name="sourceNote"]').fill('E2E provenance edit');
  await form.getByRole('button', { name: '儲存模板' }).click();
  await expect(page.locator('#toast')).toHaveText('沖煮模板已更新');
  await recipe.getByText('沖煮步驟與來源').click();
  await expect(recipe.getByText('E2E provenance edit')).toBeVisible();
});

test('legacy local template lists receive curated recipes once and keep custom entries', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.removeItem('brewlab-curated-recipes-v1');
    localStorage.setItem('brewlab-recipes', JSON.stringify([{
      id: 'legacy-custom', name: '我的舊模板', dose: 15, water: 240, temp: 92,
      grinder: '', grind: '中細', dripper: 'Hario V60', time: 165
    }]));
  });
  await page.reload();
  await page.locator('[data-page="recipes"]:visible').click();
  await expect(page.locator('.recipe-card')).toHaveCount(5);
  await expect(page.locator('.recipe-card').filter({ hasText: '我的舊模板' })).toBeVisible();
  await page.evaluate(() => window.BrewLab.deleteRecipe('curated-switch-devil-2'));
  await page.reload();
  await page.locator('[data-page="recipes"]:visible').click();
  await expect(page.locator('.recipe-card')).toHaveCount(4);
  await expect(page.locator('.recipe-card').filter({ hasText: '我的舊模板' })).toBeVisible();
  await expect(page.locator('.recipe-card').filter({ hasText: 'Switch 惡魔手沖 2.0' })).toHaveCount(0);
});

test('mobile bottom navigation is visible and opens the settings page', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile-'), 'Mobile-only layout check');
  const mobileNav = page.getByRole('navigation', { name: '手機導覽' });
  await expect(mobileNav).toBeVisible();
  await mobileNav.locator('[data-page="history"]').click();
  await expect(page.locator('#page-history h1')).toHaveText('沖煮實驗室');
  await mobileNav.locator('[data-page="settings"]').click();
  await expect(page.locator('#page-settings h1')).toBeVisible();
});

test('appearance follows the device, remembers manual themes, and meets AA text contrast', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.locator('[data-page="settings"]:visible').click();
  const systemChoice = page.locator('input[name="theme-mode"][value="system"]');
  const lightChoice = page.locator('input[name="theme-mode"][value="light"]');
  const darkChoice = page.locator('input[name="theme-mode"][value="dark"]');
  await expect(systemChoice).toBeChecked();
  await expect(page.locator('#theme-mode-status')).toContainText('跟隨裝置（深色）');

  const contrast = await page.evaluate(() => {
    const luminance = (color) => {
      const values = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => value / 255)
        .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
    };
    const ratio = (foreground, background) => {
      const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
      return (values[0] + 0.05) / (values[1] + 0.05);
    };
    const pageBackground = getComputedStyle(document.body).backgroundColor;
    const bodyText = getComputedStyle(document.body).color;
    const mutedText = getComputedStyle(document.querySelector('.sub')).color;
    const action = getComputedStyle(document.querySelector('#settings-form .btn-primary'));
    const card = getComputedStyle(document.querySelector('.appearance-panel'));
    const rootStyle = getComputedStyle(document.documentElement);
    const settingPanels = [...document.querySelectorAll('.appearance-panel, .settings-panel')].map(element => getComputedStyle(element));
    const standardControl = getComputedStyle(document.querySelector('#settings-form input[type="number"]'));
    const pageTitle = getComputedStyle(document.querySelector('#page-settings h1'));
    return {
      body: ratio(bodyText, pageBackground),
      muted: ratio(mutedText, pageBackground),
      action: ratio(action.color, action.backgroundColor),
      boundary: ratio(card.borderTopColor, card.backgroundColor),
      designTokens: {
        cardRadius: rootStyle.getPropertyValue('--radius-card').trim(),
        buttonRadius: rootStyle.getPropertyValue('--radius-button').trim(),
        controlRadius: rootStyle.getPropertyValue('--radius-control').trim(),
        panelInset: rootStyle.getPropertyValue('--inset-panel').trim(),
        settingPanelInsets: settingPanels.map(panel => panel.paddingLeft),
        cardRadiusApplied: card.borderTopLeftRadius,
        buttonRadiusApplied: action.borderTopLeftRadius,
        controlRadiusApplied: standardControl.borderTopLeftRadius,
        pageTitleSize: pageTitle.fontSize,
        pageTitleMinimum: rootStyle.getPropertyValue('--text-page-title').trim(),
        labelSize: getComputedStyle(document.querySelector('#settings-form .field label')).fontSize
      },
      control: (() => {
        const field = getComputedStyle(document.querySelector('#settings-form input[type="number"]'));
        return ratio(field.color, field.backgroundColor);
      })(),
      layout: (() => {
        const main = document.querySelector('.main').getBoundingClientRect();
        const heading = document.querySelector('#page-settings > .heading-row').getBoundingClientRect();
        const stack = document.querySelector('#page-settings > .settings-stack').getBoundingClientRect();
        const columns = getComputedStyle(document.querySelector('.theme-options')).gridTemplateColumns.split(' ').length;
        const center = rect => rect.left + rect.width / 2;
        return {
          headingCentered: Math.abs(center(main) - center(heading)) < 1,
          cardsCentered: Math.abs(center(main) - center(stack)) < 1,
          stackWidth: stack.width,
          columns,
          viewport: window.innerWidth,
          noOverflow: document.documentElement.scrollWidth === document.documentElement.clientWidth
        };
      })()
    };
  });
  expect(contrast.body).toBeGreaterThanOrEqual(4.5);
  expect(contrast.muted).toBeGreaterThanOrEqual(4.5);
  expect(contrast.action).toBeGreaterThanOrEqual(4.5);
  expect(contrast.control).toBeGreaterThanOrEqual(4.5);
  expect(contrast.boundary).toBeGreaterThanOrEqual(3);
  expect(contrast.designTokens.cardRadiusApplied).toBe(contrast.designTokens.cardRadius);
  expect(contrast.designTokens.settingPanelInsets.every(inset => inset === contrast.designTokens.panelInset)).toBe(true);
  expect(contrast.designTokens.buttonRadiusApplied).toBe(contrast.designTokens.buttonRadius);
  expect(contrast.designTokens.controlRadiusApplied).toBe(contrast.designTokens.controlRadius);
  expect(parseFloat(contrast.designTokens.pageTitleSize)).toBeGreaterThanOrEqual(parseFloat(contrast.designTokens.pageTitleMinimum));
  expect(parseFloat(contrast.designTokens.pageTitleSize)).toBeLessThanOrEqual(contrast.layout.viewport <= 680 ? 30 : 35);
  expect(contrast.designTokens.labelSize).toBe('12px');
  expect(contrast.layout.headingCentered).toBe(true);
  expect(contrast.layout.cardsCentered).toBe(true);
  expect(contrast.layout.stackWidth).toBeLessThanOrEqual(900);
  expect(contrast.layout.columns).toBe(contrast.layout.viewport <= 680 ? 1 : 3);
  expect(contrast.layout.noOverflow).toBe(true);

  await page.locator('[data-page="history"]:visible').click();
  await page.locator('#lab-tab-charts').click();
  const darkChartAppearance = await page.evaluate(() => {
    const luminance = color => {
      const values = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => value / 255)
        .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
    };
    const ratio = (foreground, background) => {
      const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
      return (values[0] + 0.05) / (values[1] + 0.05);
    };
    const point = document.querySelector('.analysis-point');
    const chart = point.closest('.analysis-chart');
    const axis = document.querySelector('.analysis-chart .analysis-axis-label');
    const caption = document.querySelector('.analysis-chart .analysis-caption');
    const grid = document.querySelector('.analysis-scatter-grid');
    return {
      pointFill: getComputedStyle(point).fill,
      pointContrast: ratio(getComputedStyle(point).fill, getComputedStyle(chart).backgroundColor),
      axisContrast: ratio(getComputedStyle(axis).fill, getComputedStyle(axis.closest('.analysis-chart')).backgroundColor),
      axisFontSize: Number.parseFloat(getComputedStyle(axis).fontSize),
      captionFontSize: Number.parseFloat(getComputedStyle(caption).fontSize),
      scatterColumns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      viewport: window.innerWidth
    };
  });
  expect(darkChartAppearance.pointFill).not.toBe('rgb(255, 255, 255)');
  expect(darkChartAppearance.pointContrast).toBeGreaterThanOrEqual(3);
  expect(darkChartAppearance.axisContrast).toBeGreaterThanOrEqual(4.5);
  expect(darkChartAppearance.axisFontSize).toBeGreaterThanOrEqual(11);
  expect(darkChartAppearance.captionFontSize).toBeGreaterThanOrEqual(11);
  expect(darkChartAppearance.scatterColumns).toBe(darkChartAppearance.viewport <= 680 ? 1 : darkChartAppearance.viewport <= 900 ? 2 : 3);
  await page.locator('#lab-tab-records').click();
  const firstRecord = page.locator('#history-body tr.history-row').first();
  await firstRecord.hover();
  const darkInteractionContrast = await page.evaluate(() => {
    const luminance = color => {
      const values = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => value / 255)
        .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
    };
    const ratio = (foreground, background) => {
      const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
      return (values[0] + 0.05) / (values[1] + 0.05);
    };
    const link = getComputedStyle(document.querySelector('.lab-view-tab'));
    const cell = getComputedStyle(document.querySelector('#history-body tr.history-row td:nth-child(2)'));
    const legend = getComputedStyle(document.querySelector('.analysis-legend span'));
    const count = getComputedStyle(document.querySelector('.lab-tab-count'));
    const switcher = document.querySelector('.lab-view-switcher');
    return {
      tab: ratio(link.color, link.backgroundColor),
      hoveredRecord: ratio(cell.color, cell.backgroundColor),
      tabFontSize: Number.parseFloat(link.fontSize),
      countFontSize: Number.parseFloat(count.fontSize),
      legendFontSize: Number.parseFloat(legend.fontSize),
      viewport: window.innerWidth,
      tabOverflow: switcher.scrollWidth > switcher.clientWidth
    };
  });
  expect(darkInteractionContrast.tab).toBeGreaterThanOrEqual(4.5);
  expect(darkInteractionContrast.hoveredRecord).toBeGreaterThanOrEqual(4.5);
  expect(darkInteractionContrast.tabFontSize).toBeGreaterThanOrEqual(darkInteractionContrast.viewport <= 680 ? 11 : 12);
  expect(darkInteractionContrast.countFontSize).toBeGreaterThanOrEqual(10);
  expect(darkInteractionContrast.legendFontSize).toBeGreaterThanOrEqual(11);
  expect(darkInteractionContrast.tabOverflow).toBe(false);
  await page.locator('[data-page="settings"]:visible').click();

  await lightChoice.check();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('#theme-mode-status')).toHaveText('目前外觀：溫潤紙張');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('brewlab-theme'))).toBe('light');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.locator('[data-page="settings"]:visible').click();
  await darkChoice.check();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await systemChoice.check();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(systemChoice).toBeChecked();
});
