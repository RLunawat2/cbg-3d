import { describe, expect, it } from 'vitest';
import { DESIGN_FLOWS } from '../../src/data/balance';
import { d } from '../../src/data/design';
import { CONNECTIONS, EQUIPMENT } from '../../src/data/equipment';
import { createSim, FAULT_IDS, FLOW_SCALE, READING_UNITS } from '../../src/sim';
import type { ReadingKey } from '../../src/sim';
import { VALVE_IDS } from '../../src/sim/readings';
import { CYCLE_SECONDS, displayAdvance, MIN_DISPLAY_CYCLE, STEPS, vesselAt } from '../../src/sim/vpsaCycle';
import { DAY, HOUR, makeSim, run } from './helpers';

describe('frame size does not matter', () => {
  const read = (frame: number, days: number, feed: number) => {
    const sim = makeSim({ feedRate: feed });
    for (let i = 0; i < Math.round((days * DAY) / frame); i++) sim.step(frame);
    return sim;
  };
  it('frames of whole minutes give exactly the same plant', () => {
    const [a, b] = [read(60, 10, 300), read(2880, 10, 300)];
    expect([...b.state.d1.x]).toEqual([...a.state.d1.x]);
    expect([...b.state.holder]).toEqual([...a.state.holder]);
  });
  it('odd and very short frames agree within 0.5%', () => {
    const a = read(2880, 3, 300);
    for (const frame of [7, 48, 1234.5]) {
      const b = read(frame, 3, 300);
      for (const k of ['primaryPH', 'acids', 'primaryTemp', 'ch4Made', 'holderLevel', 'productCH4', 'carbonUsed'] as ReadingKey[])
        expect(Math.abs(b.readings[k] / a.readings[k] - 1), `${k} at ${frame} s`).toBeLessThan(0.005);
    }
  });
  it('same input, same result', () => expect(read(500, 2, 200).snapshot()).toEqual(read(500, 2, 200).snapshot()));
});

describe('speed', () => {
  it('a frame at two days per second costs less than 2 ms', () => {
    const sim = makeSim({ timeSpeed: 2 * DAY });
    for (let i = 0; i < 200; i++) sim.step((2 * DAY) / 60);
    const times: number[] = [];
    for (let i = 0; i < 300; i++) {
      const t = performance.now();
      sim.step((2 * DAY) / 60);
      times.push(performance.now() - t);
    }
    // The other test files compete for the processor, so judge by the quieter frames
    times.sort((x, y) => x - y);
    expect(times[30]).toBeLessThan(2);
  });
});

describe('gas holder', () => {
  it('sends gas to the flare only when nearly full', () => {
    const sim = makeSim({ compressorOn: false, timeSpeed: 600 });
    let lit = false;
    for (let i = 0; i < 12 * 60 && !lit; i++) {
      sim.step(60);
      if (sim.state.rates.flareGas > 20) lit = true;
      else expect(sim.state.holderLevel).toBeLessThan(d('flareStartLevel') + 0.02);
    }
    expect(lit).toBe(true);
    run(sim, 1);
    expect(sim.readings.flareFlow).toBeGreaterThan(450);
    expect(sim.readings.ventFlow).toBe(0);
  });
  it('relief valves open only when the flare is at full power and cannot cope', () => {
    // Far too much feed and no upgrading: more gas than the flare can burn. A digester roof valve lifts first,
    // because the pressure there is a little higher than in the holder
    const sim = run(makeSim({ feedRate: 350, cottonFeed: 15 }), 7);
    expect(sim.readings.ventFlow).toBe(0);
    sim.setControl('compressorOn', false);
    run(sim, 1.2);
    expect(sim.state.rates.flareGas).toBeCloseTo(d('flareCapacity'), 0);
    expect(sim.readings.holderPressure).toBeGreaterThan(20);
    expect(sim.readings.ventFlow).toBeGreaterThan(5);
    expect(sim.valves['pvrv-secondary']).toBe(1);
    expect(sim.state.activeAlarms['relief-open']?.itemId).toBe('pvrv-secondary');
  });
  it('low level stops upgrading before the holder is sucked flat', () => {
    const sim = run(makeSim({ feedRate: 0 }), 60);
    expect(sim.state.upgradingOn).toBe(false);
    expect(sim.readings.holderPressure).toBeGreaterThan(0);
  });
});

describe('VPSA cycle', () => {
  const conditions = { pressure: 5, load: 0.8, residual: 0, stuck: false, out: -1, running: true };
  const at = (phase: number, i: number, change = {}) => {
    const v = createSim().vessels[0]!;
    const out = structuredClone(v);
    vesselAt(phase, i, { ...conditions, ...change }, out);
    return out;
  };
  it('the four vessels are a quarter cycle apart, so one is always cleaning gas', () => {
    for (let p = 0.01; p < 1; p += 0.05) {
      const steps = [0, 1, 2, 3].map((i) => at(p, i).step);
      expect(new Set(steps).size).toBe(4);
      expect(at(p + 0.25, 1)).toMatchObject({ step: at(p, 0).step, pressure: expect.closeTo(at(p, 0).pressure, 6) });
    }
  });
  it('goes through the steps in order, with matching valves, pressure and loading', () => {
    expect([0.1, 0.35, 0.6, 0.85].map((p) => at(p, 0).step)).toEqual(STEPS);
    expect(at(0.1, 0).valves).toMatchObject({ feed: true, product: true, vacuum: false });
    expect(at(0.6, 0).valves).toMatchObject({ feed: false, vacuum: true });
    expect(at(0.1, 0).pressure).toBeCloseTo(6, 1);
    expect(at(0.74, 0).pressure).toBeLessThan(0.3);
    expect(at(0.24, 0).loading).toBeGreaterThan(at(0.01, 0).loading);
    expect(at(0.74, 0).loading).toBeLessThan(at(0.26, 0).loading);
    expect(at(0.6, 0, { stuck: true }).valves.vacuum).toBe(false);
    expect(at(0.74, 0, { stuck: true }).pressure).toBeGreaterThan(1);
  });
  it('with vessel C shut off the other three share the round, so one is always cleaning', () => {
    for (let p = 0.01; p < 1; p += 0.02) {
      const all = [0, 1, 2, 3].map((i) => at(p, i, { out: 2 }));
      expect(all.filter((b) => b.valves.feed && b.valves.product)).toHaveLength(1);
      expect(Object.values(all[2]!.valves)).not.toContain(true);
    }
    expect(new Set(Array.from({ length: 60 }, (_, i) => at(i / 60, 3, { out: 2 }).step)).size).toBe(4);
  });
  it('has no pressure jumps between steps', () => {
    for (const edge of [0.25, 0.5, 0.75, 1]) expect(Math.abs(at(edge - 1e-6, 0).pressure - at(edge + 1e-6, 0).pressure)).toBeLessThan(0.15);
  });
  it('the true position depends only on running time', () => {
    const sim = makeSim({ timeSpeed: 60 });
    sim.step(CYCLE_SECONDS * 2.25);
    expect(sim.cyclePhase()).toBeCloseTo(0.25, 6);
    expect(sim.state.displayPhase).toBeCloseTo(0.25, 6);
    sim.setControl('compressorOn', false);
    sim.step(HOUR);
    expect(sim.cyclePhase()).toBeCloseTo(0.25, 6);
  });
  it('is never shown faster than one cycle per 8 real seconds', () => {
    for (const speed of [1, 60, 600, DAY, 2 * DAY]) expect(displayAdvance(speed, speed)).toBeLessThanOrEqual(1 / MIN_DISPLAY_CYCLE + 1e-12);
  });
  it('vessel pipes flow only while their vessel is shown cleaning gas', () => {
    const sim = makeSim({ timeSpeed: 600 });
    for (let i = 0; i < 100; i++) {
      sim.step(10);
      const moving = (['vpsaA', 'vpsaB', 'vpsaC', 'vpsaD'] as const).map((k) => sim.flows[k].fraction > 0);
      expect(moving).toEqual(sim.vessels.map((v) => v.valves.feed));
      expect(moving.filter(Boolean)).toHaveLength(1);
    }
  });
});

describe('look-ups cover the whole plant', () => {
  const states = () => {
    const list = [makeSim()];
    for (const id of FAULT_IDS) {
      const s = makeSim();
      s.injectFault(id);
      list.push(run(s, 4));
    }
    return list;
  };
  it('every item has live values in every fault', () => {
    for (const sim of states())
      for (const it of EQUIPMENT) {
        const rows = sim.itemReadings(it.id);
        expect(rows.length, it.id).toBeGreaterThan(0);
        for (const r of rows) {
          expect(r.label.length, it.id).toBeGreaterThan(1);
          if (typeof r.value === 'number') expect(Number.isFinite(r.value), `${it.id} ${r.label}`).toBe(true);
          else expect(r.value.length, it.id).toBeGreaterThan(0);
        }
      }
  });
  it('no item shows a warning on a normal day', () => {
    const sim = run(makeSim(), 2);
    const bad = EQUIPMENT.flatMap((it) => sim.itemReadings(it.id).filter((r) => r.status !== 'ok').map((r) => `${it.id}: ${r.label} ${r.value}`));
    expect(bad).toEqual([]);
  });
  it('every line has a live flow and a scale for its animation', () => {
    const sim = run(makeSim(), 1);
    for (const q of CONNECTIONS) {
      const f = sim.flows[q.flowKey];
      expect(f.unit).toBe(DESIGN_FLOWS[q.flowKey].unit);
      expect(f.fraction >= 0 && f.fraction <= 1.5, q.id).toBe(true);
      expect(FLOW_SCALE[q.flowKey]).toBeGreaterThan(0);
      if (DESIGN_FLOWS[q.flowKey].value > 0 && !q.flowKey.startsWith('vpsa') && q.flowKey !== 'flareGas' && !['fillGas', 'surplusLiquid'].includes(q.flowKey)) expect(f.fraction, q.id).toBeCloseTo(1, 1);
    }
  });
  it('every valve has a position', () => {
    const sim = makeSim();
    expect(VALVE_IDS.filter((id) => !(sim.valves[id]! >= 0 && sim.valves[id]! <= 1))).toEqual([]);
  });
  it('every reading has a unit and a value', () => {
    const sim = makeSim();
    expect(Object.keys(sim.readings).sort()).toEqual(Object.keys(READING_UNITS).sort());
  });
  it('machine and valve ids exist in the equipment file', () => {
    const sim = makeSim();
    const ids = new Set(EQUIPMENT.map((i) => i.id));
    expect([...Object.keys(sim.machines), ...Object.keys(sim.valves)].filter((id) => !ids.has(id))).toEqual([]);
  });
});
