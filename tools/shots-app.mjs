// Screenshots of the whole app: node tools/shots-app.mjs [output folder] [name filter]. APP_LANG=hi for Hindi
import { chromium } from '@playwright/test';
const base = process.env.APP_URL ?? 'http://localhost:5180';
const [out = 'docs/shots', only] = process.argv.slice(2);
const run = (days) => `for (let i = 0; i < ${days} * 24; i++) { cbg.sim.step(3600); cbg.trends.push(cbg.sim.state.time, ['ch4Made','primaryPH','vfaRatio','holderLevel','cbgRate'].map((k) => cbg.sim.readings[k])); }`;
const shots = [
  ['overview', '#plant'], ['item', '#plant/primary-digester'], ['item-small', '#plant/v-transfer'], ['pipe', '#plant/gas-main'],
  ['cutaway', '#plant/primary-digester', "document.querySelector('.view-buttons .toggle').click()"],
  ['digester-agitators', '#plant/primary-digester', `document.querySelector('.view-buttons .toggle').click(); cbg.sim.injectFault('agitator-failure'); ${run(8)} cbg.plant().flyTo('primary-digester')`],
  ['digester-coils', '#plant/primary-heating-coils'], ['digester-valve', '#plant/pvrv-primary', "document.querySelector('.view-buttons .toggle').click()"],
  ['controls', '#plant', "document.querySelector('[data-tab=controls]').click()"],
  ['faults', '#plant', "document.querySelector('[data-tab=faults]').click()"],
  ['fault-case', '#plant', `cbg.openFault('acidification'); document.querySelector('.faults .primary').click(); ${run(8)} document.querySelector('[data-action=feed-more]').click(); document.querySelector('.respond').scrollIntoView()`],
  ['alarms', '#plant', `cbg.sim.injectFault('stuck-vpsa-valve'); ${run(1)} document.querySelector('[data-tab=alarms]').click()`],
  ['trends', '#plant', `cbg.sim.setControl('feedRate', 330); cbg.setSpeed(86400); ${run(40)} document.querySelector('[data-tab=trends]').click()`],
  ['diagram', '#diagram'], ['diagram-item', '#diagram/gas-holder'], ['help', '#plant', "document.querySelector('.header-tools .btn').click()"],
];
const browser = await chromium.launch({ channel: 'msedge' });
for (const [w, h] of [[1440, 900], [1280, 720]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 300)); });
  if (process.env.APP_LANG) await page.addInitScript((lang) => localStorage.setItem('cbg-plant-explorer', JSON.stringify({ lang, tourSeen: true })), process.env.APP_LANG);
  for (const [name, hash, act] of shots.filter(([n]) => !only || only.split(',').includes(n))) {
    await page.goto('about:blank');
    await page.goto(`${base}/${hash}`);
    await page.waitForFunction(() => window.cbg?.plant());
    if (act) await page.evaluate(act);
    await page.waitForTimeout(name.startsWith('digester-') ? 3000 : 1500);
    await page.screenshot({ path: `${out}/${name.startsWith('digester-') ? `stage4-app-${name.slice(9)}` : `stage2-${name}`}-${w}.png` });
  }
  await page.close();
}
await browser.close();
