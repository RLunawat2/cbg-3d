/** Pieces used by several panels. */
import { getConnection, getItem } from '../data/equipment';
import type { ItemReading, Severity, Status } from '../sim';
import type { App } from './context';
import { h, setText } from './dom';
import { icon, setIcon } from './icons';
import type { IconName } from './icons';
import { formatValue, STATUS_WORDS } from './logic/format';
import { isConnection } from './store';

/** Another item's or pipe's name as a link that opens it. */
export function link(app: App, id: string, text = nameOf(id)): HTMLButtonElement {
  const b = h('button', { class: 'link', type: 'button', text, 'data-goto': id });
  b.addEventListener('click', () => app.select(id));
  return b;
}
const nameOf = (id: string): string => (isConnection(id) ? getConnection(id) : getItem(id)).name;
/** State as an icon, a word and a steady colour. */
export function statusMark(): { el: HTMLElement; set(status: Status): void } {
  const mark = icon('ok');
  const word = h('span');
  const el = h('span', { class: 'status is-ok' }, mark, word);
  return {
    el,
    set(status) {
      const cls = `status is-${status}`;
      if (el.className === cls && word.textContent) return;
      el.className = cls;
      setIcon(mark, status);
      setText(word, STATUS_WORDS[status]);
    },
  };
}
export const SEVERITY: Readonly<Record<Severity, { word: string; icon: IconName; cls: string }>> = {
  alarm: { word: 'Alarm', icon: 'alarm', cls: 'is-alarm' },
  warning: { word: 'Warning', icon: 'warn', cls: 'is-warn' },
  notice: { word: 'Notice', icon: 'notice', cls: 'is-notice' },
};

/** Short forms used by the engine, written out once for a beginner */
const spellOut = (label: string): string => label.replace(/^H2S\b/, 'Hydrogen sulphide (H2S)').replace('Acids (VFA)', 'Volatile fatty acids (VFA)');

/** Rows of label, value and state that update in place. */
export function readingList(label: string): { el: HTMLElement; set(rows: readonly ItemReading[]): void } {
  const el = h('dl', { class: 'readings', 'aria-label': label });
  const rows: { row: HTMLElement; dt: HTMLElement; value: HTMLElement; mark: ReturnType<typeof statusMark> }[] = [];
  return {
    el,
    set(next) {
      while (rows.length < next.length) {
        const [dt, value, mark] = [h('dt'), h('span', { class: 'value' }), statusMark()];
        const row = h('div', { class: 'reading' }, dt, h('dd', null, value, mark.el));
        rows.push({ row, dt, value, mark });
        el.append(row);
      }
      while (rows.length > next.length) rows.pop()!.row.remove();
      next.forEach((r, i) => {
        const at = rows[i]!;
        setText(at.dt, spellOut(r.label));
        setText(at.value, formatValue(r.value, r.unit));
        at.mark.set(r.status);
      });
    },
  };
}
export const heading = (text: string, id?: string): HTMLHeadingElement => h('h3', { class: 'sec-title', text, id, tabindex: id ? '-1' : undefined });
