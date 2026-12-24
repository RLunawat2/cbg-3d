/** Longest real time one frame may count for, seconds. A slow computer runs the plant slower instead of in jumps */
export const MAX_FRAME = 0.05;

/** What happens each frame: move the plant on, and refresh the numbers on the page a few times a second. */
export function createTick(o: { step(realSeconds: number): void; paused(): boolean; refresh(nowMs: number): void; refreshEveryMs(): number }): (realSeconds: number, nowMs: number) => void {
  let shown = -Infinity;
  return (dt, now) => {
    if (dt > 0 && !o.paused()) o.step(Math.min(MAX_FRAME, dt));
    if (now - shown < o.refreshEveryMs()) return;
    shown = now;
    o.refresh(now);
  };
}
