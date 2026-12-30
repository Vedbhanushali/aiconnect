// In an empty conversation the suggested starter prompts sit above the composer without scrolling the
// nested log: on a phone-width inline chat (Hebrew RTL, dark) and in the 400 by 640 popup (Arabic RTL,
// dark), and in English LTR on both. Related: connectStepFold.e2e.ts keeps the connect buttons in view.

import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

type Form = 'inline' | 'popup';

async function openEmpty(page: Page, form: Form, search: string) {
  await page.goto(`/?module=${form}${search}`);
  if (form === 'popup') {
    await page.locator('.aic-fab').click();
  }
  const module = page.locator(`.aic-${form}`);
  await expect(module.locator('.aic-suggestion').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  if (form === 'popup') {
    await module.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)));
  } else {
    await module.scrollIntoViewIfNeeded();
  }
  return module;
}

// Every suggested prompt lies fully inside the conversation's visible box, above the composer.
async function expectPromptsAboveComposer(module: Locator) {
  const log = (await module.locator('.aic-log').boundingBox())!;
  const composer = (await module.locator('.aic-composer').boundingBox())!;
  const edge = Math.min(log.y + log.height, composer.y);
  const prompts = module.locator('.aic-suggestion');
  await expect(prompts).toHaveCount(3);
  for (let index = 0; index < 3; index += 1) {
    const prompt = (await prompts.nth(index).boundingBox())!;
    expect(prompt.y, `prompt ${index + 1} top`).toBeGreaterThanOrEqual(log.y);
    expect(prompt.y + prompt.height, `prompt ${index + 1} bottom`).toBeLessThanOrEqual(edge + 0.5);
  }
}

test.describe('empty-state suggested prompts stay above the composer', () => {
  test('Case A: inline at 360 by 800, Hebrew RTL, dark', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.emulateMedia({ colorScheme: 'dark' });
    const module = await openEmpty(page, 'inline', '&lang=he&theme=dark');
    await expectPromptsAboveComposer(module);
  });

  test('Case B: popup at 1440 by 900, Arabic RTL, dark', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ colorScheme: 'dark' });
    const module = await openEmpty(page, 'popup', '&lang=ar&theme=dark');
    await expectPromptsAboveComposer(module);
  });

  test('LTR English: inline at 360 by 800 and popup at 1440 by 900', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await expectPromptsAboveComposer(await openEmpty(page, 'inline', '&lang=en'));

    await page.setViewportSize({ width: 1440, height: 900 });
    await expectPromptsAboveComposer(await openEmpty(page, 'popup', '&lang=en'));
  });
});
