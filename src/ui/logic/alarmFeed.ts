/**
 * Turns the engine's alarm log into what the page shows. At high time speeds an alarm can come and go inside one frame,
 * so a cleared alarm is kept in view for a few real seconds. Pure: the caller passes the real time.
 */
import type { Alarm, Severity } from '../../sim';

/** Real milliseconds a cleared alarm stays in the main list */
export const LINGER_MS = 6000;
const ORDER: Readonly<Record<Severity, number>> = { alarm: 0, warning: 1, notice: 2 };

export interface AlarmFeed {
  /** On now, most serious first */
  readonly active: readonly Alarm[];
  /** Cleared within the last few real seconds */
  readonly justCleared: readonly Alarm[];
  /** Older ones, newest first */
  readonly earlier: readonly Alarm[];
  /** Came on since the last call */
  readonly fresh: readonly Alarm[];
}

export function createAlarmFeed(): (state: { activeAlarms: Record<string, Alarm>; alarmLog: Alarm[] }, nowMs: number) => AlarmFeed {
  let seen = new Map<Alarm, { count: number; clearedAt: number | null; until: number }>();
  return (state, nowMs) => {
    const next: typeof seen = new Map();
    const fresh: Alarm[] = [];
    const justCleared: Alarm[] = [];
    const earlier: Alarm[] = [];
    for (const a of state.alarmLog) {
      const was = seen.get(a);
      if (!was || a.count > was.count) fresh.push(a);
      const changed = !was || was.clearedAt !== a.clearedAt || was.count !== a.count;
      const until = a.clearedAt === null ? 0 : changed ? nowMs + LINGER_MS : was!.until;
      next.set(a, { count: a.count, clearedAt: a.clearedAt, until });
      if (a.clearedAt === null) continue;
      (nowMs < until ? justCleared : earlier).push(a);
    }
    seen = next;
    const active = Object.values(state.activeAlarms).sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || b.time - a.time);
    return { active, justCleared, earlier, fresh };
  };
}
