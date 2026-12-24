/** Alarm limits. Each has a gap between "on" and "off" so it does not chatter. Messages are in src/data/content/alarms.ts. */
import { ALARM_TEXT } from '../data/content/alarms';
import type { AlarmId } from '../data/content/alarms';
import { d } from '../data/design';
import { CYCLE_SECONDS } from './vpsaCycle';
import { highestLel } from './gasTrain';
import { P } from './params';
import { agitatorTarget } from './slurry';
import { M } from './state';
import type { SimState } from './state';
import type { Severity } from './types';

interface Rule {
  readonly id: AlarmId;
  readonly item: string;
  readonly severity: Severity;
  readonly value: (st: SimState) => number;
  /** Comes on at or beyond `on`, clears at or before `off`. If on < off it is a low alarm */
  readonly on: number;
  readonly off: number;
  /** Picks the item when more than one can raise this alarm */
  readonly where?: (st: SimState) => string;
  /** More items that stop together with `item` */
  readonly also?: readonly string[];
}
const rule = (id: AlarmId, item: string, severity: Severity, on: number, off: number, value: Rule['value']): Rule => ({ id, item, severity, on, off, value });
const when = (id: AlarmId, item: string, severity: Severity, test: (st: SimState) => boolean): Rule => rule(id, item, severity, 1, 0, (st) => (test(st) ? 1 : 0));

export const RULES: readonly Rule[] = [
  when('esd-active', 'esd-panel', 'alarm', (st) => st.esd),
  rule('gas-high', 'gd-cleaning', 'alarm', d('gasAlarmHigh'), d('gasAlarmLow'), highestLel),
  rule('gas-low', 'gd-cleaning', 'warning', d('gasAlarmLow'), d('gasAlarmLow') / 2, highestLel),
  rule('ph-low', 'ph-primary', 'warning', 6.9, 7, (st) => st.d1.ph),
  rule('ph-very-low', 'ph-primary', 'alarm', 6.6, 6.7, (st) => st.d1.ph),
  rule('vfa-high', 'primary-digester', 'warning', d('vfaAlkAlarm'), d('vfaAlkAlarm') - 0.04, (st) => st.d1.ratio),
  rule('vfa-very-high', 'primary-digester', 'alarm', 0.8, 0.7, (st) => st.d1.ratio),
  rule('temp-low', 'tt-primary', 'warning', 35, 35.5, (st) => st.d1.t),
  rule('temp-high', 'tt-primary', 'warning', 42, 41.5, (st) => st.d1.t),
  when('hot-water-low', 'hot-water-pump', 'warning', (st) => st.causes.hotWaterPumpFailed),
  rule('foam-high', 'lt-primary', 'warning', 0.7, 0.5, (st) => st.foam),
  rule('foam-very-high', 'lt-primary', 'alarm', 1.2, 1, (st) => st.foam),
  rule('level-high', 'lt-primary', 'warning', d('levelAlarm'), d('levelAlarm') - 0.1, (st) => st.d1.x[M]! / P.rhoS / P.area1),
  when('feed-trip', 'feed-pump', 'alarm', (st) => st.feedTrip),
  when('mixing-full', 'lt-mixing', 'warning', (st) => st.mixFull),
  { ...when('agitators-stopped', 'agitator-p1', 'alarm', (st) => st.causes.primaryAgitatorsFailed || agitatorTarget(st) === 0), also: ['agitator-p2', 'agitator-p3'] },
  rule('digester-pressure', 'pt-primary', 'warning', 22, 20, (st) => st.d1.pressure),
  {
    ...when('relief-open', 'pvrv-primary', 'alarm', (st) => st.rates.vent > 0.5),
    where: (st) => (st.holderPressure > d('pvrvPressure') ? 'pvrv-holder' : st.d2.pressure > d('pvrvPressure') ? 'pvrv-secondary' : 'pvrv-primary'),
  },
  rule('holder-high', 'lt-holder', 'warning', d('flareStartLevel') + 0.01, d('flareStartLevel') - 0.02, (st) => st.holderLevel),
  rule('holder-low', 'lt-holder', 'warning', 0.15, 0.2, (st) => st.holderLevel),
  when('upgrading-stopped', 'feed-compressor', 'warning', (st) => !st.upgradingOn),
  rule('h2s-carbon', 'at-h2s', 'alarm', d('carbonH2SAlarm'), d('carbonH2SAlarm') - 2, (st) => st.h2sCarbon),
  rule('cooler-warm', 'gas-cooler', 'warning', 12, 10, (st) => st.gasTemp),
  when('vpsa-valve', 'vpsa-valve-skid', 'alarm', (st) => st.causes.stuckVessel >= 0 && st.vpsaRunTime > CYCLE_SECONDS / 4),
  rule('vpsa-overload', 'vpsa-valve-skid', 'warning', 1, 0.95, (st) => st.vpsaLoad),
  when('off-spec', 'gas-analyser', 'alarm', (st) => st.offSpec),
  rule('hp-hot', 'hp-intercoolers', 'warning', d('hpTempAlarm'), d('hpTempAlarm') - 10, (st) => st.hpTemp),
  when('hp-trip', 'hp-compressor', 'alarm', (st) => st.hpTripped),
  when('cascade-full', 'pt-cascade', 'notice', (st) => st.hpUnloaded),
];
const LOG_LENGTH = 60;
/** An alarm that comes back within this many simulated seconds is the same event */
const REPEAT = 12 * 3600;

export function checkAlarms(st: SimState): void {
  for (const a of RULES) {
    const v = a.value(st);
    const active = st.activeAlarms[a.id];
    const high = a.on > a.off;
    if (!active) {
      if (high ? v < a.on : v > a.on) continue;
      const last = st.alarmLog.find((x) => x.id === a.id);
      if (last && last.clearedAt !== null && st.time - last.clearedAt < REPEAT) {
        last.clearedAt = null;
        last.count += 1;
        st.activeAlarms[a.id] = last;
        continue;
      }
      const alarm = { id: a.id, severity: a.severity, message: ALARM_TEXT[a.id], itemId: a.where?.(st) ?? a.item, time: st.time, clearedAt: null, count: 1, ...(a.also ? { also: a.also } : {}) };
      st.activeAlarms[a.id] = alarm;
      st.alarmLog.unshift(alarm);
      if (st.alarmLog.length > LOG_LENGTH) st.alarmLog.length = LOG_LENGTH;
    } else if (high ? v <= a.off : v >= a.off) {
      active.clearedAt = st.time;
      delete st.activeAlarms[a.id];
    }
  }
}
