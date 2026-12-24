import { CONTROL_SPECS, NORMAL_CONTROLS } from '../src/sim/controls';
import type { NumberControl } from '../src/sim';
import { expect, test } from './appSupport';

test('every control changes a reading somewhere on the page', async ({ page, app }) => {
  await app('#plant');
  await page.getByRole('button', { name: 'Pause the simulation' }).click();
  const sliders = (Object.keys(CONTROL_SPECS) as NumberControl[]).filter((k) => k !== 'timeSpeed').map((key) => {
    const [s, n] = [CONTROL_SPECS[key], NORMAL_CONTROLS[key]];
    return { key, to: n - s.min > s.max - n ? s.min : s.max };
  });
  const same = await page.evaluate((list) => {
    const { sim } = window.cbg;
    const ids = [...document.querySelectorAll<HTMLElement>('.eq-tree [data-item]')].map((n) => n.dataset.item!);
    const after = (change: () => void, cotton = 0) => {
      sim.reset();
      sim.resetControls();
      sim.setControl('cottonFeed', cotton);
      change();
      for (let i = 0; i < 72; i++) sim.step(3600);
      return JSON.stringify(ids.map((id) => sim.itemReadings(id).map((r) => (typeof r.value === 'number' ? r.value.toFixed(1) : r.value))));
    };
    const plain = after(() => undefined);
    const out: string[] = [];
    for (const { key, to } of list) {
      const input = document.querySelector<HTMLInputElement>(`input[data-control="${key}"]`)!;
      if (after(() => { input.value = String(to); input.dispatchEvent(new Event('input')); }) === plain) out.push(key);
    }
    for (const b of document.querySelectorAll<HTMLButtonElement>('.switch')) {
      // Pretreatment only matters while there is cotton stalk
      const cotton = b.dataset.control === 'cottonPretreat' ? 15 : 0;
      if (after(() => b.click(), cotton) === (cotton ? after(() => undefined, cotton) : plain)) out.push(b.dataset.control!);
    }
    return out;
  }, sliders);
  expect(same).toEqual([]);
});

test('sliders show value, normal mark and percent mix, and follow the plant', async ({ page, app }) => {
  await app('#plant');
  await page.getByRole('tab', { name: 'Controls' }).click();
  const feed = page.locator('[data-row="feedRate"]');
  await feed.getByRole('slider').focus();
  await page.keyboard.press('ArrowRight');
  await expect(feed.locator('output')).toHaveText('180 t/day');
  await feed.getByRole('button', { name: /back to normal/ }).click();
  await expect(feed.locator('output')).toHaveText('175 t/day');
  await page.locator('[data-control="napierPart"]').fill('80');
  const mix = await page.locator('.mix output').allTextContents();
  expect(mix[0]).toBe('80%');
  expect(mix.reduce((n, t) => n + parseInt(t), 0)).toBe(100);
  await page.evaluate(() => window.cbg.sim.setControl('feedRate', 70));
  await expect(feed.getByRole('slider')).toHaveValue('70');
  await page.getByRole('button', { name: 'Back to normal', exact: true }).click();
  await expect(feed.locator('output')).toHaveText('175 t/day');
});

test('emergency stop can be undone, but not while gas is in the air', async ({ page, app }) => {
  await app('#plant');
  await page.getByRole('tab', { name: 'Controls' }).click();
  await page.getByRole('button', { name: 'Emergency stop' }).click();
  await expect(page.getByText('Shutdown active, started by you')).toBeVisible();
  await expect(page.locator('.alarm-summary')).toContainText('Emergency shutdown');
  await page.getByRole('button', { name: 'Reset the shutdown' }).click();
  await expect(page.getByRole('button', { name: 'Emergency stop' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause the simulation' }).click();
  await page.evaluate(() => { const { sim } = window.cbg; sim.injectFault('gas-leak'); while (!sim.state.esd) sim.step(30); });
  await page.getByRole('button', { name: 'Reset the shutdown' }).click();
  await expect(page.getByText(/Not reset. A gas detector still reads/)).toBeVisible();
});

test('time: pause, speed in words, restart; settings survive a reload', async ({ page, app }) => {
  await app('#plant');
  const clock = page.locator('.clock');
  await page.getByLabel('Speed', { exact: true }).selectOption({ label: '1 day per second' });
  await expect(clock).toContainText(/Day [3-9]/);
  await page.getByRole('button', { name: 'Pause the simulation' }).click();
  await page.waitForTimeout(300);
  const t = await clock.textContent();
  await page.waitForTimeout(400);
  expect(await clock.textContent()).toBe(t);
  await page.getByRole('tab', { name: 'Controls' }).click();
  await page.locator('[data-control="feedRate"]').fill('300');
  await expect(page.locator('.toast')).toContainText('Press Play');
  await page.getByRole('button', { name: 'Restart plant' }).click();
  await expect(clock).toHaveText('Day 1, 00:00');
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await page.getByRole('button', { name: 'Low quality' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Pause motion' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Low quality' })).toHaveAttribute('aria-pressed', 'true');
});
