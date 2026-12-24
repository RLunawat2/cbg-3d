/** Alarms now and recently, in plain words, each with a link to the item that raised it. */
import type { Alarm } from '../../sim';
import type { App, Panel } from '../context';
import { h, show } from '../dom';
import { icon } from '../icons';
import { clockText, durationText } from '../logic/format';
import { heading, link, SEVERITY } from '../widgets';

const EARLIER_SHOWN = 12;

export function alarmsPanel(app: App): Panel {
  const now = h('ul', { class: 'alarms', 'aria-label': 'Active alarms' });
  const none = h('div', { class: 'empty' }, icon('ok', 28), h('p', null, h('strong', { text: 'No alarms' })), h('p', { text: 'All readings are inside their limits. To see how an alarm works, start a fault in the Faults list.' }));
  const old = h('ul', { class: 'alarms is-old', 'aria-label': 'Earlier alarms' });
  const oldBox = h('section', null, heading('Earlier'), old);
  const el = h('div', { class: 'scroll alarm-panel' }, now, none, oldBox);
  const drawn = new Map<HTMLElement, string>();
  const row = (a: Alarm, state: 'active' | 'cleared' | 'old') => {
    const s = SEVERITY[a.severity];
    return h('li', { class: `alarm ${state === 'active' ? s.cls : 'is-cleared'}`, 'data-alarm': a.id }, icon(state === 'active' ? s.icon : 'ok'), h('div', null,
      h('strong', { text: state === 'active' ? s.word : 'Cleared' }), h('p', { text: a.message }),
      h('p', { class: 'when', text: a.clearedAt === null ? `Since ${clockText(a.time)}` : `${clockText(a.time)}, lasted ${durationText(a.clearedAt - a.time)}` }),
      a.count > 1 ? h('p', { class: 'when', text: `Came on ${a.count} times` }) : null, link(app, a.itemId)));
  };
  /** Rebuild only when something changed, so a link does not vanish under the pointer */
  const fill = (list: HTMLElement, rows: { a: Alarm; state: 'active' | 'cleared' | 'old' }[]) => {
    const key = rows.map(({ a, state }) => `${a.id}${a.time}${a.clearedAt}${a.count}${state}`).join('|');
    if (drawn.get(list) === key) return;
    drawn.set(list, key);
    list.replaceChildren(...rows.map(({ a, state }) => row(a, state)));
  };
  return {
    el,
    update() {
      const f = app.alarms();
      fill(now, [...f.active.map((a) => ({ a, state: 'active' as const })), ...f.justCleared.map((a) => ({ a, state: 'cleared' as const }))]);
      show(none, !f.active.length && !f.justCleared.length);
      fill(old, f.earlier.slice(0, EARLIER_SHOWN).map((a) => ({ a, state: 'old' as const })));
      show(oldBox, f.earlier.length > 0);
    },
  };
}
