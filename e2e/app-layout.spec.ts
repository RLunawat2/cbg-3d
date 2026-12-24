import { expect, layoutProblems, test } from './appSupport';

const withAlarms = () => { const { sim } = window.cbg; sim.injectFault('stuck-vpsa-valve'); for (let i = 0; i < 12; i++) sim.step(3600); };

for (const [width, height] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 768]] as const) {
  test(`every panel fits at ${width} x ${height}`, async ({ page, app }) => {
    await page.setViewportSize({ width, height });
    await app('#plant');
    await page.evaluate(withAlarms);
    const check = async (where: string) => expect(await layoutProblems(page), where).toEqual([]);
    for (const tab of ['Equipment', 'Controls', 'Faults']) {
      await page.getByRole('tab', { name: tab }).click();
      await check(tab);
    }
    await page.locator('[data-fault="stuck-vpsa-valve"]').click();
    await check('fault page');
    for (const tab of ['Overview', 'Trends', 'Alarms']) {
      await page.getByRole('tab', { name: tab }).click();
      await page.waitForTimeout(250); // charts measure themselves after the first paint
      await check(tab);
    }
    for (const id of ['primary-digester', 'vpsa-valve-skid', 'pvrv-secondary', 'gas-main', 'gas-detection-loop']) {
      await page.evaluate((x) => { window.cbg.select(x); document.querySelector('.more')?.setAttribute('open', ''); }, id);
      await check(id);
    }
    await page.getByRole('button', { name: 'Flow diagram', exact: true }).click();
    await check('diagram');
    await page.getByRole('button', { name: 'Help' }).click();
    await check('help');
  });
}

test('text has enough contrast', async ({ page, app }) => {
  await app('#plant/primary-digester');
  await page.evaluate(withAlarms);
  for (const tab of ['Equipment', 'Controls', 'Faults', 'Item', 'Overview', 'Trends', 'Alarms']) {
    await page.getByRole('tab', { name: tab }).click();
    const weak = await page.evaluate(() => {
      const lum = (c: string) => {
        const [r, g, b] = c.match(/[\d.]+/g)!.map(Number).map((x) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      return [...document.querySelectorAll<HTMLElement>('#app *')].filter((n) => {
        if (!(n instanceof HTMLElement) || !n.checkVisibility() || ![...n.childNodes].some((c) => c.nodeType === 3 && c.textContent!.trim())) return false;
        let p: HTMLElement = n;
        while (getComputedStyle(p).backgroundColor === 'rgba(0, 0, 0, 0)') p = p.parentElement!;
        const [a, b] = [lum(getComputedStyle(n).color), lum(getComputedStyle(p).backgroundColor)];
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 4.5;
      }).map((n) => `${n.className} ${n.textContent!.slice(0, 20)}`);
    });
    expect(weak, tab).toEqual([]);
  }
});

test('panels close to a strip and open again with one press', async ({ page, app }) => {
  await app('#plant');
  const stage = async () => (await page.locator('.stage').boundingBox())!.width;
  const before = await stage();
  await page.getByRole('button', { name: 'Hide details' }).click();
  await page.getByRole('button', { name: 'Hide equipment, controls and faults' }).click();
  expect(await stage()).toBeGreaterThan(1340);
  await page.getByRole('tab', { name: 'Trends' }).click();
  await expect(page.locator('.chart').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Equipment' }).press('Enter');
  expect(await stage()).toBe(before);
});
