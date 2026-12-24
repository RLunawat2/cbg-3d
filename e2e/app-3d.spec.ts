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

test('3D view: stopped agitators are marked in the picture and in the list, and part names hide behind a wall', async ({ page, app }) => {
  await app('#plant/primary-digester', true);
  await page.getByRole('button', { name: 'Cutaway' }).click();
  await page.evaluate(() => { window.cbg.sim.injectFault('agitator-failure'); window.cbg.sim.step(3600); });
  await page.evaluate(() => window.cbg.plant()!.flyTo('primary-digester'));
  await page.waitForFunction(() => !window.cbg.plant()!.getCameraState().moving);
  const marked = page.locator('.pv-label.pv-alarm.pv-on');
  await expect(marked).toHaveText(['Primary agitator 1', 'Primary agitator 2', 'Primary agitator 3']);
  // Rules of the page must not reach the labels: the text has to fit its box
  expect(await marked.evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth || getComputedStyle(e).display !== 'block').length)).toBe(0);
  await expect(page.locator('.eq-tree .eq-flag:not([hidden])')).toHaveCount(3);
  const names = page.locator('.pv-part.pv-on');
  await expect(names.filter({ hasText: 'Slurry' })).toHaveCount(1);
  const box = (await page.locator('.plant-host canvas').boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 520, y, { steps: 10 });
  await page.mouse.up();
  await expect(names.filter({ hasText: 'Slurry' })).toHaveCount(0);
  await expect(names.filter({ hasText: 'Membrane roof' })).toHaveCount(1);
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
