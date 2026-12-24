/** Safety items and digestate machines follow the engine. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getItem } from '../src/data/equipment';
import { buildMachine } from '../src/scene/machines';
import type { Machine } from '../src/scene/machines/types';
import { createSim } from '../src/sim';
import type { Sim } from '../src/sim';

const settle = (m: Machine, sim: Sim, id: string) => { for (let i = 0; i < 100; i++) m.update!({ dt: 0.1, time: i / 10, sim, speed: sim.machines[id]?.speed ?? 0, open: 1, inside: true }); };
const show = (id: string, sim: Sim): Machine => { const m = buildMachine(getItem(id), 'low'); settle(m, sim, id); return m; };
/** Moving piece of a part, by its place among the moving ones */
const moving = (m: Machine, key: string, i = 0) => m.parts[key]!.children.filter((o) => o.userData.role === 'moving')[i] as THREE.Mesh;

describe('safety items', () => {
  it('stop buttons go in for a person, not for a gas detector; the lamp shows both', () => {
    const sim = createSim();
    const rest = moving(show('esd-upgrading', sim), 'button').position.z;
    sim.pressEsd(); sim.step(1);
    const pressed = show('esd-upgrading', sim);
    expect(moving(pressed, 'button').position.z).toBeLessThan(rest - 0.02);
    const gas = createSim();
    gas.injectFault('gas-leak');
    for (let i = 0; i < 5000 && !gas.state.esd; i++) gas.step(60);
    expect(gas.state.esdCause).toBe('gas');
    const m = show('esd-upgrading', gas);
    expect(moving(m, 'button').position.z).toBeCloseTo(rest);
    expect([moving(m, 'status-lamp', 0).visible, moving(m, 'status-lamp', 1).visible]).toEqual([false, true]);
  });
  it('detector lamps change at the two alarm limits', () => {
    const sim = createSim();
    const lit = (lel: number) => { sim.state.lel['gd-vpsa'] = lel; const m = show('gd-vpsa', sim); return [0, 1, 2].map((i) => moving(m, 'warning-lamp', i).visible); };
    expect([19, 20, 40].map((x) => lit(x).indexOf(true))).toEqual([0, 1, 2]);
  });
  it('the pilot burns as long as it gets gas, and its sensor reports when it is out', () => {
    const sim = createSim();
    const sensor = () => { const m = show('flare', sim); return [moving(m, 'flame-sensor', 0).visible, moving(m, 'flame-sensor', 1).visible]; };
    expect(sensor()).toEqual([true, false]);
    sim.readings.flareFlow = 0;
    expect(sensor()).toEqual([false, true]);
  });
});

it('the rotors of the digestate pump mesh without touching', () => {
  const sim = createSim();
  const m = buildMachine(getItem('digestate-pump'), 'high');
  const rotors = m.parts.rotors!.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh);
  // Reach of each rotor towards the other, on the line between the two shafts, looking from the middle of the other one
  const [ray, apart] = [new THREE.Raycaster(), rotors[0]!.position.y - rotors[1]!.position.y];
  const reach = (r: THREE.Mesh, from: THREE.Mesh) => { ray.set(from.position, r.position.clone().sub(from.position).normalize()); return apart - ray.intersectObject(r)[0]!.distance; };
  for (let i = 0; i < 40; i++) {
    m.update!({ dt: 0.07, time: i, sim, speed: 1, open: 1, inside: true });
    m.group.updateMatrixWorld(true);
    expect(reach(rotors[0]!, rotors[1]!) + reach(rotors[1]!, rotors[0]!)).toBeLessThan(apart);
  }
});
