import { expect, test } from './appSupport';

test.beforeEach(async ({ page, app }) => {
  await app('#diagram');
  await expect(page.locator('.fd-item').first()).toBeVisible();
});

test('shows the title and the permanent educational label', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toContainText('CBG Plant Explorer');
  await expect(page.getByText('Educational model. Not for design or safety use.')).toBeVisible();
});

test('text fits its box', async ({ page }) => {
  const problems = await page.evaluate(() => {
    const out: string[] = [];
    for (const g of document.querySelectorAll('.fd-item')) {
      const rect = g.querySelector('rect')?.getBoundingClientRect();
      if (!rect) continue;
      for (const t of g.querySelectorAll('text')) {
        const b = t.getBoundingClientRect();
        if (b.left < rect.left + 1 || b.right > rect.right - 1 || b.top < rect.top - 1 || b.bottom > rect.bottom + 1) out.push(`${t.textContent} does not fit`);
      }
    }
    return out;
  });
  expect(problems).toEqual([]);
});

test('the whole diagram fits the window at 1440 x 900', async ({ page }) => {
  const outside = await page.evaluate(() => {
    const v = document.querySelector('.fd-view')!.getBoundingClientRect();
    return [...document.querySelectorAll('.fd-band')].filter((n) => {
      const b = n.getBoundingClientRect();
      return b.left < v.left || b.right > v.right || b.top < v.top || b.bottom > v.bottom;
    }).length;
  });
  expect(outside).toBe(0);
});

test('every item and line can be opened and explains itself', async ({ page }) => {
  const count = await page.locator('.fd-item').count();
  expect(count).toBeGreaterThan(50);
  const empty = await page.evaluate(() => {
    const out: string[] = [];
    const panel = document.querySelector('.fd-panel')!;
    for (const g of document.querySelectorAll<SVGGElement>('.fd [data-item], .fd [data-line]')) {
      g.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
      const [title, role, links] = [panel.querySelector('strong')?.textContent, panel.querySelector('p')?.textContent, panel.querySelector('.fd-links')?.textContent];
      const standsAlone = ['control-room', 'esd-panel', 'electrical-panel'].includes(g.dataset.item ?? '');
      if (!title || title.startsWith('Follow') || !role || role.length < 20 || (!links && !standsAlone) || (g.dataset.line && !panel.querySelector('.fd-live')?.textContent)) out.push(g.dataset.item ?? g.dataset.line ?? '?');
    }
    return out;
  });
  expect(empty).toEqual([]);
});

test('clicking an item highlights its connections and stays selected', async ({ page }) => {
  await page.locator('.fd [data-item="gas-holder"]').click();
  await page.mouse.move(3, 3);
  const panel = page.locator('.fd-panel');
  await expect(panel).toContainText('Gas holder');
  await expect(panel).toContainText('Primary digester');
  await expect(page.locator('[data-line="flare-line"]')).toHaveClass(/is-lit/);
  await expect(page.locator('[data-line="feed-line"]')).not.toHaveClass(/is-lit/);
  await page.locator('.fd [data-item="gas-holder"]').press('Escape');
  await expect(page.locator('.has-focus')).toHaveCount(0);
});

test('works from the keyboard', async ({ page }) => {
  await page.locator('.fd [data-item="boiler"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.fd-panel')).toContainText('Hot water boiler');
});

test('zooms, pans and returns to fit', async ({ page }) => {
  const world = page.locator('.fd-view svg > g');
  const start = await world.getAttribute('transform');
  await page.getByRole('button', { name: 'Zoom in' }).click();
  expect(await world.getAttribute('transform')).not.toBe(start);
  await page.mouse.move(700, 400);
  await page.mouse.down();
  await page.mouse.move(760, 440, { steps: 4 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Fit to window' }).click();
  expect(await world.getAttribute('transform')).toBe(start);
});

test('dashes move at the speed of the flow, and stop with pause motion', async ({ page }) => {
  const rate = (id: string) => page.evaluate((x) => document.querySelector(`[data-line="${x}"] .dash`)!.getAnimations()[0]!.playbackRate, id);
  await expect.poll(() => rate('feed-line')).toBeGreaterThan(0.9);
  await page.evaluate(() => window.cbg.sim.setControl('feedRate', 85));
  await expect.poll(() => rate('haul-feed')).toBeLessThan(0.6);
  await expect(page.locator('[data-line="offspec-return"] .dash')).toHaveClass(/is-idle/);
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await expect.poll(() => rate('feed-line')).toBe(0);
});

test('selection is shared: a pipe picked here opens in the details panel', async ({ page }) => {
  await page.evaluate(() => window.cbg.select('flare-line', { reveal: false }));
  await page.getByRole('button', { name: 'Full explanation' }).click();
  await expect(page.locator('.item h2')).toHaveText('Surplus gas to flare');
  expect(page.url()).toContain('#diagram/flare-line');
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('motion starts paused', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Pause motion' })).toHaveAttribute('aria-pressed', 'true');
  });
});
