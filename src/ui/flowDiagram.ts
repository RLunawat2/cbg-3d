/** 2D flow diagram, drawn as SVG from the equipment data. `mountFlowDiagram` fills a container; call `dispose` to remove it. */
import { CONNECTIONS, connectionsOf, getConnection, getItem, SECTIONS } from '../data/equipment';
import type { Connection, EquipmentItem } from '../data/equipment';
import { ROLES } from '../data/content/roles';
import { fill, tr } from '../data/i18n';
import { MEDIA } from '../data/media';
import type { Flows } from '../sim';
import { BANDS, DIAGRAM, EDGES, NODE_H, NODE_W, NODES, SYMBOLS } from './flowLayout';
import { flowText } from './logic/format';
import { isConnection } from './store';
import './flowDiagram.css';

const NS = 'http://www.w3.org/2000/svg';
type Pt = readonly [number, number];

/** The box that stands for an item: its own, or its parent's (heating coils are drawn as part of their digester). */
export function drawnItem(itemId: string): string {
  const parent = getItem(itemId).parentId;
  if (!NODES[itemId] && parent && NODES[parent]) return parent;
  return itemId;
}

/** Point on a node's edge for a side such as 'r' or 't:-12'. */
export function anchor(itemId: string, side: string): Pt {
  const box = NODES[drawnItem(itemId)];
  if (!box) throw new Error(`${itemId} has no box on the flow diagram`);
  const [x, y, w = NODE_W, h = NODE_H] = box;
  const [s, off = '0'] = side.split(':');
  const o = Number(off);
  if (s === 'l') return [x - w / 2, y + o];
  if (s === 'r') return [x + w / 2, y + o];
  if (s === 't') return [x + o, y - h / 2];
  return [x + o, y + h / 2];
}

/** All corner points of a drawn line. */
export function edgePoints(connectionId: string): Pt[] {
  const q = getConnection(connectionId);
  const layout = EDGES[connectionId]!;
  const pts: Pt[] = [anchor(q.from.item, layout.from)];
  for (const step of (layout.path ?? '').split(' ').filter(Boolean)) {
    const [x, y] = pts[pts.length - 1]!;
    const v = Number(step.slice(1));
    pts.push(step.startsWith('x') ? [v, y] : [x, v]);
  }
  pts.push(anchor(q.to.item, layout.to));
  return pts.filter((v, i) => i === 0 || v[0] !== pts[i - 1]![0] || v[1] !== pts[i - 1]![1]);
}

/** Where each symbol sits on a line: a set distance along its longest straight part. */
export function symbolPositions(connectionId: string): { id: string; x: number; y: number; vertical: boolean }[] {
  const ids = getConnection(connectionId).inline.map((n) => n.item).filter((id) => id in SYMBOLS);
  const pts = edgePoints(connectionId);
  let best = 1;
  const len = (i: number) => Math.abs(pts[i]![0] - pts[i - 1]![0]) + Math.abs(pts[i]![1] - pts[i - 1]![1]);
  for (let i = 2; i < pts.length; i++) if (len(i) > len(best)) best = i;
  const [a, b] = [pts[best - 1]!, pts[best]!];
  return ids.map((id) => {
    const t = SYMBOLS[id]!;
    return { id, x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, vertical: a[0] === b[0] };
  });
}

/** Letters that take room of their own; Hindi vowel signs sit on their letter */
const size = (s: string): number => s.replace(/\p{Mn}/gu, '').length;
/** Split a name over at most two lines, as evenly as possible. */
export function wrapName(name: string, maxChars: number): string[] {
  if (size(name) <= maxChars) return [name];
  const words = name.split(' ');
  let best = [name];
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    if (Math.max(...pair.map(size)) < Math.max(...best.map(size))) best = pair;
  }
  return best;
}

/** Length of one dash and gap, and how long it takes to pass on a normal day. Matches stroke-dasharray in the CSS */
const [DASH, DASH_MS] = [22, 1100];

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent?: Element): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent?.append(node);
  return node;
}

type SymbolKind = 'valve' | 'check' | 'arrestor';
const symbolKind = (it: EquipmentItem): SymbolKind => (it.type === 'flame-arrestor' ? 'arrestor' : it.type === 'valve-check' ? 'check' : 'valve');
const SYMBOL_PATHS: Record<SymbolKind, string> = {
  valve: 'M-6,-4.5 L0,0 L-6,4.5 Z M6,-4.5 L0,0 L6,4.5 Z',
  check: 'M-5,-5 L4,0 L-5,5 Z M4,-5 h2 v10 h-2 Z',
  arrestor: 'M-5,-5 h2 v10 h-2 Z M-1,-5 h2 v10 h-2 Z M3,-5 h2 v10 h-2 Z',
};

export interface FlowDiagram {
  dispose(): void;
  /** With `line`, only that line of the item is lit */
  select(id: string | null, line?: string): void;
  /** Follow the simulation: dash speed and the flow in words */
  update(): void;
  /** Stops the moving dashes */
  setPaused(paused: boolean): void;
}
export interface FlowDiagramOptions {
  readonly flows: Flows;
  /** Called when the reader clicks an item or a line, so other views can follow */
  readonly onSelect: (id: string | null) => void;
  /** The reader wants the full explanation of what is selected */
  readonly onOpen: () => void;
}

export function mountFlowDiagram(container: HTMLElement, options: FlowDiagramOptions): FlowDiagram {
  const stop = new AbortController();
  const listen = { signal: stop.signal };
  const root = document.createElement('div');
  root.className = 'fd';
  const panel = document.createElement('div');
  panel.className = 'fd-panel';
  panel.setAttribute('aria-live', 'polite');
  const top = document.createElement('div');
  top.className = 'fd-top';
  top.append(panel);
  const view = document.createElement('div');
  view.className = 'fd-view';
  const svg = el('svg', { role: 'group', 'aria-label': tr('Flow diagram of the plant') }, view);
  const world = el('g', { 'font-size': DIAGRAM.fontSize }, svg);
  root.append(top, view);

  // Sections
  for (const section of SECTIONS) {
    const [x0, y0, x1, y1] = BANDS[section.id];
    el('rect', { class: 'fd-band', x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: 10 }, world);
    el('text', { class: 'fd-band-title', x: x0 + 12, y: y0 + 23 }, world).textContent = tr(section.name);
  }

  // Lines
  const lineEls = new Map<string, SVGGElement>();
  const dashes = new Map<string, { path: SVGPathElement; run: Animation }>();
  const lineLayer = el('g', {}, world);
  for (const q of CONNECTIONS) {
    if (!EDGES[q.id]) continue;
    const pts = edgePoints(q.id);
    const path = pts.map((v, i) => `${i ? 'L' : 'M'}${v[0]},${v[1]}`).join(' ');
    const colour = MEDIA[q.medium].colour;
    const g = el('g', { class: 'fd-line', 'data-line': q.id }, lineLayer);
    el('path', { class: 'casing', d: path }, g);
    const end = pts[pts.length - 1]!;
    const prev = pts[pts.length - 2]!;
    const [dx, dy] = [Math.sign(end[0] - prev[0]), Math.sign(end[1] - prev[1])];
    // Stop the line just short of the arrow tip so the point stays sharp
    const shaft = [...pts.slice(0, -1), [end[0] - dx * 7, end[1] - dy * 7] as const].map((v, i) => `${i ? 'L' : 'M'}${v[0]},${v[1]}`).join(' ');
    el('path', { class: 'stroke', d: shaft, stroke: colour }, g);
    const dash = el('path', { class: 'dash', d: shaft }, g);
    const run = dash.animate({ strokeDashoffset: [0, -DASH] }, { duration: DASH_MS, iterations: Infinity });
    dashes.set(q.id, { path: dash, run });
    el('path', { class: 'arrow', fill: colour, d: `M${end[0]},${end[1]} l${-dx * 10 - dy * 6},${-dy * 10 - dx * 6} l${dy * 12},${dx * 12} Z` }, g);
    el('path', { class: 'hit', d: path }, g);
    lineEls.set(q.id, g);
  }

  // Items and symbols
  const itemEls = new Map<string, SVGGElement>();
  const makeItem = (id: string, x: number, y: number): SVGGElement => {
    const it = getItem(id);
    const g = el('g', { class: 'fd-item', 'data-item': id, tabindex: 0, role: 'button', 'aria-label': tr(it.name), transform: `translate(${x} ${y})` }, world);
    itemEls.set(id, g);
    return g;
  };
  for (const [id, [x, y, w = NODE_W, h = NODE_H]] of Object.entries(NODES)) {
    const g = makeItem(id, x, y);
    el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 7 }, g);
    const rows = wrapName(tr(getItem(id).name.replace(/^VPSA vessel/, 'Vessel')), Math.floor((w - 8) / 9));
    rows.forEach((row, i) => (el('text', { x: 0, y: 6 + (i - (rows.length - 1) / 2) * 19 }, g).textContent = row));
  }
  for (const id of lineEls.keys())
    for (const s of symbolPositions(id)) {
      const g = makeItem(s.id, s.x, s.y);
      el('circle', { r: 10 }, g);
      el('path', { d: SYMBOL_PATHS[symbolKind(getItem(s.id))], transform: s.vertical ? 'rotate(90)' : '' }, g);
    }
  const [sx, sy] = [BANDS.safety[0], BANDS.safety[3]];
  const note = el('text', { class: 'fd-band-title', x: sx + 12, y: sy - 44, 'font-weight': 400 }, world);
  ['Gas detectors, emergency stops, hydrants, cables, drains and', 'instrument air are left out here to keep the drawing clear.'].forEach((t, i) => (el('tspan', { x: sx + 12, dy: i ? 21 : 0 }, note).textContent = tr(t)));

  // Legend
  const legend = document.createElement('ul');
  legend.className = 'fd-legend';
  const addLegend = (mark: Element, text: string) => {
    const li = document.createElement('li');
    li.append(mark, tr(text));
    legend.append(li);
  };
  for (const medium of Object.values(MEDIA)) {
    if (![...lineEls.keys()].some((id) => getConnection(id).medium === medium.id)) continue;
    const swatch = document.createElement('i');
    swatch.style.background = medium.colour;
    addLegend(swatch, medium.name);
  }
  for (const [kind, text] of [['valve', 'Valve'], ['check', 'One-way valve'], ['arrestor', 'Flame arrestor']] as const) {
    const s = el('svg', { viewBox: '-11 -11 22 22', 'aria-hidden': 'true' });
    el('circle', { r: 10, fill: '#f7f8f5', stroke: '#27302c', 'stroke-width': 1.5 }, s);
    el('path', { d: SYMBOL_PATHS[kind], fill: '#27302c' }, s);
    addLegend(s, text);
  }
  root.append(legend);
  container.replaceChildren(root);

  // Details panel and highlighting
  let selected: string | null = null;
  let onlyLine: string | undefined;
  const sectionName = (it: EquipmentItem) => SECTIONS.find((s) => s.id === it.section)!.name;
  const paragraph = (cls: string, text: string) => {
    const n = document.createElement('p');
    n.className = cls;
    n.textContent = tr(text);
    return n;
  };
  let shownLine: Connection | null = null;
  const live = document.createElement('span');
  live.className = 'fd-live';
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'fd-more';
  more.textContent = tr('Full explanation');
  more.addEventListener('click', () => options.onOpen(), listen);
  function show(id: string | null): void {
    const line = isConnection(id) ? getConnection(id) : null;
    const lines = line ? [line] : id ? connectionsOf(id) : [];
    const box = id && !line ? drawnItem(id) : id;
    const litLines = new Set(onlyLine && id === selected ? [onlyLine] : lines.map((q) => q.id));
    const litItems = new Set(lines.flatMap((q) => [drawnItem(q.from.item), drawnItem(q.to.item), ...q.inline.map((n) => n.item)]));
    // Something that is not on the drawing, such as a hydrant, dims nothing
    world.classList.toggle('has-focus', box !== null && (itemEls.has(box) || lineEls.has(box)));
    for (const [key, g] of lineEls) g.classList.toggle('is-lit', litLines.has(key));
    for (const [key, g] of itemEls) {
      g.classList.toggle('is-lit', litItems.has(key));
      g.classList.toggle('is-active', key === box);
    }
    shownLine = line;
    const title = document.createElement('strong');
    const head = document.createElement('div');
    head.append(title);
    if (!id) {
      title.textContent = tr('Follow the flow from left to right');
      head.append(paragraph('', 'Point at any box, symbol or line to see what it does. Click to keep it selected. Drag to move, scroll to zoom.'));
      panel.replaceChildren(head);
      return;
    }
    if (line) {
      title.textContent = tr(line.name);
      head.append(live, paragraph('', `${MEDIA[line.medium].name}. ${MEDIA[line.medium].note}.`));
      panel.replaceChildren(head, paragraph('fd-links', fill('From {x} to {y}.', { x: getItem(line.from.item).name, y: getItem(line.to.item).name })));
    } else {
      const it = getItem(id);
      title.textContent = tr(it.name);
      head.append(`${it.tag ? `, ${it.tag}` : ''}, ${tr(sectionName(it))}`, paragraph('', ROLES[id] ?? ''));
      const names = (pick: (q: Connection) => string, keep: (q: Connection) => boolean) => [...new Set(lines.filter(keep).map((q) => getItem(drawnItem(pick(q))).name))].join(', ');
      const into = names((q) => q.from.item, (q) => drawnItem(q.to.item) === id);
      const outOf = names((q) => q.to.item, (q) => drawnItem(q.from.item) === id);
      const on = it.inline ? fill('Sits on: {x}.', { x: getConnection(it.inline.connectionId).name }) : it.parentId ? fill('Part of: {x}.', { x: getItem(it.parentId).name }) : '';
      panel.replaceChildren(head, paragraph('fd-links', [into && fill('Comes from: {x}.', { x: into }), outOf && fill('Goes to: {x}.', { x: outOf }), on].filter(Boolean).join('  ')));
    }
    if (id === selected) panel.append(more);
    panel.scrollTop = 0;
    showFlow();
  }
  const showFlow = () => {
    if (shownLine) live.textContent = tr(flowText(options.flows[shownLine.flowKey]));
  };
  function select(id: string | null, line?: string): void {
    selected = id;
    onlyLine = line;
    if (line) touched = false; // led by the tour: bring it into view
    show(id);
    if (!touched) fit();
  }
  const targetId = (ev: Event): string | null => {
    const hit = (ev.target as Element).closest<SVGGElement>('[data-item],[data-line]');
    return hit ? (hit.dataset.item ?? hit.dataset.line ?? null) : null;
  };

  // Zoom and pan. The first view fits the window but never shrinks text below 16 px.
  let [scale, tx, ty] = [1, 0, 0];
  const minScale = 16 / DIAGRAM.fontSize;
  let touched = false;
  const apply = () => world.setAttribute('transform', `translate(${tx} ${ty}) scale(${scale})`);
  function fit(): void {
    const { clientWidth: w, clientHeight: h } = view;
    if (!w || !h) return;
    scale = Math.max(minScale, Math.min(w / DIAGRAM.width, h / DIAGRAM.height, 1.8));
    tx = Math.max(0, (w - DIAGRAM.width * scale) / 2);
    // Too narrow for the whole drawing: keep the selected box in view
    const lit = selected && !isConnection(selected) ? NODES[drawnItem(selected)] : undefined;
    if (lit) tx = Math.min(tx, Math.max(w - DIAGRAM.width * scale, w / 2 - lit[0] * scale));
    ty = Math.max(0, (h - DIAGRAM.height * scale) / 2);
    if (lit) ty = Math.min(ty, Math.max(h - DIAGRAM.height * scale, h / 2 - lit[1] * scale));
    apply();
  }
  function zoomBy(factor: number, cx = view.clientWidth / 2, cy = view.clientHeight / 2): void {
    const next = Math.min(4, Math.max(0.4, scale * factor));
    tx = cx - ((cx - tx) * next) / scale;
    ty = cy - ((cy - ty) * next) / scale;
    scale = next;
    touched = true;
    apply();
  }
  const zoomBar = document.createElement('div');
  zoomBar.className = 'fd-zoom';
  for (const [text, label, run] of [
    ['−', 'Zoom out', () => zoomBy(1 / 1.25)],
    ['Fit', 'Fit to window', () => { touched = false; fit(); }],
    ['+', 'Zoom in', () => zoomBy(1.25)],
  ] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = tr(text);
    b.setAttribute('aria-label', tr(label));
    b.addEventListener('click', run, listen);
    zoomBar.append(b);
  }
  top.append(zoomBar);

  let drag: { x: number; y: number; tx: number; ty: number; moved: boolean } | null = null;
  svg.addEventListener('pointerdown', (ev) => (drag = { x: ev.clientX, y: ev.clientY, tx, ty, moved: false }), listen);
  window.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    const [dx, dy] = [ev.clientX - drag.x, ev.clientY - drag.y];
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = touched = true;
    view.classList.add('is-dragging');
    tx = drag.tx + dx;
    ty = drag.ty + dy;
    apply();
  }, listen);
  const endDrag = () => {
    drag = null;
    view.classList.remove('is-dragging');
  };
  window.addEventListener('pointerup', (ev) => {
    const wasClick = drag && !drag.moved;
    endDrag();
    if (!wasClick) return;
    const id = targetId(ev);
    select(id);
    options.onSelect(id);
  }, listen);
  window.addEventListener('pointercancel', endDrag, listen);
  svg.addEventListener('pointerover', (ev) => !drag && show(targetId(ev) ?? selected), listen);
  svg.addEventListener('pointerleave', () => !drag && show(selected), listen);
  svg.addEventListener('focusin', (ev) => show(targetId(ev)), listen);
  svg.addEventListener('focusout', () => show(selected), listen);
  svg.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') select(null);
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault();
    const id = targetId(ev);
    select(id);
    options.onSelect(id);
  }, listen);
  view.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const box = view.getBoundingClientRect();
    zoomBy(Math.exp(-ev.deltaY * 0.0012), ev.clientX - box.left, ev.clientY - box.top);
  }, { signal: stop.signal, passive: false });
  const resize = new ResizeObserver(() => !touched && fit());
  resize.observe(view);

  show(null);
  fit();
  let paused = false;
  return {
    select,
    update() {
      for (const [id, { path, run }] of dashes) {
        const { fraction } = options.flows[getConnection(id).flowKey];
        path.classList.toggle('is-idle', fraction < 0.01);
        run.updatePlaybackRate(paused ? 0 : fraction);
      }
      showFlow();
    },
    setPaused(on) {
      paused = on;
      this.update();
    },
    dispose() {
      stop.abort();
      resize.disconnect();
      root.remove();
    },
  };
}
