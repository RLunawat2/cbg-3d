import { it } from 'vitest';
import { writeFileSync } from 'fs';
import { EQUIPMENT } from '../src/data/equipment';
import { createSim } from '../src/sim';
it('dump', () => {
  const dump = (f: (s: ReturnType<typeof createSim>) => void, h = 6) => { const s = createSim(); f(s); for (let i = 0; i < h * 60; i++) s.step(60); return Object.fromEntries(EQUIPMENT.map((e) => [e.id, s.itemReadings(e.id).map((r) => `${r.label}=${typeof r.value === 'number' ? +r.value.toFixed(3) : r.value} ${r.unit}${r.status === 'ok' ? '' : '!' + r.status}`).join('; ')])); };
  const n = dump(() => {});
  const c = { esd: dump((s) => s.pressEsd()), comp: dump((s) => s.setControl('compressorOn', false)), feed0: dump((s) => s.setControl('feedRate', 0), 24 * 40) };
  let out = '';
  for (const e of EQUIPMENT) { out += `${e.id}\n   n: ${n[e.id]}\n`; for (const [k, v] of Object.entries(c)) if (v[e.id] !== n[e.id]) out += `   ${k}: ${v[e.id]}\n`; }
  writeFileSync('zz.txt', out);
}, 100000);
