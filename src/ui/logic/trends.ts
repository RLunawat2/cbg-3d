/**
 * History for the small charts. Values are kept at several spacings at once, so a learner can look at 6 hours or 90 days
 * without the memory growing. Pure: no page, no clock.
 */
import { DAY } from './format';

/** Window lengths offered, in days */
export const SPANS = [0.25, 1, 7, 30, 90] as const;
export type Span = (typeof SPANS)[number];
export const SPAN_WORDS: Readonly<Record<Span, string>> = { 0.25: '6 hours', 1: '1 day', 7: '7 days', 30: '30 days', 90: '90 days' };
/** A window that fills in roughly two minutes of watching at this time speed */
export function spanFor(simPerReal: number): Span {
  return simPerReal <= 120 ? 0.25 : simPerReal <= 600 ? 1 : simPerReal <= 3600 ? 7 : simPerReal <= 21_600 ? 30 : 90;
}
const POINTS = 240;

interface Level { readonly every: number; readonly t: Float64Array; readonly v: Float64Array[]; start: number; count: number }
export interface TrendView {
  /** Seconds at the left and right edge */
  readonly from: number; readonly to: number;
  readonly t: number[];
  readonly v: number[];
}

export class TrendStore {
  private readonly levels: Level[];
  private lastT = -Infinity;
  private last: number[];

  constructor(private readonly keys: readonly string[]) {
    this.last = keys.map(() => 0);
    this.levels = SPANS.map((d) => ({ every: (d * DAY) / POINTS, t: new Float64Array(POINTS + 8), v: keys.map(() => new Float64Array(POINTS + 8)), start: 0, count: 0 }));
  }
  clear(): void {
    for (const l of this.levels) l.start = l.count = 0;
    this.lastT = -Infinity;
  }
  /** Add the values at simulated time `t`. Time going backwards means the plant was restarted. */
  push(t: number, values: readonly number[]): void {
    if (t < this.lastT) this.clear();
    if (t === this.lastT) return;
    this.lastT = t;
    this.last = [...values];
    for (const l of this.levels) {
      const size = l.t.length;
      if (l.count && t - l.t[(l.start + l.count - 1) % size]! < l.every) continue;
      if (l.count === size) l.start = (l.start + 1) % size;
      else l.count += 1;
      const at = (l.start + l.count - 1) % size;
      l.t[at] = t;
      l.v.forEach((arr, i) => (arr[at] = values[i]!));
    }
  }
  view(key: string, span: Span): TrendView {
    const i = this.keys.indexOf(key);
    const l = this.levels[SPANS.indexOf(span)]!;
    const width = span * DAY;
    const to = Math.max(this.lastT, width);
    const from = to - width;
    const t: number[] = [];
    const v: number[] = [];
    for (let k = 0; k < l.count; k++) {
      const at = (l.start + k) % l.t.length;
      if (l.t[at]! < from) continue;
      t.push(l.t[at]!);
      v.push(l.v[i]![at]!);
    }
    if (l.count && t[t.length - 1] !== this.lastT) {
      t.push(this.lastT);
      v.push(this.last[i]!);
    }
    return { from, to, t, v };
  }
}

/** Round axis limits and a step that gives two to four intervals. */
export function niceAxis(lo: number, hi: number): { min: number; max: number; ticks: number[] } {
  const range = Math.max(hi - lo, Math.abs(hi) * 1e-3, 1e-6);
  const raw = range / 2.5;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
  let min = Math.floor(lo / step + 1e-9) * step;
  let max = Math.ceil(hi / step - 1e-9) * step;
  if (max - min < step) [min, max] = [min - step, max + step];
  const ticks: number[] = [];
  for (let i = 0; min + i * step <= max + step * 1e-6; i++) ticks.push(Number((min + i * step).toPrecision(10)));
  return { min, max, ticks };
}
/** Tick times for the bottom axis, with short labels. */
export function timeTicks(from: number, to: number): { t: number; label: string }[] {
  const span = to - from;
  const step = span <= 0.3 * DAY ? 7200 : span <= DAY ? 21_600 : span <= 7 * DAY ? 2 * DAY : span <= 30 * DAY ? 10 * DAY : 30 * DAY;
  const out: { t: number; label: string }[] = [];
  for (let t = Math.ceil(from / step - 1e-9) * step; t <= to + 1; t += step) {
    const hour = Math.round((t % DAY) / 3600);
    out.push({ t, label: step >= DAY ? `Day ${Math.round(t / DAY) + 1}` : `${String(hour % 24).padStart(2, '0')}:00` });
  }
  return out;
}
