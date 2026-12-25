/** Puts the page together: header, side panels, 3D view or flow diagram, bottom bar, and the one simulation behind them all. */
import type { PlantView } from '../scene/api';
import { createSim } from '../sim';
import type { FaultId } from '../sim';
import { inHindi, tr } from '../data/i18n';
import { bottomBar } from './bottomBar';
import type { App, Opened, SelectOptions } from './context';
import { button, h, setAttr, setText, show } from './dom';
import { mountFlowDiagram } from './flowDiagram';
import { openHelp } from './help';
import { icon } from './icons';
import { createAlarmFeed } from './logic/alarmFeed';
import { createTick } from './logic/loop';
import { TrendStore } from './logic/trends';
import { alarmsPanel } from './panels/alarmsPanel';
import { controlsPanel } from './panels/controlsPanel';
import { equipmentList } from './panels/equipmentList';
import { faultsPanel } from './panels/faultsPanel';
import { itemPanel } from './panels/itemPanel';
import { overviewPanel } from './panels/overviewPanel';
import { TREND_KEYS, trendsPanel } from './panels/trendsPanel';
import { EXPLANATIONS } from './explain';
import { loadPlantView } from './plantView';
import { loadSettings, saveSettings } from './settings';
import { sidePanel } from './sidePanel';
import type { LeftTab, RightTab, UiState } from './store';
import { createStore, isItem, parseHash, toHash } from './store';
import { plantStage } from './stage';
import { guidedTour } from './tour';

/** Below this window width only one side panel is open at a time */
const NARROW = 1180;
/** From this width the diagram and one panel fit side by side */
const WIDE = 1700;
const TOAST_MS = 5000;

export function startApp(root: HTMLElement): App {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fromAddress = parseHash(location.hash);
  const sim = createSim();
  const store = createStore({
    view: fromAddress.view ?? 'plant', selected: null, leftTab: 'equipment', rightTab: 'overview',
    open: { plant: { left: true, right: innerWidth >= NARROW }, diagram: { left: false, right: false } },
    simPaused: false, mode: 'orbit', settings: loadSettings(reducedMotion),
  });
  const trends = new TrendStore(TREND_KEYS);
  const feed = createAlarmFeed();
  let alarms = feed(sim.state, performance.now());
  let plant: PlantView | null = null;
  const opened = new Map<string, Opened>();
  const toast = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite', hidden: true });
  const alarmVoice = h('div', { class: 'sr', 'aria-live': 'polite' });
  let toastTimer = 0;

  /** Open one side in the current view; on a narrow window the other one makes room */
  const openSide = (side: 'left' | 'right'): Pick<UiState, 'open'> => {
    const { open, view } = store.state;
    const other = side === 'left' ? 'right' : 'left';
    return { open: { ...open, [view]: { ...open[view], [side]: true, ...(innerWidth < NARROW ? { [other]: false } : {}) } } };
  };
  const closeSide = (side: 'left' | 'right') => {
    const { open, view } = store.state;
    store.set({ open: { ...open, [view]: { ...open[view], [side]: false } } });
  };

  const app: App = {
    sim, store, trends, alarms: () => alarms, plant: () => plant,
    select(id, { fly = true, reveal = true, pipe }: SelectOptions = {}) {
      const { rightTab, view } = store.state;
      store.set({ selected: id, rightTab: id ? 'item' : rightTab === 'item' ? 'overview' : rightTab, ...(id && reveal ? openSide('right') : {}) });
      plant?.select(id);
      diagram.select(id, pipe);
      if (pipe) plant?.highlightConnection(pipe);
      if (id && fly && view === 'plant') plant?.flyTo(id);
    },
    flyTo(id) {
      store.set({ view: plant ? 'plant' : 'diagram' });
      app.select(id);
    },
    opened: (id) => opened.get(id) ?? { cutaway: false, exploded: 0 },
    setOpened(id, patch) {
      const before = app.opened(id);
      const next = { ...before, ...patch };
      opened.set(id, next);
      if (store.state.view !== 'plant' && patch.cutaway !== false) app.flyTo(id);
      if (patch.cutaway !== undefined) plant?.setCutaway(id, next.cutaway);
      if (patch.exploded !== undefined) plant?.setExploded(id, next.exploded);
      // Go to the side that opens; and the pieces need more room than the machine, so step back once when they start to move
      if ((next.cutaway && !before.cutaway) || (next.exploded && !before.exploded)) plant?.flyTo(id);
    },
    setSpeed(simPerReal) {
      sim.setControl('timeSpeed', simPerReal);
      refresh();
    },
    openFault(id) {
      faults.open(id as FaultId);
      store.set({ leftTab: 'faults', ...openSide('left') });
    },
    restart() {
      sim.reset();
      trends.clear();
      refresh();
      app.say('The plant is back to a normal first day.');
    },
    say(message) {
      clearTimeout(toastTimer);
      setText(toast, message);
      show(toast, true);
      toastTimer = window.setTimeout(() => show(toast, false), TOAST_MS);
    },
    touched() {
      if (store.state.simPaused) app.say('The simulation is paused. Press Play to see the effect.');
    },
  };

  // ---- parts of the page
  const [faults, equipment, bottom, stage] = [faultsPanel(app), equipmentList(app), bottomBar(app), plantStage(app)];
  const left = sidePanel<LeftTab>('left', 'Equipment, controls and faults', [
    { id: 'equipment', label: 'Equipment', panel: equipment }, { id: 'controls', label: 'Controls', panel: controlsPanel(app) }, { id: 'faults', label: 'Faults', panel: faults },
  ], { pick: (id) => store.set({ leftTab: id, ...openSide('left') }), close: () => closeSide('left') });
  const right = sidePanel<RightTab>('right', 'Details', [
    { id: 'item', label: 'Machine', panel: itemPanel(app) }, { id: 'overview', label: 'Overview', panel: overviewPanel(app) },
    { id: 'trends', label: 'Trends', panel: trendsPanel(app) }, { id: 'alarms', label: 'Alarms', panel: alarmsPanel(app) },
  ], { pick: (id) => store.set({ rightTab: id, ...openSide('right') }), close: () => closeSide('right') });

  const diagramHost = h('div', { class: 'diagram-stage' });
  const views = ([['plant', '3D plant'], ['diagram', 'Flow diagram']] as const).map(([view, text]) => ({ view, b: button(text, () => store.set({ view }), { class: 'btn' }) }));
  const tour = guidedTour(app);
  // shortcut: the page loads again, so the plant restarts; keep the plant with sim.snapshot() if learners switch often
  const other = inHindi() ? 'en' : 'hi';
  const language = button(other === 'hi' ? 'हिन्दी' : 'English', () => { store.set({ settings: { ...store.state.settings, lang: other } }); location.reload(); }, { class: 'btn', lang: other, title: 'Changes the language. The plant starts again on day 1' });
  const header = h('header', { class: 'app-header' }, h('h1', { text: 'CBG Plant Explorer' }), h('div', { class: 'segment', role: 'group', 'aria-label': 'View' }, ...views.map((v) => v.b)),
    h('p', { id: 'edu-label', text: 'Educational model. Not for design or safety use.' }), h('div', { class: 'header-tools' }, tour.button, language, button('Help', () => openHelp(root), { class: 'btn' }, icon('help'))));
  const main = h('main', { class: 'stage' }, stage.el, diagramHost, tour.offer, toast);
  for (const touch of ['pointerdown', 'wheel']) main.addEventListener(touch, () => tour.hold(), { passive: true });
  root.replaceChildren(header, h('div', { class: 'work' }, left.el, tour.card, main, right.el), bottom.el, alarmVoice);
  const diagram = mountFlowDiagram(diagramHost, {
    flows: sim.flows,
    onSelect: (id) => app.select(id, { fly: false, reveal: innerWidth >= WIDE || store.state.open.diagram.right }),
    onOpen: () => store.set({ rightTab: 'item', ...openSide('right') }),
  });

  // ---- keeping everything in step
  const syncMotion = () => {
    const { simPaused, settings, view } = store.state;
    const still = simPaused || settings.motionPaused;
    // The hidden view stops drawing but its frame clock keeps running the plant
    plant?.setPaused(still || view !== 'plant');
    diagram.setPaused(still || view !== 'diagram');
  };
  const syncSettings = () => {
    const { settings } = store.state;
    plant?.setQuality(settings.quality);
    plant?.setLabels({ equipment: settings.labels, pipes: settings.labels });
  };
  const syncPage = () => {
    const { view, selected, open, leftTab, rightTab } = store.state;
    for (const v of views) setAttr(v.b, 'aria-pressed', String(v.view === view));
    show(stage.el, view === 'plant');
    show(diagramHost, view === 'diagram');
    left.sync(open[view].left, leftTab);
    right.setTab('item', { label: isItem(selected) ? 'Item' : 'Pipe', visible: selected !== null });
    right.sync(open[view].right, rightTab);
    if (location.hash !== toHash(view, selected)) history.replaceState(null, '', toHash(view, selected));
  };
  store.subscribe((s, changed) => {
    syncPage();
    if (changed.has('settings')) {
      saveSettings(s.settings);
      syncSettings();
    }
    if (changed.has('settings') || changed.has('simPaused') || changed.has('view')) syncMotion();
  });

  function refresh(nowMs = performance.now()): void {
    alarms = feed(sim.state, nowMs);
    trends.push(sim.state.time, TREND_KEYS.map((k) => sim.readings[k]));
    left.update();
    right.update();
    bottom.update();
    tour.update();
    right.setTab('alarms', { count: alarms.active.length });
    if (store.state.view === 'diagram') diagram.update();
    if (alarms.fresh.length) setText(alarmVoice, alarms.fresh.map((a) => tr(`${a.message}.`)).join(' '));
  }
  const tick = createTick({
    step: (dt) => sim.step(dt * sim.controls.timeSpeed), paused: () => store.state.simPaused, refresh,
    refreshEveryMs: () => (store.state.settings.quality === 'low' ? 250 : 150),
  });

  addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || document.querySelector('dialog[open]')) return;
    if (ev.key === '/' && !(ev.target instanceof HTMLInputElement)) {
      ev.preventDefault();
      store.set({ leftTab: 'equipment', ...openSide('left') });
      equipment.focusSearch();
    } else if (ev.key === 'Escape' && store.state.selected && store.state.mode !== 'walk') app.select(null);
  });
  addEventListener('hashchange', () => {
    const to = parseHash(location.hash);
    if (to.view) store.set({ view: to.view });
    if (to.selected !== store.state.selected) app.select(to.selected);
  });

  syncPage();
  syncMotion();
  refresh();
  if (fromAddress.selected) app.select(fromAddress.selected);

  void loadPlantView(stage.host, {
    sim, reducedMotion, quality: store.state.settings.quality, partNames: (id) => EXPLANATIONS[id]?.parts ?? [],
    onSelect: (p) => app.select(p?.id ?? null, { fly: false }),
    onMode: (mode) => store.set({ mode }),
    onFrame: (dt) => tick(dt, performance.now()),
  }).then((got) => {
    if ('title' in got) {
      stage.failed(got.title, got.message);
      if (!fromAddress.view) store.set({ view: 'diagram' });
      let last = performance.now();
      const frame = (now: number) => {
        requestAnimationFrame(frame);
        tick((now - last) / 1000, now);
        last = now;
      };
      requestAnimationFrame(frame);
      return;
    }
    plant = got;
    stage.ready(got);
    syncSettings();
    syncMotion();
    if (tour.active()) {
      store.set({ view: 'plant' });
      return tour.again();
    }
    // Draw the open item again, now with the buttons that need the 3D view
    const { selected } = store.state;
    if (!selected) return;
    store.set({ selected: null });
    app.select(selected);
  });
  return app;
}
