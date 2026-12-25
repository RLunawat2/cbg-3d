/** Everything about one machine, valve, meter or pipe. Same order for every item: basics first, detail behind "Learn more". */
import { FAULT_TEXT } from '../../data/content/faults';
import { getConnection, getItem, hasClearBody, SECTIONS } from '../../data/equipment';
import type { Connection, EquipmentItem } from '../../data/equipment';
import { fill } from '../../data/i18n';
import { MEDIA } from '../../data/media';
import { FAULT_IDS, FAULTS } from '../../sim';
import type { App, Panel } from '../context';
import { button, h, newId, setAttr, setText } from '../dom';
import { EXPLANATIONS } from '../explain';
import { ROLES } from '../../data/content/roles';
import { icon } from '../icons';
import { flowText, formatNumber } from '../logic/format';
import { childrenOf, inOut, parentOf } from '../logic/inOut';
import type { FlowRow } from '../logic/inOut';
import { isConnection, isItem } from '../store';
import { heading, link, readingList } from '../widgets';

const sectionName = (it: EquipmentItem) => SECTIONS.find((s) => s.id === it.section)!.name;
const KIND: Readonly<Record<Connection['kind'], string>> = { pipe: 'Pipe', chute: 'Chute', conveyor: 'Conveyor', haul: 'Road', hose: 'Hose', cable: 'Cable' };
const words = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(', ');

export function itemPanel(app: App): Panel {
  const el = h('div', { class: 'item' });
  let updaters: (() => void)[] = [];
  let shown: string | null = null;
  let pinned: string | null = null;

  /** Buttons that jump to a part of a long page */
  const jumpBar = (sections: readonly (readonly [string, HTMLElement])[]) => h('nav', { class: 'jump', 'aria-label': 'Parts of this page' }, ...sections.map(([text, target]) => {
    const b = h('button', { type: 'button', text });
    b.addEventListener('click', () => {
      target.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      target.querySelector<HTMLElement>('.sec-title')?.focus({ preventScroll: true });
    });
    return b;
  }));
  const block = (title: string, cls: string, ...kids: (Node | string | null)[]) => {
    const t = heading(title, newId('sec'));
    return h('section', { class: `block ${cls}`, 'aria-labelledby': t.id }, t, ...kids);
  };

  function flowRow(r: FlowRow, into: boolean): HTMLElement {
    const { connection: q } = r;
    const m = MEDIA[q.medium];
    const flow = h('span', { class: 'flow-value' });
    updaters.push(() => setText(flow, flowText(app.sim.flows[q.flowKey])));
    const row = h('li', { class: `pipe-row${into ? ' is-in' : ' is-out'}`, style: `--c:${m.colour}`, 'data-connection': q.id },
      h('span', { class: `pipe-mark${m.kind === 'energy' ? ' is-cable' : ''}`, 'aria-hidden': 'true' }),
      h('div', { class: 'pipe-text' }, link(app, q.id, m.name), h('div', { class: 'pipe-end' }, into ? 'from ' : 'to ', link(app, r.other.id), r.via ? fill(', through {x}', { x: r.via.name.toLowerCase() }) : '')),
      flow);
    const light = (on: boolean) => () => app.plant()?.highlightConnection(on ? q.id : null);
    row.addEventListener('pointerenter', light(true));
    row.addEventListener('pointerleave', light(false));
    row.addEventListener('focusin', light(true));
    row.addEventListener('focusout', light(false));
    return row;
  }

  function viewButtons(id: string): HTMLElement {
    const plant = app.plant();
    const box = h('div', { class: 'view-buttons' });
    box.append(button(app.store.state.view === 'plant' ? 'Fly to it' : plant ? 'See it in 3D' : 'Show on the diagram', () => app.flyTo(id), { class: 'btn' }, icon('fly')));
    if (isItem(id) && hasClearBody(getItem(id))) box.append(h('p', { class: 'help', text: 'The body is drawn see-through in this model, so you can look inside without opening it.' }));
    const can = plant?.abilities(id);
    if (!can?.cutaway && !can?.exploded) return box; // valves and meters without an inside to show
    const sliderId = newId('apart');
    const cut = button('Cutaway', () => { app.setOpened(id, { cutaway: !app.opened(id).cutaway }); sync(); }, { class: 'btn toggle', title: 'Opens one side, so you can look inside' }, icon('part'));
    const apart = h('input', { type: 'range', id: sliderId, min: 0, max: 100, step: 1 });
    const amount = h('span', { class: 'value' });
    apart.addEventListener('input', () => { app.setOpened(id, { exploded: Number(apart.value) / 100 }); sync(); });
    const sync = () => {
      const o = app.opened(id);
      setAttr(cut, 'aria-pressed', String(o.cutaway));
      const pct = Math.round(o.exploded * 100);
      if (Number(apart.value) !== pct) apart.value = String(pct);
      apart.style.setProperty('--at', String(o.exploded));
      const text = pct === 0 ? 'Together' : pct === 100 ? 'Fully apart' : `${pct}% apart`;
      setText(amount, text);
      setAttr(apart, 'aria-valuetext', text);
    };
    sync();
    if (can.cutaway) box.append(cut);
    if (can.exploded) box.append(h('div', { class: 'apart' }, h('label', { for: sliderId, text: 'Take apart' }), h('div', { class: 'range' }, apart), amount));
    return box;
  }

  const topBar = (name: string, sub: string, extra: HTMLElement | null) => {
    const close = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close and show the plant overview', title: 'Close' }, icon('close'));
    close.addEventListener('click', () => app.select(null));
    return h('header', { class: 'item-head' }, h('div', { class: 'item-title' }, h('h2', { text: name, tabindex: '-1' }), close), h('p', { class: 'sub', text: sub }), extra);
  };

  function drawItem(id: string): void {
    const it = getItem(id);
    const e = EXPLANATIONS[id];
    const parent = parentOf(id);
    const kids = childrenOf(id);
    const flows = inOut(id);
    const readings = readingList(fill('Live values of {x}', { x: it.name }));
    updaters.push(() => readings.set(app.sim.itemReadings(id)));

    const purpose = block('What it is for', 'purpose', h('p', { class: 'lead', text: e?.purpose ?? ROLES[id] }), e?.likeThis ? h('p', { class: 'like' }, h('strong', { text: 'Think of it as: ' }), e.likeThis) : null);
    const live = block('Live values', 'live', readings.el);
    const how = e?.steps.length ? block('How it works, step by step', 'how', h('ol', { class: 'steps' }, ...e.steps.map((s) => h('li', { text: s })))) : null;

    const partRows = (e?.parts ?? []).map((p) => {
      const b = h('button', { class: 'part', type: 'button', 'aria-pressed': 'false', 'data-part': p.key }, h('strong', { text: p.name }), h('span', { text: p.does }));
      const lit = (key: string | null) => app.plant()?.highlightPart(id, key);
      b.addEventListener('pointerenter', () => lit(p.key));
      b.addEventListener('focus', () => lit(p.key));
      b.addEventListener('pointerleave', () => lit(pinned));
      b.addEventListener('blur', () => lit(pinned));
      b.addEventListener('click', () => {
        pinned = pinned === p.key ? null : p.key;
        lit(pinned ?? p.key);
        for (const x of el.querySelectorAll('.part')) setAttr(x, 'aria-pressed', String((x as HTMLElement).dataset.part === pinned));
      });
      return h('li', null, b);
    });
    const parts = partRows.length || kids.length ? block('Parts', 'parts',
      partRows.length && app.plant() ? h('p', { class: 'help', text: 'Point at a part to see it in the 3D view. Press it to keep it marked.' }) : null,
      partRows.length ? h('ul', { class: 'part-list' }, ...partRows) : null,
      kids.length ? h('div', { class: 'fitted' }, h('p', { text: 'Fitted here, each with its own page:' }), h('ul', null, ...kids.map((k) => h('li', null, link(app, k.id))))) : null) : null;

    const list = (title: string, rows: readonly FlowRow[], into: boolean) => (rows.length ? h('div', { class: 'flow-group' }, h('h4', { text: title }), h('ul', { class: 'pipe-list' }, ...rows.map((r) => flowRow(r, into)))) : null);
    const inout = block('What goes in and out', 'inout',
      flows.on ? h('p', null, 'It sits on this line: ', link(app, flows.on.id), '.') : null, flows.note ? h('p', { text: flows.note }) : null, e?.flowNote ? h('p', { text: e.flowNote }) : null,
      list('Going in', flows.into, true), list('Coming out', flows.outOf, false));

    const faults = FAULT_IDS.filter((f) => FAULTS[f].itemId === id || FAULTS[f].items.includes(id));
    const tryIt = faults.length ? h('div', { class: 'try' }, h('p', { text: 'Try it in the model:' }), ...faults.map((f) => button(FAULT_TEXT[f].name, () => app.openFault(f), { class: 'btn quiet' }, icon('play')))) : null;
    const failures = (e?.failures ?? []).map((f) => h('div', { class: 'failure' }, h('h4', { text: f.name }), h('dl', null,
      ...([['You notice', f.sign], ['Usual cause', f.cause], ['What to do', f.action]] as const).flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })]))));
    const wrong = failures.length || tryIt ? block('What can go wrong', 'wrong', ...failures, tryIt) : null;
    const removed = e?.ifRemoved ? block('What if it were removed?', 'removed', h('p', { text: e.ifRemoved })) : null;
    const more = e?.learnMore.length ? h('details', { class: 'more' }, h('summary', null, icon('down'), h('span', { text: 'Learn more' })), ...e.learnMore.flatMap((m) => [h('h4', { text: m.title }), h('p', { text: m.text })])) : null;

    const jumps = ([['Live', live], ['How', how], ['Parts', parts], ['In/out', inout], ['Problems', wrong], ['More', more]] as const).filter((x): x is typeof x & readonly [string, HTMLElement] => x[1] !== null);
    el.replaceChildren(
      h('div', { class: 'item-top' },
        topBar(it.name, words(it.tag, sectionName(it)), parent ? h('p', { class: 'sub' }, 'Part of ', link(app, parent.id)) : null),
        viewButtons(id), jumpBar(jumps)),
      h('div', { class: 'scroll item-body', tabindex: '-1' }, ...[purpose, live, how, parts, inout, wrong, removed, more].filter((x) => x !== null)));
  }

  function drawConnection(id: string): void {
    const q = getConnection(id);
    const m = MEDIA[q.medium];
    const flow = h('span', { class: 'value big' });
    const share = h('p', { class: 'help' });
    updaters.push(() => {
      const f = app.sim.flows[q.flowKey];
      setText(flow, flowText(f));
      setText(share, f.unit === 'on' || f.unit === 'kW' ? '' : f.value < 0.0005 ? 'This line is there for when it is needed.' : q.flowKey.startsWith('vpsa') || q.flowKey === 'letDownGas' || q.flowKey === 'vacuumGas' ? 'The four vessels take turns, so this is the average.' : `About ${formatNumber(f.fraction * 100, 'kg/day')}% of its usual full flow.`);
    });
    const ends = h('ol', { class: 'route', style: `--c:${m.colour}` },
      h('li', { class: 'route-end' }, h('span', { text: 'From ' }), link(app, q.from.item)),
      ...q.inline.map((n) => h('li', null, link(app, n.item))),
      h('li', { class: 'route-end' }, h('span', { text: 'To ' }), link(app, q.to.item)));
    el.replaceChildren(
      h('div', { class: 'item-top' }, topBar(q.name, words(KIND[q.kind], `${formatNumber(q.length, 'kg/day')} m long`, q.kind === 'pipe' || q.kind === 'hose' ? `${q.dn} mm wide` : false), null),
        viewButtons(id)),
      h('div', { class: 'scroll item-body' },
        block('What flows here', 'purpose', h('p', { class: 'medium', style: `--c:${m.colour}` }, h('span', { class: 'pipe-mark', 'aria-hidden': 'true' }), h('strong', { text: m.name })), h('p', { class: 'lead', text: `${m.note}.` })),
        block('Flow now', 'live', flow, share),
        block('From, to, and what is on the way', 'inout', ends)));
  }

  function draw(): void {
    const id = app.store.state.selected;
    const hadFocus = el.contains(document.activeElement);
    updaters = [];
    pinned = null;
    if (shown && shown !== id && isItem(shown)) app.plant()?.highlightPart(shown, null);
    app.plant()?.highlightConnection(null);
    shown = id;
    if (isItem(id)) drawItem(id);
    else if (isConnection(id)) drawConnection(id);
    else el.replaceChildren();
    for (const u of updaters) u();
    // A followed link disappears with the old page: move the keyboard to the new title
    if (hadFocus) el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }
  app.store.subscribe((_s, changed) => (changed.has('selected') || changed.has('view')) && draw());
  draw();
  return { el, update: () => { for (const u of updaters) u(); } };
}
