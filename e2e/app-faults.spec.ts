import { FAULT_TEXT } from '../src/data/content/faults';
import { FAULT_IDS } from '../src/sim/faults';
import { expect, test } from './appSupport';

for (const id of FAULT_IDS) {
  test(`fault: ${id} can be started, answered and cleared`, async ({ page, app }) => {
    const text = FAULT_TEXT[id];
    await app('#plant');
    await page.getByRole('tab', { name: 'Faults' }).click();
    await page.locator(`[data-fault="${id}"]`).click();
    await expect(page.locator('.faults')).toContainText(text.cause);
    await expect(page.locator('.respond')).toBeHidden();
    await page.getByRole('button', { name: 'Start this fault' }).click();
    await page.getByRole('button', { name: 'Pause the simulation' }).click();
    await expect(page.locator('.right-answer')).toBeHidden();
    // Let it develop until alarms and effects have come
    await page.evaluate((step) => { const { sim } = window.cbg; for (let i = 0, after = 0; i < 4000 && after < 40; i++) { sim.step(step); if (sim.state.alarmLog.length) after++; } }, id === 'gas-leak' || id === 'compressor-trip' ? 30 : 1800);
    await expect(page.locator('.effects .is-seen').first()).toBeVisible();
    await expect(page.locator('.mini-alarms li').first()).toBeVisible();
    for (const [action, words] of Object.entries(text.actions)) {
      await page.locator(`[data-action="${action}"]`).click();
      const why = page.locator(`[data-action="${action}"] + .outcome`);
      await expect(why).toBeVisible();
      if (!(await why.textContent())!.includes('Not possible yet')) await expect(why).toContainText(words.why);
    }
    await page.getByRole('button', { name: 'Show the right answer' }).click();
    await expect(page.locator('.right-answer')).toContainText(text.response);
    await page.getByRole('button', { name: 'Clear the fault' }).click();
    await page.getByRole('button', { name: 'Play the simulation' }).click();
    await expect(page.locator('.fault-state')).toContainText(/Cause removed|Over/);
    await page.locator('.finish').getByRole('button', { name: 'Restart plant' }).click();
    await expect(page.getByRole('button', { name: 'Start this fault' })).toBeVisible();
  });
}

test('an alarm links to its item and stays a few seconds after it clears', async ({ page, app }) => {
  await app('#plant');
  await page.evaluate(() => window.cbg.sim.pressEsd());
  await page.locator('.alarm-summary').click();
  const alarm = page.locator('ul[aria-label="Active alarms"] [data-alarm="esd-active"]');
  await expect(alarm).toContainText('Emergency shutdown');
  await page.evaluate(() => window.cbg.sim.resetEsd());
  await expect(alarm).toContainText('Cleared');
  await alarm.locator('.link').click();
  await expect(page.locator('.item h2')).toHaveText('Emergency shutdown panel');
});
