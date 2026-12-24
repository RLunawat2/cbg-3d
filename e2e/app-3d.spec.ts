import { expect, test } from './appSupport';

test('3D view: cutaway, take apart, parts and clicking in the picture', async ({ page, app }) => {
  await app('#plant/primary-digester', true);
  await page.getByRole('button', { name: 'Pause motion' }).click();
  const still = () => page.waitForFunction(() => !window.cbg.plant()!.getCameraState().moving);
  await still();
  const shot = async () => { await page.waitForTimeout(1500); return page.locator('.plant-host canvas').screenshot(); };
  const whole = await shot();
  await page.getByRole('button', { name: 'Cutaway' }).click();
  const cut = await shot();
  expect(cut.equals(whole)).toBe(false);
  await page.getByLabel('Take apart').fill('100');
  await expect(page.getByText('Fully apart')).toBeVisible();
  expect((await shot()).equals(cut)).toBe(false);
  await page.locator('.part').first().click();
  await expect(page.locator('.part').first()).toHaveAttribute('aria-pressed', 'true');

  await page.evaluate(() => window.cbg.plant()!.flyTo('boiler'));
  await still();
  const at = await page.evaluate(() => {
    const v = window.cbg.plant()!;
    const [b, c] = [v.screenBox('boiler')!, v.canvas.getBoundingClientRect()];
    return { x: c.left + (b.left + b.right) / 2, y: c.top + (b.top + b.bottom) / 2 };
  });
  await page.mouse.click(at.x, at.y);
  await expect(page.locator('.item h2')).toHaveText('Hot water boiler');
});

test('3D view: no cutaway button for a sensor; walk mode ends with Escape and keeps the item open', async ({ page, app }) => {
  await app('#plant/tt-primary', true);
  await expect(page.getByRole('button', { name: 'Cutaway' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Walk' }).click();
  await expect(page.locator('.hint')).toContainText('W A S D');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Fly over' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.item h2')).toBeVisible();
});

test('3D view: the plant keeps running behind the diagram, and pausing stops it', async ({ page, app }) => {
  await app('#diagram', true);
  const time = () => page.evaluate(() => window.cbg.sim.state.time);
  const t = await time();
  await expect.poll(time).toBeGreaterThan(t + 300);
  await expect.poll(() => page.evaluate(() => window.cbg.plant()!.canvas.width)).toBeLessThan(5);
  await page.getByRole('button', { name: '3D plant' }).click();
  await expect.poll(() => page.evaluate(() => window.cbg.plant()!.canvas.width)).toBeGreaterThan(500);
  await page.getByRole('button', { name: 'Pause the simulation' }).click();
  const stopped = await time();
  await page.waitForTimeout(400);
  expect(await time()).toBe(stopped);
});
