// Screenshots of the 3D view alone: node tools/shots-scene.mjs [output folder] [name filter]
// Needs a dev server; SCENE_URL sets its address (default http://localhost:5180).
import { chromium } from '@playwright/test';
const base = process.env.SCENE_URL ?? 'http://localhost:5180';
const out = process.argv[2] ?? 'docs/shots';
const only = process.argv[3];
const shots = [
  ['overview', 'view=overview'], ['top', 'view=top'], ['gate', 'view=gate'], ['feed', 'view=feed'], ['digestion', 'view=digestion'], ['cleaning', 'view=cleaning'],
  ['upgrading', 'view=upgrading'], ['dispatch', 'view=dispatch'], ['digestate', 'view=digestate'], ['safety', 'view=safety'], ['low', 'view=overview&quality=low'],
  ['selected', 'select=biogas-blower'], ['cutaway', 'cut=primary-digester'], ['filter', 'view=overview', (v) => { v.setFlowFilter(['raw-biogas', 'biomethane']); }],
  ['pipe', 'select=gas-main'],
  ['flare', 'select=flare', (v) => { const s = window.__sim; s.setControl('compressorOn', false); s.step(86400 * 2); v.select(null); }],
  ['part', 'select=primary-digester', (v) => { v.highlightPart('primary-digester', 'membrane-roof'); }],
  ['walk', 'view=cleaning', (v) => { v.setMode('walk'); }],
  // Extra: an id gives item-<id>, cut:<id> an open machine, apart:<id> an exploded one
  ...process.argv.slice(4).map((a) => {
    const [how, id] = a.includes(':') ? a.split(':') : ['item', a];
    return how === 'cut' ? [`item-cut-${id}`, `cut=${id}`] : how === 'apart' ? [`item-apart-${id}`, `cut=${id}&apart`] : [`item-${id}`, `select=${id}`];
  }),
].filter(([n]) => !only || only.split(',').some((o) => n === o || (o === 'item' && n.startsWith('item-'))));
const browser = await chromium.launch({ channel: 'msedge' });
await Promise.all([0, 1, 2].map(async (w) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.type().toUpperCase(), m.text().slice(0, 600)); });
  for (const [name, query, act] of shots.filter((_, i) => i % 3 === w)) {
    await page.goto(`${base}/dev-scene.html?reduced&${query}`);
    await page.waitForFunction(() => window.__ready, null, { timeout: 30000 });
    if (act) await page.evaluate(`(${act})(window.__view)`);
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `${out}/stage3-${name}.png` });
    const s = await page.evaluate(() => window.__view.stats());
    console.log(name, `${Math.round(s.fps)} fps, ${s.cpuMs.toFixed(1)} ms, ${s.drawCalls} calls, ${Math.round(s.triangles / 1000)}k triangles, ${s.labels} labels`);
  }
}));
await browser.close();
