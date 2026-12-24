/** Gas cleaning section: condensate trap to carbon filter. Part keys match src/data/content/explain/cleaning.ts. */
import type { Vec3 } from '../../data/equipment';
import { MEDIA } from '../../data/media';
import { axialFan, box, casing, cyl, disc, dishedVessel, gauge, join, knob, ladder, legs, louvre, lyingVessel, manhole, mix, motor, plinth, put, repeat, revolve, rod, saddle, sightGlass, skid, skirt, transmitter, tube } from '../parts';
import type { Paint } from '../parts';
import { Kit, SPIN } from './kit';
import type { MachineBuilder } from './types';

const CLEAN = MEDIA['clean-biogas'].colour as Paint;

export const condensateTrap: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('shell', join(plinth(1.3, 0.08, 1.3), legs(0.38, 0.55, 4, 'galvanised', 0.06)));
  k.add('shell', put(dishedVessel(0.46, 1.42, 'vessel'), 0, 0.36), { shell: true });
  k.add('shell', put(revolve([[0.46, 0], [0.5, 0], [0.5, 0.05], [0.46, 0.05]], 'steel'), 0, 1.45));
  k.lead('inlet-nozzle', 'in', [[0, 0.6, -0.3]]);
  k.lead('outlet-nozzle', 'out', [[0.3, 1.4, 0]]);
  k.lead('drain-seal', 'drain', [[0, 0.25, 0], [0, 0.45, 0]]);
  k.add('sight-glass', put(sightGlass(0.44, 0.65, 1.2), 0, 0, 0, 0, -0.8));
  k.add('demister', put(cyl(0.43, 0.12, 'steel'), 0, 1.2), { role: 'inside' });
  k.add('water-pool', put(cyl(0.42, 0.22, 'water'), 0, 0.48), { role: 'inside' });
  return k.finish({ cutFacing: 0.8 });
};

/** Two-lobe gas blower: a thick housing with two figure-of-eight rotors. */
export const biogasBlower: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('casing', join(plinth(2.1, 0.1, 1.5), put(skid(1.9, 1.3, 0.16), 0, 0.1)));
  k.add('casing', join(put(casing(0.8, 0.95, 0.62, 'machine', 0.09), 0.1, 0.42, 0.28), put(box(0.9, 0.16, 0.6, 'machine'), 0.1, 0.26, 0.28), ...[0.12, 0.28, 0.44].map((z) => put(box(0.84, 0.99, 0.03, 'machineDark'), 0.1, 0.4, z))), { shell: true });
  k.lead('inlet-nozzle', 'in', [[-0.6, 0.8, 0], [-0.6, 0.8, 0.28], [-0.2, 0.8, 0.28]]);
  k.lead('outlet-nozzle', 'out', [[0.75, 1.1, 0], [0.75, 1.1, 0.28], [0.4, 1.1, 0.28]]);
  const lobe = () => put(revolve([[0, -0.25], [0.12, -0.25], [0.12, 0.25], [0, 0.25]], 'stainless', { seg: 12 }), 0, 0.13, 0, Math.PI / 2);
  const rotor = (y: number) => k.add('lobes', join(lobe(), put(lobe(), 0, 0, 0, 0, 0, Math.PI), put(cyl(0.07, 0.56, 'steelDark'), 0, 0, -0.28, Math.PI / 2)), { role: 'inside', at: [0.1, y, 0.28] });
  const [a, b] = [rotor(1.06), rotor(0.76)];
  b.rotation.z = Math.PI / 2;
  k.add('timing-gears', join(...[1.06, 0.76].map((y) => put(cyl(0.15, 0.05, 'brass'), 0.1, y, 0.62, Math.PI / 2))), { role: 'inside' });
  k.add('shaft-seals', put(cyl(0.09, 0.05, 'brass'), 0.1, 0.91, -0.06, Math.PI / 2), { role: 'inside' });
  k.add('motor', put(motor(0.24, 0.5, 0.45).body, 0.1, 0.72, -0.18, 0, -Math.PI / 2, 0), { explode: [0, 0, -0.9] });
  const c = k.add('coupling', join(put(cyl(0.1, 0.14, 'steelDark'), 0, 0, -0.07, Math.PI / 2), put(box(0.19, 0.04, 0.05, 'safety'), 0, -0.02)), { role: 'moving', at: [0.1, 0.72, -0.12] });
  return k.finish({ cutFacing: Math.PI / 2, cutAngle: 2.8, cutCentre: [0.1, 0, 0.3], update: (f) => { const s = f.dt * f.speed * SPIN.medium; a.rotation.z += s; b.rotation.z -= s; c.rotation.z += s; } });
};

export const scrubber: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [r, h] = [0.78, 7];
  k.add('sump', join(cyl(1.12, 0.1, 'plinth'), put(cyl(0.98, 0.72, 'machineDark'), 0, 0.1), put(revolve([[0.98, 0], [0.8, 0.14]], 'machineDark'), 0, 0.82)), { shell: true });
  k.add('shell', join(put(cyl(r, 5.65, mix('water', 'cladding', 0.7)), 0, 0.9), put(revolve([[r, 0], [r * 0.9, 0.2], [r * 0.5, 0.38], [0, 0.42]], mix('water', 'cladding', 0.7)), 0, 6.55)), { shell: true });
  k.add('shell', join(...[1.9, 3.4, 4.9, 6.5].map((y) => put(revolve([[r, 0], [r + 0.07, 0], [r + 0.07, 0.07], [r, 0.07]], 'claddingDark'), 0, y))), { shell: true });
  k.add('shell', join(put(ladder(5.6), 0, 0.1, r + 0.16).rotateY(Math.PI - 0.5), manhole(0.26, [-r * 0.77, 2.7, r * 0.62], [-0.78, 0, 0.62])));
  k.lead('gas-inlet', 'in', [[-0.7, 1.1, 0]]);
  k.lead('gas-inlet', 'out', [[0.2, 6.5, 0]]);
  k.lead('boiler-branch', 'fuel', [[0, 5.5, 0.6]]);
  k.add('packing', repeat(put(cyl(r - 0.06, 1.15, mix('beads', 'water', 0.3)), 0, 0), [[0, 2.1, 0], [0, 3.6, 0]]), { role: 'inside' });
  k.add('packing-support', repeat(cyl(r - 0.03, 0.05, 'steelDark'), [[0, 2.03, 0], [0, 3.53, 0]]), { role: 'inside' });
  k.add('spray-nozzle', join(rod([-0.6, 5.15, 0], [0.6, 5.15, 0], 0.05, 'steel'), repeat(cyl(0.1, 0.14, 'brass', 0.03), [[-0.4, 5.0, 0], [0, 5.0, 0], [0.4, 5.0, 0]])), { role: 'inside' });
  k.add('demister', put(cyl(r - 0.05, 0.16, 'steel'), 0, 5.8), { role: 'inside' });
  k.add('circulation-pipe', join(tube([[0.95, 0.35, 1.4], [1.12, 0.35, 1.4], [1.15, 0.5, 1.3], [0.95, 0.9, 0.75], [0.72, 1.3, 0.52], [0.72, 5.0, 0.52], [0.6, 5.15, 0.4], [0.35, 5.15, 0.2]], 0.045, 'water'), rod([0.1, 0.35, 0.9], [0.2, 0.35, 1.35], 0.05, 'water'), ...[2, 3.5].map((y) => put(box(0.14, 0.05, 0.14, 'steel'), 0.68, y, 0.49))));
  return k.finish({ cutFacing: 1.9, cutAngle: 2.0, labelAnchor: [0, h + 0.5, 0], shapes: [{ kind: 'cyl', x: 0, y: 0, z: 0, r: 0.98, h: 0.9 }, { kind: 'cyl', x: 0, y: 0.9, z: 0, r: r + 0.05, h: h - 0.9 }] });
};

export const gasCooler: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [y, r] = [1.1, 0.34];
  k.add('shell', join(plinth(2.5, 0.08, 1.2), put(saddle(r, y - 0.08), -0.55, 0.08), put(saddle(r, y - 0.08), 0.55, 0.08)));
  k.add('shell', join(put(disc(r, 1.6, 'cladding'), -0.8, y), ...[-0.4, 0, 0.4].map((x) => put(revolve([[r, 0], [r + 0.014, 0], [r + 0.014, 0.04], [r, 0.04]], 'claddingDark'), x, y, 0, 0, 0, -Math.PI / 2))), { shell: true });
  for (const s of [-1, 1]) k.add('water-box', join(put(disc(r + 0.09, 0.05, 'steel'), s * 0.8 - 0.025, y), put(lyingVessel(r, 0.5, 'machineDark'), s * 0.86, y)), { explode: [s * 0.8, 0, 0] });
  k.add('tube-bundle', repeat(disc(0.022, 1.6, 'brass'), Array.from({ length: 19 }, (_, i): Vec3 => { const ring = i === 0 ? 0 : i < 7 ? 0.12 : 0.24; const a = i * 1.047 + (i > 6 ? i * 0.02 : 0); return [-0.8, y + ring * Math.cos(a / (i > 6 ? 2 : 1)), ring * Math.sin(a / (i > 6 ? 2 : 1))]; })), { role: 'inside' });
  k.add('baffles', join(...[-0.5, -0.17, 0.17, 0.5].map((x, i) => put(revolve([[0, 0], [r - 0.02, 0], [r - 0.02, 0.02], [0, 0.02]], 'steel', { from: i % 2 ? 0 : Math.PI, sweep: Math.PI }), x, y, 0, 0, 0, -Math.PI / 2))), { role: 'inside' });
  k.lead('gas-nozzles', 'in', [[-0.9, y, 0]]);
  k.lead('gas-nozzles', 'out', [[0.9, y, 0]]);
  k.lead('water-nozzles', 'cwIn', [[-0.6, 0.6, -0.2], [-0.6, 0.85, -0.2]]);
  k.lead('water-nozzles', 'cwOut', [[0.6, 0.6, -0.2], [0.6, 0.85, -0.2]]);
  k.lead('drain', 'drain', [[0, 0.25, 0], [0, 0.8, 0]]);
  k.add('thermometer', join(put(gauge(0.08, 0.1).body, 0.95, y + 0.52, 0), put(gauge(0.08, 0.1).needle, 0.95, y + 0.52, 0)));
  return k.finish({ cutFacing: Math.PI / 2, cutAngle: 2.7 });
};

export const chiller: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('cabinet', join(plinth(2.7, 0.1, 1.7), put(box(2.5, 0.12, 1.5, 'steelDark'), 0, 0.1)));
  k.add('cabinet', put(casing(2.5, 1.35, 1.5, 'cladding', 0.04), 0, 0.22), { shell: true });
  k.add('condenser-coil', join(put(louvre(1.1, 0.75), -0.58, 0.7, -0.76, 0, Math.PI, 0), put(louvre(1.1, 0.75), 0.58, 0.7, -0.76, 0, Math.PI, 0), put(louvre(1.2, 0.8), -1.26, 0.6, 0, 0, -Math.PI / 2, 0), put(louvre(1.2, 0.8), 1.26, 0.6, 0, 0, Math.PI / 2, 0)));
  k.add('cabinet', join(...[-0.62, 0.62].map((x) => put(box(1.1, 0.55, 0.02, 'claddingDark'), x, 0.92, 0.75))), { explode: [0, 0, 1] });
  const blades = [-0.62, 0.62].map((x) => {
    const f = axialFan(0.48);
    k.add('fans', put(f.ring, x, 1.66), { explode: [0, 1, 0] });
    return k.add('fans', f.blades, { role: 'moving', at: [x, 1.66, 0] });
  });
  k.add('refrigerant-compressor', join(put(cyl(0.24, 0.55, 'machineDark'), -0.6, 0.24), put(revolve([[0.24, 0], [0.16, 0.1], [0, 0.14]], 'machineDark'), -0.6, 0.79)), { role: 'inside' });
  k.add('evaporator', put(lyingVessel(0.2, 1.3, 'water'), 0.35, 0.5, 0.35), { role: 'inside' });
  k.add('expansion-valve', put(knob(0.07, 'brass'), -0.2, 0.75, 0.2), { role: 'inside' });
  k.add('water-pump', put(cyl(0.13, 0.35, 'motor'), 1.0, 0.24, 0.3), { role: 'inside' });
  k.nozzles('water-nozzles', 0.12);
  return k.finish({ cutFacing: Math.PI / 2, cutAngle: 2.6, update: (f) => { for (const b of blades) b.rotation.y += f.dt * f.speed * SPIN.fast * 0.8; } });
};

export const condensatePit: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  k.add('walls', join(put(box(1.6, 0.52, 0.16, 'concrete'), 0, 0, 0.72), put(box(1.6, 0.52, 0.16, 'concrete'), 0, 0, -0.72), put(box(0.16, 0.52, 1.6, 'concrete'), 0.72, 0), put(box(0.16, 0.52, 1.6, 'concrete'), -0.72, 0), put(box(1.4, 0.04, 1.4, 'water'), 0, 0.2)));
  k.add('cover', join(put(box(1.5, 0.05, 1.5, 'steel'), 0, 0.52), put(box(0.6, 0.03, 0.6, 'steelDark'), 0.3, 0.57, 0.3), put(box(0.16, 0.03, 0.03, 'safety'), 0.3, 0.6, 0.3)), { explode: [0, 1, 0] });
  k.nozzles('inlet-pipes', 0.2);
  k.add('sump-pump', join(put(cyl(0.12, 0.3, 'machineDark'), -0.2, 0.2, -0.2), put(transmitter(0.35), -0.45, 0.57, -0.45)));
  return k.finish({ labelAnchor: [0, 1, 0] });
};

/** Two carbon beds, one after the other, on one frame. */
export const carbonFilter: MachineBuilder = (ctx) => {
  const k = new Kit(ctx);
  const [r, xs] = [0.62, [-0.78, 0.78]];
  k.add('shell', join(plinth(3.5, 0.1, 1.7), ...xs.map((x) => put(skirt(r * 0.95, 0.75, 'machineDark'), x, 0.1))));
  for (const x of xs) {
    k.add('shell', put(dishedVessel(r, 2.35, 'vessel'), x, 0.6), { shell: true });
    k.add('shell', join(...[1.1, 2.45].map((y) => put(revolve([[r, 0], [r + 0.03, 0], [r + 0.03, 0.06], [r, 0.06]], 'vesselBand'), x, y))), { shell: true });
    k.add('bed', put(cyl(r - 0.04, 1.2, 'carbon'), x, 1.15), { role: 'inside' });
    k.add('support-grid', put(cyl(r - 0.03, 0.05, 'steel'), x, 1.08), { role: 'inside' });
    k.add('gas-distributor', put(cyl(0.3, 0.05, 'stainless'), x, 2.6), { role: 'inside' });
    k.add('emptying-hatch', manhole(0.17, [x, 1.25, r - 0.05], [0, 0, 1]));
    k.add('fill-hatch', manhole(0.17, [x + 0.28, 2.72, 0.1], [0.3, 1, 0.1]), { explode: [0, 0.6, 0] });
  }
  k.lead('inlet-nozzle', 'in', [[-0.78, 3.2, 0], [-0.78, 2.9, 0]], CLEAN);
  // From the bottom of the first bed up to the top of the second
  k.add('shell', tube([[-0.78, 0.62, 0], [-0.78, 0.42, 0], [-0.7, 0.36, 0], [-0.1, 0.36, 0], [0, 0.46, 0], [0, 3.1, 0], [0.1, 3.2, 0], [0.7, 3.2, 0], [0.78, 3.1, 0], [0.78, 2.9, 0]], 0.08, CLEAN));
  k.lead('outlet-nozzle', 'out', [[0.78, 0.5, 0], [0.78, 0.7, 0]], CLEAN);
  return k.finish({ cutFacing: Math.PI / 2, cutAngle: 2.2, cutCentre: [0, 0, -0.35], labelAnchor: [0, 3.8, 0] });
};
