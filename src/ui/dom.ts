/** Small helpers for building the page. No framework: panels build their elements once and then only change text. All text is translated here. */
import { tr } from '../data/i18n';

const SPOKEN = new Set(['aria-label', 'aria-valuetext', 'title', 'placeholder']);
type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown> & { class?: string; text?: string; on?: Record<string, (ev: Event) => void> };

/** h('button', { class: 'btn', type: 'button', on: { click } }, 'Text') */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null = null, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = String(v);
    else if (k === 'text') node.textContent = tr(String(v));
    else if (k === 'on') for (const [type, run] of Object.entries(v as object)) node.addEventListener(type, run as EventListener);
    else node.setAttribute(k, v === true ? '' : SPOKEN.has(k) ? tr(String(v)) : String(v));
  }
  for (const kid of kids) if (kid) node.append(typeof kid === 'string' ? tr(kid) : kid);
  return node;
}
export function button(label: string, run: () => void, props: Props = {}, ...before: Child[]): HTMLButtonElement {
  const b = h('button', { class: 'btn', type: 'button', ...props }, ...before, h('span', { text: label }));
  b.addEventListener('click', run);
  return b;
}
/** Change text only when it differs, so a live panel does no needless work. */
export function setText(node: Element, english: string): void {
  const text = tr(english);
  if (node.textContent !== text) node.textContent = text;
}
export function setAttr(node: Element, name: string, english: string | null): void {
  const value = english !== null && SPOKEN.has(name) ? tr(english) : english;
  if (value === null) {
    if (node.hasAttribute(name)) node.removeAttribute(name);
  } else if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}
export function show(node: HTMLElement, visible: boolean): void {
  if (node.hidden === visible) node.hidden = !visible;
}

let counter = 0;
export const newId = (prefix: string): string => `${prefix}-${++counter}`;

/** Arrow-key movement between buttons that share one tab stop. Returns true when the key was used. */
export function moveFocus(ev: KeyboardEvent, buttons: readonly HTMLElement[], keys: { prev: string[]; next: string[] }): HTMLElement | null {
  const at = buttons.indexOf(ev.target as HTMLElement);
  if (at < 0) return null;
  const to = keys.next.includes(ev.key) ? Math.min(buttons.length - 1, at + 1)
    : keys.prev.includes(ev.key) ? Math.max(0, at - 1)
    : ev.key === 'Home' ? 0 : ev.key === 'End' ? buttons.length - 1 : -1;
  if (to < 0) return null;
  ev.preventDefault();
  buttons[to]!.focus();
  return buttons[to]!;
}
