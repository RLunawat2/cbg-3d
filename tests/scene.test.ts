import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cleaning } from '../src/data/content/explain/cleaning';
import { digestate } from '../src/data/content/explain/digestate';
import { digestion } from '../src/data/content/explain/digestion';
import { dispatch } from '../src/data/content/explain/dispatch';
import { feed } from '../src/data/content/explain/feed';
import { safety } from '../src/data/content/explain/safety';
import { upgrading } from '../src/data/content/explain/upgrading';
import { CONNECTIONS, EQUIPMENT, getItem, SITE } from '../src/data/equipment';
import { callouts } from '../src/scene/core/callouts';
import type { Callout } from '../src/scene/core/callouts';
import { covers, declutter } from '../src/scene/core/declutter';
import type { LabelBox } from '../src/scene/core/declutter';
import { newSample, RoutePath, roundCorners } from '../src/scene/core/route';
import { contains, emptyBounds, pick, rayShape, shapeBounds } from '../src/scene/core/shapes';
import type { Pickable, Ray, Shape } from '../src/scene/core/shapes';
import { findSupports } from '../src/scene/core/supports';
import { findViewpoint } from '../src/scene/core/viewpoint';
import { isFree, walkStep } from '../src/scene/core/walk';
import type { Footprint } from '../src/scene/core/walk';
import { markerStep } from '../src/scene/flow';
import { bake, sortMeshes } from '../src/scene/batch';
import { buildMachine, builderFor } from '../src/scene/machines';
import { domeHeight } from '../src/scene/machines/digestion';
import { pipeRadius } from '../src/scene/parts';
import { pathOf } from '../src/scene/pipes';
import { siteShapes, walkSolids } from '../src/scene/view';

const machines = new Map(EQUIPMENT.map((i) => [i.id, buildMachine(i, 'high')]));
const ray = (o: number[], to: number[]): Ray => { const d = to.map((v, i) => v - o[i]!); const l = Math.hypot(...d); return { ox: o[0]!, oy: o[1]!, oz: o[2]!, dx: d[0]! / l, dy: d[1]! / l, dz: d[2]! / l }; };

describe('routes', () => {
  it('rounded bends keep the ends, never leave the route by much, and run from start to end', () => {
    const s = newSample();
    for (const c of CONNECTIONS) {
      const p = pathOf(c);
      p.sample(0, s);
      expect(Math.hypot(s.x - c.route[0]![0], s.y - c.route[0]![1], s.z - c.route[0]![2]), c.id).toBeLessThan(1e-6);
      p.sample(p.length, s);
      const end = c.route[c.route.length - 1]!;
      expect(Math.hypot(s.x - end[0], s.y - end[1], s.z - end[2]), c.id).toBeLessThan(1e-6);
      expect(p.length).toBeLessThanOrEqual(c.length + (c.kind === 'hose' ? 0.5 : 1e-6));
      expect(p.length).toBeGreaterThan(c.length * 0.8);
    }
  });
  it('samples at an even pace', () => {
    const p = new RoutePath(roundCorners([[0, 0, 0], [4, 0, 0], [4, 0, 4]], 0.5, 8));
    const [a, b] = [newSample(), newSample()];
    for (let at = 0; at < p.length - 0.1; at += 0.1) { p.sample(at, a); p.sample(at + 0.1, b); expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeGreaterThan(0.095); }
  });
});

describe('kept places on screen', () => {
  it('a name counts as over a place when any of its box is', () => {
    const l = { x: 100, y: 50, w: 40, h: 20, priority: 0, wanted: true, shown: false }; // 80..120 by 30..50
    expect(covers(l, { left: 118, right: 200, top: 0, bottom: 31 })).toBe(true);
    expect(covers(l, { left: 121, right: 200, top: 0, bottom: 100 })).toBe(false);
    expect(covers(l, { left: 0, right: 200, top: 51, bottom: 100 })).toBe(false);
  });
});

describe('machines', () => {
  it('every item has a builder and builds in both detail levels, with fewer triangles in low', () => {
    let [high, low] = [0, 0];
    for (const i of EQUIPMENT) {
      expect(builderFor(i), i.id).toBeDefined();
      const count = (m: ReturnType<typeof buildMachine>) => { let n = 0; m.group.traverse((o) => { if (o instanceof THREE.Mesh) n += o.geometry.index!.count / 3; }); return n; };
      expect(count(machines.get(i.id)!), i.id).toBeGreaterThan(10);
      high += count(machines.get(i.id)!);
      low += count(buildMachine(i, 'low'));
    }
    expect(low).toBeLessThan(high * 0.5);
  });
  it('has no broken numbers, and faces point the way their normals say', () => {
    const [a, b, c, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const [id, m] of machines) m.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      const [p, q, x] = [g.getAttribute('position'), g.getAttribute('normal'), g.index!];
      expect((p.array as Float32Array).every(Number.isFinite) && (q.array as Float32Array).every(Number.isFinite), id).toBe(true);
      let wrong = 0;
      for (let i = 0; i < x.count; i += 3) {
        a.fromBufferAttribute(p, x.getX(i)); b.fromBufferAttribute(p, x.getX(i + 1)); c.fromBufferAttribute(p, x.getX(i + 2));
        b.sub(a); c.sub(a); b.cross(c);
        if (b.length() < 1e-7) continue;
        n.fromBufferAttribute(q, x.getX(i)).add(c.fromBufferAttribute(q, x.getX(i + 1))).add(c.fromBufferAttribute(q, x.getX(i + 2)));
        if (b.normalize().dot(n) < -0.2) wrong++;
      }
      expect(wrong / (x.count / 3), `${id} ${o.parent?.name}: faces turned inside out`).toBeLessThan(0.02);
    });
  });
  it('stays close to its listed size', () => {
    // Things that reach out on purpose: chimney, guy wires, aerial, display post, pipes into the parent, roof vents, side ladders and hoods, the roof beam of an agitator, screws that end in the next machine
    const free = new Set(['boiler', 'offgas-stack', 'filling-point', 'digestate-loading', 'gas-holder', 'flare', 'weighbridge', 'control-room', 'feed-tractor', 'stone-metal-trap']);
    const out: string[] = [];
    for (const i of EQUIPMENT) {
      if (free.has(i.id) || i.inline || i.type === 'agitator' || i.type === 'instrument' || i.type === 'pvrv' || i.type === 'valve-relief') continue;
      const b = new THREE.Box3().setFromObject(machines.get(i.id)!.group);
      const over = Math.max(-b.min.x - i.size[0] / 2, b.max.x - i.size[0] / 2, -b.min.z - i.size[2] / 2, b.max.z - i.size[2] / 2, b.max.y - i.size[1]);
      const allowed = ['digester', 'tank'].includes(i.type) ? 2.4 : 0.75;
      if (over > allowed) out.push(`${i.id} ${over.toFixed(2)}`);
    }
    expect(out).toEqual([]);
  });
  it('has metal at every pipe port, so pipes meet the machine', () => {
    const v = new THREE.Vector3();
    const out: string[] = [];
    for (const c of CONNECTIONS) {
      if (c.kind === 'cable' || c.kind === 'haul') continue;
      for (const end of [c.from, c.to]) {
        const port = getItem(end.item).ports[end.port]!;
        if (port.pos[1] <= 0) continue; // hydrants stand on the buried main
        const m = machines.get(end.item)!;
        m.group.updateMatrixWorld(true);
        let near = Infinity;
        m.group.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          const p = o.geometry.getAttribute('position');
          for (let k = 0; k < p.count; k++) near = Math.min(near, v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld).distanceTo(new THREE.Vector3(...port.pos)));
        });
        if (near > pipeRadius(c.dn) + 0.12 + (c.kind === 'conveyor' ? 0.45 : 0)) out.push(`${c.id} at ${end.item}.${end.port}: ${near.toFixed(2)} m`);
      }
    }
    expect(out).toEqual([]);
  });
  it('every major machine can be cut open and taken apart, and closes again', () => {
    for (const i of EQUIPMENT.filter((q) => q.major)) {
      const m = machines.get(i.id)!;
      expect(m.setCutaway, `${i.id} cutaway`).toBeDefined();
      expect(m.setExploded, `${i.id} exploded`).toBeDefined();
      const at = () => { const p: number[] = []; m.group.traverse((o) => p.push(...o.position.toArray())); return p; };
      const before = at();
      m.setExploded!(1);
      expect(at()).not.toEqual(before);
      m.setExploded!(0);
      expect(at()).toEqual(before);
      m.setCutaway!(1); m.setCutaway!(0);
    }
  });
  it('merges a machine into one drawable piece', () => {
    const m = machines.get('boiler')!;
    const { statics } = sortMeshes(m);
    const g = bake(m.group, statics)!;
    expect(g.getAttribute('position').count).toBe(statics.reduce((n, s) => n + s.geometry.getAttribute('position').count, 0));
  });
  it('names of the relief valve discs move with the discs', () => {
    for (const key of ['pressure-disc', 'disc-weights', 'vacuum-disc']) expect(machines.get('pvrv-primary')!.partLabels[key]![0]!.parent, key).toBeInstanceOf(THREE.Mesh);
  });
  it('the inner sheet of the gas holder rises by volume: flat when empty, at the top when full', () => {
    const volume = (h: number) => h * (3 * 8 * 8 + h * h);
    expect(domeHeight(0, 8, 12)).toBeLessThan(0.01);
    expect(domeHeight(1, 8, 12)).toBeCloseTo(12, 2);
    expect(volume(domeHeight(0.5, 8, 12)) / volume(12)).toBeCloseTo(0.5, 3);
  });
  it('has a 3D piece for every part the explanations name', () => {
    // Finished machines. Stage 5 adds its own until every item is here
    const finished = ['primary-digester', 'agitator-p1', 'agitator-p2', 'agitator-p3', 'primary-heating-coils', 'pvrv-primary', 'tt-primary', 'ph-primary', 'lt-primary', 'pt-primary',
      ...EQUIPMENT.filter((i) => i.section === 'feed' || i.type === 'valve-isolation' || i.type === 'valve-check' || i.id === 'ft-recycle').map((i) => i.id),
      'secondary-digester', 'agitator-s1', 'agitator-s2', 'secondary-heating-coils', 'pvrv-secondary', 'pvrv-holder', 'tt-secondary', 'lt-secondary', 'lt-holder', 'pt-holder', 'air-dosing-blower', 'boiler', 'hot-water-pump', 'gas-holder', 'condensate-trap', 'biogas-blower', 'h2s-scrubber', 'scrubber-pump', 'gas-cooler', 'chiller', 'carbon-filter', 'condensate-pit', 'tcv-primary', 'tcv-secondary', 'v-boiler-gas', 'xv-gas-main', 'xv-product', 'v-upgrading-inlet', 'pcv-product', 'v-offspec', 'pcv-fill', 'xv-flare', 'v-recycle', 'ft-raw-gas', 'pt-blower', 'pt-cascade', 'at-h2s',
      'feed-compressor', 'psv-feed-compressor', 'ft-upgrading', 'vpsa-vessel-a', 'vpsa-vessel-b', 'vpsa-vessel-c', 'vpsa-vessel-d', 'vpsa-valve-skid', 'pt-vpsa', 'vacuum-pump', 'at-offgas', 'offgas-stack', 'buffer-tank', 'psv-buffer', 'instrument-air-compressor', 'gas-dryer', 'gas-analyser', 'hp-compressor', 'hp-intercoolers', 'psv-hp', 'cbg-cascade', 'psv-cascade', 'filling-point', 'ft-fill', 'breakaway-coupling', 'cascade-truck',
    ];
    finished.push(...EQUIPMENT.filter((i) => ['digestate', 'safety'].includes(i.section) && !i.type.startsWith('valve-') && i.type !== 'instrument').map((i) => i.id)); // stage 5d
    const text = { ...feed, ...digestion, ...cleaning, ...upgrading, ...dispatch, ...digestate, ...safety };
    const missing = EQUIPMENT.flatMap((i) => {
      const { parts } = machines.get(i.id)!;
      const keys = (text[i.id]?.parts ?? []).map((p) => p.key).filter((key) => { let pieces = 0; parts[key]?.traverse((o) => { if (o instanceof THREE.Mesh) pieces++; }); return !pieces; });
      return keys.length ? [{ id: i.id, keys }] : [];
    });
    expect(missing.filter((m) => finished.includes(m.id))).toEqual([]);
    // For the rest this only stops the list from growing
    expect(missing.flatMap((m) => m.keys).length, missing.map((m) => `${m.id}: ${m.keys.join(', ')}`).join('\n')).toBeLessThanOrEqual(0);
  });
  it('a cut can be turned, stands beside a sensor, and takes what is mounted there with it', () => {
    const m = machines.get('primary-digester')!;
    const a = 2.5;
    const at = (q: number) => m.removes!(15 * Math.cos(q), 15 * Math.sin(q));
    m.turnCut!(a, true); m.setCutaway!(1);
    expect([at(a), at(a - 0.2), at(a + 0.2)]).toEqual([false, true, false]);
    m.turnCut!(); m.setCutaway!(1);
    expect(at(1)).toBe(true);
    m.setCutaway!(0);
    expect(at(1)).toBe(false);
  });
});

describe('picking', () => {
  const list: Pickable[] = EQUIPMENT.map((i) => ({ id: i.id, kind: 'item', shapes: siteShapes(i, machines.get(i.id)!), bonus: i.parentId ? 1.6 : 0, thin: false, exposed: !machines.get(i.id)!.enclosed }));
  it('hits simple shapes where expected', () => {
    const q = ray([0, 1, 10], [0, 1, 0]);
    expect(rayShape({ kind: 'box', x: 0, y: 1, z: 0, hx: 1, hy: 1, hz: 1 }, q)).toBeCloseTo(9);
    expect(rayShape({ kind: 'box', x: 0, y: 1, z: 0, hx: 3, hy: 1, hz: 1, ry: Math.PI / 2 }, q)).toBeCloseTo(7);
    expect(rayShape({ kind: 'cyl', x: 0, y: 0, z: 0, r: 2, h: 3 }, q)).toBeCloseTo(8);
    expect(rayShape({ kind: 'ball', x: 0, y: 1, z: 0, r: 2, minY: 5 }, q)).toBe(Infinity);
    expect(rayShape({ kind: 'seg', a: [-1, 1.05, 0], b: [1, 1.05, 0], r: 0.02 }, q)).toBe(Infinity);
    expect(rayShape({ kind: 'seg', a: [-1, 1.05, 0], b: [1, 1.05, 0], r: 0.02 }, q, 0.01)).toBeCloseTo(9.98);
  });
  it('prefers a roof valve over the roof, and leaves hidden items alone', () => {
    const v = getItem('pvrv-primary').position;
    expect(pick(list, ray([v[0], 40, v[2] + 20], [v[0], v[1] + 0.6, v[2]]), 0)?.id).toBe('pvrv-primary');
    const a = getItem('agitator-p1').position;
    expect(pick(list, ray([a[0], 40, a[2] - 30], [a[0], 4, a[2]]), 0)?.id).toBe('primary-digester');
  });
});

describe('camera', () => {
  const lens = { fov: 0.63, aspect: 1.6 };
  it('frames a box and looks round an obstacle', () => {
    const box = { minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: -1, maxZ: 1 };
    const wall: Shape = { kind: 'box', x: 3, y: 5, z: 0, hx: 0.5, hy: 5, hz: 6 };
    // An opening may only be seen from its own side: a post in front moves the camera a little, never behind the machine
    const post = findViewpoint(box, [{ kind: 'box', x: 14, y: 5, z: 0, hx: 0.3, hy: 20, hz: 2 }], lens, { azimuth: 0, only: true });
    expect(Math.abs(Math.atan2(post.position[2] - post.target[2], post.position[0] - post.target[0]))).toBeLessThanOrEqual(Math.PI / 4 + 1e-6);
    expect(post.hidden).toBeLessThan(0.5);
    const open = findViewpoint(box, [], lens, { azimuth: 0 });
    expect(open.position[0]).toBeGreaterThan(3);
    const round = findViewpoint(box, [wall], lens, { azimuth: 0 });
    expect(round.hidden).toBe(0);
    expect(contains(wall, ...round.position)).toBe(false);
  });
  it('a flat dome is as wide as its base, not as its ball', () => {
    const b = shapeBounds({ kind: 'ball', x: 0, y: -30, z: 0, r: 34, minY: 0 }, emptyBounds());
    expect(b.maxX).toBeCloseTo(16);
  });
});

describe('walking', () => {
  const area = SITE.bounds;
  const solids = walkSolids();
  it('nobody ends up inside a machine or outside the fence', () => {
    let seed = 3;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 60; n++) {
      const p = { x: 0, z: 25 };
      for (let k = 0; k < 40; k++) {
        walkStep(p, (rnd() - 0.5) * 12, (rnd() - 0.5) * 12, solids, area);
        expect(isFree(p.x, p.z, solids), `${p.x.toFixed(2)}, ${p.z.toFixed(2)}`).toBe(true);
      }
      expect(Math.abs(p.x)).toBeLessThan(90);
      expect(Math.abs(p.z)).toBeLessThan(60);
    }
  });
  it('slides along a wall and does not pass through it in one long step', () => {
    const wall: Footprint[] = [{ kind: 'rect', x: 0, z: 0, hx: 5, hz: 0.1 }];
    const p = walkStep({ x: 0, z: 2 }, 1, -10, wall, area);
    expect(p.z).toBeGreaterThan(0.4);
    expect(p.x).toBeGreaterThan(0.5);
  });
});

describe('labels', () => {
  const label = (x: number, priority: number, extra: Partial<LabelBox> = {}): LabelBox => ({ x, y: 100, w: 100, h: 24, priority, wanted: true, shown: false, ...extra });
  it('never overlap, and the important one wins', () => {
    const l = [label(200, 1), label(240, 5), label(400, 1), label(20, 9), label(600, 3, { wanted: false })];
    declutter(l, { width: 800, height: 600 }, 10);
    expect(l.map((q) => q.shown)).toEqual([false, true, true, false, false]);
  });
  it('part names stand beside the machine, clear of each other, without crossing lines', () => {
    const c = (ax: number, ay: number): Callout => ({ ax, ay, w: 100, h: 24, x: 0, y: 0, ex: 0, ey: 0 });
    const l = [c(420, 300), c(400, 305), c(440, 296), c(410, 590), c(560, 300), c(570, 302)];
    callouts(l, { left: 390, right: 600 }, { width: 1000, height: 600 });
    const boxes = l.map((q) => ({ left: q.x - 50, right: q.x + 50, top: q.y - 24, bottom: q.y }));
    for (const q of boxes) {
      expect(q.right <= 390 || q.left >= 600).toBe(true);
      expect(q.top >= 0 && q.bottom <= 600).toBe(true);
    }
    boxes.forEach((p, i) => boxes.slice(i + 1).forEach((q) => expect(p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom).toBe(false)));
    // A machine wider than the window: the names stay inside the window
    callouts(l, { left: -50, right: 1100 }, { width: 1000, height: 600 });
    for (const q of l) expect(q.x - 50 >= 0 && q.x + 50 <= 1000).toBe(true);
  });
  it('keep their place when two are nearly equal', () => {
    const l = [label(200, 5, { shown: true }), label(240, 6)];
    declutter(l, { width: 800, height: 600 }, 10);
    expect(l[0]!.shown).toBe(true);
  });
});

describe('flow markers and supports', () => {
  it('stand still without flow and stay calm at full flow', () => {
    expect(markerStep(0, 0.1)).toBe(0);
    expect(markerStep(1, 0)).toBe(0);
    expect(markerStep(1, 1)).toBeCloseTo(1.5);
    expect(markerStep(50, 1)).toBeLessThanOrEqual(2.25);
  });
  it('posts stand clear of machines and off the road', () => {
    const { posts, portals } = findSupports(EQUIPMENT, CONNECTIONS);
    expect(posts.length).toBeGreaterThan(30);
    expect(portals.length).toBeGreaterThan(5);
    const solids = walkSolids();
    const road = SITE.road;
    for (const p of [...posts, ...portals.flatMap((q) => [{ x: q.x, z: q.z0 }, { x: q.x, z: q.z1 }])]) {
      expect(isFree(p.x, p.z, solids, 0.2), `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(true);
      expect(Math.abs(p.x)).toBeLessThan(road.maxX - road.width / 2);
      expect(Math.abs(p.z)).toBeLessThan(road.maxZ - road.width / 2);
    }
  });
});
