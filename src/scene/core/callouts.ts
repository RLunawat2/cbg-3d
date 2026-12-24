/** Places the names of a machine's parts in a column on each side of it, so that they never cover what they name. Pure numbers. */
export interface Callout {
  /** The point that is named, px */
  ax: number; ay: number;
  w: number; h: number;
  /** -1 = left column, 1 = right. Kept while the point is near the middle, so names do not swap sides back and forth */
  side?: -1 | 1;
  /** Result: middle and bottom of the box, and the end of the line at the box */
  x: number; y: number; ex: number; ey: number;
}
const MARGIN = 8;
/** Do the lines of two names in the same column cross? */
const cross = (a: Callout, b: Callout): boolean => {
  const turn = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => (qx - px) * (ry - py) - (qy - py) * (rx - px);
  return turn(a.ex, a.ey, a.ax, a.ay, b.ex, b.ey) * turn(a.ex, a.ey, a.ax, a.ay, b.ax, b.ay) < 0 && turn(b.ex, b.ey, b.ax, b.ay, a.ex, a.ey) * turn(b.ex, b.ey, b.ax, b.ay, a.ax, a.ay) < 0;
};

export function callouts(list: readonly Callout[], outline: { left: number; right: number }, screen: { width: number; height: number }, gap = 7): void {
  const middle = (outline.left + outline.right) / 2;
  for (const c of list) if (c.side === undefined || Math.abs(c.ax - middle) > 24) c.side = c.ax < middle ? -1 : 1;
  for (const side of [-1, 1] as const) {
    const col = list.filter((c) => c.side === side).sort((a, b) => a.ay - b.ay);
    if (!col.length) continue;
    // Boxes line up on the inner edge, just outside the machine and all named points, or as far out as the window allows
    const free = side < 0 ? Math.min(outline.left - 20, ...col.map((c) => c.ax - 12)) : Math.max(outline.right + 20, ...col.map((c) => c.ax + 12));
    const edge = (c: Callout): number => (side < 0 ? Math.max(MARGIN + c.w, free) : Math.min(screen.width - MARGIN - c.w, free));
    const stack = (): void => {
      let y = MARGIN;
      for (const c of col) { c.y = Math.max(y + c.h, c.ay + c.h / 2); y = c.y + gap; }
      let floor = screen.height - MARGIN;
      for (const c of [...col].reverse()) { c.y = Math.min(c.y, floor); floor = c.y - c.h - gap; }
      for (const c of col) { c.ex = edge(c); c.x = c.ex + (side * c.w) / 2; c.ey = c.y - c.h / 2; }
    };
    stack();
    for (let pass = 0, again = true; again && pass < col.length; pass++) {
      again = false;
      for (let i = 1; i < col.length; i++) if (cross(col[i - 1]!, col[i]!)) { [col[i - 1], col[i]] = [col[i]!, col[i - 1]!]; stack(); again = true; }
    }
  }
}
