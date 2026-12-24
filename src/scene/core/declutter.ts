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
  /** Heights above the anchor this label may move to when the place is taken; the first is preferred */
  lifts?: readonly number[];
  /** Height in use now */
  lift?: number;
  /** Sideways shift for each pixel of height, so that names fan out from the machine */
  lean?: number;
}
export interface Screen { width: number; height: number }

const order: number[] = [];
const placed: LabelBox[] = [];
const NO_LIFT = [0] as const;
/** Where the middle of a label really is, after its lift */
export const labelX = (l: LabelBox, lift = l.lift ?? 0): number => l.x + (l.lean ?? 0) * lift;
/** Sets `shown` on every label. A label already on screen gets a small bonus so labels do not swap back and forth. */
export function declutter(labels: readonly LabelBox[], screen: Screen, max: number, gap = 6): void {
  order.length = 0;
  placed.length = 0;
  for (let i = 0; i < labels.length; i++) if (labels[i]!.wanted) order.push(i); else labels[i]!.shown = false;
  const score = (l: LabelBox) => l.priority + (l.shown ? 6 : 0);
  order.sort((a, b) => score(labels[b]!) - score(labels[a]!) || a - b);
  for (const i of order) {
    const l = labels[i]!;
    const fits = (lift: number): boolean => {
      const [x, y] = [labelX(l, lift), l.y - lift];
      if (placed.length >= max || x - l.w / 2 < 4 || x + l.w / 2 > screen.width - 4 || y - l.h < 4 || y > screen.height - 4) return false;
      return !placed.some((o) => { const oy = o.y - (o.lift ?? 0); return Math.abs(x - labelX(o)) < (l.w + o.w) / 2 + gap && y - l.h - gap < oy && oy - o.h - gap < y; });
    };
    // Stay at the present height while it fits, so labels do not hop about
    const lifts = l.lifts ?? NO_LIFT;
    const lift = l.shown && l.lift !== undefined && fits(l.lift) ? l.lift : lifts.find(fits);
    const ok = lift !== undefined;
    l.lift = lift ?? 0;
    l.shown = ok;
    if (ok) placed.push(l);
  }
}
