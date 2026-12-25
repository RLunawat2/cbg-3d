/** The help window: how to move, keyboard keys, and units in plain words. */
import { VIEW_HELP } from '../scene/api';
import type { HelpLine } from '../scene/api';
import { h } from './dom';
import { icon } from './icons';
import { UNIT_HELP } from './logic/format';

const table = (rows: readonly (readonly [string, string])[]) => h('dl', { class: 'help-table' }, ...rows.flatMap(([a, b]) => [h('dt', { text: a }), h('dd', { text: b })]));
const lines = (rows: readonly HelpLine[]) => table(rows.map((r) => [r.keys, r.does[0]!.toUpperCase() + r.does.slice(1)] as const));

export function openHelp(host: HTMLElement): void {
  const close = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close help' }, icon('close'));
  const box = h('dialog', { class: 'help-window', 'aria-labelledby': 'help-title' },
    h('header', null, h('h2', { id: 'help-title', text: 'How to use the plant explorer' }), close),
    h('div', { class: 'help-body' },
      h('p', { class: 'lead', text: 'This model shows one plant that turns grass, dung and press mud into compressed biogas (CBG), a vehicle fuel. Click any machine or pipe to learn what it does.' }),
      h('h3', { text: 'Good first steps' }),
      h('ol', null, ...['Take the guided tour. It follows one tonne of feed through the whole plant.', 'Open the primary digester from the equipment list. It is the heart of the plant.', 'In Controls, double the feed, choose a fast time speed, and watch the trends.', 'In Faults, start a problem and decide what to do about it.'].map((t) => h('li', { text: t }))),
      h('h3', { text: '3D view: looking around' }), lines(VIEW_HELP.orbit), h('h3', { text: '3D view: walking' }), lines(VIEW_HELP.walk),
      h('h3', { text: 'Flow diagram' }), table([['Drag', 'Move the drawing'], ['Scroll', 'Zoom in and out'], ['Tab, then Enter', 'Go through the boxes and open one']]),
      h('h3', { text: 'Keyboard' }), table([['/', 'Go to the equipment search'], ['Arrow keys', 'Move through a list or between tabs'], ['Enter', 'Open the chosen item'], ['Esc', 'Close the item and show the plant overview, or end the tour'], ['Left and right arrows', 'Go through the stops during the tour']]),
      h('h3', { text: 'Units' }), table(UNIT_HELP),
      h('h3', { text: 'What this model is not' }),
      h('p', { text: 'It is for learning. Sizes, limits and responses are typical or assumed values. Never use it to design, run or make safety decisions about a real plant.' })));
  close.addEventListener('click', () => box.close());
  box.addEventListener('click', (ev) => ev.target === box && box.close());
  box.addEventListener('close', () => box.remove());
  host.append(box);
  box.showModal();
}
