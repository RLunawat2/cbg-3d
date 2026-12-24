import { expect, test as base } from '@playwright/test';
import type { Page } from '@playwright/test';

/** Opens the app and fails the test on any page or console error.  */
export const test = base.extend<{ app: (hash: string, with3d?: boolean) => Promise<void> }>({
  app: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await use(async (hash, with3d = false) => {
      // Most tests are about the panels: without WebGL they start faster and also prove the app works without 3D
      if (!with3d) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
      await page.goto(`/${hash}`);
      await page.waitForFunction((need) => window.cbg && (!need || window.cbg.plant()), with3d);
    });
    expect(errors).toEqual([]);
  },
});
export { expect };

/** Text under 16 px or wider than its box, and pieces of the page that overlap or stick out. */
export const layoutProblems = (page: Page): Promise<string[]> => page.evaluate(() => {
  const out = new Set<string>();
  const name = (n: Element) => `${n.tagName.toLowerCase()}.${n.getAttribute('class') ?? ''} "${(n.textContent ?? '').trim().slice(0, 30)}"`;
  const seen = (n: Element) => n.checkVisibility({ visibilityProperty: true }) && !n.closest('.sr');
  for (const n of document.querySelectorAll('body *')) {
    if (!seen(n)) continue;
    if (!(n instanceof HTMLInputElement || n instanceof HTMLSelectElement || [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent!.trim()))) continue;
    let size = parseFloat(getComputedStyle(n).fontSize);
    if (n instanceof SVGGraphicsElement) size *= n.getScreenCTM()!.a;
    if (size < 15.99) out.add(`${name(n)}: ${size.toFixed(1)} px`);
    if (n instanceof HTMLElement && !n.closest('.alarm-text') && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline') out.add(`${name(n)} is wider than its box`);
  }
  if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight) out.add('page scrolls');
  for (const n of document.querySelectorAll('.pages, .scroll, .stage-bar, .bottom, .app-header')) if (seen(n) && n.scrollWidth > n.clientWidth + 1) out.add(`${name(n)} scrolls sideways`);
  for (const group of ['.app-header, .side, .stage, .bottom', '.app-header > *', '.bottom > *', '.bottom .btn', '.side-left .tab', '.side-right .tab']) {
    const r = [...document.querySelectorAll(group)].filter(seen).map((n) => ({ n, b: n.getBoundingClientRect() }));
    r.forEach((p, i) => {
      if (p.b.left < -1 || p.b.top < -1 || p.b.right > innerWidth + 1 || p.b.bottom > innerHeight + 1) out.add(`${name(p.n)} leaves the window`);
      for (const q of r.slice(i + 1)) if (p.b.left < q.b.right - 1 && q.b.left < p.b.right - 1 && p.b.top < q.b.bottom - 1 && q.b.top < p.b.bottom - 1) out.add(`${name(p.n)} overlaps ${name(q.n)}`);
    });
  }
  return [...out];
});
