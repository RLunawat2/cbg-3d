// Screenshots of the 3D view alone: node tools/shots-scene.mjs [output folder] [name filter]
// Needs a dev server; SCENE_URL sets its address (default http://localhost:5180).
import { chromium } from '@playwright/test';
const base = process.env.SCENE_URL ?? 'http://localhost:5180';
const out = process.argv[2] ?? 'docs/shots';
const only = process.argv[3];
// Run a fault for some simulated days before the picture is taken
const fault = (id, days, more = '') => `(v) => { const s = window.__sim; s.injectFault('${id}'); for (let h = 0; h < ${days} * 24; h++) s.step(3600); ${more} }`;
const DG = 'cut=primary-digester';
const shots = [
  // The primary digester: node tools/shots-scene.mjs docs/shots dg. The last entry moves the camera: drag in px, wheel steps (minus = closer), at = where to zoom
  ['dg-closed', 'select=primary-digester', (v) => v.select(null)], ['dg-service', 'select=primary-digester', (v) => v.select(null), { drag: [430, -60], wheel: -5, at: [720, 420] }],
  ['dg-sign', 'select=primary-digester', (v) => v.select(null), { wheel: -8, at: [720, 520] }],
  ['dg-cutaway', DG], ['dg-moving-a', DG, null, { wheel: -5, at: [560, 420] }], ['dg-moving-b', DG, null, { wheel: -5, at: [560, 420], wait: 4000 }],
  ['dg-wall', DG, null, { wheel: -9, at: [470, 420] }], ['dg-coils', DG, null, { wheel: -7, at: [900, 640] }], ['dg-overflow', DG, null, { wheel: -8, at: [980, 420] }],
  ['dg-apart', `${DG}&apart`], ['dg-apart-closed', 'select=primary-digester', (v) => { v.setExploded('primary-digester', 1); v.flyTo('primary-digester'); }], ['dg-low', `${DG}&quality=low`],
  ['dg-agitator', 'select=agitator-p3', null, { wheel: -4, at: [720, 410] }], ['dg-agitator-apart', 'select=agitator-p3', (v) => v.setExploded('agitator-p3', 1), { wheel: -4, at: [720, 410] }],
  ['dg-heating', 'select=primary-heating-coils'], ['dg-temperature', 'select=tt-primary'], ['dg-ph', 'select=ph-primary'], ['dg-level', 'select=lt-primary'], ['dg-pressure', 'select=pt-primary'],
  ['dg-valve', 'cut=pvrv-primary&select=pvrv-primary'], ['dg-valve-apart', 'cut=pvrv-primary&select=pvrv-primary&apart'],
  ['dg-foaming', DG, fault('foaming', 2)], ['dg-agitators', DG, fault('agitator-failure', 8)], ['dg-cooling', DG, fault('digester-cooling', 6)], ['dg-acid', DG, fault('acidification', 16)], ['dg-blocked', DG, fault('blocked-pipe', 3)],
  ['dg-relief', 'select=pvrv-primary', fault('foaming', 2, "v.setCutaway('pvrv-primary', true); v.flyTo('pvrv-primary');")],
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
].filter(([n]) => (only ? only.split(',').some((o) => n === o || (o === 'item' && n.startsWith('item-')) || (o === 'dg' && n.startsWith('dg-'))) : !n.startsWith('dg-')));
const browser = await chromium.launch({ channel: 'msedge' });
await Promise.all([0, 1, 2].map(async (w) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.type().toUpperCase(), m.text().slice(0, 600)); });
  for (const [name, query, act, camera] of shots.filter((_, i) => i % 3 === w)) {
    await page.goto(`${base}/dev-scene.html?reduced&${query}`);
    await page.waitForFunction(() => window.__ready, null, { timeout: 30000 });
    if (act) await page.evaluate(`(${act})(window.__view)`);
    if (camera?.drag) { await page.mouse.move(720, 450); await page.mouse.down({ button: 'left' }); await page.mouse.move(720 + camera.drag[0], 450 + camera.drag[1], { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(500); }
    if (camera?.wheel) { await page.mouse.move(...camera.at); for (let i = 0; i < Math.abs(camera.wheel); i++) { await page.mouse.wheel(0, 100 * Math.sign(camera.wheel)); await page.waitForTimeout(60); } await page.mouse.move(5, 5); }
    await page.waitForTimeout(camera?.wait ?? 1600);
    await page.screenshot({ path: `${out}/${name.startsWith('dg-') ? `stage4-${name.slice(3)}` : `stage3-${name}`}.png` });
    const s = await page.evaluate(() => window.__view.stats());
    console.log(name, `${Math.round(s.fps)} fps, ${s.cpuMs.toFixed(1)} ms, ${s.drawCalls} calls, ${Math.round(s.triangles / 1000)}k triangles, ${s.labels} labels`);
  }
}));
await browser.close();
