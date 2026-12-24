/** Five charts that show how the plant changes over time. */
import { d } from '../../data/design';
import type { ReadingKey, Sim } from '../../sim';
import type { App, Panel } from '../context';
import { trendChart } from '../chart';
import type { ChartSpec } from '../chart';
import { h, newId, setText } from '../dom';
import { formatNumber } from '../logic/format';
import { SPAN_WORDS, spanFor, SPANS } from '../logic/trends';
import type { Span } from '../logic/trends';

export const TREND_KEYS = ['ch4Made', 'primaryPH', 'vfaRatio', 'holderLevel', 'cbgRate'] as const satisfies readonly ReadingKey[];
/** Shaded either side of a normal day, as a share of it. A choice for the drawing, not a plant limit */
const AROUND = 0.1;

function chartSpecs(sim: Sim): ChartSpec[] {
  const near = (x: number): [number, number] => [x * (1 - AROUND), x * (1 + AROUND)];
  const { ch4Made, cbgRate } = sim.readings;
  const say = (x: number) => formatNumber(x, 'kg/day');
  return [
    { key: 'ch4Made', title: 'Methane made', unit: 'Nm³ a day', digits: 'kg/day', normal: near(ch4Made), normalText: `Shaded: close to a normal day (about ${say(ch4Made)})` },
    { key: 'primaryPH', title: 'Digester acidity', unit: 'pH', digits: 'pH', normal: [7, 7.5], normalText: 'Shaded: healthy. Lower means more acidic' },
    { key: 'vfaRatio', title: 'Acid to alkalinity ratio', unit: '', digits: 'ratio', normal: [0, d('vfaAlkAlarm')], normalText: `Shaded: healthy, below ${d('vfaAlkAlarm')}. This warns before the pH does` },
    { key: 'holderLevel', title: 'Gas holder level', unit: '%', digits: '%', normal: [15, 100 * d('flareStartLevel')], normalText: `Shaded: normal. Above ${formatNumber(100 * d('flareStartLevel'), 'kg/day')}% the flare lights` },
    { key: 'cbgRate', title: 'Compressed biogas made', unit: 'kg a day', digits: 'kg/day', normal: near(cbgRate), normalText: `Shaded: close to a normal day (about ${say(cbgRate)})` },
  ];
}
export function trendsPanel(app: App): Panel {
  const specs = chartSpecs(app.sim);
  const charts = specs.map((s) => ({ s, c: trendChart(s) }));
  const id = newId('span');
  const auto = h('option', { value: 'auto', text: 'Automatic' });
  const select = h('select', { id }, auto, ...SPANS.map((s) => h('option', { value: String(s), text: `Last ${SPAN_WORDS[s]}` })));
  select.addEventListener('change', () => update());
  const el = h('div', { class: 'scroll trends' }, h('div', { class: 'span-pick' }, h('label', { for: id, text: 'Time shown' }), select), ...charts.map((x) => x.c.el));
  function update(): void {
    const suited = spanFor(app.sim.controls.timeSpeed);
    setText(auto, `Automatic (${SPAN_WORDS[suited]})`);
    const span = select.value === 'auto' ? suited : (Number(select.value) as Span);
    for (const { s, c } of charts) c.update(app.trends.view(s.key, span));
  }
  return { el, update };
}
