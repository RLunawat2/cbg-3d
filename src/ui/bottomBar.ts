/** Time, motion, quality and the alarm summary: always in reach. */
import { TIME_SPEEDS } from '../sim';
import type { App, Panel } from './context';
import { h, newId, setAttr, setText } from './dom';
import { icon, setIcon } from './icons';
import { clockText, speedText } from './logic/format';
import { SEVERITY } from './widgets';

export function bottomBar(app: App): Panel {
  const { sim, store } = app;
  const playIcon = icon('pause');
  const playWord = h('span', { class: 'play-word' });
  const play = h('button', { class: 'btn play', type: 'button', id: 'play' }, playIcon, playWord);
  play.addEventListener('click', () => store.set({ simPaused: !store.state.simPaused }));
  const clock = h('output', { class: 'clock', 'aria-label': 'Simulated time' });

  const speedId = newId('speed');
  const speed = h('select', { id: speedId, 'data-control': 'timeSpeed' });
  speed.addEventListener('change', () => app.setSpeed(Number(speed.value)));
  let speedKey = '';
  const syncSpeed = () => {
    const now = sim.controls.timeSpeed;
    if (speedKey === String(now)) return;
    speedKey = String(now);
    // Some faults use a speed in between: add it while it is in use
    const all = [...new Set<number>([...TIME_SPEEDS, now])].sort((a, b) => a - b);
    speed.replaceChildren(...all.map((s) => h('option', { value: String(s), text: speedText(s), selected: s === now })));
  };

  const toggle = (name: 'motion' | 'label' | 'quality', word: string, title: string, isOn: () => boolean, flip: () => void) => {
    const b = h('button', { class: 'btn toggle', type: 'button', title }, icon(name), h('span', { text: word }));
    b.addEventListener('click', flip);
    return { b, sync: () => setAttr(b, 'aria-pressed', String(isOn())) };
  };
  const patch = (p: Partial<typeof store.state.settings>) => store.set({ settings: { ...store.state.settings, ...p } });
  const toggles = [
    toggle('motion', 'Pause motion', 'Stops everything that moves on screen. The numbers keep running', () => store.state.settings.motionPaused, () => patch({ motionPaused: !store.state.settings.motionPaused })),
    toggle('label', 'Labels', 'Names on machines and pipes in the 3D view', () => store.state.settings.labels, () => patch({ labels: !store.state.settings.labels })),
    toggle('quality', 'Low quality', 'Simpler 3D picture for slower computers', () => store.state.settings.quality === 'low', () => patch({ quality: store.state.settings.quality === 'low' ? 'high' : 'low' })),
  ];

  const mark = icon('ok');
  const [word, message, more] = [h('strong'), h('span', { class: 'alarm-text' }), h('span', { class: 'alarm-more' })];
  const summary = h('button', { class: 'alarm-summary is-ok', type: 'button', title: 'Open the alarm list' }, mark, word, message, more);
  summary.addEventListener('click', () => {
    store.set({ rightTab: 'alarms', open: { ...store.state.open, [store.state.view]: { ...store.state.open[store.state.view], right: true } } });
  });
  const el = h('footer', { class: 'bottom', 'aria-label': 'Time and display' },
    h('div', { class: 'time' }, play, clock, h('label', { for: speedId, text: 'Speed' }), speed), h('div', { class: 'display' }, ...toggles.map((t) => t.b)), summary);

  const syncButtons = () => {
    const { simPaused } = store.state;
    setIcon(playIcon, simPaused ? 'play' : 'pause');
    setText(playWord, simPaused ? 'Play' : 'Pause');
    setAttr(play, 'aria-label', simPaused ? 'Play the simulation' : 'Pause the simulation');
    el.classList.toggle('is-paused', simPaused);
    for (const t of toggles) t.sync();
  };
  function update(): void {
    setText(clock, clockText(sim.state.time));
    syncSpeed();
    const { active, justCleared } = app.alarms();
    const top = active[0] ?? null;
    const s = top ? SEVERITY[top.severity] : null;
    const cls = `alarm-summary ${s ? s.cls : 'is-ok'}`;
    if (summary.className !== cls) summary.className = cls;
    setIcon(mark, s ? s.icon : 'ok');
    setText(word, s ? `${s.word}:` : justCleared.length ? 'Cleared:' : 'No alarms');
    setText(message, top ? top.message : justCleared[0]?.message ?? '');
    setText(more, active.length > 1 ? `and ${active.length - 1} more` : '');
  }
  store.subscribe(syncButtons);
  syncButtons();
  update();
  return { el, update };
}
