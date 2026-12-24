/** Searchable list of every item, grouped by plant section. */
import { EQUIPMENT, getItem, SECTIONS } from '../../data/equipment';
import type { EquipmentItem } from '../../data/equipment';
import type { App, Panel } from '../context';
import { h, moveFocus, newId, setAttr, setText, show } from '../dom';
import { icon } from '../icons';
import { searchEquipment, sectionTree } from '../logic/search';
import { isItem } from '../store';

export function equipmentList(app: App): Panel & { focusSearch(): void } {
  const inputId = newId('search');
  const input = h('input', { id: inputId, type: 'search', placeholder: 'Name, tag or everyday word', autocomplete: 'off', spellcheck: 'false' });
  const found = h('p', { class: 'found', 'aria-live': 'polite' });
  const tree = h('div', { class: 'eq-tree' });
  const results = h('ul', { class: 'eq-rows', 'aria-label': 'Search results', hidden: true });
  const scroller = h('div', { class: 'scroll eq-scroll' }, tree, results);
  const el = h('div', { class: 'eq' },
    h('div', { class: 'eq-search' }, h('label', { for: inputId, text: 'Find equipment' }), h('div', { class: 'field' }, icon('search'), input), found),
    scroller);

  const row = (item: EquipmentItem, depth: number, where?: string): HTMLButtonElement => {
    const b = h('button', { class: `eq-row${depth ? ' is-part' : ''}`, type: 'button', 'data-item': item.id, tabindex: '-1' },
      h('span', { class: 'eq-name' }, item.name, where ? h('span', { class: 'eq-where', text: where }) : null),
      h('span', { class: 'eq-flag', hidden: true }, icon('warn'), h('span', { class: 'sr', text: 'has an alarm' })),
      item.tag ? h('span', { class: 'tag', text: item.tag }) : null);
    b.addEventListener('click', () => app.select(item.id));
    return b;
  };

  const groups = SECTIONS.map((s, i) => {
    const listId = newId('group');
    const items = sectionTree(s.id);
    const list = h('ul', { class: 'eq-rows', id: listId, 'aria-label': s.name }, ...items.map((n) => h('li', null, row(n.item, n.depth))));
    const head = h('button', { class: 'eq-group', type: 'button', 'aria-expanded': 'true', 'aria-controls': listId, tabindex: '-1' }, icon('down'), h('span', { class: 'eq-name', text: s.name }), h('span', { class: 'count', text: String(items.length) }));
    const setOpen = (open: boolean) => {
      setAttr(head, 'aria-expanded', String(open));
      show(list, open);
    };
    head.addEventListener('click', () => setOpen(!!list.hidden));
    setOpen(i === 0);
    tree.append(h('section', { class: 'eq-section' }, head, list));
    return { id: s.id, setOpen };
  });

  const visible = (): HTMLButtonElement[] => [...scroller.querySelectorAll<HTMLButtonElement>(results.hidden ? '.eq-tree button' : '.eq-rows[aria-label="Search results"] button')].filter((b) => !b.closest('[hidden]'));
  /** One Tab stop for the whole list; the arrow keys move inside it */
  const setStop = (to: HTMLElement | undefined) => {
    for (const b of scroller.querySelectorAll('button[tabindex="0"]')) b.setAttribute('tabindex', '-1');
    to?.setAttribute('tabindex', '0');
  };
  const markSelected = (scroll: boolean) => {
    const id = app.store.state.selected;
    for (const b of scroller.querySelectorAll('[aria-current]')) b.removeAttribute('aria-current');
    if (!isItem(id)) return;
    if (scroll) groups.find((g) => g.id === getItem(id).section)?.setOpen(true);
    const hits = scroller.querySelectorAll<HTMLButtonElement>(`[data-item="${id}"]`);
    hits.forEach((b) => b.setAttribute('aria-current', 'true'));
    const inView = [...hits].find((b) => !b.closest('[hidden]'));
    if (inView && scroll) {
      inView.scrollIntoView({ block: inView === document.activeElement ? 'nearest' : 'center' });
      setStop(inView);
    }
  };
  const runSearch = () => {
    const q = input.value.trim();
    show(tree, !q);
    show(results, !!q);
    if (q) {
      const hits = searchEquipment(q);
      results.replaceChildren(...hits.map((i) => h('li', null, row(i, 0, SECTIONS.find((s) => s.id === i.section)!.name))));
      setText(found, hits.length ? `${hits.length} found` : 'Nothing found. Try a simpler word, such as pump, valve or gas.');
      scroller.scrollTop = 0;
    } else {
      results.replaceChildren();
      setText(found, `${EQUIPMENT.length} items in 7 sections`);
    }
    setStop(visible()[0]);
    flags = '';
    markSelected(false);
    update();
  };
  input.addEventListener('input', runSearch);
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      visible()[0]?.focus();
    } else if (ev.key === 'Enter') {
      const first = input.value.trim() ? visible()[0]?.dataset.item : undefined;
      if (first) app.select(first);
    } else if (ev.key === 'Escape' && input.value) {
      ev.stopPropagation();
      input.value = '';
      runSearch();
    }
  });
  scroller.addEventListener('keydown', (ev) => {
    const all = visible();
    if (ev.key === 'ArrowUp' && ev.target === all[0]) {
      ev.preventDefault();
      input.focus();
      return;
    }
    const b = ev.target as HTMLElement;
    if (b.classList.contains('eq-group') && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) {
      groups[[...tree.querySelectorAll('.eq-group')].indexOf(b)]!.setOpen(ev.key === 'ArrowRight');
      ev.preventDefault();
      return;
    }
    const to = moveFocus(ev, all, { prev: ['ArrowUp'], next: ['ArrowDown'] });
    if (to) setStop(to);
  });
  scroller.addEventListener('focusin', (ev) => ev.target instanceof HTMLButtonElement && setStop(ev.target));
  app.store.subscribe((_s, changed) => changed.has('selected') && markSelected(true));

  let flags = '';
  function update(): void {
    const ids = new Set(app.alarms().active.flatMap((a) => [a.itemId, ...(a.also ?? [])]));
    const key = [...ids].sort().join();
    if (key === flags) return;
    flags = key;
    for (const b of scroller.querySelectorAll<HTMLElement>('.eq-row')) show(b.querySelector<HTMLElement>('.eq-flag')!, ids.has(b.dataset.item!));
  }
  runSearch();
  markSelected(true);
  return { el, update, focusSearch: () => { input.focus(); input.select(); } };
}
