// Screenshots of the flow diagram: node tools/shots-stage1.mjs [output folder]
import { chromium } from '@playwright/test';
const out = process.argv[2] ?? 'docs/shots';
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (err) => console.log('PAGE ERROR', err.message));
await page.goto('http://localhost:5180');
await page.waitForSelector('.fd-item');
await page.screenshot({ path: `${out}/stage1-overview.png` });
await page.click('[data-item="gas-holder"]');
await page.mouse.move(5, 5);
await page.screenshot({ path: `${out}/stage1-selected.png` });
for (let i = 0; i < 4; i++) await page.click('[aria-label="Zoom in"]');
await page.screenshot({ path: `${out}/stage1-zoomed.png` });
await browser.close();
