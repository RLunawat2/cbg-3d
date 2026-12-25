/** The guided tour: a card beside the view that follows one tonne of feed. Texts are in data/content/tour.ts, amounts in data/tonne.ts. */
import { FAULT_TEXT } from '../data/content/faults';
import { PIECE_NAMES, STOPS } from '../data/content/tour';
import type { TourStop } from '../data/content/tour';
import { fill, tr } from '../data/i18n';
import { accountAt } from '../data/tonne';
import type { Piece } from '../data/tonne';
import { FAULT_IDS } from '../sim';
import type { App } from './context';
import { button, h, setAttr, setText, show } from './dom';
import { icon, setIcon } from './icons';
import type { UiState } from './store';

/** Time to look round after arriving, then reading at a calm 170 words a minute */
const [LOOK_MS, WORD_MS] = [5000, 350];

export interface Tour {
  /** Goes in the row of the side panels */
  readonly card: HTMLElement;
  /** Goes over the view, for first-time visitors */
  readonly offer: HTMLElement;
  /** Goes in the header */
  readonly button: HTMLElement;
  readonly active: () => boolean;
  /** Show the current stop again, from the right side */
  again(): void;
  /** The learner touched the view: stop moving on by itself */
  hold(): void;
  /** Notes about a fault or a paused plant. Called a few times a second */
  update(): void;
}

const whole = (x: number) => x.toLocaleString('en-GB', { maximumFractionDigits: 0 });
/** One decimal below 10, or two for less than half a kilogram, so that nothing real reads as zero */
const amount = (x: number) => (x >= 9.95 ? whole(x) : x.toFixed(x < 0.5 ? 2 : 1));
const listed = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]!);

export function guidedTour(app: App): Tour {
  const { sim, store } = app;
  let at = -1;
  let playing = false;
  let timer = 0;
  /** The machine this stop opened, to be closed again */
  let opened: string | null = null;
  let before: UiState | null = null;

  // ---- the card
  const title = h('h2', { tabindex: '-1' });
  const count = h('strong', { class: 'tour-count' });
  const jump = h('select', { 'aria-label': 'Go to a stop' }, ...STOPS.map((s, i) => h('option', { value: String(i), text: `${i + 1}. ${s.title}` })));
  jump.addEventListener('change', () => go(Number(jump.value)));
  const [text, stay, total, noteText] = [h('p', { class: 'tour-text' }), h('p', { class: 'tour-stay' }), h('p', { class: 'help' }), h('p')];
  const rows = h('dl', { class: 'tour-rows', 'aria-label': 'Our tonne at this stop' });
  const clear = button('Clear the fault', () => {
    for (const id of running()) sim.clearFault(id);
    sim.resetControls();
    sim.step(1); // the engine notices at its next step, which would never come while paused
    app.say('Fault cleared. The plant recovers at its own pace.');
    update();
    title.focus({ preventScroll: true });
  });
  const note = h('div', { class: 'tour-note', role: 'status', hidden: true }, noteText, clear);
  const back = button('Back', () => go(at - 1), {}, icon('left'));
  const next = button('Next', () => (at === STOPS.length - 1 ? end() : go(at + 1)), { class: 'btn primary' });
  const playIcon = icon('play');
  const play = button('Play', () => setPlaying(!playing), { title: 'Moves on by itself after enough time to read' }, playIcon);
  const voice = h('div', { class: 'sr', 'aria-live': 'polite' });
  const body = h('div', { class: 'scroll tour-body' }, note, title, text, stay, h('h3', { text: 'Our tonne now' }), rows, total);
  const look = h('div', { class: 'btn-row tour-look' }, button('Explain more', explain, { class: 'link' }), button('Show this stop again', () => again(), { class: 'link', title: 'Brings the view back after you have looked around' }));
  const card = h('section', { class: 'tour-card', 'aria-label': 'Guided tour', hidden: true },
    h('header', { class: 'tour-top' }, count, button('End tour', () => end(), { class: 'btn quiet' }), jump), body, look, h('div', { class: 'tour-steps' }, back, play, next), voice);

  // ---- the way in
  const start = button('Guided tour', () => (at < 0 ? begin() : again()), { 'aria-pressed': 'false' }, icon('fly'));
  const seen = () => {
    show(offer, false);
    if (!store.state.settings.tourSeen) store.set({ settings: { ...store.state.settings, tourSeen: true } });
  };
  const offer = h('section', { class: 'tour-offer', 'aria-label': 'Guided tour offer', hidden: store.state.settings.tourSeen || store.state.selected !== null },
    h('p', null, h('strong', { text: 'New here? ' }), `Follow one tonne of feed through the plant, in ${STOPS.length} short stops.`),
    h('div', { class: 'btn-row' }, button('Take the tour', () => begin(), { class: 'btn primary' }), button('No thanks', () => { seen(); start.focus(); })));

  // ---- moving
  const running = () => FAULT_IDS.filter((id) => sim.state.faults[id]?.stage === 'running');
  const folded: UiState['open'] = { plant: { left: false, right: false }, diagram: { left: false, right: false } };

  function closeOpened(): void {
    if (opened) app.setOpened(opened, { cutaway: false });
    opened = null;
  }
  /** Camera, opening, pipe and folded panels of the current stop */
  function again(): void {
    if (at < 0) return;
    const s = STOPS[at]!;
    store.set({ open: folded });
    const plant = store.state.view === 'plant' ? app.plant() : null;
    if (opened !== s.item) closeOpened();
    plant?.resize(); // the card has just taken its room, and the camera frames for the size it knows
    if (plant && s.open && !app.opened(s.item).cutaway) {
      app.setOpened(s.item, { cutaway: true });
      opened = s.item;
    }
    app.select(s.item, { reveal: false, pipe: s.pipe });
    schedule();
  }
  /** Gas volumes too, except in the long list at the end */
  function row(p: Piece, s: TourStop): Node[] {
    return [h('dt', { text: PIECE_NAMES[p.id] }), h('dd', { text: `${amount(p.kg)} kg` }), ...(p.nm3 && p.id !== 'surplus' && s.here.length < 5 ? [h('dd', { class: 'help', text: `${amount(p.nm3)} Nm³` })] : [])];
  }
  function go(to: number): void {
    if (at < 0 || to < 0 || to >= STOPS.length) return;
    at = to;
    const s = STOPS[at]!;
    const { pieces, joined } = accountAt(s.stage);
    const here = pieces.filter((p) => s.here.includes(p.id));
    const rest = pieces.reduce((sum, p) => sum + p.kg, 0) - here.reduce((sum, p) => sum + p.kg, 0);
    setText(count, `Stop ${at + 1} of ${STOPS.length}`);
    jump.value = String(at);
    setText(title, s.title);
    setText(text, s.text);
    show(stay, !!s.stay);
    stay.replaceChildren(h('strong', { text: 'Stays: ' }), tr(`${s.stay ?? ''}.`));
    rows.replaceChildren(...here.flatMap((p) => row(p, s)), ...(here.length < pieces.length ? [h('dt', { class: 'help', text: 'Everything else from it' }), h('dd', { class: 'help', text: `${amount(rest)} kg` })] : []));
    const added = [[joined.recycled, 'borrowed liquid'], [joined.water, 'fresh water'], [joined.air, 'air']] as const;
    const extra = added.filter(([x]) => x > 0).map(([x, what]) => `${amount(x)} kg of ${what}`);
    const first = STOPS.findIndex((x) => x.here.includes('gas')) === at;
    setText(total, `${extra.length ? `Together ${whole(pieces.reduce((sum, p) => sum + p.kg, 0))} kg: our 1,000 kg, plus ${listed(extra)}.` : 'Together 1,000 kg, as it arrived.'} Rounded, for a normal day.${first ? ' One Nm³ is a cubic metre of gas at 0 °C and normal air pressure.' : ''}`);
    setAttr(back, 'aria-disabled', at === 0 ? 'true' : null);
    setText(next.lastElementChild!, at === STOPS.length - 1 ? 'Finish' : 'Next');
    setText(voice, [`Stop ${at + 1} of ${STOPS.length}.`, `${s.title}.`, s.text].map(tr).join(' '));
    body.scrollTop = 0;
    if (at === STOPS.length - 1) setPlaying(false);
    update();
    again();
  }
  function begin(): void {
    before = store.state;
    seen();
    at = 0;
    show(card, true);
    setAttr(start, 'aria-pressed', 'true');
    // The app changes to the 3D view as soon as it is built; without WebGL the diagram stays
    store.set({ view: app.plant() ? 'plant' : 'diagram' });
    go(0);
    title.focus({ preventScroll: true });
  }
  function end(): void {
    if (!before) return;
    const { view, open, leftTab, rightTab, selected } = before;
    setPlaying(false);
    closeOpened();
    at = -1;
    before = null;
    show(card, false);
    setAttr(start, 'aria-pressed', 'false');
    store.set({ view, open });
    app.plant()?.resize();
    app.select(selected, { reveal: false });
    if (!selected) app.plant()?.resetView();
    store.set({ leftTab, rightTab });
    start.focus();
  }
  function explain(): void {
    setPlaying(false);
    app.select(STOPS[at]!.item, { fly: false });
    document.querySelector<HTMLElement>('.item h2')?.focus({ preventScroll: true });
  }

  // ---- moving on by itself, only when asked
  function schedule(): void {
    clearTimeout(timer);
    if (!playing) return;
    const words = body.innerText.split(/\s+/).length;
    timer = window.setTimeout(() => (document.hidden || document.querySelector('dialog[open]') ? schedule() : go(at + 1)), LOOK_MS + words * WORD_MS);
  }
  function setPlaying(on: boolean): void {
    if (on === playing) return;
    playing = on;
    setIcon(playIcon, on ? 'pause' : 'play');
    setText(play.lastElementChild!, on ? 'Pause' : 'Play');
    setAttr(play, 'aria-label', on ? 'Pause the tour' : 'Play the tour');
    if (on && at === STOPS.length - 1) go(0);
    else schedule();
  }
  setAttr(play, 'aria-label', 'Play the tour');

  function update(): void {
    if (at < 0) return;
    const faults = running();
    const recovering = FAULT_IDS.some((id) => sim.state.faults[id]?.stage === 'recovering');
    const words = [
      faults.length ? fill('A fault is running in the model: {x}. The plant may look different from what you read here.', { x: faults.map((id) => FAULT_TEXT[id].name.toLowerCase()).join(', ') }) : recovering ? 'The plant is still recovering from a fault, so it may look different from what you read here.' : '',
      sim.state.esd ? 'The emergency shutdown is on, so the gas machines stand still.' : '',
      store.state.simPaused ? 'The simulation is paused, so nothing flows. The tour works all the same.' : '',
    ].filter(Boolean).join(' ');
    setText(noteText, words);
    show(clear, faults.length > 0);
    show(note, words !== '');
  }

  addEventListener('keydown', (ev) => {
    if (at < 0 || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey || store.state.mode === 'walk' || document.querySelector('dialog[open]')) return;
    const { open, view } = store.state;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      // First put away what was opened on the way, then leave
      if (open[view].left || open[view].right) { again(); title.focus({ preventScroll: true }); } else end();
    } else if ((ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') && !(ev.target as Element).closest('input, select, textarea, [role=tablist]')) {
      ev.preventDefault();
      go(at + (ev.key === 'ArrowRight' ? 1 : -1));
    }
  });
  store.subscribe((_s, changed) => {
    if (at < 0) return;
    if (changed.has('view')) again();
    if (changed.has('simPaused')) update();
  });
  return { card, offer, button: start, active: () => at >= 0, again, hold: () => setPlaying(false), update };
}
