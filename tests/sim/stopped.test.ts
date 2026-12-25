import { describe, expect, it } from 'vitest';
import { EQUIPMENT } from '../../src/data/equipment';
import { createSim } from '../../src/sim';

const WORK = /cleaning gas|all moving|letting pressure|releasing|building pressure|^running$|^burning$|^working$|^filling$/i;

describe('a stopped machine reports no work', () => {
  const cases = [
    ['emergency stop', (s: ReturnType<typeof createSim>) => s.pressEsd(), 6],
    ['compressors off', (s: ReturnType<typeof createSim>) => s.setControl('compressorOn', false), 6],
    ['no feed for 40 days', (s: ReturnType<typeof createSim>) => s.setControl('feedRate', 0), 24 * 40],
  ] as const;
  it.each(cases)('%s', (_name, stop, hours) => {
    const sim = createSim();
    stop(sim);
    for (let i = 0; i < hours * 60; i++) sim.step(60);
    expect(sim.machines['vacuum-pump']!.running).toBe(false);
    const parts: Record<string, string> = { 'pt-vpsa': 'feed-compressor', 'vpsa-valve-skid': 'feed-compressor', 'hp-intercoolers': 'hp-compressor' };
    for (const { id } of EQUIPMENT) {
      const m = sim.machines[id.startsWith('vpsa-vessel') ? 'feed-compressor' : parts[id] ?? id];
      if (!m || m.running) continue;
      for (const r of sim.itemReadings(id)) expect(WORK.test(String(r.value)), `${id}: ${r.label} ${r.value}`).toBe(false);
    }
    const row = (id: string, label: string) => sim.itemReadings(id).find((r) => r.label === label)!.value;
    expect(row('vacuum-pump', 'Vacuum reached')).toBe(0);
    expect(row('vpsa-valve-skid', 'Vessel cleaning gas now')).toBe('None');
    for (const id of ['at-offgas', 'at-h2s', 'gas-cooler']) expect(sim.itemReadings(id)[0]!.value, id).toBe('No gas flowing');
    for (const b of sim.vessels) expect(Object.values(b.valves), b.id).not.toContain(true);
  });
  it('the let-down line and the pump line together carry all the off-gas, and neither moves when the unit stands still', () => {
    const sim = createSim();
    sim.step(60);
    const { offGas, letDownGas, vacuumGas } = sim.flows;
    expect(letDownGas.value + vacuumGas.value).toBeCloseTo(offGas.value, 6);
    expect(letDownGas.value).toBeGreaterThan(0);
    expect([letDownGas.fraction, vacuumGas.fraction].every((f) => f > 0.8)).toBe(true);
    sim.setControl('compressorOn', false);
    sim.step(60);
    expect([letDownGas.fraction, vacuumGas.fraction]).toEqual([0, 0]);
  });
});
