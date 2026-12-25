import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { CONNECTIONS, EQUIPMENT } from '../src/data/equipment';

// The 3D view on its own test page
const errors = new WeakMap<Page, string[]>();

async function open(page: Page, query: string): Promise<void> {
  const list: string[] = [];
  errors.set(page, list);
  page.on('pageerror', (e) => list.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || /THREE|WebGL/.test(m.text())) list.push(m.text()); });
  await page.goto(`/dev-scene.html?${query}`);
  await page.waitForFunction(() => window.__ready);
}
test.afterEach(({ page }) => { expect(errors.get(page) ?? []).toEqual([]); });

test('fly-to frames every item and connection inside the window', async ({ page }) => {
  await open(page, 'paused&reduced');
  const out = await page.evaluate((ids) => {
    const v = window.__view;
    const [w, h] = [v.canvas.clientWidth, v.canvas.clientHeight];
    return ids.filter((id) => {
      v.select(id);
      v.flyTo(id);
      const b = v.screenBox(id);
      return !b || b.left < 0 || b.top < 0 || b.right > w || b.bottom > h || Math.max(b.right - b.left, b.bottom - b.top) < 60;
    });
  }, [...EQUIPMENT, ...CONNECTIONS].map((i) => i.id));
  expect(out).toEqual([]);
});

test('every item and connection can be picked with the pointer', async ({ page }) => {
  await open(page, 'paused&reduced');
  const missed = await page.evaluate((ids) => {
    const v = window.__view;
    const out: string[] = [];
    for (const id of ids) {
      v.select(id);
      v.flyTo(id);
      v.renderOnce();
      const b = v.screenBox(id)!;
      let found = false;
      // Look over the item's box in a fine grid: long thin lines need many samples
      for (let i = 1; i < 60 && !found; i++) for (let j = 1; j < 60 && !found; j++) found = v.pickAt(b.left + ((b.right - b.left) * i) / 60, b.top + ((b.bottom - b.top) * j) / 60)?.id === id;
      if (!found) out.push(id);
    }
    return out;
  }, [...EQUIPMENT, ...CONNECTIONS].map((i) => i.id));
  expect(missed).toEqual([]);
});

test('a click selects, a drag only turns the view, and empty ground clears', async ({ page }) => {
  await open(page, 'paused&reduced');
  const spot = await page.evaluate(() => { const v = window.__view; v.flyTo('boiler'); v.renderOnce(); const b = v.screenBox('boiler')!; return { x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 }; });
  await page.mouse.click(spot.x, spot.y);
  expect(await page.evaluate(() => window.__log)).toEqual([{ kind: 'item', id: 'boiler' }]);
  const before = await page.evaluate(() => window.__view.getCameraState().position);
  await page.mouse.move(spot.x, spot.y);
  await page.mouse.down();
  await page.mouse.move(spot.x + 160, spot.y + 20, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => window.__view.getCameraState().position)).not.toEqual(before);
  expect(await page.evaluate(() => window.__log.length)).toBe(1);
  await page.evaluate(() => window.__view.resetView());
  await page.mouse.click(60, 60);
  expect(await page.evaluate(() => window.__log.at(-1))).toBeNull();
});

test('pause stops all motion, and motion comes back', async ({ page }) => {
  await open(page, 'reduced&view=cleaning');
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__setPaused(true));
  await page.waitForTimeout(400);
  const shot = () => page.locator('canvas').screenshot();
  const [a] = [await shot()];
  await page.waitForTimeout(700);
  expect((await shot()).equals(a)).toBe(true);
  await page.evaluate(() => window.__setPaused(false));
  await page.waitForTimeout(500);
  expect((await shot()).equals(a)).toBe(false);
});

test('draw calls stay in budget, in high and low quality', async ({ page }) => {
  await open(page, 'reduced');
  await page.waitForTimeout(700);
  const read = () => page.evaluate(() => window.__view.stats());
  for (const [quality, limit] of [['high', 250], ['low', 150]] as const) {
    await page.evaluate((q) => window.__view.setQuality(q), quality);
    for (const view of ['overview', 'digestion', 'upgrading', 'dispatch'] as const) {
      await page.evaluate((n) => window.__view.goToView(n), view);
      await page.waitForTimeout(250);
      const s = await read();
      expect(s.quality).toBe(quality);
      expect(s.drawCalls, `${quality} ${view}`).toBeLessThan(limit);
      expect(s.drawCalls).toBeGreaterThan(5);
    }
  }
});

test('labels are at least 16 px, on screen and never overlap, part names included', async ({ page }) => {
  await open(page, 'paused&reduced');
  for (const view of ['overview', 'cleaning', 'dispatch', 'feed', 'cutaway', 'apart'] as const) {
    await page.evaluate((n) => {
      const v = window.__view;
      if (n === 'cutaway') { v.setCutaway('primary-digester', true); v.flyTo('primary-digester'); }
      else if (n === 'apart') { v.setExploded('primary-digester', 1); v.flyTo('primary-digester'); }
      else v.goToView(n);
      v.renderOnce();
    }, view);
    await page.waitForTimeout(300);
    const bad = await page.evaluate(() => {
      const on = [...document.querySelectorAll<HTMLElement>('.pv-label.pv-on')];
      const boxes = on.map((e) => e.getBoundingClientRect());
      const out: string[] = on.length ? [] : ['no labels'];
      boxes.forEach((a, i) => {
        if (parseFloat(getComputedStyle(on[i]!).fontSize) < 16) out.push(`small: ${on[i]!.textContent}`);
        if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) out.push(`off screen: ${on[i]!.textContent}`);
        boxes.slice(i + 1).forEach((b, k) => { if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) out.push(`${on[i]!.textContent} covers ${on[i + 1 + k]!.textContent}`); });
      });
      return out;
    });
    expect(bad, view).toEqual([]);
    if (view === 'cutaway' || view === 'apart') expect(await page.locator('.pv-label.pv-part.pv-on').count(), view).toBeGreaterThan(7);
  }
});

test('walk mode: eye height, keys move, Escape returns', async ({ page }) => {
  await open(page, 'reduced&view=cleaning');
  await page.evaluate(() => { window.__view.setMode('walk'); window.__view.canvas.focus(); });
  await page.waitForTimeout(200);
  const at = () => page.evaluate(() => window.__view.getCameraState());
  const a = await at();
  expect(a.mode).toBe('walk');
  expect(a.position[1]).toBeCloseTo(1.7);
  await page.keyboard.down('s');
  await page.waitForTimeout(500);
  await page.keyboard.up('s');
  const b = await at();
  expect(Math.hypot(b.position[0] - a.position[0], b.position[2] - a.position[2])).toBeGreaterThan(0.6);
  expect(b.position[1]).toBeCloseTo(1.7);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  expect((await at()).mode).toBe('orbit');
});

test('the glide takes about 1.2 seconds and never goes under ground', async ({ page }) => {
  await open(page, 'paused');
  const r = await page.evaluate(async () => {
    const v = window.__view;
    v.flyTo('filling-point');
    const t0 = performance.now();
    let low = Infinity;
    while (v.getCameraState().moving) { low = Math.min(low, v.getCameraState().position[1]); await new Promise((f) => requestAnimationFrame(f)); }
    return { low, ms: performance.now() - t0 };
  });
  expect(r.low).toBeGreaterThan(0.5);
  expect(r.ms).toBeGreaterThan(900);
  expect(r.ms).toBeLessThan(2200);
});

test('the cutaway of every major machine visibly opens it', async ({ page }) => {
  await open(page, 'paused&reduced');
  const shut = await page.evaluate(async (ids) => {
    const v = window.__view;
    v.setLabels({ equipment: false, pipes: false });
    const c = document.createElement('canvas');
    [c.width, c.height] = [160, 100];
    const g = c.getContext('2d', { willReadFrequently: true })!;
    const shot = async () => { await new Promise((f) => setTimeout(f, 60)); v.renderOnce(); g.drawImage(v.canvas, 0, 0, 160, 100); return g.getImageData(0, 0, 160, 100).data; };
    const out: string[] = [];
    for (const [id, around] of ids) {
      if (around) v.setCutaway(around, true); // the app opens the building or tank around it by itself
      v.setCutaway(id, true);
      v.flyTo(id);
      const cut = await shot();
      v.setCutaway(id, false);
      const whole = await shot();
      let spots = 0;
      for (let i = 0; i < cut.length; i += 4) if (Math.abs(cut[i]! - whole[i]!) + Math.abs(cut[i + 1]! - whole[i + 1]!) + Math.abs(cut[i + 2]! - whole[i + 2]!) > 40) spots++;
      if (around) v.setCutaway(around, false);
      if (spots < 80) out.push(`${id}: ${spots}`);
    }
    return out;
  }, EQUIPMENT.filter((i) => i.major).map((i) => [i.id, i.parentId] as const));
  expect(shut).toEqual([]);
});

test('cutaway, exploded view, part tint, flow filter and highlight all change the picture and undo cleanly', async ({ page }) => {
  await open(page, 'paused&reduced');
  await page.evaluate(() => { window.__view.setLabels({ equipment: false, pipes: false }); window.__view.flyTo('primary-digester'); });
  await page.waitForTimeout(300);
  const shot = async () => { await page.waitForTimeout(250); return page.locator('canvas').screenshot(); };
  // Shadows are redrawn when a machine opens, in more detail than for the first distant view: do that once before comparing
  await page.evaluate(() => window.__view.setCutaway('primary-digester', true));
  await shot();
  await page.evaluate(() => window.__view.setCutaway('primary-digester', false));
  const base = await shot();
  const steps: Array<[string, string]> = [
    ["v.setCutaway('primary-digester', true)", "v.setCutaway('primary-digester', false)"],
    ["v.setExploded('primary-digester', 1)", "v.setExploded('primary-digester', 0)"],
    ["v.highlightPart('primary-digester', 'membrane-roof')", "v.highlightPart('primary-digester', null)"],
    ["v.setFlowFilter(['slurry'])", 'v.setFlowFilter(null)'],
    ["v.highlightConnection('feed-line')", 'v.highlightConnection(null)'],
    ["v.select('agitator-p1')", 'v.select(null)'],
  ];
  for (const [on, off] of steps) {
    await page.evaluate(`{ const v = window.__view; ${on}; }`);
    expect((await shot()).equals(base), on).toBe(false);
    await page.evaluate(`{ const v = window.__view; ${off}; }`);
    expect((await shot()).equals(base), off).toBe(true);
  }
  // A part that does not exist is ignored
  await page.evaluate(() => window.__view.highlightPart('primary-digester', 'nothing-like-this'));
  expect((await shot()).equals(base)).toBe(true);
});

test('dispose leaves nothing behind', async ({ page }) => {
  await open(page, 'reduced');
  await page.evaluate(() => window.__view.dispose());
  expect(await page.locator('#view > *').count()).toBe(0);
});
