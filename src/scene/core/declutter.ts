/** Decides which labels fit on screen without covering each other. Pure numbers. */
export interface LabelBox {
  /** Centre x and bottom y on screen, px */
  x: number; y: number;
  w: number; h: number;
  /** Higher wins */
  priority: number;
  /** Set by the caller: may be shown at all */
  wanted: boolean;
  /** Set by declutter; last frame's value is used to stop flicker */
  shown: boolean;
}
/** Part of the screen that belongs to one thing, px */
export interface Area { left: number; right: number; top: number; bottom: number }
export const covers = (l: LabelBox, a: Area): boolean => l.x + l.w / 2 > a.left && l.x - l.w / 2 < a.right && l.y > a.top && l.y - l.h < a.bottom;
export interface Screen { width: number; height: number }

const order: number[] = [];
const placed: LabelBox[] = [];
/** Sets `shown` on every label. A label already on screen gets a small bonus so labels do not swap back and forth. */
export function declutter(labels: readonly LabelBox[], screen: Screen, max: number, gap = 6): void {
  order.length = 0;
  placed.length = 0;
  for (let i = 0; i < labels.length; i++) if (labels[i]!.wanted) order.push(i); else labels[i]!.shown = false;
  const score = (l: LabelBox) => l.priority + (l.shown ? 6 : 0);
  order.sort((a, b) => score(labels[b]!) - score(labels[a]!) || a - b);
  for (const i of order) {
    const l = labels[i]!;
    const ok = placed.length < max && l.x - l.w / 2 >= 4 && l.x + l.w / 2 <= screen.width - 4 && l.y - l.h >= 4 && l.y <= screen.height - 4
      && !placed.some((o) => Math.abs(l.x - o.x) < (l.w + o.w) / 2 + gap && l.y - l.h - gap < o.y && o.y - o.h - gap < l.y);
    l.shown = ok;
    if (ok) placed.push(l);
  }
}
