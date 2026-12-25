import { expect, test } from '@playwright/test';
import { createSim, FAULTS } from '../src/sim';

// Every fault and every control must change what is seen, not only the numbers: [name, machine to look at, change, days]
type Case = [name: string, item: string, change: string, days: number];
const set = (key: string, value: number | boolean): string => `s.setControl('${key}', ${value})`;
const days: Record<string, number> = { 'digester-cooling': 8, acidification: 16, foaming: 1.5, 'agitator-failure': 8, 'saturated-carbon': 12, 'blocked-pipe': 3, 'stuck-vpsa-valve': 0.3, 'compressor-trip': 0.3, 'gas-leak': 0.03 };
const look: Record<string, string> = { 'saturated-carbon': 'carbon-filter', 'stuck-vpsa-valve': 'vpsa-vessel-c', 'compressor-trip': 'hp-compressor', 'gas-leak': 'biogas-blower' };
const cases: Case[] = [
  ...Object.keys(FAULTS).map((id): Case => [`fault ${id}`, look[id] ?? 'primary-digester', `s.injectFault('${id}')`, days[id]!]),
  ['feed rate', 'shredder', set('feedRate', 0), 1], ['napier share', 'feed-bunker', set('napierPart', 0), 1], ['dung share', 'feed-bunker', set('dungPart', 0), 1], ['press mud share', 'feed-bunker', set('pressMudPart', 0), 1],
  ['cotton stalk', 'cotton-pretreatment', set('cottonFeed', 15), 1], ['cotton treatment', 'cotton-pretreatment', `s.setControl('cottonFeed', 15); ${set('cottonPretreat', false)}`, 1],
  ['digester temperature', 'boiler', set('digesterTemp', 30), 2], ['stirring off', 'primary-digester', set('agitatorOn', false), 8], ['stirring speed', 'primary-digester', set('agitatorSpeed', 30), 12],
  ['hydrogen sulphide', 'carbon-filter', set('h2sLevel', 4000), 12], ['dosing air', 'air-dosing-blower', set('airDosing', 0), 4], ['VPSA pressure', 'gas-holder', set('vpsaPressure', 2), 1],
  ['compressors off', 'feed-compressor', set('compressorOn', false), 0.5], ['compressor load', 'gas-holder', set('compressorLoad', 40), 3], ['trucks', 'cbg-cascade', set('truckAvailable', false), 1],
];

// A still picture cannot show this one: liquid runs back to the start faster
test('retention time changes the speed of the recycle flow', () => {
  const s = createSim({ controls: { retentionDays: 25, timeSpeed: 86400 } });
  s.step(5 * 86400);
  expect(s.flows.recycle.fraction).toBeGreaterThan(1.4);
});

for (const [name, item, change, time] of cases)
  test(`the plant looks different: ${name}`, async ({ page }) => {
    await page.goto(`/dev-scene.html?cut=${item}&reduced&speed=1`);
    await page.waitForFunction(() => window.__ready);
    // Average of several moments on a coarse grid, so that ordinary movement mostly cancels out
    const seen = (code: string) => page.evaluate(async ([code, time]) => {
      const [v, s] = [window.__view, window.__sim];
      v.setLabels({ equipment: false, pipes: false });
      s.reset();
      for (let h = 0; h < 12; h++) s.step(3600);
      new Function('s', code!)(s);
      for (let i = 0; i < 48; i++) s.step((Number(time) * 86400) / 48);
      await new Promise((f) => setTimeout(f, 2500));
      const c = document.createElement('canvas');
      [c.width, c.height] = [96, 60];
      const g = c.getContext('2d', { willReadFrequently: true })!;
      const sum = new Float64Array(96 * 60 * 3);
      for (let n = 0; n < 12; n++) {
        await new Promise((f) => setTimeout(f, 110));
        v.renderOnce();
        g.drawImage(v.canvas, 0, 0, 96, 60);
        const p = g.getImageData(0, 0, 96, 60).data;
        for (let i = 0; i < 96 * 60; i++) for (let k = 0; k < 3; k++) sum[i * 3 + k]! += p[i * 4 + k]! / 12;
      }
      return [...sum];
    }, [code, String(time)] as const);
    const spots = (a: number[], b: number[]) => { let n = 0; for (let i = 0; i < a.length; i += 3) if (Math.hypot(a[i]! - b[i]!, a[i + 1]! - b[i + 1]!, a[i + 2]! - b[i + 2]!) > 12) n++; return n; };
    const [normal, again, changed] = [await seen(''), await seen(''), await seen(change)];
    const [noise, signal] = [spots(normal, again), spots(normal, changed)];
    console.log(`CHANGE ${name} @${item}: ${signal} spots, noise ${noise}`);
    expect(signal).toBeGreaterThan(noise * 1.5 + 5);
  });
