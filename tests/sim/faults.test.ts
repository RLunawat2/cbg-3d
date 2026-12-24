import { describe, expect, it } from 'vitest';
import { ALARM_TEXT } from '../../src/data/content/alarms';
import { FAULT_TEXT } from '../../src/data/content/faults';
import { getConnection, getItem } from '../../src/data/equipment';
import { FAULT_IDS, FAULTS } from '../../src/sim';
import type { FaultId, Sim } from '../../src/sim';
import { RULES } from '../../src/sim/alarms';
import { DAY, makeSim, watch } from './helpers';

/** Days to wait before responding, alarms expected by then, and the visible damage */
const STORY: Record<FaultId, { days: number; alarms: string[]; hurt: (s: Sim) => boolean }> = {
  'digester-cooling': { days: 12, alarms: ['hot-water-low', 'temp-low', 'vfa-high'], hurt: (s) => s.readings.primaryTemp < 34 && s.readings.ch4Made < 6000 },
  acidification: { days: 16, alarms: ['vfa-high', 'vfa-very-high', 'ph-low'], hurt: (s) => s.readings.primaryPH < 6.9 },
  foaming: { days: 1.2, alarms: ['foam-high', 'foam-very-high', 'digester-pressure', 'relief-open'], hurt: (s) => s.readings.ventFlow > 20 },
  'agitator-failure': { days: 5, alarms: ['agitators-stopped'], hurt: (s) => s.readings.ch4Made < 5000 && s.readings.crust > 40 },
  'saturated-carbon': { days: 12, alarms: ['h2s-carbon', 'off-spec'], hurt: (s) => s.readings.h2sCarbon > 20 },
  'blocked-pipe': { days: 3, alarms: ['level-high', 'feed-trip', 'mixing-full'], hurt: (s) => s.readings.primaryLevel > 10.2 && s.state.rates.slurry === 0 },
  'stuck-vpsa-valve': { days: 0.3, alarms: ['vpsa-valve', 'off-spec', 'holder-high'], hurt: (s) => s.readings.productCO2 > 8 && s.readings.flareFlow > 100 },
  'compressor-trip': { days: 0.3, alarms: ['hp-hot', 'hp-trip', 'holder-high'], hurt: (s) => s.readings.cbgRate < 100 && s.readings.flareFlow > 300 },
  'gas-leak': { days: 0.1, alarms: ['gas-low', 'gas-high', 'esd-active'], hurt: (s) => s.state.esd && s.valves['xv-gas-main'] === 0 },
};
function broken(id: FaultId): Sim {
  const sim = makeSim({ timeSpeed: FAULTS[id].speed });
  sim.injectFault(id);
  for (let i = 0; i < 100; i++) sim.step((STORY[id].days * DAY) / 100);
  return sim;
}
const recovers = (sim: Sim, id: FaultId, days: number) => {
  for (let i = 0; i < days * 4 && sim.state.faults[id]!.stage !== 'over'; i++) sim.step(DAY / 4);
  return sim.state.faults[id]!.stage === 'over';
};

describe.each(FAULT_IDS)('%s', (id) => {
  const story = STORY[id];
  it('hurts the plant and raises its alarms', () => {
    const sim = broken(id);
    expect(story.hurt(sim)).toBe(true);
    expect(sim.state.faults[id]!.stage).toBe('running');
    const raised = sim.state.alarmLog.map((a) => a.id);
    for (const a of story.alarms) expect(raised).toContain(a);
  });
  it('first signs show within 20 real seconds at the suggested speed', () => {
    const sim = makeSim({ timeSpeed: FAULTS[id].speed });
    sim.injectFault(id);
    for (let i = 0; i < 200; i++) sim.step(FAULTS[id].speed / 10);
    expect(sim.state.alarmLog.length).toBeGreaterThan(0);
  });
  it('recovers after the correct response', () => {
    const sim = broken(id);
    if (id === 'acidification' || id === 'digester-cooling') {
      sim.respond(id, 'cut-feed');
      sim.respond(id, 'add-buffer');
    }
    expect(sim.respond(id, FAULTS[id].actions.find((a) => a.result === 'fix')!.id)).toBe('fix');
    expect(recovers(sim, id, 40)).toBe(true);
  });
  it('does not recover after wrong responses', () => {
    for (const a of FAULTS[id].actions.filter((x) => x.result === 'wrong')) {
      const sim = broken(id);
      expect(sim.respond(id, a.id)).toBe('wrong');
      expect(recovers(sim, id, 10), a.id).toBe(false);
    }
  });
  it('names items and lines that exist, and has text for every action', () => {
    const spec = FAULTS[id];
    for (const item of [spec.itemId, ...spec.items]) expect(getItem(item).id).toBe(item);
    if (spec.connectionId) expect(getConnection(spec.connectionId).id).toBe(spec.connectionId);
    const text = FAULT_TEXT[id];
    expect(Object.keys(text.actions).sort()).toEqual(spec.actions.map((a) => a.id).sort());
    expect(text.effects.length).toBeGreaterThanOrEqual(3);
    for (const s of [text.cause, text.alarm, text.response, ...text.effects, ...Object.values(text.actions).map((a) => a.why)]) expect(s, s).toMatch(/^[A-Z].{15,}\.$/);
  });
});

describe('details that matter', () => {
  it('a wrong answer first does not keep a repaired fault open', () => {
    const sim = makeSim();
    sim.injectFault('digester-cooling');
    sim.step(5 * DAY);
    sim.respond('digester-cooling', 'raise-setpoint');
    sim.respond('digester-cooling', 'start-standby-pump');
    expect(recovers(sim, 'digester-cooling', 40)).toBe(true);
  });
  it('buffer works when added early, before the pH falls', () => {
    const ratio = (buffer: boolean) => {
      const sim = makeSim();
      sim.injectFault('acidification');
      sim.step(5 * DAY);
      expect(sim.readings.primaryPH).toBeGreaterThan(7.15);
      if (buffer) sim.respond('acidification', 'add-buffer');
      sim.step(DAY);
      return sim.readings.vfaRatio;
    };
    expect(ratio(true)).toBeLessThan(ratio(false) - 0.03);
  });
  it('a plant without feed does not fill its gas holder with air', () => {
    const sim = makeSim({ feedRate: 0 });
    sim.step(240 * DAY);
    const g = sim.state.holder;
    expect(g[3]! / (g[0]! + g[1]! + g[2]! + g[3]! + g[4]!)).toBeLessThan(0.05);
  });
  it('a leak cannot be repaired before the gas is cut off', () => {
    const sim = makeSim();
    sim.injectFault('gas-leak');
    sim.step(1200);
    expect(sim.respond('gas-leak', 'repair-then-reset')).toBe('refused');
  });
  it('emergency stop cannot be reset while gas is in the air', () => {
    const sim = makeSim();
    sim.injectFault('gas-leak');
    while (!sim.state.esd) sim.step(60);
    expect(sim.resetEsd()).toBe(false);
    sim.step(3600);
    expect(sim.resetEsd()).toBe(true);
  });
  it('resetting without a repair brings the leak back', () => {
    const sim = broken('gas-leak');
    sim.respond('gas-leak', 'reset-and-go-on');
    expect(watch(sim, 0.2, () => sim.readings.highestLEL, 60).max).toBeGreaterThan(20);
  });
  it('starting the agitators at full speed releases a surge that opens the relief valve', () => {
    const surge = (action: string) => {
      const sim = broken('agitator-failure');
      sim.respond('agitator-failure', action);
      return watch(sim, 1, () => sim.readings.primaryPressure, 60).max;
    };
    expect(surge('repair-full-speed')).toBeGreaterThan(25);
    expect(surge('repair-start-slowly')).toBeLessThan(20);
  });
  it('shutting off the bad VPSA vessel brings back good product at lower output', () => {
    const sim = broken('stuck-vpsa-valve');
    expect(sim.respond('stuck-vpsa-valve', 'isolate-vessel')).toBe('helps');
    sim.step(DAY);
    expect(sim.state.offSpec).toBe(false);
    expect(sim.readings.cbgRate).toBeGreaterThan(3500);
    expect(sim.readings.cbgRate).toBeLessThan(4800);
  });
  it('a very sour digester can still be saved with healthy slurry', () => {
    const sim = makeSim();
    sim.injectFault('acidification');
    sim.step(25 * DAY);
    for (const a of ['correct-the-scale', 'cut-feed', 'add-buffer', 'reseed']) sim.respond('acidification', a);
    expect(recovers(sim, 'acidification', 60)).toBe(true);
  });
  it('the shutdown button isolates the gas and the flare takes over', () => {
    const sim = makeSim({ timeSpeed: 600 });
    sim.pressEsd();
    sim.step(DAY / 2);
    expect(sim.valves['xv-gas-main']).toBe(0);
    expect(sim.machines['hp-compressor']!.running).toBe(false);
    expect(sim.readings.flareFlow).toBeGreaterThan(200);
    expect(sim.state.esdCause).toBe('operator');
  });
  it('every alarm points to a real item and has a message', () => {
    expect(RULES.map((r) => r.id).sort()).toEqual(Object.keys(ALARM_TEXT).sort());
    for (const r of RULES) expect(getItem(r.item).id).toBe(r.item);
  });
});
