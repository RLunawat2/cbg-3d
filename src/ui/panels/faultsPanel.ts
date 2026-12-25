/** Nine things that can go wrong: cause, live knock-on effects, the alarm, and a choice of responses with the reason why. */
import { FAULT_TEXT, REFUSED_TEXT } from '../../data/content/faults';
import { fill } from '../../data/i18n';
import { FAULT_IDS, FAULTS } from '../../sim';
import type { FaultId, FaultRecord, ResponseResult } from '../../sim';
import type { App, Panel } from '../context';
import { button, h, setText, show } from '../dom';
import { icon, setIcon } from '../icons';
import type { IconName } from '../icons';
import { EFFECT_TESTS, startOf } from '../logic/faultEffects';
import type { Start } from '../logic/faultEffects';
import { clockText, durationText, speedText } from '../logic/format';
import { heading, SEVERITY } from '../widgets';

interface Case { readonly startedAt: number; readonly was: Start; readonly seen: (number | null)[]; readonly answers: { id: string; result: ResponseResult }[]; revealed: boolean }
const RESULT: Readonly<Record<ResponseResult, { word: string; icon: IconName; cls: string }>> = {
  fix: { word: 'Removes the cause', icon: 'ok', cls: 'is-ok' },
  helps: { word: 'Helps, but does not remove the cause', icon: 'notice', cls: 'is-notice' },
  wrong: { word: 'Not a good choice', icon: 'warn', cls: 'is-warn' },
  refused: { word: 'Not possible yet', icon: 'notice', cls: 'is-notice' },
};
const pace = (speed: number) => (speed >= 43_200 ? 'Unfolds over days to weeks' : speed >= 3600 ? 'Unfolds over hours to days' : 'Unfolds within minutes to hours');
/** The engine lists the right answer first; here the order must not give it away */
const mixed = (ids: readonly string[]) => [...ids].sort((a, b) => [...a].reverse().join('').localeCompare([...b].reverse().join('')));

export function faultsPanel(app: App): Panel & { open(id: FaultId | null): void } {
  const { sim } = app;
  const cases = new Map<FaultId, Case>();
  const el = h('div', { class: 'scroll faults' });
  let refresh: () => void = () => undefined;

  const record = (id: FaultId): FaultRecord | null => sim.state.faults[id] ?? null;
  /** The notes for a running fault. A restart of the plant clears them */
  function caseOf(id: FaultId): Case | null {
    const r = record(id);
    const c = cases.get(id);
    if (!r) {
      cases.delete(id);
      return null;
    }
    if (c && c.startedAt === r.startedAt) return c;
    const fresh: Case = { startedAt: r.startedAt, was: startOf(sim), seen: FAULT_TEXT[id].effects.map(() => null), answers: [], revealed: false };
    cases.set(id, fresh);
    return fresh;
  }
  /** Tick effects for every running fault, also while another tab is open */
  function watch(): void {
    for (const id of FAULT_IDS) {
      const c = caseOf(id);
      if (!c) continue;
      EFFECT_TESTS[id].forEach((test, i) => (c.seen[i] ??= test(sim, c.was) ? sim.state.time : null));
    }
  }
  const stateWord = (id: FaultId): string => ({ running: 'Running now', recovering: 'Recovering', over: 'Over' } as const)[record(id)!.stage];

  function drawList(): void {
    const rows = FAULT_IDS.map((id) => {
      const note = h('span', { class: 'fault-note' });
      const b = h('button', { class: 'fault-row', type: 'button', 'data-fault': id }, h('span', { class: 'fault-name', text: FAULT_TEXT[id].name }), note, icon('right'));
      b.addEventListener('click', () => open(id));
      return { id, b, note };
    });
    el.replaceChildren(
      h('p', { class: 'lead', text: 'Pick a problem, watch what it does to the plant, then decide what to do about it.' }),
      h('ul', { class: 'fault-list', 'aria-label': 'Faults' }, ...rows.map((r) => h('li', null, r.b))));
    refresh = () => {
      for (const { id, b, note } of rows) {
        const live = record(id);
        setText(note, live ? stateWord(id) : pace(FAULTS[id].speed));
        b.classList.toggle('is-live', !!live && live.stage !== 'over');
      }
    };
  }

  function drawCase(id: FaultId): void {
    const [text, spec] = [FAULT_TEXT[id], FAULTS[id]];
    const title = h('h2', { text: text.name, tabindex: '-1' });
    const state = h('p', { class: 'fault-state' });
    const start = button('Start this fault', () => {
      if (record(id)) cases.delete(id);
      const was = startOf(sim);
      sim.injectFault(id);
      cases.set(id, { startedAt: record(id)!.startedAt, was, seen: text.effects.map(() => null), answers: [], revealed: false });
      app.setSpeed(spec.speed);
      app.store.set({ simPaused: false, rightTab: 'trends' });
      app.say(`${fill('{x} has started.', { x: text.name })} ${fill('Time now runs at {t}.', { t: speedText(spec.speed).toLowerCase() })}`);
      refresh();
      title.focus({ preventScroll: true });
    }, { class: 'btn primary' }, icon('play'));
    const speedNote = h('p', { class: 'help', text: fill('Sets the time speed to {t}, which suits this fault.', { t: speedText(spec.speed).toLowerCase() }) });

    const effects = text.effects.map((words) => {
      const mark = icon('ok');
      const when = h('span', { class: 'when' });
      const li = h('li', null, h('span', { class: 'tick' }, mark), h('span', null, words, ' ', when));
      return { li, when };
    });
    const alarmList = h('ul', { class: 'mini-alarms', 'aria-label': 'Alarms since the fault began' });
    let alarmKey = '';

    const actions = mixed(spec.actions.map((a) => a.id)).map((actionId) => {
      const outcome = h('div', { class: 'outcome', hidden: true });
      const b = button(text.actions[actionId]!.label, () => {
        const result = sim.respond(id, actionId);
        const c = caseOf(id);
        if (!c) return;
        c.answers.push({ id: actionId, result });
        refresh();
        app.touched();
      }, { class: 'btn answer', 'data-action': actionId });
      return { id: actionId, b, outcome, mark: icon('ok'), word: h('strong'), why: h('p') };
    });
    for (const a of actions) a.outcome.append(h('span', { class: 'outcome-head' }, a.mark, a.word), a.why);
    const answer = h('div', { class: 'right-answer', hidden: true }, h('strong', { text: 'The right answer' }), h('p', { text: text.response }));
    const reveal = button('Show the right answer', () => {
      const c = caseOf(id);
      if (c) c.revealed = true;
      refresh();
    }, { class: 'btn quiet' });
    const respondBox = h('section', { class: 'respond' }, heading('What would you do?'), h('div', { class: 'answers', role: 'status' }, ...actions.flatMap((a) => [a.b, a.outcome])), reveal, answer);
    const clear = button('Clear the fault', () => {
      sim.clearFault(id);
      sim.resetControls();
      refresh();
      app.say('Fault cleared and settings back to normal. The plant recovers at its own pace.');
    }, {}, icon('reset'));
    const finish = h('section', { class: 'finish' }, clear, button('Restart plant', () => app.restart()),
      h('p', { class: 'help', text: 'Clearing removes the cause and the plant recovers by itself. Restarting puts everything back to a normal first day at once.' }));

    el.replaceChildren(
      button('All faults', () => open(null), { class: 'btn quiet back-link' }, icon('left')), title, state,
      heading('Cause'), h('p', { text: text.cause }), button('Show me where', () => {
        if (app.plant()?.abilities(spec.itemId).cutaway) app.setOpened(spec.itemId, { cutaway: true });
        app.select(spec.itemId);
      }, { class: 'btn quiet' }, icon('fly')),
      start, speedNote,
      heading('What happens next'), h('ul', { class: 'effects' }, ...effects.map((e) => e.li)),
      heading('The alarm to expect'), h('p', { text: text.alarm }), alarmList, respondBox, finish);

    refresh = () => {
      const c = caseOf(id);
      const r = record(id);
      const live = !!c && !!r;
      show(start, !live || r.stage === 'over');
      show(speedNote, !live);
      show(respondBox, live && (r.stage !== 'over' || c.answers.length > 0));
      show(finish, live);
      show(clear, live && r.stage === 'running');
      setText(start.lastElementChild!, live ? 'Start it again' : 'Start this fault');
      state.className = `fault-state${live ? ` is-${r.stage}` : ''}`;
      setText(state, !live ? pace(spec.speed)
        : r.stage === 'running' ? fill('Running for {t}', { t: durationText(sim.state.time - r.startedAt) })
        : r.stage === 'recovering' ? fill('Cause removed after {t}. The plant is recovering.', { t: durationText((r.fixedAt ?? sim.state.time) - r.startedAt) }) : 'Over. The plant is back to normal.');
      effects.forEach((e, i) => {
        const at = c?.seen[i] ?? null;
        e.li.className = at === null ? '' : 'is-seen';
        setText(e.when, at === null ? (live && r.stage === 'running' ? 'Not yet' : '') : `Seen on ${clockText(at)}`);
      });
      const alarms = live ? sim.state.alarmLog.filter((a) => a.time >= r.startedAt).reverse() : [];
      const key = alarms.map((a) => a.id + a.time).join();
      if (key !== alarmKey) {
        alarmKey = key;
        alarmList.replaceChildren(...alarms.map((a) => h('li', { class: SEVERITY[a.severity].cls }, icon(SEVERITY[a.severity].icon), h('span', null, h('strong', { text: `${SEVERITY[a.severity].word}: ` }), `${a.message}. `, h('span', { class: 'when', text: clockText(a.time) })))));
      }
      for (const a of actions) {
        const last = c?.answers.filter((x) => x.id === a.id).at(-1);
        show(a.outcome, !!last);
        a.b.classList.toggle('is-right', !!c?.revealed && spec.actions.find((x) => x.result === 'fix')!.id === a.id);
        if (!last) continue;
        const res = RESULT[last.result];
        a.outcome.className = `outcome ${res.cls}`;
        setIcon(a.mark, res.icon);
        setText(a.word, res.word);
        setText(a.why, last.result === 'refused' ? REFUSED_TEXT : text.actions[a.id]!.why);
      }
      show(answer, !!c?.revealed);
      show(reveal, live && !c.revealed);
    };
  }

  function open(id: FaultId | null): void {
    if (id) drawCase(id); else drawList();
    refresh();
    el.scrollTop = 0;
    // The pressed button is gone now, so keep keyboard users in place
    if (document.activeElement === document.body) (el.querySelector<HTMLElement>('h2') ?? el.querySelector<HTMLElement>('.fault-row'))?.focus({ preventScroll: true });
  }
  open(null);
  return { el, open, watch, update: () => refresh() };
}
