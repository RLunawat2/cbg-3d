/** Every English text that content and data can put on screen, as lookup patterns. Interface words are found in the browser test instead. */
import { ALARM_TEXT } from '../src/data/content/alarms';
import { CONTROL_TEXT } from '../src/data/content/controls';
import { FAULT_TEXT, REFUSED_TEXT } from '../src/data/content/faults';
import { ROLES } from '../src/data/content/roles';
import { PIECE_NAMES, STOPS } from '../src/data/content/tour';
import { CONNECTIONS, EQUIPMENT, SECTIONS } from '../src/data/equipment';
import { pattern } from '../src/data/i18n';
import { MEDIA } from '../src/data/media';
import { createSim, FAULT_IDS } from '../src/sim';
import { EXPLANATIONS } from '../src/ui/explain';
import { UNIT_HELP } from '../src/ui/logic/format';

/** Every string inside a value, except those under the given names */
function strings(x: unknown, skip: readonly string[] = []): string[] {
  if (typeof x === 'string') return [x];
  if (!x || typeof x !== 'object') return [];
  return Object.entries(x).flatMap(([k, v]) => (skip.includes(k) ? [] : strings(v, skip)));
}
const keys = (list: string[]): string[] => [...new Set(list.filter((s) => /[A-Za-z]/.test(s)).map((s) => pattern(s).key))];

/** Labels, words and units of the live values, in every fault and with everything switched off */
function readings(): string[] {
  const out: string[] = [];
  const collect = (change: (s: ReturnType<typeof createSim>) => void, hours: number) => {
    const sim = createSim({ controls: { timeSpeed: 86_400 } });
    change(sim);
    for (let i = 0; i < 12; i++) {
      sim.step((hours * 3600) / 12);
      for (const it of EQUIPMENT) for (const r of sim.itemReadings(it.id)) out.push(r.label, ...(typeof r.value === 'string' ? [r.value] : []));
    }
  };
  for (const id of FAULT_IDS) collect((s) => s.injectFault(id), id === 'gas-leak' || id === 'compressor-trip' || id === 'stuck-vpsa-valve' ? 5 : 240);
  collect((s) => s.pressEsd(), 6);
  collect((s) => { s.setControl('feedRate', 0); s.setControl('truckAvailable', false); }, 2400);
  collect((s) => { s.setControl('compressorOn', false); s.setControl('agitatorOn', false); s.setControl('cottonFeed', 10); s.setControl('cottonPretreat', false); }, 48);
  collect((s) => { s.injectFault('stuck-vpsa-valve'); s.respond('stuck-vpsa-valve', 'isolate-vessel'); s.injectFault('saturated-carbon'); s.respond('saturated-carbon', 'change-carbon'); }, 4);
  return out;
}

export const hindiKeys = (): Record<'explain' | 'names' | 'texts', string[]> => ({
  explain: keys(strings(EXPLANATIONS, ['key'])),
  names: keys([...EQUIPMENT.map((i) => i.name), ...CONNECTIONS.map((c) => c.name), ...SECTIONS.map((s) => s.name), ...Object.values(MEDIA).flatMap((m) => [m.name, m.note])]),
  texts: keys([...strings(ROLES), ...strings(ALARM_TEXT), ...strings(CONTROL_TEXT), ...strings(FAULT_TEXT), REFUSED_TEXT, ...strings(PIECE_NAMES), ...STOPS.flatMap((s) => [s.title, s.text, s.stay ?? '']), ...EQUIPMENT.flatMap((i) => i.standalone ?? []), ...UNIT_HELP.flat(), ...readings()]),
});
