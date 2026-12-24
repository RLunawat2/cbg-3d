import { describe, expect, it } from 'vitest';
import { getConnection, getItem } from '../src/data/equipment';
import { createSim } from '../src/sim';
import { isFree } from '../src/scene/core/walk';
import { backflow } from '../src/scene/flow';
import { truckDocked, truckTrip } from '../src/scene/machines/vehicles';
import { frontOf } from '../src/scene/machines/vpsa';
import { walkSolids } from '../src/scene/view';

describe('VPSA in 3D', () => {
  it('the full band climbs while a vessel cleans and is gone after the vacuum step; a stuck vessel stays full', () => {
    const sim = createSim();
    sim.setControl('timeSpeed', 60);
    const seen: Record<string, number[]> = {};
    for (let i = 0; i < 800; i++) { sim.step(1); const v = sim.vessels[2]!; (seen[v.step] ??= []).push(frontOf(sim, 2)); }
    const up = seen.adsorption!;
    expect(Math.max(...up)).toBeGreaterThan(0.6);
    expect(Math.max(...up)).toBeLessThan(0.96);
    expect(Math.max(...seen.repressurise!)).toBeLessThan(0.02);
    sim.injectFault('stuck-vpsa-valve');
    for (let i = 0; i < 180; i++) sim.step(60);
    expect(frontOf(sim, 2)).toBeGreaterThan(0.99);
    expect(sim.vessels[2]!.valves.vacuum).toBe(false);
  });
  it('gas runs back through the bottom pipe only while a vessel is emptied', () => {
    const sim = createSim();
    sim.setControl('timeSpeed', 60);
    const [bottom, top] = [getConnection('vpsa-a-bottom'), getConnection('vpsa-a-top')];
    for (let i = 0; i < 300; i++) {
      sim.step(3);
      const { valves } = sim.vessels[0]!;
      expect(backflow(sim, bottom) > 0).toBe(valves.blowdown || valves.vacuum);
      expect(backflow(sim, top) > 0).toBe(valves.repressurise);
    }
  });
});

describe('delivery truck', () => {
  it('drives off full, comes back empty in time for the next filling, and never through anything', () => {
    const sim = createSim();
    sim.setControl('timeSpeed', 60);
    const [dx, , dz] = getItem('cascade-truck').position;
    const solids = walkSolids().filter((s) => Math.hypot(s.x - dx, s.z - dz) > 1);
    const p = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };
    const seen = new Set<string>();
    let last: number[] | null = null;
    for (let i = 0; i < 20_000 && seen.size < 4; i++) {
      sim.step(2);
      const t = truckTrip(sim);
      const state = !t ? 'away' : !t.path ? 'docked' : t.load ? 'out' : 'back';
      if (state === 'docked' && last && seen.has('back')) seen.add('home');
      seen.add(state);
      expect(state === 'docked').toBe(truckDocked(sim));
      if (!t?.path) { if (state === 'docked' && last && seen.has('back')) expect(Math.hypot(...last)).toBeLessThan(0.5); if (state === 'away') last = null; continue; }
      t.path.sample(t.at, p);
      if (last) expect(Math.hypot(p.x - last[0]!, p.z - last[1]!)).toBeLessThan(1.2); // 2 simulated seconds at 60 times speed = one frame at 30 fps
      last = [p.x, p.z];
      if (Math.abs(p.z + dz) < 58) expect(isFree(p.x + dx, p.z + dz, solids, 1.2), `${(p.x + dx).toFixed(1)}, ${(p.z + dz).toFixed(1)}`).toBe(true);
    }
    expect([...seen]).toEqual(expect.arrayContaining(['docked', 'out', 'away', 'back']));
  });
  it('stays at the filling point when time runs too fast to drive calmly', () => {
    const sim = createSim();
    for (let i = 0; i < 200; i++) { sim.step(30); expect(truckDocked(sim)).toBe(true); }
  });
});
