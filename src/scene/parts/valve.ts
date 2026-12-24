/**
 * Valves. All are centred on the origin with the pipe along x and the stem along +y.
 * `body` never moves; `moving` is posed with `pose(object, open)`, open = 0..1, so the learner sees the real position.
 */
import type * as THREE from 'three';
import { ball, box, casing, cyl, hoop, isHigh, join, prism, put, revolve, rod } from './geo';
import type { Geo } from './geo';
import { mix } from './palette';
import type { Paint } from './palette';
import { alongX, flange, flangeRadius, flangeThickness, pipeRadius } from './pipe';

export interface ValveParts {
  readonly body: Geo;
  /** Fixed drive on top, kept separate so it can be named and exploded */
  readonly drive: Geo;
  readonly moving: Geo;
  readonly pose: (o: THREE.Object3D, open: number) => void;
}
/** Half the length between flange faces, metres. */
export const valveHalf = (dn: number): number => Math.min(0.25, Math.max(0.1, pipeRadius(dn) * 1.7 + 0.05));

function ends(dn: number, half = valveHalf(dn)): Geo {
  const t = flangeThickness(dn);
  return join(put(flange(dn), half - t), put(flange(dn), -half, 0, 0, 0, Math.PI));
}
/** Swelling body between two flanges. */
function belly(dn: number, paint: Paint, fat = 1.35): Geo {
  const [r, h] = [pipeRadius(dn), valveHalf(dn)];
  return alongX(revolve([[r, -h], [r * 1.05, -h * 0.75], [r * fat, -h * 0.3], [r * fat, h * 0.3], [r * 1.05, h * 0.75], [r, h]], paint, { crease: 1.2 }));
}
export function handwheel(r: number, paint: Paint): Geo {
  const spokes = isHigh() ? [0, 1, 2].map((k) => { const a = (k * Math.PI * 2) / 3; return rod([0, r * 0.06, 0], [r * Math.cos(a), r * 0.06, r * Math.sin(a)], r * 0.05, paint, 6); }) : [rod([-r, r * 0.06, 0], [r, r * 0.06, 0], r * 0.05, paint, 5)];
  return join(hoop(r, r * 0.09, paint), ...spokes, put(cyl(r * 0.16, r * 0.16, paint), 0, 0, 0));
}

/** Slurry and gas isolation valve with a handwheel. The stem rises as it opens. */
export function gateValve(dn: number, paint: Paint = 'machineDark', wheel: Paint = 'warnRed'): ValveParts {
  const r = pipeRadius(dn);
  const neck = flangeRadius(dn) + 0.04;
  return {
    body: join(ends(dn), belly(dn, paint), revolve([[r * 0.85, 0], [r * 0.85, neck], [0, neck]], paint)),
    drive: join(
      put(casing(r * 2.5, 0.03, r * 1.9, paint, 0.01), 0, neck),
      put(box(0.022, 0.16, 0.03, paint), r * 0.7, neck + 0.03), put(box(0.022, 0.16, 0.03, paint), -r * 0.7, neck + 0.03),
      put(box(r * 1.6, 0.025, 0.05, paint), 0, neck + 0.18),
    ),
    moving: join(rod([0, neck, 0], [0, neck + 0.24, 0], 0.012, 'stainless', 8), put(handwheel(0.09 + dn * 0.0004, wheel), 0, neck + 0.21)),
    pose: (o, open) => { o.position.y = open * 0.07; o.rotation.y = open * 5; },
  };
}

/** Quarter-turn ball valve with a lever: lever along the pipe = open. */
export function ballValve(dn: number, paint: Paint = 'steelDark', lever: Paint = 'safety'): ValveParts {
  const r = pipeRadius(dn);
  const top = r * 1.35 + 0.05;
  const l = 0.14 + dn * 0.0008;
  return {
    body: join(ends(dn), belly(dn, paint, 1.45), put(cyl(0.022, 0.06, paint), 0, r * 1.2)),
    drive: join(),
    moving: join(put(cyl(0.016, 0.05, 'stainless', 0.016, 8), 0, top - 0.03), put(box(l, 0.014, 0.034, lever), l / 2 - 0.03, top + 0.015)),
    pose: (o, open) => { o.rotation.y = (1 - open) * (Math.PI / 2); },
  };
}

/** Control valve: globe body with a mushroom-shaped air drive. The stem and pointer rise as it opens. */
export function controlValve(dn: number, paint: Paint = 'machine', cap: Paint = 'tankBand'): ValveParts {
  const r = pipeRadius(dn);
  const neck = r * 1.5 + 0.05;
  const R = Math.min(0.2, 0.1 + dn * 0.0006);
  const y = neck + 0.17;
  return {
    body: join(ends(dn), belly(dn, paint, 1.5), put(cyl(r * 0.8 + 0.01, neck, paint), 0, 0)),
    drive: join(
      put(box(0.02, 0.17, 0.025, 'steel'), 0.045, neck), put(box(0.02, 0.17, 0.025, 'steel'), -0.045, neck),
      put(revolve([[0.03, 0], [R * 0.92, 0.035], [R, 0.05], [R, 0.075], [R * 0.92, 0.09], [R * 0.35, 0.13], [0, 0.135]], cap, { crease: 0.9 }), 0, y),
      put(casing(0.07, 0.09, 0.06, 'claddingDark', 0.01), 0, neck + 0.04, 0.075),
    ),
    moving: join(rod([0, neck - 0.02, 0], [0, y + 0.03, 0], 0.011, 'stainless', 8), put(box(0.07, 0.014, 0.014, 'warnRed'), 0, neck + 0.05)),
    pose: (o, open) => { o.position.y = open * 0.055; },
  };
}

/** Emergency shutdown valve: a spring closes it by itself when the air is let out. The pointer on top turns with the ball. */
export function shutdownValve(dn: number): ValveParts {
  const r = pipeRadius(dn);
  const y = r * 1.45 + 0.09;
  const R = 0.055 + dn * 0.00022;
  const l = 0.2 + dn * 0.0007;
  const cap = (s: number) => put(alongX(revolve([[0, 0], [R * 1.12, 0], [R * 1.12, 0.03], [0, 0.03]], 'steelDark')), s > 0 ? l / 2 : -l / 2 - 0.03, y + R);
  return {
    body: join(ends(dn), belly(dn, 'steelDark', 1.45), put(cyl(0.03, y, 'steel'), 0, 0)),
    drive: join(
      put(alongX(cyl(R, l, 'fire')), -l / 2, y + R), cap(1), cap(-1),
      put(casing(0.09, 0.07, R * 2, 'steel', 0.01), 0, y + R * 1.3),
    ),
    moving: join(put(cyl(0.035, 0.03, 'steelDark'), 0, y + R * 1.3 + 0.07), put(box(0.13, 0.016, 0.024, 'safety'), 0, y + R * 1.3 + 0.1)),
    pose: (o, open) => { o.rotation.y = (1 - open) * (Math.PI / 2); },
  };
}

/** Non-return valve. The flap arm on the side lifts with flow; the raised arrow shows the only way through (+x). */
export function checkValve(dn: number, paint: Paint = 'machineDark'): ValveParts {
  const r = pipeRadius(dn);
  const a = r * 0.9 + 0.02;
  return {
    body: join(
      ends(dn), belly(dn, paint, 1.4), put(cyl(r * 1.05, r * 1.6 + 0.05, paint), 0, 0), put(cyl(r * 1.3, 0.025, 'steel'), 0, r * 1.6 + 0.05),
      put(prism([[-a, -a * 0.35], [a * 0.2, -a * 0.35], [a * 0.2, -a * 0.8], [a, 0], [a * 0.2, a * 0.8], [a * 0.2, a * 0.35], [-a, a * 0.35]], 0.012, 'safety'), 0, r * 1.6 + 0.082, 0, -Math.PI / 2),
    ),
    drive: join(),
    moving: join(rod([0, 0, 0], [0, 0, 0.07], 0.012, 'stainless', 6), put(box(0.022, 0.15, 0.02, 'safety'), 0, -0.14, 0.07)),
    pose: (o, open) => { o.position.set(-r * 0.7, r * 1.05, r * 1.35); o.rotation.z = open * 1.1; },
  };
}

/** Spring safety valve, standing on its inlet at y = 0, about `h` tall, blowing out along +x. */
export function reliefValve(h: number, paint: Paint = 'fire'): Geo {
  const r = h * 0.14;
  return join(
    put(cyl(r * 1.7, h * 0.05, 'steel'), 0, 0), revolve([[r * 0.8, 0], [r * 0.8, h * 0.16], [r * 1.25, h * 0.24], [r * 1.25, h * 0.4], [r * 0.95, h * 0.45], [r * 0.95, h * 0.78], [r * 0.6, h * 0.84], [r * 0.6, h * 0.97], [r * 0.4, h], [0, h]], paint, { crease: 0.9 }),
    rod([0, h * 0.3, 0], [r * 2.1, h * 0.3, 0], r * 0.85, paint), put(alongX(cyl(r * 1.5, h * 0.05, 'steel')), r * 2.1, h * 0.3),
    rod([0, h * 0.86, 0], [-r * 1.7, h * 0.93, 0], r * 0.14, 'steelDark', 6),
  );
}

/** Two-way breather for low-pressure roofs: one hood lets gas out, the smaller one lets air in. Stands on y = 0. */
export function pressureVacuumValve(h: number): { body: Geo; hood: Geo } {
  const r = h * 0.2;
  return {
    body: join(
      cyl(r * 1.5, h * 0.05, 'steel'), revolve([[r * 0.8, 0.02], [r * 0.8, h * 0.4], [r * 1.35, h * 0.46], [r * 1.35, h * 0.62], [0, h * 0.62]], 'machine'),
      rod([0, h * 0.3, 0], [r * 2, h * 0.3, 0], r * 0.55, 'machine'), put(revolve([[0, -h * 0.13], [r * 1.0, -h * 0.13], [r * 1.0, h * 0.05], [0, h * 0.09]], 'machine'), r * 2, h * 0.3),
    ),
    hood: join(put(revolve([[r * 1.75, 0], [r * 1.75, h * 0.06], [r * 0.9, h * 0.2], [0, h * 0.24]], 'safety'), 0, h * 0.68), rod([0, h * 0.55, 0], [0, h * 0.75, 0], r * 0.2, 'steel', 8)),
  };
}

/** Coupling that snaps apart: two collars with a weak ring between them. */
export function breakaway(dn: number): Geo {
  const r = pipeRadius(dn);
  const front = alongX(revolve([[0, 0.02], [r * 2.1, 0.02], [r * 1.9, 0.12], [r, 0.13]], 'safety'));
  const back = alongX(revolve([[r, -0.13], [r * 1.9, -0.12], [r * 2.1, -0.02], [0, -0.02]], 'machineDark'));
  return join(front, back, alongX(revolve([[r * 1.5, -0.02], [r * 1.5, 0.02]], 'warnRed')));
}

/** Flame arrestor: a wide housing full of thin metal strips, between two cones. */
export function flameArrestor(dn: number, length: number): Geo {
  const [r, h] = [pipeRadius(dn), length / 2];
  const R = Math.min(h * 0.95, r * 2.6 + 0.06);
  return join(
    ends(dn, h),
    alongX(revolve([[r, -h], [r, -h * 0.75], [R * 0.92, -h * 0.35], [R * 0.92, h * 0.35], [r, h * 0.75], [r, h]], mix('machine', 'steel', 0.4))),
    ...[-1, 1].map((s) => put(alongX(cyl(R * 1.08, 0.03, 'steelDark')), s * h * 0.35 - 0.015)),
    ...(isHigh() ? Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return rod([-h * 0.42, R * Math.cos(a), R * Math.sin(a)], [h * 0.42, R * Math.cos(a), R * Math.sin(a)], 0.012, 'galvanised', 6); }) : []),
  );
}
/** Round knob, for doors and drains. */
export const knob = (r: number, paint: Paint = 'steelDark'): Geo => ball(r, paint);
