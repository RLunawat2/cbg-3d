import { CONNECTIONS, EQUIPMENT } from '../src/data/equipment';
import { expect, test } from './appSupport';

test('every item opens from the list with name, purpose, live values, steps, parts, flows, problems and more', async ({ page, app }) => {
  await app('#plant');
  const bad = await page.evaluate((items) => {
    const text = (s: string) => document.querySelector(`.item ${s}`)?.textContent?.trim() ?? '';
    const count = (s: string) => document.querySelectorAll(`.item ${s}`).length;
    const out: string[] = [];
    for (const { id, name } of items) {
      document.querySelector<HTMLButtonElement>(`.eq-tree [data-item="${id}"]`)!.click();
      const need = {
        name: text('h2') === name, purpose: text('.purpose .lead').length > 30, live: !!text('.reading .value') && !!text('.reading .status'), steps: count('.steps li') > 1, parts: count('.part') > 0,
        flows: !!text('.pipe-row .flow-value'), failures: count('.failure') > 0, removed: text('.removed p').length > 20, closed: document.querySelector<HTMLDetailsElement>('.item .more')?.open !== true, // simple valves have nothing more to say
        listed: document.querySelector('.eq-tree [aria-current]')?.getAttribute('data-item') === id,
      };
      for (const [k, ok] of Object.entries(need)) if (!ok) out.push(`${id}: ${k}`);
    }
    return out;
  }, EQUIPMENT.map(({ id, name }) => ({ id, name })));
  expect(bad).toEqual([]);
});

test('every pipe opens with what flows, how much, from and to', async ({ page, app }) => {
  await app('#plant');
  const bad = await page.evaluate((ids) => ids.filter((id) => {
    window.cbg.select(id);
    const t = (s: string) => document.querySelector(`.item ${s}`)?.textContent ?? '';
    return !(t('h2') && t('.medium') && t('.value.big') && document.querySelectorAll('.route-end .link').length === 2);
  }), CONNECTIONS.map((q) => q.id));
  expect(bad).toEqual([]);
});

test('links lead from an item to its parent, a pipe and what is on it', async ({ page, app }) => {
  await app('#plant/agitator-p1');
  const title = page.locator('.item h2');
  await page.locator('.item-head .link').click();
  await expect(title).toHaveText('Primary digester');
  await expect(title).toBeFocused();
  await page.locator('[data-goto="digester-transfer"]').click();
  await expect(title).toHaveText('Overflow to secondary digester');
  await page.locator('.route [data-goto="v-transfer"]').click();
  await expect(title).toHaveText('Digester transfer valve');
  await page.getByRole('button', { name: 'Close and show the plant overview' }).click();
  await expect(page.getByText('The plant is running normally')).toBeVisible();
});

test('search and the list work from the keyboard', async ({ page, app }) => {
  await app('#plant');
  await page.keyboard.press('/');
  await page.keyboard.type('fridge');
  await expect(page.locator('.found')).toHaveText('1 found');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('.item h2')).toHaveText('Chiller');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Escape');
  await expect(page.locator('.found')).toHaveText('127 items in 7 sections');
  await page.keyboard.press('Escape');
  await expect(page.locator('.overview')).toBeVisible();
  await page.keyboard.type('zzz');
  await expect(page.locator('.found')).toContainText('Nothing found');
});
