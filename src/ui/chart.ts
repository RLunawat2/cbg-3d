/** One small line chart: a single value over time, with its normal range shaded. Drawn in real pixels so text stays 16 px. */
import { h, setAttr, setText } from './dom';
import { clockText, formatNumber } from './logic/format';
import { tr } from '../data/i18n';
import { niceAxis, timeTicks } from './logic/trends';
import type { TrendView } from './logic/trends';

const NS = 'http://www.w3.org/2000/svg';
const [LEFT, RIGHT, TOP, PLOT, BOTTOM] = [56, 10, 12, 92, 30];
const HEIGHT = TOP + PLOT + BOTTOM;

export interface ChartSpec {
  readonly key: string;
  readonly title: string;
  readonly unit: string;
  /** Unit used to choose decimals */
  readonly digits: string;
  readonly normal: readonly [low: number, high: number];
  /** What the shaded band means, in words */
  readonly normalText: string;
}
const make = (tag: string, cls: string, parent: Element): SVGElement => {
  const n = document.createElementNS(NS, tag);
  n.setAttribute('class', cls);
  parent.append(n);
  return n;
};
const set = (n: Element, attrs: Record<string, number | string>) => {
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, typeof v === 'number' ? v.toFixed(1) : v);
};

export function trendChart(spec: ChartSpec): { el: HTMLElement; update(view: TrendView): void } {
  const value = h('span', { class: 'value' });
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('height', String(HEIGHT));
  svg.setAttribute('role', 'img');
  const band = make('rect', 'ch-band', svg);
  const [gridLayer, line] = [make('g', 'ch-grid', svg), make('path', 'ch-line', svg)];
  const [cursor, dot] = [make('line', 'ch-cursor', svg), make('circle', 'ch-dot', svg)];
  set(dot, { r: 4 });
  const el = h('figure', { class: 'chart' }, h('figcaption', null, h('span', null, h('strong', { text: spec.title }), spec.unit ? ` ${tr(spec.unit)}` : ''), value), h('div', { class: 'ch-box' }), h('p', { class: 'help', text: spec.normalText }));
  const box = el.querySelector('.ch-box')!;
  box.append(svg);

  let width = 320;
  let last: TrendView | null = null;
  let hoverX: number | null = null;
  let axisKey = '';
  const digits = (x: number) => formatNumber(x, spec.digits);

  function draw(): void {
    if (!last) return;
    const { from, to, t, v } = last;
    let [lo, hi] = [...spec.normal] as [number, number];
    for (const y of v) {
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
    const axis = niceAxis(lo, hi);
    const X = (s: number) => LEFT + ((s - from) / (to - from)) * (width - LEFT - RIGHT);
    const Y = (y: number) => TOP + (1 - (y - axis.min) / (axis.max - axis.min)) * PLOT;
    const key = `${width}|${axis.min}|${axis.max}|${from}|${to}`;
    if (key !== axisKey) {
      axisKey = key;
      set(svg, { width: String(width), viewBox: `0 0 ${width} ${HEIGHT}` });
      gridLayer.replaceChildren();
      const every = axis.ticks.length > 4 ? 2 : 1;
      axis.ticks.forEach((y, i) => {
        if (i % every) return;
        set(make('line', '', gridLayer), { x1: LEFT, x2: width - RIGHT, y1: Y(y), y2: Y(y) });
        const label = make('text', 'ch-y', gridLayer);
        set(label, { x: LEFT - 8, y: Y(y) + 5.5 });
        label.textContent = y.toLocaleString('en-GB', { maximumFractionDigits: 2 });
      });
      for (const k of timeTicks(from, to)) {
        const x = X(k.t);
        const label = make('text', 'ch-x', gridLayer);
        const half = k.label.length * 4.3;
        if (x + half > width) set(label, { x: width - 1, 'text-anchor': 'end' });
        else set(label, { x: Math.max(LEFT - 14 + half, x), 'text-anchor': 'middle' });
        set(label, { y: HEIGHT - 5 });
        setText(label, k.label);
        set(make('line', '', gridLayer), { x1: x, x2: x, y1: TOP + PLOT, y2: TOP + PLOT + 5 });
      }
      const [top, bottom] = [Y(Math.min(axis.max, spec.normal[1])), Y(Math.max(axis.min, spec.normal[0]))];
      set(band, { x: LEFT, width: width - LEFT - RIGHT, y: top, height: Math.max(1, bottom - top) });
    }
    line.setAttribute('d', t.map((s, i) => `${i ? 'L' : 'M'}${X(s).toFixed(1)},${Y(v[i]!).toFixed(1)}`).join(''));
    const n = t.length - 1;
    if (n < 0) return;
    let at = n;
    if (hoverX !== null) {
      const s = from + ((hoverX - LEFT) / (width - LEFT - RIGHT)) * (to - from);
      at = t.reduce((best, x, i) => (Math.abs(x - s) < Math.abs(t[best]! - s) ? i : best), 0);
    }
    const [x, y] = [X(t[at]!), Y(v[at]!)];
    set(dot, { cx: x, cy: y });
    set(cursor, { x1: x, x2: x, y1: TOP, y2: TOP + PLOT, visibility: hoverX === null ? 'hidden' : 'visible' });
    setText(value, hoverX === null ? digits(v[at]!) : `${clockText(t[at]!)}: ${digits(v[at]!)}`);
    setAttr(svg, 'aria-label', `${spec.title}. Now ${digits(v[n]!)}${spec.unit && ` ${spec.unit}`}. In this period between ${digits(Math.min(...v))} and ${digits(Math.max(...v))}. ${spec.normalText}`);
  }
  new ResizeObserver(([entry]) => {
    const w = Math.round(entry!.contentRect.width);
    if (w < 100 || w === width) return;
    width = w;
    draw();
  }).observe(box);
  svg.addEventListener('pointermove', (ev) => { hoverX = ev.offsetX; draw(); });
  svg.addEventListener('pointerleave', () => { hoverX = null; draw(); });
  return { el, update(view) { last = view; draw(); } };
}
