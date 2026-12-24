/** Range and normal value of every control. Labels and help text are in src/data/content/controls.ts. */
import { BALANCE } from '../data/balance';
import { d } from '../data/design';
import type { Controls, NumberControl } from './types';

export interface ControlSpec { readonly min: number; readonly max: number; readonly step: number; readonly unit: string }
const s = (min: number, max: number, step: number, unit: string): ControlSpec => ({ min, max, step, unit });

export const CONTROL_SPECS: Readonly<Record<NumberControl, ControlSpec>> = {
  feedRate: s(0, 350, 5, 't/day'),
  napierPart: s(0, 100, 1, 'parts'),
  dungPart: s(0, 100, 1, 'parts'),
  pressMudPart: s(0, 100, 1, 'parts'),
  cottonFeed: s(0, 15, 1, 't/day'),
  digesterTemp: s(30, 45, 0.5, '°C'),
  retentionDays: s(25, 45, 1, 'days'),
  agitatorSpeed: s(0, 120, 5, '%'),
  h2sLevel: s(200, 4000, 100, 'ppm'),
  airDosing: s(0, 200, 10, '%'),
  vpsaPressure: s(2, 7, 0.25, 'bar(g)'),
  compressorLoad: s(40, 115, 5, '%'),
  timeSpeed: s(1, 172_800, 1, 's per s'),
};

const part = (t: number) => (100 * t) / (d('napierFeed') + d('dungFeed') + d('pressMudFeed'));
export const NORMAL_CONTROLS: Readonly<Controls> = {
  feedRate: d('napierFeed') + d('dungFeed') + d('pressMudFeed'),
  napierPart: part(d('napierFeed')),
  dungPart: part(d('dungFeed')),
  pressMudPart: part(d('pressMudFeed')),
  cottonFeed: d('cottonFeed'),
  cottonPretreat: true,
  digesterTemp: d('digesterTemp'),
  retentionDays: BALANCE.hrtTotal,
  agitatorOn: true,
  agitatorSpeed: 100,
  h2sLevel: d('rawH2S') * 1e6,
  airDosing: 100,
  vpsaPressure: d('vpsaPressure'),
  compressorOn: true,
  compressorLoad: 100,
  truckAvailable: true,
  timeSpeed: 600,
};

/** Speeds offered in the app, simulated seconds per real second. */
export const TIME_SPEEDS = [1, 60, 600, 3600, 21_600, 86_400, 172_800] as const;
