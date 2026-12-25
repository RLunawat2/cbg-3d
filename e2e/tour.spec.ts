import type { Page } from '@playwright/test';
import { STOPS } from '../src/data/content/tour';
import { expect, layoutProblems, test } from './appSupport';

const card = (page: Page) => page.locator('.tour-card');
const start = (page: Page) => page.getByRole('button', { name: 'Guided tour' });
const count = (page: Page, n: number) => expect(page.locator('.tour-count')).toHaveText(`Stop ${n} of ${STOPS.length}`);

for (const [width, height] of [[1440, 900], [1280, 720], [1024, 768]] as const) {
  test(`3D tour at ${width} x ${height}: every stop shows its machine beside the card, and the end puts everything back`, async ({ page, app }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await app('#plant', true);
    await page.getByRole('tab', { name: 'Controls' }).click();
    const ui = () => page.evaluate(() => { const { view, open, leftTab, rightTab, selected } = window.cbg.store.state; return { view, open, leftTab, rightTab, selected }; });
    const before = await ui();
    await start(page).click();
    for (const [i, s] of STOPS.entries()) {
      await count(page, i + 1);
      await expect(page.locator('.side:not(.is-closed)')).toHaveCount(0);
      const at = await page.evaluate((id) => {
        const { store, plant, opened } = window.cbg;
        const v = plant()!;
        const [b, view, card] = [v.screenBox(id), v.canvas.getBoundingClientRect(), document.querySelector('.tour-card')!.getBoundingClientRect()];
        return { moving: v.getCameraState().moving, selected: store.state.selected, open: opened(id).cutaway, can: v.abilities(id).cutaway, x: b && view.left + (b.left + b.right) / 2, y: b && view.top + (b.top + b.bottom) / 2,
          view: { left: view.left, right: view.right, top: view.top, bottom: view.bottom }, card: { left: card.left, right: card.right, top: card.top, bottom: card.bottom } };
      }, s.item);
      expect(at.moving, 'reduced motion jumps').toBe(false);
      expect(at.selected).toBe(s.item);
      expect(at.open, s.item).toBe(!!s.open);
      if (s.open) expect(at.can, s.item).toBe(true);
      expect(at.x! > at.view.left && at.x! < at.view.right && at.y! > at.view.top && at.y! < at.view.bottom, `${s.item} is in sight`).toBe(true);
      expect(at.card.right, 'the card stands beside the view').toBeLessThanOrEqual(at.view.left);
      expect(at.card.left >= 0 && at.card.top >= 0 && at.card.bottom <= height).toBe(true);
      expect(await layoutProblems(page), s.title).toEqual([]);
      await page.getByRole('button', { name: i === STOPS.length - 1 ? 'Finish' : 'Next', exact: true }).click();
    }
    await expect(card(page)).toBeHidden();
    await expect(start(page)).toBeFocused();
    expect(await ui()).toEqual(before);
    expect(await page.evaluate((ids) => ids.filter((id) => window.cbg.opened(id).cutaway), STOPS.map((s) => s.item))).toEqual([]);
  });
}

test('tour without 3D: the flow diagram shows the same stops, and keys move through them', async ({ page, app }) => {
  await app('');
  await start(page).click();
  await expect(card(page).locator('h2')).toBeFocused();
  for (const [i, s] of STOPS.entries()) {
    await count(page, i + 1);
    const box = page.locator(`.fd-item[data-item="${s.item}"]`);
    await expect(box).toHaveClass(/is-active/);
    await expect(box).toBeInViewport({ ratio: 0.9 });
    if (s.pipe !== 'esd-loop') await expect(page.locator('.fd-line.is-lit')).toHaveAttribute('data-line', s.pipe); // cables are not drawn
    await expect(card(page).locator('[aria-live]')).toContainText(s.title);
    await page.keyboard.press('ArrowRight');
  }
  await count(page, STOPS.length);
  await page.keyboard.press('ArrowLeft');
  await count(page, STOPS.length - 1);
  await page.getByLabel('Go to a stop').selectOption('5');
  await count(page, 6);
  await page.getByRole('button', { name: 'Explain more' }).click();
  await expect(page.locator('.item h2')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.side-right')).toHaveClass(/is-closed/);
  await count(page, 6);
  await page.keyboard.press('Escape');
  await expect(card(page)).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(card(page)).toBeHidden();
});

test('a machine the reader had open stays open, and one press returns to the stop after looking around', async ({ page, app }) => {
  await app('#plant/primary-digester', true);
  await page.getByRole('button', { name: 'Cutaway' }).click();
  await start(page).click();
  await page.getByLabel('Go to a stop').selectOption('5');
  const still = () => page.waitForFunction(() => !window.cbg.plant()!.getCameraState().moving);
  await still();
  const place = () => page.evaluate(() => window.cbg.plant()!.getCameraState().position);
  const there = await place();
  await page.evaluate(() => window.cbg.select('boiler'));
  await still();
  await page.getByRole('button', { name: 'Show this stop again' }).click();
  await still();
  const back = await place();
  expect(Math.hypot(...there.map((v, i) => v - back[i]!))).toBeLessThan(6);
  expect(await page.evaluate(() => window.cbg.store.state.selected)).toBe('primary-digester');
  await page.getByRole('button', { name: 'End tour' }).click();
  expect(await page.evaluate(() => [window.cbg.opened('primary-digester').cutaway, window.cbg.store.state.selected])).toEqual([true, 'primary-digester']);
});

test('narrow window: the card makes room for the explanation and comes back', async ({ page, app }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await app('#diagram');
  await start(page).click();
  await page.getByRole('button', { name: 'Explain more' }).click();
  await expect(card(page)).toBeHidden();
  expect(await layoutProblems(page)).toEqual([]);
  await start(page).click();
  await expect(card(page)).toBeVisible();
  await count(page, 1);
});

test('Play moves on by itself after time to read, and touching the view stops it', async ({ page, app }) => {
  await page.clock.install();
  await app('#diagram');
  await start(page).click();
  await page.clock.runFor(120_000);
  await count(page, 1);
  await page.getByRole('button', { name: 'Play the tour' }).click();
  await page.clock.runFor(10_000);
  await count(page, 1);
  await page.clock.runFor(35_000);
  await count(page, 2);
  await page.locator('.fd-view').click({ position: { x: 5, y: 5 } });
  await expect(page.getByRole('button', { name: 'Play the tour' })).toBeVisible();
  await page.clock.runFor(120_000);
  await count(page, 2);
});

test('during a fault and while paused the tour says so and offers to clear it', async ({ page, app }) => {
  await app('#diagram');
  await page.evaluate(() => { window.cbg.sim.injectFault('foaming'); window.cbg.sim.step(3600); window.cbg.store.set({ simPaused: true }); });
  await start(page).click();
  const note = page.locator('.tour-note');
  await expect(note).toContainText('A fault is running');
  await expect(note).toContainText('simulation is paused');
  expect(await layoutProblems(page)).toEqual([]);
  await note.getByRole('button', { name: 'Clear the fault' }).click();
  await expect(note).not.toContainText('A fault is running');
  await expect(card(page).locator('h2')).toBeFocused();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await count(page, 2);
});

test('first-time visitors get one offer, and not again after an answer', async ({ page, app }) => {
  await app('#diagram');
  const offer = page.locator('.tour-offer');
  await expect(offer).toBeVisible();
  expect(await layoutProblems(page)).toEqual([]);
  await page.getByRole('button', { name: 'No thanks' }).click();
  await expect(offer).toBeHidden();
  await page.reload();
  await expect(start(page)).toBeVisible();
  await expect(offer).toBeHidden();
});
