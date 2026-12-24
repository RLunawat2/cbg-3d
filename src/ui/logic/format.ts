/** Numbers, units and times in the form a beginner reads them. Pure functions. */
import type { FlowReading, Status } from '../../sim';

const group = (x: number, digits: number): string => {
  const s = x.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return /^-0(\.0+)?$/.test(s) ? s.slice(1) : s;
};
export const prettyUnit = (unit: string): string => unit.replace(/m3/g, 'm³').replace(/^(ratio|pH)$/, '');

/** How many decimals make sense for a value in this unit. */
function digitsFor(x: number, unit: string): number {
  const a = Math.abs(x);
  if (unit === '' || unit === 'pH' || unit === 'ratio') return Number.isInteger(x) ? 0 : 2;
  if (unit === '°C') return 1;
  if (unit.startsWith('%')) return a >= 10 || a < 0.05 ? 0 : 1;
  if (unit === 'm') return 2;
  if (unit.startsWith('mbar')) return 1;
  if (unit.startsWith('bar')) return a >= 20 ? 0 : a >= 1 ? 1 : 2;
  if (unit === 'kg/day' || unit === 'trucks') return 0;
  return a >= 20 || a === 0 ? 0 : a >= 1 ? 1 : 2;
}
export const formatNumber = (x: number, unit = ''): string => (Number.isFinite(x) ? group(x, digitsFor(x, unit)) : 'no reading');
export function formatValue(value: number | string, unit = ''): string {
  if (typeof value === 'string') return unit ? `${value} ${prettyUnit(unit)}` : value;
  const u = prettyUnit(unit);
  return u ? `${formatNumber(value, unit)}${u.startsWith('%') ? '' : ' '}${u}` : formatNumber(value, unit);
}

/** Flow in units a person can picture: small water flows in litres, small solid flows in kilograms. */
export function flowText(flow: Pick<FlowReading, 'value' | 'unit'>): string {
  const { value, unit } = flow;
  if (unit === 'on') return value > 0 ? 'Signal healthy' : 'No signal';
  // The engine knows only the total of the gas machines, not what each cable carries
  if (unit === 'kW') return 'Power on';
  if (value < 0.0005) return 'Not flowing now';
  if (unit === 'm3/h' && value < 1) return `${group(value * 1000, 0)} litres/h`;
  if (unit === 't/h' && value < 1) return `${group(value * 1000, 0)} kg/h`;
  return formatValue(value, unit);
}

export const DAY = 86_400;
const two = (n: number) => String(n).padStart(2, '0');
/** "Day 3, 14:20". The first day is day 1. */
export function clockText(seconds: number): string {
  const s = Math.max(0, seconds);
  const day = Math.floor(s / DAY) + 1;
  const min = Math.floor((s % DAY) / 60);
  return `Day ${group(day, 0)}, ${two(Math.floor(min / 60))}:${two(min % 60)}`;
}
const plural = (n: number, word: string) => `${group(n, 0)} ${word}${n === 1 ? '' : 's'}`;
export function durationText(seconds: number): string {
  const min = Math.round(Math.max(0, seconds) / 60);
  if (min < 60) return plural(min, 'minute');
  const hours = Math.floor(min / 60);
  if (hours < 24) return plural(hours, 'hour');
  const days = Math.floor(hours / 24);
  return hours % 24 && days < 10 ? `${plural(days, 'day')} ${plural(hours % 24, 'hour')}` : plural(days, 'day');
}
/** Time speed in words: 3600 is "1 hour per second". */
export function speedText(simPerReal: number): string {
  if (simPerReal <= 1) return 'Real time';
  const [n, word] = simPerReal >= DAY ? [simPerReal / DAY, 'day'] : simPerReal >= 3600 ? [simPerReal / 3600, 'hour'] : simPerReal >= 60 ? [simPerReal / 60, 'minute'] : [simPerReal, 'second'];
  const shown = Math.round(n * 10) / 10;
  return `${shown} ${word}${shown === 1 ? '' : 's'} per second`;
}
export const STATUS_WORDS: Readonly<Record<Status, string>> = { ok: 'Normal', warn: 'Attention', alarm: 'Alarm' };

/** Units that appear in the app, spelled out for the help window. */
export const UNIT_HELP: ReadonlyArray<readonly [unit: string, meaning: string]> = [
  ['t, t/day, t/h', 'Tonnes (1,000 kg), tonnes each day, tonnes each hour'],
  ['Nm³/h', 'Cubic metres of gas each hour, counted as if the gas were at 0 °C and normal air pressure. This makes gas at different pressures easy to compare'],
  ['m³/h', 'Cubic metres of liquid each hour. One cubic metre is 1,000 litres'],
  ['bar(g)', 'Pressure above the air around us. A car tyre is a little over 2 bar(g)'],
  ['bar(a)', 'Pressure counted from a perfect vacuum. The air around us is about 1 bar(a)'],
  ['mbar(g)', 'A thousandth of a bar. Digesters and the gas holder work at only a few mbar(g)'],
  ['ppm', 'Parts per million: how many litres of something are in a million litres of gas'],
  ['mg/m³', 'Milligrams of something in each cubic metre of gas'],
  ['pH', 'How acidic a liquid is. 7 is neutral, lower is more acidic'],
  ['g/L', 'Grams in each litre'],
  ['% LEL', 'Gas in the air compared with the least amount that could explode (the lower explosive limit). At 100% it could catch fire'],
  ['kW', 'Kilowatts: how fast energy is used'],
];
