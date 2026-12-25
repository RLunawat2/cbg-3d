import type { Page } from '@playwright/test';
import { CONNECTIONS, EQUIPMENT } from '../src/data/equipment';
import { FAULT_IDS } from '../src/sim';
import { expect, layoutProblems, test } from './appSupport';

// Latin letters that belong in the Hindi text too: names of substances, tags, units, keys and the way back to English
const LATIN = /^(CBG|VPSA|VFA|LEL|ESD|PVRV|BIS|IS|H2S|H₂S|CO2|CO₂|pH|English|kg|t|h|m|mm|km|g|L|kW|kWh|MJ|bar|mbar|ppm|mg|Nm|VS|day|Tab|Enter|Esc|Shift|W|A|S|D|B|C|[A-Z]{1,4}-\d+[A-Z]?|[A-Z]{1,4}\d*)$/;
declare global { interface Window { __english: Set<string> } }

async function hindi(page: Page, hash = ''): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('cbg-plant-explorer', JSON.stringify({ lang: 'hi', tourSeen: true })));
  await page.goto(`/${hash}`);
  await page.waitForFunction(() => window.cbg?.plant());
}
/** Every text on the page, shown or read aloud, that still has English words in it */
const left = async (page: Page): Promise<string[]> => {
  const texts = await page.evaluate(() => {
    const out = new Set<string>();
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) if (!walk.currentNode.parentElement!.closest('script, style')) out.add(walk.currentNode.textContent!.trim());
    for (const e of document.querySelectorAll('[aria-label], [title], [placeholder], [aria-valuetext]')) for (const a of ['aria-label', 'title', 'placeholder', 'aria-valuetext']) out.add((e.getAttribute(a) ?? '').trim());
    return [...out];
  });
  return texts.filter((t) => (t.match(/[A-Za-z][A-Za-z0-9₂-]*/g) ?? []).some((w) => !LATIN.test(w)));
};
const none = (found: Set<string>) => {
  if (process.env.HINDI_LIST) console.log([...found].map((t) => `LEFT\t${t}`).join('\n'));
  expect([...found]).toEqual([]);
};

test('Hindi: every item and pipe', async ({ page }) => {
  await hindi(page);
  const found = new Set<string>();
  for (const id of [...EQUIPMENT, ...CONNECTIONS].map((x) => x.id)) {
    await page.evaluate((x) => window.cbg.select(x, { fly: false }), id);
    for (const t of await left(page)) found.add(t);
  }
  none(found);
});
test('Hindi: controls, trends, alarms, help, diagram, walking and the emergency stop', async ({ page }) => {
  await hindi(page);
  const found = new Set<string>();
  const look = async () => { for (const t of await left(page)) found.add(t); };
  for (const tab of ['controls', 'faults', 'trends', 'alarms', 'overview']) { await page.locator(`[data-tab=${tab}]`).click(); await look(); }
  for (const s of await page.locator('[data-tab=trends]').all()) await s.click();
  for (const v of ['1', '30', '3600', '172800']) { await page.evaluate((x) => window.cbg.setSpeed(Number(x)), v); await page.waitForTimeout(300); await look(); }
  await page.evaluate(() => { const { sim } = window.cbg; sim.injectFault('gas-leak'); for (let i = 0; i < 90; i++) sim.step(60); });
  await page.locator('[data-tab=controls]').click();
  await page.locator('.btn.stop').click();
  await page.waitForTimeout(400);
  await look();
  await page.evaluate(() => { const { sim } = window.cbg; sim.clearFault('gas-leak'); sim.pressEsd(); for (let i = 0; i < 200; i++) sim.step(3600); });
  await page.waitForTimeout(500);
  await look();
  for (const [key, value] of [['feedRate', 350], ['napierPart', 10], ['digesterTemp', 40], ['retentionDays', 30], ['h2sLevel', 3000], ['vpsaPressure', 3]] as const) await page.evaluate(([k, v]) => window.cbg.sim.setControl(k, v), [key, value] as const);
  await page.waitForTimeout(400);
  await look();
  await page.locator('#play').click();
  await look();
  for (const b of await page.locator('.whole-plant .btn-row button').all()) { await b.click(); await look(); }
  await page.locator('.segment button').nth(3).click();
  await look();
  await page.keyboard.press('Escape');
  await page.locator('.header-tools .btn').last().click();
  await look();
  await page.keyboard.press('Escape');
  await page.locator('.app-header .segment button').last().click();
  for (const id of [null, 'gas-holder', 'gas-main', 'at-h2s', 'agitator-p1']) { await page.evaluate((x) => window.cbg.select(x), id); await look(); }
  none(found);
});
for (const third of [0, 1, 2]) test(`Hindi: every fault from start to end, part ${third + 1}`, async ({ page }) => {
  await hindi(page);
  const found = new Set<string>();
  const look = async () => { for (const t of await left(page)) found.add(t); };
  for (const id of FAULT_IDS.filter((_, i) => i % 3 === third)) {
    await page.evaluate((x) => { window.cbg.restart(); window.cbg.openFault(x); }, id);
    await look();
    await page.locator('.faults .primary').first().click();
    await look();
    for (const [days, act] of [[0.05, 0], [1, 1], [9, 2], [20, 3]] as const) {
      await page.evaluate((x) => { for (let i = 0; i < 24; i++) window.cbg.sim.step((x * 86400) / 24); }, days);
      await page.locator('.faults .answer').nth(act).click({ force: true });
      await page.waitForTimeout(250);
      await look();
      await page.locator('[data-tab=alarms]').click();
      await look();
      await page.locator('[data-tab=overview]').click();
      await look();
    }
    await page.locator('.respond .btn.quiet').first().click({ force: true });
    await look();
    const clear = page.locator('.finish .btn').first();
    if (await clear.isVisible()) await clear.click();
    await page.evaluate(() => { for (let i = 0; i < 24 * 40; i++) window.cbg.sim.step(3600); });
    await page.waitForTimeout(250);
    await look();
  }
  none(found);
});
test('Hindi: the tour, also during a fault', async ({ page }) => {
  await hindi(page);
  const found = new Set<string>();
  await page.locator('.header-tools .btn').first().click();
  for (let i = 0; i < 20; i++) {
    if (i === 3) await page.evaluate(() => { window.cbg.sim.injectFault('foaming'); window.cbg.sim.pressEsd(); window.cbg.store.set({ simPaused: true }); });
    await page.waitForTimeout(200);
    for (const t of await left(page)) found.add(t);
    if (i < 19) await page.locator('.tour-steps .primary').click();
  }
  none(found);
});
test('Hindi: the switch works both ways and is remembered', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(page.locator('h1')).toContainText('प्लांट');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('h1')).toHaveText('CBG Plant Explorer');
});
for (const [width, height] of [[1440, 900], [1280, 720], [1024, 768]] as const)
  test(`Hindi: everything fits at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await hindi(page);
    const bad = new Set<string>();
    const look = async (where: string) => { await page.waitForTimeout(250); for (const x of await layoutProblems(page)) bad.add(`${where}: ${x}`); };
    for (const tab of ['equipment', 'controls', 'faults', 'overview', 'trends', 'alarms']) { await page.locator(`[data-tab=${tab}]`).click(); await look(tab); }
    for (const id of ['primary-digester', 'vpsa-valve-skid', 'gas-main']) { await page.evaluate((x) => window.cbg.select(x), id); await look(id); }
    await page.locator('.header-tools .btn').first().click();
    await look('tour');
    await page.keyboard.press('Escape');
    await page.locator('.header-tools .btn').last().click();
    await look('help');
    await page.keyboard.press('Escape');
    await page.locator('.app-header .segment button').last().click();
    await look('diagram');
    // Names on the diagram stay inside their boxes
    for (const x of await page.evaluate(() => [...document.querySelectorAll('.fd-item')].flatMap((g) => { const r = g.querySelector('rect')?.getBoundingClientRect(); return r ? [...g.querySelectorAll('text')].map((t) => t.getBoundingClientRect()).filter((t) => t.left < r.left + 1 || t.right > r.right - 1 || t.top < r.top - 1 || t.bottom > r.bottom + 1).map((t) => `${g.textContent} is ${Math.round(t.width)} x ${Math.round(t.height)} in ${Math.round(r.width)}`) : []; }))) bad.add(`diagram box: ${x}`);
    expect([...bad]).toEqual([]);
  });
