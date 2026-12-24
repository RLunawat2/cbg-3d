/** A panel with tabs. Closed, it shrinks to a narrow strip with the same tabs, so one press opens the right page. */
import type { Panel } from './context';
import { h, moveFocus, newId, setAttr, setText, show } from './dom';
import { icon } from './icons';

export interface TabSpec<T extends string> { readonly id: T; readonly label: string; readonly panel: Panel }
export interface SidePanel<T extends string> {
  readonly el: HTMLElement;
  sync(open: boolean, tab: T): void;
  update(): void;
  setTab(id: T, o: { label?: string; visible?: boolean; count?: number }): void;
}
export function sidePanel<T extends string>(side: 'left' | 'right', name: string, tabs: readonly TabSpec<T>[], act: { pick(id: T): void; close(): void }): SidePanel<T> {
  let [current, isOpen] = [tabs[0]!.id, true];
  const made = tabs.map((t) => {
    const [tabId, pageId] = [newId('tab'), newId('page')];
    const [word, count] = [h('span', { text: t.label }), h('span', { class: 'tab-count', hidden: true })];
    const b = h('button', { class: 'tab', type: 'button', role: 'tab', id: tabId, 'aria-controls': pageId, 'data-tab': t.id }, word, count);
    b.addEventListener('click', () => act.pick(t.id));
    const page = h('div', { class: 'page', id: pageId, role: 'tabpanel', 'aria-labelledby': tabId }, t.panel.el);
    return { ...t, b, page, word, count };
  });
  const list = h('div', { class: 'tabs', role: 'tablist', 'aria-label': name }, ...made.map((m) => m.b));
  list.addEventListener('keydown', (ev) => {
    const to = moveFocus(ev, made.filter((m) => !m.b.hidden).map((m) => m.b), { prev: ['ArrowLeft', 'ArrowUp'], next: ['ArrowRight', 'ArrowDown'] });
    if (to && isOpen) act.pick(to.dataset.tab as T);
  });
  const close = h('button', { class: 'icon-btn hide-panel', type: 'button', 'aria-label': `Hide ${name.toLowerCase()}`, title: 'Hide this panel' }, icon(side));
  close.addEventListener('click', () => {
    const tab = made.find((m) => m.id === current);
    act.close();
    tab?.b.focus();
  });
  const el = h('aside', { class: `side side-${side}`, 'aria-label': name }, h('div', { class: 'side-top' }, list, close), h('div', { class: 'pages' }, ...made.map((m) => m.page)));
  return {
    el,
    sync(open, tab) {
      isOpen = open;
      current = tab;
      el.classList.toggle('is-closed', !open);
      setAttr(list, 'aria-orientation', open ? 'horizontal' : 'vertical');
      show(close, open);
      for (const m of made) {
        const on = open && m.id === tab;
        setAttr(m.b, 'aria-selected', String(on));
        setAttr(m.b, 'tabindex', m.id === tab ? '0' : '-1');
        if (m.page.hidden === on) {
          show(m.page, on);
          if (on) m.panel.update();
        }
      }
    },
    update() {
      for (const m of made) {
        m.panel.watch?.();
        if (isOpen && m.id === current) m.panel.update();
      }
    },
    setTab(id, o) {
      const m = made.find((x) => x.id === id)!;
      if (o.label !== undefined) setText(m.word, o.label);
      if (o.visible !== undefined) show(m.b, o.visible);
      if (o.count !== undefined) {
        show(m.count, o.count > 0);
        setText(m.count, String(o.count));
      }
    },
  };
}
