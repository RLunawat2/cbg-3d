/** The middle of the page: the 3D plant with its own small toolbar, or a message when it cannot be drawn. */
import { CONNECTIONS } from '../data/equipment';
import { MEDIA } from '../data/media';
import type { MediumId } from '../data/media';
import { NAMED_VIEWS, VIEW_HELP } from '../scene/api';
import type { NamedView, PlantView, ViewMode } from '../scene/api';
import type { App } from './context';
import { button, h, setAttr, show } from './dom';

export interface PlantStage { readonly el: HTMLElement; readonly host: HTMLElement; ready(view: PlantView): void; failed(title: string, message: string): void }

export function plantStage(app: App): PlantStage {
  const { store } = app;
  const modes = ([['orbit', 'Fly over'], ['walk', 'Walk']] as const).map(([mode, text]) => ({ mode, b: button(text, () => setMode(mode), { class: 'btn' }) }));
  const setMode = (mode: ViewMode) => {
    app.plant()?.setMode(mode);
    store.set({ mode });
    app.plant()?.canvas.focus();
  };
  const go = h('select', { 'aria-label': 'Go to a place' }, h('option', { value: '', text: 'Go to…' }), ...NAMED_VIEWS.map((v) => h('option', { value: v.id, text: v.name })));
  go.addEventListener('change', () => {
    if (go.value === 'overview') app.plant()?.resetView();
    else app.plant()?.goToView(go.value as NamedView);
    store.set({ mode: app.plant()?.getCameraState().mode ?? 'orbit' });
    go.value = '';
  });
  const used = new Set(CONNECTIONS.map((q) => q.medium));
  const pipes = h('select', { 'aria-label': 'Pipes to show in colour' }, h('option', { value: '', text: 'All pipes' }), ...Object.values(MEDIA).filter((m) => used.has(m.id)).map((m) => h('option', { value: m.id, text: m.name })));
  pipes.addEventListener('change', () => app.plant()?.setFlowFilter(pipes.value ? [pipes.value as MediumId] : null));

  const bar = h('div', { class: 'stage-bar', hidden: true }, h('div', { class: 'segment', role: 'group', 'aria-label': 'How to move' }, ...modes.map((m) => m.b)), go, pipes);
  const host = h('div', { class: 'plant-host' });
  const hint = h('p', { class: 'hint', hidden: true });
  const note = h('div', { class: 'no-plant' }, h('p', { text: 'Building the plant…' }));
  const sync = () => {
    const { mode } = store.state;
    for (const m of modes) setAttr(m.b, 'aria-pressed', String(m.mode === mode));
    hint.replaceChildren(...VIEW_HELP[mode].map((l) => h('span', null, h('strong', { text: `${l.keys}: ` }), l.does)));
  };
  store.subscribe((_s, changed) => changed.has('mode') && sync());
  sync();
  return {
    el: h('div', { class: 'plant-stage' }, bar, h('div', { class: 'plant-area' }, host, note), hint), host,
    ready(view) {
      view.canvas.tabIndex = 0;
      view.canvas.setAttribute('role', 'img');
      view.canvas.setAttribute('aria-label', '3D view of the plant. Every item can also be opened from the equipment list.');
      show(bar, true);
      show(hint, true);
      show(note, false);
    },
    failed: (title, message) => note.replaceChildren(h('h2', { text: title }), h('p', { text: message }), h('p', { text: 'The flow diagram shows the same plant with the same live values.' }),
      button('Open the flow diagram', () => store.set({ view: 'diagram' }), { class: 'btn primary' })),
  };
}
