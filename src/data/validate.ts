/** Checks on the plant data. Each function returns a list of problems; an empty list means all is well. */
import type { Connection, EquipmentItem, Vec3 } from './equipment';
import { worldPort } from './equipment';

/** Every item named in the "Equipment" list of docs/SPEC.md, mapped to the IDs that satisfy it. */
export const SPEC_ITEMS: Readonly<Record<string, readonly string[]>> = {
  weighbridge: ['weighbridge'], bunker: ['feed-bunker'], shredder: ['shredder'], conveyor: ['feed-conveyor'],
  'stone/metal trap': ['stone-metal-trap'], 'mixing tank': ['mixing-tank'], 'feed pump': ['feed-pump'],
  'cotton stalk pretreatment': ['cotton-pretreatment'],
  'primary and secondary digesters': ['primary-digester', 'secondary-digester'],
  agitators: ['agitator-p1', 'agitator-p2', 'agitator-p3', 'agitator-s1', 'agitator-s2', 'mixing-agitator'],
  'heating coils': ['primary-heating-coils', 'secondary-heating-coils'], boiler: ['boiler'], 'gas holder': ['gas-holder'],
  'pressure/vacuum relief valve': ['pvrv-primary', 'pvrv-secondary', 'pvrv-holder'],
  'condensate trap': ['condensate-trap'], blower: ['biogas-blower'], 'H2S scrubber': ['h2s-scrubber'], chiller: ['chiller', 'gas-cooler'],
  'carbon filter': ['carbon-filter'], 'feed compressor': ['feed-compressor'],
  'VPSA vessels': ['vpsa-vessel-a', 'vpsa-vessel-b', 'vpsa-vessel-c', 'vpsa-vessel-d'], 'VPSA valves': ['vpsa-valve-skid'],
  'vacuum pump': ['vacuum-pump'], 'buffer tank': ['buffer-tank'], 'off-gas line': ['offgas-stack', 'offgas-line'],
  dryer: ['gas-dryer'], 'gas analyser': ['gas-analyser'], 'multi-stage compressor': ['hp-compressor'], intercoolers: ['hp-intercoolers'],
  cascade: ['cbg-cascade'], 'filling point': ['filling-point'],
  separator: ['separator'], 'solids store': ['solids-store'], 'liquid tank': ['liquid-tank'], 'recycle line': ['recycle-pump', 'recycle-line'],
  flare: ['flare'], 'flame arrestors': ['fa-gas-main', 'fa-flare', 'fa-boiler'],
  'gas detectors': ['gd-boiler', 'gd-holder', 'gd-cleaning', 'gd-vpsa', 'gd-dispatch', 'gd-filling'],
  'emergency shutdown': ['esd-panel', 'esd-digestion', 'esd-holder', 'esd-upgrading', 'esd-dispatch', 'xv-gas-main'],
  'fire water': ['fire-water-tank', 'fire-pump', 'hydrant-dispatch', 'hydrant-upgrading', 'hydrant-holder', 'hydrant-digester', 'hydrant-feed'],
  'electrical panel': ['electrical-panel'], 'control room': ['control-room'],
};

type Items = readonly EquipmentItem[];
type Lines = readonly Connection[];
const EPS = 1e-6;

export function checkIds(items: Items, lines: Lines): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const { id } of [...items, ...lines]) {
    if (seen.has(id)) out.push(`Duplicate id: ${id}`);
    seen.add(id);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) out.push(`Not kebab-case: ${id}`);
  }
  const tags = new Set<string>();
  for (const { tag } of items) {
    if (!tag) continue;
    if (tags.has(tag)) out.push(`Duplicate tag: ${tag}`);
    tags.add(tag);
  }
  return out;
}

export function checkReferences(items: Items, lines: Lines): string[] {
  const out: string[] = [];
  const index = new Map(items.map((i) => [i.id, i]));
  const placed = new Map<string, number>();
  for (const q of lines) {
    for (const end of [q.from, q.to]) {
      const it = index.get(end.item);
      if (!it) out.push(`${q.id}: unknown item ${end.item}`);
      else if (!it.ports[end.port]) out.push(`${q.id}: ${end.item} has no port ${end.port}`);
    }
    for (const n of q.inline) {
      const it = index.get(n.item);
      if (!it) out.push(`${q.id}: unknown inline item ${n.item}`);
      else if (it.inline?.connectionId !== q.id || it.inline.at !== n.at) out.push(`${q.id}: ${n.item} does not point back to this line`);
      if (n.at <= 0 || n.at >= q.length) out.push(`${q.id}: ${n.item} is off the end of the line`);
      placed.set(n.item, (placed.get(n.item) ?? 0) + 1);
    }
  }
  for (const it of items) {
    if (it.parentId && !index.has(it.parentId)) out.push(`${it.id}: unknown parent ${it.parentId}`);
    if (it.inline && placed.get(it.id) !== 1) out.push(`${it.id}: must sit on exactly one line`);
  }
  return out;
}

/** Every item must have a connection, a parent, a place on a line, or a stated reason; every port must be used. */
export function checkConnected(items: Items, lines: Lines): string[] {
  const usedItems = new Set(lines.flatMap((q) => [q.from.item, q.to.item, ...q.inline.map((n) => n.item)]));
  const usedPorts = new Set(lines.flatMap((q) => [`${q.from.item}.${q.from.port}`, `${q.to.item}.${q.to.port}`]));
  const out: string[] = [];
  for (const it of items) {
    if (!usedItems.has(it.id) && !it.parentId && !it.standalone) out.push(`${it.id}: not connected and no reason given`);
    for (const port of Object.keys(it.ports)) if (!usedPorts.has(`${it.id}.${port}`)) out.push(`${it.id}.${port}: port is never used`);
  }
  return out;
}

const radius = (i: EquipmentItem) => Math.max(i.size[0], i.size[2]) / 2;
const halfSize = (i: EquipmentItem): [number, number] =>
  Math.round(i.rotation / 90) % 2 ? [i.size[2] / 2, i.size[0] / 2] : [i.size[0] / 2, i.size[2] / 2];

/** Gap between two footprints on the ground; negative means they overlap. */
export function footprintGap(a: EquipmentItem, b: EquipmentItem): number {
  const dx = Math.abs(a.position[0] - b.position[0]);
  const dz = Math.abs(a.position[2] - b.position[2]);
  if (a.shape === 'cyl' && b.shape === 'cyl') return Math.hypot(dx, dz) - radius(a) - radius(b);
  if (a.shape === 'box' && b.shape === 'box') {
    const [ax, az] = halfSize(a);
    const [bx, bz] = halfSize(b);
    const gx = dx - ax - bx;
    const gz = dz - az - bz;
    return gx > 0 && gz > 0 ? Math.hypot(gx, gz) : Math.max(gx, gz);
  }
  const [box, cyl] = a.shape === 'box' ? [a, b] : [b, a];
  const [hx, hz] = halfSize(box);
  const gx = dx - hx;
  const gz = dz - hz;
  const outside = Math.hypot(Math.max(gx, 0), Math.max(gz, 0));
  return (outside > 0 ? outside : Math.max(gx, gz)) - radius(cyl);
}

const standsOnGround = (i: EquipmentItem) => !i.parentId && (!i.inline || i.type === 'gas-detector' || i.type === 'estop');

export function checkFootprints(items: Items, minGap = 0.3): string[] {
  const ground = items.filter(standsOnGround);
  const out: string[] = [];
  ground.forEach((a, i) => {
    for (const b of ground.slice(i + 1)) {
      const gap = footprintGap(a, b);
      if (gap < minGap) out.push(`${a.id} and ${b.id} are ${gap.toFixed(2)} m apart`);
    }
  });
  return out;
}

/** Children must sit inside or touch their parent (with room for a pump or valve beside it). */
export function checkChildren(items: Items, reach = 1.5): string[] {
  const index = new Map(items.map((i) => [i.id, i]));
  return items.flatMap((i) => {
    const parent = i.parentId ? index.get(i.parentId) : undefined;
    if (!parent) return [];
    const gap = footprintGap(i, parent);
    const top = parent.position[1] + parent.size[1];
    return gap > reach || i.position[1] > top + 0.5 ? [`${i.id} is not on its parent ${parent.id}`] : [];
  });
}

const pipeRadius = (q: Connection) => q.dn / 2000;

/** Shortest distance from an axis-aligned segment to an item's body; 0 or less means it passes through. */
function segmentItemGap(a: Vec3, b: Vec3, it: EquipmentItem): number {
  const lo = [0, 1, 2].map((k) => Math.min(a[k]!, b[k]!));
  const hi = [0, 1, 2].map((k) => Math.max(a[k]!, b[k]!));
  const axisGap = (min: number, max: number, k: number) => Math.max(min - hi[k]!, lo[k]! - max, 0);
  const dy = axisGap(it.position[1], it.position[1] + it.size[1], 1);
  let horizontal: number;
  if (it.shape === 'cyl') {
    const dx = axisGap(it.position[0], it.position[0], 0);
    const dz = axisGap(it.position[2], it.position[2], 2);
    horizontal = Math.max(0, Math.hypot(dx, dz) - radius(it));
  } else {
    const [hx, hz] = halfSize(it);
    horizontal = Math.hypot(axisGap(it.position[0] - hx, it.position[0] + hx, 0), axisGap(it.position[2] - hz, it.position[2] + hz, 2));
  }
  return Math.hypot(dy, horizontal);
}

/** Routes: complete, axis-aligned, leave and enter ports the right way, stay clear of equipment. */
export function checkRoutes(items: Items, lines: Lines): string[] {
  const index = new Map(items.map((i) => [i.id, i]));
  const solid = items.filter(standsOnGround);
  const out: string[] = [];
  const dot = (u: Vec3, v: Vec3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const minus = (u: Vec3, v: Vec3): Vec3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
  for (const q of lines) {
    const start = index.get(q.from.item);
    const end = index.get(q.to.item);
    if (!start || !end || q.route.length < 2) {
      out.push(`${q.id}: incomplete route`);
      continue;
    }
    const ps = worldPort(start, q.from.port);
    const pe = worldPort(end, q.to.port);
    const first = q.route[0]!;
    const last = q.route[q.route.length - 1]!;
    if (Math.hypot(...minus(first, ps.pos)) > EPS) out.push(`${q.id}: does not start at its port`);
    if (Math.hypot(...minus(last, pe.pos)) > EPS) out.push(`${q.id}: does not end at its port`);
    if (dot(minus(q.route[1]!, first), ps.dir) <= EPS) out.push(`${q.id}: leaves ${q.from.item} in the wrong direction`);
    if (dot(minus(q.route[q.route.length - 2]!, last), pe.dir) <= EPS) out.push(`${q.id}: enters ${q.to.item} from the wrong direction`);
    const ends = new Set([start.id, end.id, start.parentId, end.parentId]);
    for (let i = 1; i < q.route.length; i++) {
      const a = q.route[i - 1]!;
      const b = q.route[i]!;
      const moved = minus(b, a).filter((v) => Math.abs(v) > EPS).length;
      if (moved !== 1) out.push(`${q.id}: leg ${i} is not along one axis (${a.map((v) => v.toFixed(2))} to ${b.map((v) => v.toFixed(2))})`);
      for (const it of solid) {
        if (q.inline.some((n) => n.item === it.id)) continue;
        const isEnd = ends.has(it.id);
        if (isEnd && (i === 1 || i === q.route.length - 1)) continue;
        const gap = segmentItemGap(a, b, it) - (q.kind === 'cable' || q.kind === 'haul' ? 0 : pipeRadius(q));
        if (gap <= (isEnd ? 0 : EPS)) out.push(`${q.id}: leg ${i} passes through ${it.id}`);
      }
    }
  }
  return out;
}

function segmentGap(a: Vec3, b: Vec3, u: Vec3, v: Vec3): number {
  // Axis-aligned segments are degenerate boxes, so the box distance is exact
  return Math.hypot(...[0, 1, 2].map((k) => Math.max(Math.min(a[k]!, b[k]!) - Math.max(u[k]!, v[k]!), Math.min(u[k]!, v[k]!) - Math.max(a[k]!, b[k]!), 0)));
}

/** Pipes of different lines must not run through each other. Lines that share an end point are allowed to meet. */
export function checkPipeClearance(lines: Lines, minGap = 0.02): string[] {
  const out: string[] = [];
  const pipes = lines.filter((q) => q.kind !== 'cable' && q.kind !== 'haul');
  pipes.forEach((p, i) => {
    for (const q of pipes.slice(i + 1)) {
      if (p.medium === 'fire-water' && q.medium === 'fire-water') continue;
      for (let j = 1; j < p.route.length; j++)
        for (let k = 1; k < q.route.length; k++) {
          const gap = segmentGap(p.route[j - 1]!, p.route[j]!, q.route[k - 1]!, q.route[k]!) - pipeRadius(p) - pipeRadius(q);
          if (gap < minGap) out.push(`${p.id} and ${q.id} clash near ${p.route[j]!.map((n) => n.toFixed(1))} (${gap.toFixed(2)} m)`);
        }
    }
  });
  return out;
}

/** Valves and instruments need room: away from bends and from each other. */
export function checkInlineSpacing(lines: Lines, fromBend = 0.35, apart = 0.6): string[] {
  const out: string[] = [];
  for (const q of lines) {
    let run = 0;
    const bends = q.route.map((v, i) => (run += i ? Math.hypot(v[0] - q.route[i - 1]![0], v[1] - q.route[i - 1]![1], v[2] - q.route[i - 1]![2]) : 0));
    q.inline.forEach((n, i) => {
      if (bends.some((b) => Math.abs(b - n.at) < fromBend)) out.push(`${q.id}: ${n.item} sits on a bend or port`);
      for (const other of q.inline.slice(i + 1)) if (Math.abs(other.at - n.at) < apart) out.push(`${q.id}: ${n.item} and ${other.item} are too close`);
    });
  }
  return out;
}

export function checkSpecItems(items: Items, lines: Lines): string[] {
  const ids = new Set([...items, ...lines].map((x) => x.id));
  return Object.entries(SPEC_ITEMS).flatMap(([name, list]) => list.filter((id) => !ids.has(id)).map((id) => `Spec item "${name}" needs ${id}`));
}

export function validatePlant(items: Items, lines: Lines): string[] {
  return [
    ...checkIds(items, lines), ...checkReferences(items, lines), ...checkConnected(items, lines), ...checkFootprints(items),
    ...checkChildren(items), ...checkRoutes(items, lines), ...checkPipeClearance(lines), ...checkInlineSpacing(lines), ...checkSpecItems(items, lines),
  ];
}
