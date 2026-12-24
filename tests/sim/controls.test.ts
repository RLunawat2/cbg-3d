import { describe, expect, it } from 'vitest';
import { CONTROL_TEXT } from '../../src/data/content/controls';
import { CONTROL_SPECS, NORMAL_CONTROLS } from '../../src/sim';
import type { Controls, ReadingKey } from '../../src/sim';
import { DAY, makeSim, run } from './helpers';

const normal = run(makeSim(), 20).readings;
const after = (c: Partial<Controls>, days = 20) => run(makeSim(c), days);
/** Reading, direction, and the smallest change that a reader would notice */
type Effect = [ReadingKey, 'up' | 'down', number];
const cases: Array<[string, Partial<Controls>, Effect[]]> = [
  ['more feed', { feedRate: 230 }, [['ch4Made', 'up', 1000], ['vfaRatio', 'up', 0.1], ['primaryPH', 'down', 0.03], ['slurryTS', 'up', 1.5], ['flareFlow', 'up', 30], ['loadingRate', 'up', 1]]],
  ['less feed', { feedRate: 100 }, [['ch4Made', 'down', 1500], ['cbgRate', 'down', 1000], ['holderLevel', 'down', 10], ['vfaRatio', 'down', 0.05]]],
  ['no dung', { dungPart: 0 }, [['primaryPH', 'down', 0.04], ['vfaRatio', 'up', 0.05]]],
  ['only dung', { napierPart: 0, pressMudPart: 0 }, [['ch4Made', 'down', 500], ['primaryPH', 'up', 0.05]]],
  ['cotton stalk, treated', { cottonFeed: 10 }, [['ch4Made', 'up', 700], ['slurryTS', 'up', 1]]],
  ['colder digester', { digesterTemp: 33 }, [['primaryTemp', 'down', 3], ['ch4Made', 'down', 300], ['vfaRatio', 'up', 0.2], ['boilerHeat', 'down', 30]]],
  ['warmer digester', { digesterTemp: 40 }, [['primaryTemp', 'up', 2], ['ch4Made', 'up', 100], ['boilerHeat', 'up', 30]]],
  ['shorter retention', { retentionDays: 27 }, [['retentionActual', 'down', 10], ['ch4Made', 'down', 200], ['slurryTS', 'down', 1.5], ['boilerHeat', 'up', 15]]],
  ['longer retention', { retentionDays: 45 }, [['retentionActual', 'up', 4], ['slurryTS', 'up', 0.7], ['ch4Made', 'up', 50]]],
  ['slower stirring', { agitatorSpeed: 40 }, [['ch4Made', 'down', 200], ['vfaRatio', 'up', 0.1], ['power', 'down', 50], ['mixing', 'down', 50]]],
  ['no stirring', { agitatorOn: false }, [['ch4Made', 'down', 1500], ['crust', 'up', 50]]],
  ['more H2S', { h2sLevel: 2000 }, [['h2sRaw', 'up', 800], ['h2sScrubbed', 'up', 40], ['carbonUsed', 'up', 15]]],
  ['less dosing air', { airDosing: 0 }, [['h2sRaw', 'up', 400], ['productCH4', 'up', 0.5], ['carbonUsed', 'up', 5]]],
  ['lower VPSA pressure', { vpsaPressure: 2.5 }, [['vpsaLoad', 'up', 15], ['productCO2', 'up', 1], ['productCH4', 'down', 1], ['cbgRate', 'down', 800], ['recovery', 'up', 0.5], ['power', 'down', 15]]],
  ['higher VPSA pressure', { vpsaPressure: 7 }, [['vpsaLoad', 'down', 8], ['recovery', 'down', 0.5], ['power', 'up', 15]]],
  ['compressor at half load', { compressorLoad: 50 }, [['upgradingFlow', 'down', 150], ['flareFlow', 'up', 100], ['cbgRate', 'down', 1500], ['holderLevel', 'up', 30]]],
  ['compressors off', { compressorOn: false }, [['upgradingFlow', 'down', 450], ['cbgRate', 'down', 4500], ['flareFlow', 'up', 400]]],
  ['no trucks', { truckAvailable: false }, [['cbgRate', 'down', 4500], ['flareFlow', 'up', 400]]],
];

describe('each control moves the plant the right way', () => {
  it.each(cases)('%s', (_name, controls, effects) => {
    const now = after(controls).readings;
    for (const [key, way, least] of effects) {
      const change = (now[key] - normal[key]) * (way === 'up' ? 1 : -1);
      expect(change, `${key}: ${normal[key].toFixed(2)} to ${now[key].toFixed(2)}`).toBeGreaterThan(least);
    }
  });
  it('treating cotton stalk gives more gas than not treating it', () => {
    expect(after({ cottonFeed: 10 }).readings.ch4Made).toBeGreaterThan(after({ cottonFeed: 10, cottonPretreat: false }).readings.ch4Made + 500);
  });
  it('a big tank changes temperature over days, not minutes', () => {
    const sim = makeSim({ digesterTemp: 40 });
    sim.step(3600);
    expect(sim.readings.primaryTemp).toBeLessThan(37.1);
  });
});

describe('control handling', () => {
  it('keeps values in range and ignores nonsense', () => {
    const sim = makeSim();
    sim.setControl('feedRate', 9999);
    expect(sim.controls.feedRate).toBe(CONTROL_SPECS.feedRate.max);
    sim.setControl('feedRate', NaN);
    expect(sim.controls.feedRate).toBe(CONTROL_SPECS.feedRate.max);
  });
  it('resetControls restores everything except time speed', () => {
    const sim = makeSim({ feedRate: 20, agitatorOn: false, timeSpeed: 60 });
    sim.resetControls();
    expect(sim.controls).toEqual({ ...NORMAL_CONTROLS, timeSpeed: 60 });
  });
  it('normal values are inside their ranges and every control has text', () => {
    for (const [k, s] of Object.entries(CONTROL_SPECS)) {
      const v = NORMAL_CONTROLS[k as keyof typeof CONTROL_SPECS];
      expect(v >= s.min && v <= s.max, k).toBe(true);
    }
    expect(Object.keys(CONTROL_TEXT).sort()).toEqual(Object.keys(NORMAL_CONTROLS).sort());
  });
  it('reset goes back to a normal day at once', () => {
    const sim = makeSim({ feedRate: 350 });
    sim.injectFault('foaming');
    sim.step(20 * DAY);
    sim.reset();
    expect(sim.state.time).toBe(0);
    expect(sim.state.faults).toEqual({});
    expect(sim.controls.feedRate).toBe(NORMAL_CONTROLS.feedRate);
    expect(sim.readings.primaryPH).toBeCloseTo(normal.primaryPH, 2);
    expect(sim.balanceCheck().massResidual).toBe(0);
  });
});
