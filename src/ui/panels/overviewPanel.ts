/** The whole plant at a glance: key readings by section and the balance of what goes in and out. */
import { SECTIONS } from '../../data/equipment';
import type { SectionId } from '../../data/equipment';
import type { ItemReading, Sim } from '../../sim';
import type { App, Panel } from '../context';
import { h, setText } from '../dom';
import { icon, setIcon } from '../icons';
import { formatNumber, formatValue } from '../logic/format';
import { statusMark } from '../widgets';

interface Key { readonly section: SectionId; readonly label: string; readonly item: string; /** Label of the row in sim.itemReadings(item), so limits are defined in one place only */ readonly row: string }
const KEY_READINGS: readonly Key[] = [
  { section: 'feed', label: 'Feed going in', item: 'weighbridge', row: 'Feed per day' },
  { section: 'feed', label: 'Dry matter in the slurry', item: 'mixing-tank', row: 'Dry matter in slurry' },
  { section: 'digestion', label: 'Digester temperature', item: 'tt-primary', row: 'Temperature' },
  { section: 'digestion', label: 'Acidity (pH)', item: 'ph-primary', row: 'pH' },
  { section: 'digestion', label: 'Acid to alkalinity ratio', item: 'primary-digester', row: 'Acid to alkalinity ratio' },
  { section: 'digestion', label: 'Gas holder level', item: 'gas-holder', row: 'Level' },
  { section: 'cleaning', label: 'Hydrogen sulphide after cleaning', item: 'at-h2s', row: 'H2S after carbon' },
  { section: 'cleaning', label: 'Carbon used up', item: 'carbon-filter', row: 'Carbon used up' },
  { section: 'upgrading', label: 'Capacity in use', item: 'vpsa-valve-skid', row: 'Capacity in use' },
  { section: 'upgrading', label: 'Methane kept', item: 'vpsa-valve-skid', row: 'Methane kept' },
  { section: 'dispatch', label: 'Methane in the product', item: 'gas-analyser', row: 'Methane' },
  { section: 'dispatch', label: 'Hottest compressor stage', item: 'hp-compressor', row: 'Hottest stage' },
  { section: 'dispatch', label: 'Gas stored in cylinders', item: 'cbg-cascade', row: 'Fill' },
  { section: 'digestate', label: 'Liquid manure tank', item: 'liquid-tank', row: 'Level' },
  { section: 'digestate', label: 'Solids store', item: 'solids-store', row: 'Fill' },
  { section: 'safety', label: 'Gas burned in the flare', item: 'flare', row: 'Gas burned' },
  { section: 'safety', label: 'Gas in the air', item: 'gd-cleaning', row: 'Gas in air' },
];
function keyReading(sim: Sim, k: Key): ItemReading {
  const rows = sim.itemReadings(k.item);
  const row = rows.find((r) => r.label === k.row);
  if (!row) throw new Error(`${k.item} has no reading called ${k.row}`);
  // The flare row has its state on the flame, not on the flow
  return k.item === 'flare' ? { ...row, status: rows[0]!.status } : row;
}

export function overviewPanel(app: App): Panel {
  const { sim } = app;
  const stateIcon = icon('ok');
  const stateText = h('strong');
  const banner = h('p', { class: 'banner' }, stateIcon, stateText);
  const made = h('p', { class: 'lead' });
  const rows = KEY_READINGS.map((k) => {
    const [value, mark] = [h('span', { class: 'value' }), statusMark()];
    const b = h('button', { class: 'key-row', type: 'button', 'data-goto': k.item }, h('span', { class: 'key-label', text: k.label }), value, mark.el);
    b.addEventListener('click', () => app.select(k.item));
    return { k, b, value, mark };
  });

  /** Two pipes of equal length: what came in, and where it is now */
  const balance = (title: string, inWord: string, outWord: string) => {
    const [out, store, back, sentence, exact] = [h('span', { class: 'bar-out' }), h('span', { class: 'bar-store' }), h('span', { class: 'bar-store' }), h('p'), h('p', { class: 'help' })];
    const box = h('div', { class: 'balance' }, h('h4', { text: title }),
      h('div', { class: 'bar-row' }, h('span', { text: inWord }), h('div', { class: 'bar', 'aria-hidden': 'true' }, h('span', { class: 'bar-in' }), back)),
      h('div', { class: 'bar-row' }, h('span', { text: outWord }), h('div', { class: 'bar', 'aria-hidden': 'true' }, out, store)), sentence, exact);
    return { box, set(cameIn: number, left: number, stored: number, residual: number, say: (x: number) => string) {
      const total = Math.max(cameIn, cameIn - Math.min(0, stored), 1e-9);
      back.style.flexGrow = String(Math.max(0, -stored) / total);
      (back.previousElementSibling as HTMLElement).style.flexGrow = String(cameIn / total);
      out.style.flexGrow = String(left / total);
      store.style.flexGrow = String(Math.max(0, stored) / total);
      if (cameIn < 1e-6) {
        setText(sentence, 'Counting starts when the simulation runs.');
        setText(exact, '');
        return;
      }
      setText(sentence, `${say(cameIn)} came in and ${say(left)} went out. ${stored >= 0 ? `The other ${say(stored)} is still inside the plant.` : `The extra ${say(-stored)} came out of what was already stored.`}`);
      setText(exact, `Adds up to within ${Math.abs(residual) < 1e-6 ? '0.0001' : (Math.abs(residual) * 100).toFixed(4)}%.`);
    } };
  };
  const mass = balance('Total weight', 'Came in', 'Went out');
  const methane = balance('Methane', 'Made', 'Used');
  const fates = ([['Sold as compressed biogas', 'cbg'], ['Burned in the boiler', 'boiler'], ['Lost with the off-gas', 'offGas'], ['Burned in the flare', 'flare'], ['Escaped to the air', 'escaped']] as const)
    .map(([label, key]) => ({ key, value: h('span', { class: 'value' }), label }));

  const el = h('div', { class: 'scroll overview' }, banner, made,
    h('div', { class: 'key-list' }, ...SECTIONS.map((s) => h('section', { 'aria-label': s.name }, h('h3', { class: 'sec-title', text: s.name }), ...rows.filter((r) => r.k.section === s.id).map((r) => r.b)))),
    h('section', { class: 'block balance-card' }, h('h3', { class: 'sec-title', text: 'What goes in must come out' }),
      h('p', { class: 'help', text: 'Counted since the start. Nothing appears or disappears, so both pipes are always the same length.' }),
      h('p', { class: 'bar-key' }, h('i', { class: 'bar-in' }), 'came in ', h('i', { class: 'bar-out' }), 'went out ', h('i', { class: 'bar-store' }), 'in store'),
      mass.box, methane.box,
      h('h4', { text: 'Where the methane went' }), h('dl', { class: 'fates' }, ...fates.flatMap((f) => [h('dt', { text: f.label }), h('dd', null, f.value)]))));

  function update(): void {
    let [bad, alarms] = [0, 0];
    for (const r of rows) {
      const x = keyReading(sim, r.k);
      setText(r.value, formatValue(x.value, x.unit));
      r.mark.set(x.status);
      if (x.status !== 'ok') bad += 1;
      if (x.status === 'alarm') alarms += 1;
    }
    const active = app.alarms().active;
    const serious = active.some((a) => a.severity === 'alarm') || alarms > 0;
    const calm = !bad && !active.some((a) => a.severity !== 'notice');
    banner.className = `banner ${serious ? 'is-alarm' : calm ? 'is-ok' : 'is-warn'}`;
    setIcon(stateIcon, serious ? 'alarm' : calm ? 'ok' : 'warn');
    setText(stateText, calm ? 'The plant is running normally' : active[0] && active[0].severity !== 'notice' ? `${active[0].message}` : `${bad} ${bad === 1 ? 'reading needs' : 'readings need'} attention`);
    setText(made, `${formatValue(sim.readings.feedTotal, 'kg/day').replace(' kg/day', '')} tonnes of feed a day, ${formatNumber(sim.readings.cbgRate, 'kg/day')} kg of compressed biogas (CBG) a day.`);
    const b = sim.balanceCheck();
    mass.set(b.massIn, b.massOut, b.massStored, b.massResidual, (x) => (x >= 1000 ? `${formatNumber(x / 1000, 't/h')} t` : `${formatNumber(x, 'kg/day')} kg`));
    methane.set(b.ch4In, b.ch4Out, b.ch4Stored, b.ch4Residual, (x) => `${formatNumber(x, 'kg/day')} Nm³`);
    const o = sim.state.ledger.ch4Out;
    const byKey = { cbg: o.cbg, boiler: o.boiler, offGas: o.offGas, flare: o.flare, escaped: o.vent + o.leak };
    for (const f of fates) setText(f.value, b.ch4Out < 1e-6 ? '0%' : `${((100 * byKey[f.key]) / b.ch4Out).toFixed(1)}%`);
  }
  update();
  return { el, update };
}
