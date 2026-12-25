import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { EQUIPMENT } from '../src/data/equipment';
import { INNER_TREES } from '../src/scene/site';
import { AHEAD, Haulage } from '../src/scene/machines/haulage';
import { BAR, bore, PITCH, pocket, slide } from '../src/scene/machines/feedPump';
import { buildMachine } from '../src/scene/machines';
import { newSample } from '../src/scene/core/route';
import { isFree } from '../src/scene/core/walk';
import type { Footprint } from '../src/scene/core/walk';
import { walkSolids } from '../src/scene/view';
import { createSim } from '../src/sim';

const bunker = EQUIPMENT.find((i) => i.id === 'feed-bunker')!;
const solids: Footprint[] = [...walkSolids().filter((s) => !(s.x === bunker.position[0] && s.z === bunker.position[2])), ...INNER_TREES.map(([x, z]): Footprint => ({ kind: 'round', x, z, r: 0.4 }))];
/** Points along the middle of the tractor and trailer, and of the loader */
const spots = (h: Haulage): { tractor: Array<[number, number]>; loader: Array<[number, number]> } => {
  const s = newSample();
  const at = (d: Haulage['tractor'], ahead: number): [number, number] => { d.path.sample(d.s + ahead, s); return [s.x, s.z]; };
  const [x, z] = at(h.loader, 0);
  return { tractor: [-1, 1, 3, AHEAD.rear, AHEAD.front].map((a) => at(h.tractor, a)), loader: [[x + s.dx * 1.2, z + s.dz * 1.2], [x, z], [x - s.dx * 1.2, z - s.dz * 1.2]] };
};
const drive = (feedRate: number, seconds: number, look: (h: Haulage) => void = () => {}): { loads: number; feeds: Set<number>; h: Haulage } => {
  const sim = createSim();
  sim.setControl('feedRate', feedRate);
  for (let i = 0; i < 40; i++) sim.step(1200);
  const h = new Haulage(sim);
  const feeds = new Set<number>();
  let [loads, was] = [0, 0];
  for (let t = 0; t < seconds; t += 0.1) { h.update(sim, t); if (h.tip > 0.5 && was <= 0.5) { loads++; feeds.add(h.feed); } was = h.tip; look(h); }
  return { loads, feeds, h };
};

describe('feed yard traffic', () => {
  it('nobody drives through a machine or a tree, and tractor and loader keep apart', () => {
    let nearest = Infinity;
    drive(260, 1500, (h) => {
      const { tractor, loader } = spots(h);
      for (const [x, z] of [...tractor, ...loader]) if (x < 90 && z < 60) expect(isFree(x, z, solids, 1), `${h.tractor.leg.name} ${h.loader.leg.name} ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
      for (const a of tractor) for (const b of loader) nearest = Math.min(nearest, Math.hypot(a[0] - b[0], a[1] - b[1]));
    });
    expect(nearest).toBeGreaterThan(2.4);
  });
  it('more feed brings more loads, of every kind in the recipe, and no feed stops everything', () => {
    const [little, much] = [drive(90, 1500), drive(350, 1500)];
    expect(much.loads).toBeGreaterThan(little.loads * 1.4);
    expect(much.feeds.size).toBe(3);
    const still = drive(0, 60).h;
    expect([still.tractor.rolled, still.loader.rolled]).toEqual([0, 0]);
  });
  it('the scale reads full on the way in and empty on the way out', () => {
    const seen = new Set<string>();
    drive(175, 200, (h) => { if (h.tractor.leg.name.startsWith('weigh')) seen.add(h.weight.toFixed(1)); });
    expect([...seen]).toEqual(['15.0', '7.0']);
  });
});
describe('feed that stops', () => {
  it('leaves nothing hanging in the hopper of the shredder', () => {
    const m = buildMachine(EQUIPMENT.find((i) => i.id === 'shredder')!, 'high');
    const long = m.parts.hopper!.children.find((o) => o instanceof THREE.InstancedMesh) as THREE.InstancedMesh;
    const sim = createSim();
    const shown = (speed: number): number => { for (let i = 0; i < 100; i++) m.update!({ dt: 0.1, time: i / 10, sim, speed, open: 1, inside: true }); return Math.max(...long.instanceMatrix.array.filter((_, i) => i % 16 === 5).map(Math.abs)); };
    expect(shown(1)).toBeGreaterThan(0.1);
    expect(shown(0)).toBeLessThan(1e-6);
  });
});
describe('feed pump', () => {
  it('the bar always fits the rubber, and pockets move from inlet to outlet', () => {
    for (let i = 0; i < 400; i++) {
      const [x, turn, a] = [(i * 0.037) % 1.2, -i * 0.31, i * 0.77];
      // A point on the surface of the bar, seen from the pump axis
      const at = slide(x, turn);
      const psi = (Math.PI * x) / PITCH;
      const p = [at * Math.cos(psi) + BAR * Math.cos(a), at * Math.sin(psi) + BAR * Math.sin(a)] as const;
      expect(Math.hypot(...p)).toBeLessThanOrEqual(bore(x, Math.atan2(p[1], p[0])) + 1e-9);
    }
    // One turn of the rotor carries a pocket on by two rotor pitches; it turns backwards about x
    for (const x of [0.05, 0.2, 0.44]) expect(pocket(x + 2 * PITCH, 0, -2 * Math.PI)).toBe(pocket(x, 0, 0));
  });
});
