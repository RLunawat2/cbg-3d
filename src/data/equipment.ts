/**
 * THE equipment file: every item, position, size, port and connection in the plant.
 * Nothing else may define an ID, a position or a connection.
 *
 * Axes: metres. x = east, y = up, z = south. Ground is y = 0. North (z negative) is the back of the site.
 * `position` is the centre of the item's base, in site coordinates (children too).
 * `size` is the bounding box [x, y, z]. Ports are local to the item: offsets from `position`.
 *
 * Routes are written as short paths of axis moves: 'z5 y5 x34' means "go to z=5, then y=5, then x=34".
 * The first point is the start port and the last is the end port, so every route is complete by construction.
 */
import { d } from './design';
import type { MediumId } from './media';

export type Vec3 = readonly [number, number, number];
export type SectionId = 'feed' | 'digestion' | 'cleaning' | 'upgrading' | 'dispatch' | 'digestate' | 'safety';

export type EquipmentType =
  | 'weighbridge' | 'vehicle' | 'bunker' | 'pretreatment' | 'shredder' | 'conveyor' | 'trap' | 'bin'
  | 'tank' | 'digester' | 'gas-holder' | 'pump' | 'agitator' | 'heating-coil' | 'boiler' | 'blower'
  | 'scrubber' | 'heat-exchanger' | 'chiller' | 'filter' | 'compressor' | 'intercooler' | 'vpsa-vessel'
  | 'valve-skid' | 'vacuum-pump' | 'stack' | 'dryer' | 'analyser' | 'cascade' | 'filling-point'
  | 'separator' | 'store' | 'loading-point' | 'flare' | 'flame-arrestor' | 'gas-detector' | 'estop'
  | 'hydrant' | 'building' | 'panel'
  | 'valve-isolation' | 'valve-control' | 'valve-check' | 'valve-shutdown' | 'valve-relief' | 'pvrv' | 'valve-breakaway'
  | 'instrument';

/** The name of a value in the simulation that drives the flow shown in a connection. */
export type FlowKey =
  | 'feed' | 'cotton' | 'rejects' | 'freshWater' | 'slurry' | 'transfer' | 'digestate' | 'separatedSolids'
  | 'separatedLiquid' | 'recycle' | 'surplusLiquid'
  | 'rawGasPrimary' | 'rawGasSecondary' | 'rawGas' | 'boilerGas' | 'flareGas' | 'upgradingGas'
  | 'vpsaA' | 'vpsaB' | 'vpsaC' | 'vpsaD' | 'productGas' | 'offGas' | 'letDownGas' | 'vacuumGas' | 'offSpecGas' | 'compressedGas' | 'fillGas'
  | 'hotWaterPrimary' | 'hotWaterSecondary' | 'chilledWater' | 'condensate' | 'dosingAir' | 'instrumentAir'
  | 'fireWater' | 'power' | 'signal';

export interface Port {
  /** Local offset from the item's position */
  readonly pos: Vec3;
  /** Direction the pipe leaves the item */
  readonly dir: Vec3;
}

export interface EquipmentItem {
  readonly id: string;
  readonly name: string;
  /** Plant tag such as P-101, or the instrument tag such as TT-201 */
  readonly tag?: string;
  readonly section: SectionId;
  readonly type: EquipmentType;
  readonly position: Vec3;
  /** Turn about the vertical axis, degrees */
  readonly rotation: number;
  readonly size: Vec3;
  /** Plan shape used for clash checks: 'cyl' uses the larger horizontal size as diameter */
  readonly shape: 'box' | 'cyl';
  /** Gets a cutaway, exploded view and moving internals */
  readonly major: boolean;
  /** The bigger item this one sits on or in */
  readonly parentId?: string;
  readonly ports: Readonly<Record<string, Port>>;
  /** Set for items that sit on a pipe or cable: which one, and how far along (metres) */
  readonly inline?: { readonly connectionId: string; readonly at: number };
  /** Why an item has no connection */
  readonly standalone?: string;
}

export interface PortRef {
  readonly item: string;
  readonly port: string;
}

export interface Connection {
  readonly id: string;
  readonly name: string;
  readonly from: PortRef;
  readonly to: PortRef;
  readonly medium: MediumId;
  readonly kind: 'pipe' | 'chute' | 'conveyor' | 'haul' | 'hose' | 'cable';
  /** Nominal diameter, mm (cables and haul roads: drawn width) */
  readonly dn: number;
  /** Complete list of points, start port to end port, site coordinates */
  readonly route: readonly Vec3[];
  readonly length: number;
  /** Valves and instruments along the route; `at` is metres from the start */
  readonly inline: ReadonlyArray<{ readonly item: string; readonly at: number }>;
  readonly flowKey: FlowKey;
}

export const SECTIONS: ReadonlyArray<{ readonly id: SectionId; readonly name: string }> = [
  { id: 'feed', name: 'Feed' },
  { id: 'digestion', name: 'Digestion' },
  { id: 'cleaning', name: 'Gas cleaning' },
  { id: 'upgrading', name: 'Upgrading' },
  { id: 'dispatch', name: 'Dispatch' },
  { id: 'digestate', name: 'Digestate' },
  { id: 'safety', name: 'Safety and utilities' },
];

/** Roads, fence and wind, for the scene. Prevailing wind blows from the south-west, away from the control room. */
export const SITE = {
  bounds: { minX: -90, maxX: 90, minZ: -60, maxZ: 60 },
  /** Loop road centre line and width; vehicles only, pipes cross it on the rack or underground */
  road: { minX: -82, maxX: 82, minZ: -52, maxZ: 52, width: 7 },
  gate: { x: 20, z: 60, width: 9 },
  windFrom: [-0.7, 0, 0.7] as Vec3,
} as const;

// ---------------------------------------------------------------- port helpers
const N: Vec3 = [0, 0, -1];
const S: Vec3 = [0, 0, 1];
const E: Vec3 = [1, 0, 0];
const W: Vec3 = [-1, 0, 0];
const UP: Vec3 = [0, 1, 0];
const DOWN: Vec3 = [0, -1, 0];
const p = (x: number, y: number, z: number, dir: Vec3): Port => ({ pos: [x, y, z], dir });
/** Port on a round wall of radius r facing north or south, at local x */
const wallNS = (r: number, x: number, y: number, dir: Vec3): Port => p(x, y, dir[2] * Math.sqrt(r * r - x * x), dir);
/** Port on a round wall of radius r facing east or west, at local z */
const wallEW = (r: number, z: number, y: number, dir: Vec3): Port => p(dir[0] * Math.sqrt(r * r - z * z), y, z, dir);

// ---------------------------------------------------------------- items
interface ItemInput {
  tag?: string;
  rotation?: number;
  shape?: 'box' | 'cyl';
  major?: boolean;
  parentId?: string;
  ports?: Record<string, Port>;
  standalone?: string;
}
const items: EquipmentItem[] = [];
function item(section: SectionId, id: string, name: string, type: EquipmentType, position: Vec3, size: Vec3, o: ItemInput = {}): void {
  items.push({
    id, name, section, type, position, size,
    rotation: o.rotation ?? 0,
    shape: o.shape ?? 'box',
    major: o.major ?? false,
    ports: o.ports ?? {},
    ...(o.tag ? { tag: o.tag } : {}),
    ...(o.parentId ? { parentId: o.parentId } : {}),
    ...(o.standalone ? { standalone: o.standalone } : {}),
  });
}
/** Items that sit on a line; their position is worked out from the route. */
interface InlineInput { section: SectionId; id: string; name: string; type: EquipmentType; tag: string; size: Vec3 }
const inlineItems = new Map<string, InlineInput>();
function onLine(section: SectionId, id: string, name: string, type: EquipmentType, tag: string, size: Vec3): void {
  inlineItems.set(id, { section, id, name, type, tag, size });
}

const R1 = d('primaryDiameter') / 2;
const R2 = d('secondaryDiameter') / 2;
const RH = d('gasHolderDiameter') / 2;
const RL = d('liquidTankDiameter') / 2;
const RM = d('mixingTankDiameter') / 2;
const WALL = d('digesterWallHeight');

// ---- Feed (west side)
item('feed', 'weighbridge', 'Weighbridge', 'weighbridge', [0, 0, 52], [18, 0.4, 3.5], { tag: 'WB-101', ports: { out: p(-9, 0.3, 0, W) } });
item('feed', 'feed-tractor', 'Feed tractor and trailer', 'vehicle', [0, 0.4, 52], [9, 3, 2.4], { parentId: 'weighbridge' });
item('feed', 'feed-bunker', 'Feed bunker', 'bunker', [-62, 0, 28], [24, 7, 14], { tag: 'BK-101', major: true, ports: { in: p(9, 0.3, 7, S), out: p(0, 2.6, -7, N) } });
item('feed', 'cotton-pretreatment', 'Cotton stalk pretreatment', 'pretreatment', [-44.6, 0, 30], [10, 3.5, 5], { tag: 'PT-101', major: true, ports: { out: p(5, 2.5, 0, E) } });
item('feed', 'shredder', 'Shredder', 'shredder', [-62, 0, 14], [4, 3.2, 3], { tag: 'SH-101', major: true, ports: { in: p(0, 2.6, 1.5, S), out: p(2, 1, 0, E), power: p(2, 0.3, 0.9, E) } });
item('feed', 'feed-conveyor', 'Feed conveyor', 'conveyor', [-51, 0, 14], [12, 6.3, 1.4], { tag: 'CV-101', major: true, ports: { in: p(-6, 1, 0, W), out: p(6, 5.9, 0, E) } });
item('feed', 'stone-metal-trap', 'Stone and metal trap', 'trap', [-43, 0, 14], [2.5, 6.5, 2.5], { tag: 'ST-101', major: true, ports: { in: p(-1.25, 5.9, 0, W), out: p(1.25, 5.1, 0, E), reject: p(0, 1.6, 1.25, S) } });
item('feed', 'reject-bin', 'Reject bin', 'bin', [-43, 0, 18], [2, 1.8, 1.5], { tag: 'BN-101', ports: { in: p(0, 1.6, -0.75, N) } });
item('feed', 'process-water-tank', 'Fresh water tank', 'tank', [-46, 0, 3], [4, 6.5, 4], { tag: 'TK-102', shape: 'cyl', ports: { out: wallEW(2, 0, 0.6, E) } });
// All inlets end above the highest level (4.9 m), so nothing can run back up a pipe
item('feed', 'mixing-tank', 'Mixing tank', 'tank', [-36, 0, 14], [2 * RM, 5.5, 2 * RM], {
  tag: 'TK-101', shape: 'cyl', major: true,
  ports: { solids: wallEW(RM, 0, 5.1, W), cotton: wallNS(RM, 0, 5.1, S), recycle: wallNS(RM, 0, 5.1, N), water: wallNS(RM, -2, 5.1, N), out: wallEW(RM, 0, 0.6, E) },
});
item('feed', 'mixing-agitator', 'Mixing tank agitator', 'agitator', [-36, 0.5, 14], [1.8, 6.3, 1.8], { tag: 'AG-101', shape: 'cyl', parentId: 'mixing-tank' });
item('feed', 'lt-mixing', 'Mixing tank level meter', 'instrument', [-34, 5.5, 12.5], [0.3, 0.5, 0.3], { tag: 'LT-101', parentId: 'mixing-tank' });
// Drive, inlet from the side, screw and outlet stand in one line, so that the shaft can run straight
item('feed', 'feed-pump', 'Feed pump', 'pump', [-28.6, 0, 15], [3.2, 1, 1], { tag: 'P-101', major: true, ports: { in: p(-0.4, 0.6, -0.5, N), out: p(1.6, 0.6, 0, E) } });

// ---- Digestion (centre)
item('digestion', 'primary-digester', 'Primary digester', 'digester', [-20, 0, -14], [2 * R1, 15, 2 * R1], {
  tag: 'DG-201', shape: 'cyl', major: true,
  ports: { feed: wallNS(R1, -6, 1.5, S), gas: wallNS(R1, -6, WALL - 0.35, S), overflow: wallEW(R1, 0, 8.5, E), air: wallEW(R1, 0, WALL, W), power: wallNS(R1, 8, 0.3, S) },
});
item('digestion', 'agitator-p1', 'Primary agitator 1', 'agitator', [-20, 0.3, -24], [2, 12, 2], { tag: 'AG-201', shape: 'cyl', parentId: 'primary-digester' });
item('digestion', 'agitator-p2', 'Primary agitator 2', 'agitator', [-28.7, 0.3, -9], [2, 12, 2], { tag: 'AG-202', shape: 'cyl', parentId: 'primary-digester' });
item('digestion', 'agitator-p3', 'Primary agitator 3', 'agitator', [-11.3, 0.3, -9], [2, 12, 2], { tag: 'AG-203', shape: 'cyl', parentId: 'primary-digester' });
item('digestion', 'primary-heating-coils', 'Primary heating coils', 'heating-coil', [-20, 0, -14], [2 * R1 - 1, 3, 2 * R1 - 1], { tag: 'HC-201', shape: 'cyl', parentId: 'primary-digester', ports: { in: wallNS(R1, 11.6, 1.2, S), out: wallNS(R1, 12.6, 1.2, S) } });
item('digestion', 'pvrv-primary', 'Primary pressure/vacuum relief valve', 'pvrv', [-28, 11.75, -1.4], [0.8, 1.2, 0.8], { tag: 'PVRV-201', parentId: 'primary-digester', major: true });
item('digestion', 'tt-primary', 'Primary temperature sensor', 'instrument', [-33.5, 4, -5.5], [0.3, 0.3, 0.3], { tag: 'TT-201', parentId: 'primary-digester' });
item('digestion', 'ph-primary', 'Primary pH sensor', 'instrument', [-32.5, 3, -4], [0.3, 0.3, 0.3], { tag: 'AT-201', parentId: 'primary-digester' });
item('digestion', 'lt-primary', 'Primary level and foam sensor', 'instrument', [-29.05, 11.75, -2.4], [0.4, 0.6, 0.4], { tag: 'LT-201', parentId: 'primary-digester' });
item('digestion', 'pt-primary', 'Primary gas pressure meter', 'instrument', [-30.2, 11.75, -3.05], [0.3, 0.4, 0.3], { tag: 'PT-201', parentId: 'primary-digester' });
item('digestion', 'secondary-digester', 'Secondary digester', 'digester', [16, 0, -14], [2 * R2, 14.5, 2 * R2], {
  tag: 'DG-202', shape: 'cyl', major: true,
  ports: { inlet: wallEW(R2, 0, 8.5, W), gas: wallEW(R2, -R2 * Math.sin(0.6), WALL, E), out: wallNS(R2, 0, 1, N) },
});
item('digestion', 'agitator-s1', 'Secondary agitator 1', 'agitator', [9, 0.3, -18], [2, 12, 2], { tag: 'AG-204', shape: 'cyl', parentId: 'secondary-digester' });
item('digestion', 'agitator-s2', 'Secondary agitator 2', 'agitator', [23, 0.3, -10], [2, 12, 2], { tag: 'AG-205', shape: 'cyl', parentId: 'secondary-digester' });
item('digestion', 'secondary-heating-coils', 'Secondary heating coils', 'heating-coil', [16, 0, -14], [2 * R2 - 1, 3, 2 * R2 - 1], { tag: 'HC-202', shape: 'cyl', parentId: 'secondary-digester', ports: { in: wallNS(R2, -11, 1.2, S), out: wallNS(R2, -9.8, 1.2, S) } });
item('digestion', 'pvrv-secondary', 'Secondary pressure/vacuum relief valve', 'pvrv', [11.45, 11.75, -1.9], [0.8, 1.2, 0.8], { tag: 'PVRV-202', parentId: 'secondary-digester' });
item('digestion', 'tt-secondary', 'Secondary temperature sensor', 'instrument', [25.5, 4, -4], [0.3, 0.3, 0.3], { tag: 'TT-202', parentId: 'secondary-digester' });
item('digestion', 'lt-secondary', 'Secondary level sensor', 'instrument', [10.04, 11.75, -2.53], [0.4, 0.6, 0.4], { tag: 'LT-202', parentId: 'secondary-digester' });
item('digestion', 'air-dosing-blower', 'Air dosing blower', 'blower', [-44, 0, -14], [1.2, 1, 1], { tag: 'B-201', ports: { out: p(0.6, 0.7, 0, E) } });
item('digestion', 'boiler', 'Hot water boiler', 'boiler', [-6, 0, 12], [6, 3.5, 4], {
  tag: 'BL-201', major: true,
  ports: { fuel: p(3, 2.5, 0, E), supply1: p(-2.4, 1.2, -2, N), return1: p(-1.4, 1.2, -2, N), supply2: p(1.4, 1.2, -2, N), return2: p(2.4, 1.2, -2, N) },
});
item('digestion', 'hot-water-pump', 'Hot water pump', 'pump', [-4, 0, 11], [0.9, 0.7, 0.6], { tag: 'P-201', parentId: 'boiler', rotation: -40 });
item('digestion', 'gas-holder', 'Gas holder', 'gas-holder', [48, 0, -18], [2 * RH, 0.75 * 2 * RH, 2 * RH], {
  tag: 'GH-201', shape: 'cyl', major: true,
  ports: { in1: wallEW(RH, -2, 0.6, W), in2: wallEW(RH, 2, 0.6, W), out: wallNS(RH, 0, 0.6, S), return: wallNS(RH, 5, 0.6, S), flare: wallEW(RH, 0, 0.6, E) },
});
item('digestion', 'pvrv-holder', 'Gas holder relief valve', 'pvrv', [42, 0.5, -10.2], [0.8, 1.4, 0.8], { tag: 'PVRV-203', parentId: 'gas-holder' });
item('digestion', 'lt-holder', 'Gas holder level meter', 'instrument', [48, 13.2, -18], [0.4, 0.3, 0.4], { tag: 'LT-203', parentId: 'gas-holder' });
item('digestion', 'pt-holder', 'Gas holder pressure meter', 'instrument', [55.4, 0.6, -12.3], [0.3, 0.5, 0.3], { tag: 'PT-203', parentId: 'gas-holder' });

// ---- Gas cleaning (row along z = 3, east of the digesters)
item('cleaning', 'condensate-trap', 'Condensate trap', 'trap', [37, 0, 3], [1.2, 1.8, 1.2], { tag: 'KO-301', shape: 'cyl', major: true, ports: { in: wallNS(0.6, 0, 0.6, N), out: wallEW(0.6, 0, 1.4, E), drain: wallNS(0.6, 0, 0.25, S) } });
item('cleaning', 'biogas-blower', 'Biogas blower', 'blower', [42, 0, 3], [2, 2.1, 1.4], { tag: 'B-301', major: true, ports: { in: p(-1, 0.8, 0, W), out: p(1, 1.1, 0, E) } });
item('cleaning', 'h2s-scrubber', 'H2S scrubber', 'scrubber', [48, 0, 3], [2, 7, 2], { tag: 'SC-301', shape: 'cyl', major: true, ports: { in: wallEW(1, 0, 1.1, W), out: wallEW(1, 0, 6.5, E), fuel: wallNS(1, 0, 5.5, S) } });
item('cleaning', 'scrubber-pump', 'Scrubber circulation pump', 'pump', [48.6, 0, 4.4], [0.9, 0.6, 0.5], { tag: 'P-301', parentId: 'h2s-scrubber' });
item('cleaning', 'gas-cooler', 'Gas cooler', 'heat-exchanger', [53.5, 0, 3], [2.4, 1.8, 1.2], { tag: 'E-301', major: true, ports: { in: p(-1.2, 1.1, 0, W), out: p(1.2, 1.1, 0, E), cwIn: p(0.6, 0.6, -0.6, N), cwOut: p(-0.6, 0.6, -0.6, N), drain: p(0, 0.25, 0.6, S) } });
item('cleaning', 'chiller', 'Chiller', 'chiller', [53.5, 0, -2.5], [2.6, 1.8, 1.6], { tag: 'CH-301', major: true, ports: { cwOut: p(0.6, 0.6, 0.8, S), cwIn: p(-0.6, 0.6, 0.8, S) } });
item('cleaning', 'carbon-filter', 'Activated carbon filter', 'filter', [59, 0, 3], [3.4, 3.6, 1.6], { tag: 'F-301', major: true, ports: { in: p(-1.7, 3.2, 0, W), out: p(1.7, 0.5, 0, E) } });
item('cleaning', 'condensate-pit', 'Condensate pit', 'tank', [44, 0, 8.5], [1.6, 0.6, 1.6], { tag: 'PIT-301', ports: { in1: p(-0.8, 0.25, 0, W), in2: p(0.8, 0.25, 0, E), out: p(0, 0.4, -0.8, N) } });

// ---- Upgrading (z = 9 to 18)
item('upgrading', 'feed-compressor', 'Feed gas compressor', 'compressor', [66, 0, 3], [4, 2.2, 2.5], { tag: 'K-401', major: true, ports: { in: p(-2, 1, 0, W), out: p(1, 1.2, 1.25, S), power: p(2, 0.3, 0.5, E) } });
item('upgrading', 'psv-feed-compressor', 'Feed compressor safety valve', 'valve-relief', [65.4, 2.2, 3], [0.3, 0.6, 0.3], { tag: 'PSV-401', parentId: 'feed-compressor' });
const beds = [['a', 64], ['b', 61.5], ['c', 59], ['d', 56.5]] as const;
for (const [bed, x] of beds) {
  item('upgrading', `vpsa-vessel-${bed}`, `VPSA vessel ${bed.toUpperCase()}`, 'vpsa-vessel', [x, 0, 13], [d('vpsaVesselDiameter'), 3.8, d('vpsaVesselDiameter')], {
    tag: `V-401${bed.toUpperCase()}`, shape: 'cyl', major: true,
    ports: { bottom: wallNS(0.5, 0, 0.5, S), top: wallNS(0.5, 0, 3.4, S) },
  });
}
item('upgrading', 'vpsa-valve-skid', 'VPSA valve skid', 'valve-skid', [60.25, 0, 15.6], [9.5, 3.8, 1.4], {
  tag: 'VS-401', major: true,
  ports: {
    feed: p(4.75, 1.2, 0, E), product: p(-4.75, 3.2, 0, W), vacuum: p(-4.75, 0.8, 0, W), letDown: p(-4.75, 1.78, -0.36, W), air: p(4.75, 2.4, 0.4, E),
    ...Object.fromEntries(beds.flatMap(([bed, x]) => [[`${bed}Bottom`, p(x - 60.25, 0.5, -0.7, N)], [`${bed}Top`, p(x - 60.25, 3.4, -0.7, N)]])),
  },
});
item('upgrading', 'pt-vpsa', 'VPSA pressure meter', 'instrument', [57.75, 3.8, 15.6], [0.3, 0.4, 0.3], { tag: 'PT-401', parentId: 'vpsa-valve-skid' });
item('upgrading', 'vacuum-pump', 'Vacuum pump', 'vacuum-pump', [50.5, 0, 16.5], [3, 1.6, 1.8], { tag: 'VP-401', major: true, ports: { in: p(1.5, 0.8, 0, E), letDown: p(-0.85, 1.45, 0.34, UP), out: p(-1.5, 1, 0, W) } });
item('upgrading', 'offgas-stack', 'Off-gas stack', 'stack', [44, 0, 16.5], [0.6, 9, 0.6], { tag: 'ST-401', shape: 'cyl', ports: { in: wallEW(0.3, 0, 1, E) } });
item('upgrading', 'buffer-tank', 'Product buffer tank', 'tank', [50, 0, 12], [1.6, 4.5, 1.6], { tag: 'V-402', shape: 'cyl', major: true, ports: { in: wallEW(0.8, 0, 3.2, E), out: wallEW(0.8, 0, 1, W) } });
item('upgrading', 'psv-buffer', 'Buffer tank safety valve', 'valve-relief', [50, 4.5, 12], [0.3, 0.6, 0.3], { tag: 'PSV-402', parentId: 'buffer-tank' });
item('upgrading', 'instrument-air-compressor', 'Instrument air compressor', 'compressor', [74.5, 0, 16], [1.5, 1.4, 1], { tag: 'K-402', ports: { out: p(-0.75, 0.8, 0, W) } });

// ---- Dispatch (south-east, near the gate)
item('dispatch', 'gas-dryer', 'Gas dryer', 'dryer', [50, 0, 23], [2.4, 3, 1.6], { tag: 'D-501', major: true, ports: { in: p(-1.2, 1, 0, W), out: p(1.2, 1, 0, E) } });
item('dispatch', 'gas-analyser', 'Gas quality analyser', 'analyser', [54, 0, 23], [1, 2, 0.7], { tag: 'AT-501', major: true, ports: { in: p(-0.5, 1, 0, W), out: p(0.5, 1, 0, E), offspec: p(0, 2, 0, UP) } });
item('dispatch', 'hp-compressor', 'High-pressure compressor', 'compressor', [62, 0, 23], [8, 2.8, 3], { tag: 'K-501', major: true, ports: { in: p(-4, 1, 0, W), out: p(0, 1, 1.5, S), power: p(-3, 0.3, 1.5, S) } });
item('dispatch', 'hp-intercoolers', 'Compressor intercoolers', 'intercooler', [64.5, 0.3, 23], [2.4, 2.2, 2.6], { tag: 'E-501', parentId: 'hp-compressor', major: true });
item('dispatch', 'psv-hp', 'High-pressure safety valve', 'valve-relief', [60, 2.8, 23], [0.3, 0.5, 0.3], { tag: 'PSV-501', parentId: 'hp-compressor' });
item('dispatch', 'cbg-cascade', 'CBG storage cascade', 'cascade', [62, 0, 31], [5, 2.2, 2], { tag: 'CS-501', major: true, ports: { in: p(0, 1, -1, N), out: p(0, 1, 1, S) } });
item('dispatch', 'psv-cascade', 'Cascade safety valve', 'valve-relief', [60.2, 2.2, 31], [0.3, 0.4, 0.3], { tag: 'PSV-502', parentId: 'cbg-cascade' });
item('dispatch', 'filling-point', 'Filling point', 'filling-point', [62, 0, 38], [2, 2.2, 1.4], { tag: 'FP-501', major: true, ports: { in: p(0, 1, -0.7, N), hose: p(0, 1.2, 0.7, S) } });
item('dispatch', 'cascade-truck', 'Cylinder delivery truck', 'vehicle', [62, 0, 43.4], [7, 2.6, 2.3], { ports: { fill: p(0, 1.2, -1.15, N) } });

// ---- Digestate (north, at the back)
item('digestate', 'digestate-pump', 'Digestate pump', 'pump', [16, 0, -31.5], [1, 1, 2], { tag: 'P-601', ports: { in: p(0, 0.6, 1, S), out: p(0, 0.6, -1, N), power: p(-0.5, 0.3, 0, W) } });
item('digestate', 'separator', 'Digestate separator', 'separator', [22, 0, -38], [3, 9, 2.4], { tag: 'SP-601', major: true, ports: { in: p(0.55, 8.2, -1.2, N), solids: p(-1.5, 6.4, 0, W), liquid: p(1.5, 6, 0, E) } });
item('digestate', 'solids-store', 'Digestate solids store', 'store', [8, 0, -40], [14, 5, 10], { tag: 'BK-601', ports: { in: p(7, 3.4, 2, E) } });
item('digestate', 'liquid-tank', 'Digestate liquid tank', 'tank', [40, 0, -39], [2 * RL, 6.5, 2 * RL], {
  tag: 'TK-601', shape: 'cyl', major: true,
  ports: { in: wallEW(RL, 0, 2.6, W), recycle: wallEW(RL, 0, 0.6, W), out: wallEW(RL, 0, 0.6, E), condensate: wallNS(RL, -4, 0.6, S) },
});
item('digestate', 'recycle-pump', 'Recycle pump', 'pump', [28.5, 0, -39], [1.8, 1, 1], { tag: 'P-602', ports: { in: p(0.9, 0.6, 0, E), out: p(-0.9, 0.6, 0, W) } });
item('digestate', 'digestate-loading', 'Liquid manure loading point', 'loading-point', [53, 0, -39], [1, 3, 1], { tag: 'LP-601', ports: { in: p(-0.5, 0.6, 0, W) } });

// ---- Safety and utilities
item('safety', 'flare', 'Emergency flare', 'flare', [72, 0, -42], [1.6, 8, 1.6], { tag: 'FL-701', shape: 'cyl', major: true, ports: { in: wallEW(0.8, 0, 1.2, W) } });
item('safety', 'control-room', 'Control room', 'building', [-20, 0, 40], [10, 3.6, 6], {
  tag: 'CR-701', ports: { gasOut: p(0, 0.2, -3, N), gasIn: p(0, 0.2, 3, S), esdOut: p(2, 0.2, -3, N), esdIn: p(2, 0.2, 3, S), power: p(5, 0.2, 0, E) },
});
item('safety', 'esd-panel', 'Emergency shutdown panel', 'panel', [-23.9, 0, 37.55], [1.6, 2, 0.6], { tag: 'ESD-700', parentId: 'control-room', major: true });
item('safety', 'electrical-panel', 'Electrical panel room', 'panel', [-6, 0, 40], [8, 3.5, 5], {
  tag: 'MCC-701', major: true,
  ports: { control: p(-4, 0.2, 0, W), feed: p(-3, 0.2, -2.5, N), digester: p(-1, 0.2, -2.5, N), upgrading: p(1, 0.2, -2.5, N), digestate: p(2, 0.2, -2.5, N), dispatch: p(3, 0.2, -2.5, N), fire: p(4, 0.2, 0, E) },
});
item('safety', 'fire-water-tank', 'Fire water tank', 'tank', [12, 0, 38], [8, 5, 8], { tag: 'TK-701', shape: 'cyl', ports: { out: wallEW(4, 0, 0.6, E) } });
item('safety', 'fire-pump', 'Fire water pump', 'pump', [20, 0, 38], [3, 2.4, 2], { tag: 'P-701', major: true, ports: { in: p(-1.5, 0.6, 0, W), out: p(1.5, 0.6, 0, E), power: p(0, 0.3, 1, S) } });
const hydrants: ReadonlyArray<readonly [string, string, number, number]> = [
  ['dispatch', 'Hydrant, dispatch', 40, 34], ['upgrading', 'Hydrant, upgrading', 73, 10], ['holder', 'Hydrant, gas holder', 62, -6],
  ['digester', 'Hydrant, digesters', -2, -33], ['feed', 'Hydrant, feed area', -47, -4],
];
hydrants.forEach(([key, name, x, z], i) =>
  item('safety', `hydrant-${key}`, name, 'hydrant', [x, 0, z], [0.5, 1.2, 0.5], { tag: `FH-70${i + 1}`, shape: 'cyl', ports: { main: p(0, 0, 0, DOWN) } }));

// ---- Items that sit on lines (positions come from the routes below)
const VALVE: Vec3 = [0.5, 0.9, 0.5];
const METER: Vec3 = [0.4, 0.7, 0.4];
const POST: Vec3 = [0.3, 2.5, 0.3];
const BUTTON: Vec3 = [0.3, 1.5, 0.3];
onLine('feed', 'v-feed-suction', 'Feed pump inlet valve', 'valve-isolation', 'V-101', VALVE);
onLine('feed', 'nrv-feed', 'Feed non-return valve', 'valve-check', 'NRV-101', VALVE);
onLine('feed', 'ft-feed', 'Feed flow meter', 'instrument', 'FT-101', METER);
onLine('feed', 'v-feed-digester', 'Digester feed valve', 'valve-isolation', 'V-102', VALVE);
onLine('digestion', 'v-transfer', 'Digester transfer valve', 'valve-isolation', 'V-201', VALVE);
onLine('digestion', 'v-gas-primary', 'Primary gas valve', 'valve-isolation', 'V-202', VALVE);
onLine('digestion', 'v-gas-secondary', 'Secondary gas valve', 'valve-isolation', 'V-203', VALVE);
onLine('digestion', 'tcv-primary', 'Primary heating control valve', 'valve-control', 'TCV-201', VALVE);
onLine('digestion', 'tcv-secondary', 'Secondary heating control valve', 'valve-control', 'TCV-202', VALVE);
onLine('digestion', 'v-boiler-gas', 'Boiler gas valve', 'valve-shutdown', 'XV-201', VALVE);
onLine('safety', 'fa-boiler', 'Boiler flame arrestor', 'flame-arrestor', 'FA-201', [0.6, 0.6, 0.6]);
onLine('cleaning', 'xv-gas-main', 'Main gas shutdown valve', 'valve-shutdown', 'XV-301', VALVE);
onLine('safety', 'fa-gas-main', 'Main gas flame arrestor', 'flame-arrestor', 'FA-301', [0.7, 0.7, 0.7]);
onLine('cleaning', 'ft-raw-gas', 'Raw gas flow meter', 'instrument', 'FT-301', METER);
onLine('cleaning', 'nrv-blower', 'Blower non-return valve', 'valve-check', 'NRV-301', VALVE);
onLine('cleaning', 'pt-blower', 'Blower pressure meter', 'instrument', 'PT-301', METER);
onLine('cleaning', 'at-h2s', 'H2S analyser', 'instrument', 'AT-301', METER);
onLine('upgrading', 'ft-upgrading', 'Upgrading feed flow meter', 'instrument', 'FT-401', METER);
onLine('upgrading', 'v-upgrading-inlet', 'Upgrading inlet valve', 'valve-isolation', 'V-401', VALVE);
onLine('upgrading', 'pcv-product', 'Product pressure control valve', 'valve-control', 'PCV-401', VALVE);
onLine('upgrading', 'at-offgas', 'Off-gas methane analyser', 'instrument', 'AT-401', METER);
onLine('dispatch', 'xv-product', 'Product shutdown valve', 'valve-shutdown', 'XV-501', VALVE);
onLine('dispatch', 'v-offspec', 'Off-spec return valve', 'valve-control', 'XV-502', VALVE);
onLine('dispatch', 'nrv-cascade', 'Cascade non-return valve', 'valve-check', 'NRV-501', VALVE);
onLine('dispatch', 'pt-cascade', 'Cascade pressure meter', 'instrument', 'PT-501', METER);
onLine('dispatch', 'pcv-fill', 'Filling pressure regulator', 'valve-control', 'PCV-501', VALVE);
onLine('dispatch', 'ft-fill', 'Filling mass flow meter', 'instrument', 'FT-501', METER);
onLine('dispatch', 'breakaway-coupling', 'Breakaway coupling', 'valve-breakaway', 'BC-501', [0.3, 0.3, 0.3]);
onLine('safety', 'xv-flare', 'Flare control valve', 'valve-control', 'XV-701', VALVE);
onLine('safety', 'fa-flare', 'Flare flame arrestor', 'flame-arrestor', 'FA-701', [0.7, 0.7, 0.7]);
onLine('digestate', 'v-digestate', 'Digestate outlet valve', 'valve-isolation', 'V-601', VALVE);
onLine('digestate', 'v-recycle', 'Recycle control valve', 'valve-control', 'FCV-601', VALVE);
onLine('digestate', 'ft-recycle', 'Recycle flow meter', 'instrument', 'FT-601', METER);
for (const [key, name, n] of [['boiler', 'boiler', 1], ['holder', 'gas holder', 2], ['cleaning', 'gas cleaning', 3], ['vpsa', 'upgrading', 4], ['dispatch', 'compressor', 5], ['filling', 'filling', 6]] as const)
  onLine('safety', `gd-${key}`, `Gas detector, ${name}`, 'gas-detector', `GD-70${n}`, POST);
for (const [key, name, n] of [['digestion', 'digesters', 1], ['holder', 'gas holder', 2], ['upgrading', 'upgrading', 3], ['dispatch', 'dispatch', 4]] as const)
  onLine('safety', `esd-${key}`, `Emergency stop, ${name}`, 'estop', `ES-70${n}`, BUTTON);

// ---------------------------------------------------------------- connections
const byId = new Map(items.map((i) => [i.id, i]));

/** Site position and direction of a port, with the item's rotation applied. */
export function worldPort(it: EquipmentItem, portName: string): Port {
  const port = it.ports[portName];
  if (!port) throw new Error(`Item ${it.id} has no port ${portName}`);
  const a = (it.rotation * Math.PI) / 180;
  const turn = (v: Vec3): Vec3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
  const q = turn(port.pos);
  return { pos: [it.position[0] + q[0], it.position[1] + q[1], it.position[2] + q[2]], dir: turn(port.dir) };
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const same = (a: Vec3, b: Vec3) => near(a[0], b[0]) && near(a[1], b[1]) && near(a[2], b[2]);

function buildRoute(id: string, start: Vec3, end: Vec3, path: string): Vec3[] {
  const pts: Vec3[] = [start];
  const cur: [number, number, number] = [start[0], start[1], start[2]];
  for (const token of path.split(' ').filter(Boolean)) {
    const axis = 'xyz'.indexOf(token.charAt(0));
    const value = Number(token.slice(1));
    if (axis < 0 || !Number.isFinite(value)) throw new Error(`Route ${id}: bad step "${token}"`);
    cur[axis] = value;
    pts.push([cur[0], cur[1], cur[2]]);
  }
  pts.push(end);
  return pts.filter((q, i) => i === 0 || !same(q, pts[i - 1]!));
}

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Point and direction at a distance along a route. */
export function pointAlong(route: readonly Vec3[], at: number): { pos: Vec3; dir: Vec3 } {
  let left = at;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!;
    const b = route[i]!;
    const len = dist(a, b);
    if (left <= len || i === route.length - 1) {
      const t = Math.min(1, left / len);
      return {
        pos: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
        dir: [(b[0] - a[0]) / len, (b[1] - a[1]) / len, (b[2] - a[2]) / len],
      };
    }
    left -= len;
  }
  throw new Error('Route needs at least two points');
}

const connections: Connection[] = [];
interface LineOptions { path?: string; on?: ReadonlyArray<readonly [string, number]>; kind?: Connection['kind'] }
/** `on` lists the valves and instruments on the line as [item id, metres from the start]. */
function line(id: string, name: string, from: string, to: string, medium: MediumId, dn: number, flowKey: FlowKey, o: LineOptions = {}): void {
  const ref = (s: string): PortRef => {
    const [it = '', port = ''] = s.split('.');
    return { item: it, port };
  };
  const a = ref(from);
  const b = ref(to);
  const ia = byId.get(a.item);
  const ib = byId.get(b.item);
  if (!ia || !ib) throw new Error(`Connection ${id}: unknown item in ${from} -> ${to}`);
  const route = buildRoute(id, worldPort(ia, a.port).pos, worldPort(ib, b.port).pos, o.path ?? '');
  const length = route.reduce((sum, q, i) => (i ? sum + dist(route[i - 1]!, q) : 0), 0);
  const inline = (o.on ?? []).map(([itemId, at]) => ({ item: itemId, at }));
  connections.push({ id, name, from: a, to: b, medium, kind: o.kind ?? 'pipe', dn, route, length, inline, flowKey });
  for (const { item: itemId, at } of inline) {
    const def = inlineItems.get(itemId);
    if (!def) throw new Error(`Connection ${id}: unknown inline item ${itemId}`);
    const { pos, dir } = pointAlong(route, at);
    const onPost = def.type === 'gas-detector' || def.type === 'estop';
    items.push({
      id: def.id, name: def.name, tag: def.tag, section: def.section, type: def.type, size: def.size, shape: 'box', major: false, ports: {},
      position: [pos[0], onPost ? 0 : pos[1] - def.size[1] / 2, pos[2]],
      rotation: Math.abs(dir[2]) > 0.5 ? 90 : 0,
      inline: { connectionId: id, at },
    });
    inlineItems.delete(itemId);
  }
}

// Feed
line('haul-feed', 'Feed delivery road', 'weighbridge.out', 'feed-bunker.in', 'feed-solids', 1200, 'feed', { path: 'x-53', kind: 'haul' });
line('bunker-to-shredder', 'Loading belt to shredder', 'feed-bunker.out', 'shredder.in', 'feed-solids', 600, 'feed', { kind: 'conveyor' });
line('shredder-to-conveyor', 'Take-off belt to feed conveyor', 'shredder.out', 'feed-conveyor.in', 'feed-solids', 500, 'feed', { kind: 'conveyor' });
line('conveyor-to-trap', 'Conveyor to stone and metal trap', 'feed-conveyor.out', 'stone-metal-trap.in', 'feed-solids', 500, 'feed', { kind: 'conveyor' });
line('trap-to-mixing', 'Cleaned feed screw to mixing tank', 'stone-metal-trap.out', 'mixing-tank.solids', 'feed-solids', 500, 'feed', { kind: 'conveyor' });
line('trap-rejects', 'Reject screw to bin', 'stone-metal-trap.reject', 'reject-bin.in', 'feed-solids', 300, 'rejects', { kind: 'conveyor' });
line('cotton-to-mixing', 'Treated cotton stalk to mixing tank', 'cotton-pretreatment.out', 'mixing-tank.cotton', 'feed-solids', 300, 'cotton', { path: 'x-39 y5.1 z20 x-36', kind: 'conveyor' });
line('water-to-mixing', 'Fresh water to mixing tank', 'process-water-tank.out', 'mixing-tank.water', 'process-water', 50, 'freshWater', { path: 'x-42 y5.1 x-38' });
line('mixing-to-pump', 'Slurry to feed pump', 'mixing-tank.out', 'feed-pump.in', 'slurry', 200, 'slurry', { path: 'x-29', on: [['v-feed-suction', 1.2]] });
line('feed-line', 'Slurry feed line to primary digester', 'feed-pump.out', 'primary-digester.feed', 'slurry', 150, 'slurry', { path: 'x-26 z4 y1.5', on: [['nrv-feed', 3.5], ['ft-feed', 6], ['v-feed-digester', 10]] });
// Digestion
line('digester-transfer', 'Overflow to secondary digester', 'primary-digester.overflow', 'secondary-digester.inlet', 'slurry', 250, 'transfer', { on: [['v-transfer', 3]] });
line('gas-primary', 'Raw gas from primary digester', 'primary-digester.gas', 'gas-holder.in1', 'raw-biogas', 200, 'rawGasPrimary', { path: 'z8.5 y5 x34 z-20 y0.6', on: [['v-gas-primary', 17]] });
line('gas-secondary', 'Raw gas from secondary digester', 'secondary-digester.gas', 'gas-holder.in2', 'raw-biogas', 150, 'rawGasSecondary', { path: 'x28.4 y0.6 x32.8 z-16', on: [['v-gas-secondary', 18]] });
line('dosing-air', 'Dosing air to primary digester', 'air-dosing-blower.out', 'primary-digester.air', 'air', 25, 'dosingAir', { path: 'x-42 y11' });
line('boiler-gas', 'Fuel gas to boiler', 'h2s-scrubber.fuel', 'boiler.fuel', 'clean-biogas', 50, 'boilerGas', { path: 'z6.2 x0 z12 y2.5', on: [['v-boiler-gas', 59.8], ['fa-boiler', 61.2]] });
line('hot-supply-primary', 'Hot water to primary digester', 'boiler.supply1', 'primary-heating-coils.in', 'hot-water-supply', 80, 'hotWaterPrimary', { on: [['tcv-primary', 5]] });
line('hot-return-primary', 'Water back from primary digester', 'primary-heating-coils.out', 'boiler.return1', 'hot-water-return', 80, 'hotWaterPrimary');
line('hot-supply-secondary', 'Hot water to secondary digester', 'boiler.supply2', 'secondary-heating-coils.in', 'hot-water-supply', 50, 'hotWaterSecondary', { path: 'z6.8 x5', on: [['tcv-secondary', 7]] });
line('hot-return-secondary', 'Water back from secondary digester', 'secondary-heating-coils.out', 'boiler.return2', 'hot-water-return', 50, 'hotWaterSecondary', { path: 'z8 x-3.6' });
line('flare-line', 'Surplus gas to flare', 'gas-holder.flare', 'flare.in', 'raw-biogas', 200, 'flareGas', { path: 'x61 y4.5 z-42 x68 y1.2', on: [['xv-flare', 2], ['fa-flare', 41.5]] });
// Gas cleaning
line('gas-main', 'Raw gas main to condensate trap', 'gas-holder.out', 'condensate-trap.in', 'raw-biogas', 200, 'rawGas', { path: 'z-6.5 x37', on: [['xv-gas-main', 5], ['fa-gas-main', 7.5], ['ft-raw-gas', 10]] });
line('trap-to-blower', 'Gas to blower', 'condensate-trap.out', 'biogas-blower.in', 'raw-biogas', 200, 'rawGas', { path: 'x39.5 y0.8' });
line('blower-to-scrubber', 'Gas to H2S scrubber', 'biogas-blower.out', 'h2s-scrubber.in', 'raw-biogas', 150, 'rawGas', { on: [['nrv-blower', 1.2], ['pt-blower', 2.6]] });
line('scrubber-to-cooler', 'Scrubbed gas to cooler', 'h2s-scrubber.out', 'gas-cooler.in', 'clean-biogas', 150, 'upgradingGas', { path: 'x51 y1.1' });
line('cooler-to-carbon', 'Cool dry gas to carbon filter', 'gas-cooler.out', 'carbon-filter.in', 'clean-biogas', 150, 'upgradingGas', { path: 'x56 y3.2' });
line('chilled-supply', 'Chilled water to gas cooler', 'chiller.cwOut', 'gas-cooler.cwIn', 'chilled-water', 50, 'chilledWater');
line('chilled-return', 'Water back to chiller', 'gas-cooler.cwOut', 'chiller.cwIn', 'chilled-water', 50, 'chilledWater');
line('trap-drain', 'Condensate from trap', 'condensate-trap.drain', 'condensate-pit.in1', 'condensate', 25, 'condensate', { path: 'z8.5' });
line('cooler-drain', 'Condensate from gas cooler', 'gas-cooler.drain', 'condensate-pit.in2', 'condensate', 25, 'condensate', { path: 'z8.5' });
line('condensate-return', 'Condensate to digestate tank', 'condensate-pit.out', 'liquid-tank.condensate', 'condensate', 25, 'condensate', { path: 'z6.5 x35.4 y0.25 z-29.6 x36 y0.6' });
// Upgrading
line('carbon-to-compressor', 'Clean gas to feed compressor', 'carbon-filter.out', 'feed-compressor.in', 'clean-biogas', 150, 'upgradingGas', { path: 'x61.6 y1', on: [['at-h2s', 2.4]] });
line('compressor-to-vpsa', 'Compressed gas to VPSA', 'feed-compressor.out', 'vpsa-valve-skid.feed', 'clean-biogas', 80, 'upgradingGas', { path: 'z15.6', on: [['ft-upgrading', 3.5], ['v-upgrading-inlet', 6]] });
for (const [bed, key] of [['a', 'vpsaA'], ['b', 'vpsaB'], ['c', 'vpsaC'], ['d', 'vpsaD']] as const) {
  const B = bed.toUpperCase();
  line(`vpsa-${bed}-bottom`, `Vessel ${B} bottom pipe`, `vpsa-valve-skid.${bed}Bottom`, `vpsa-vessel-${bed}.bottom`, 'clean-biogas', 100, key);
  line(`vpsa-${bed}-top`, `Vessel ${B} top pipe`, `vpsa-vessel-${bed}.top`, `vpsa-valve-skid.${bed}Top`, 'biomethane', 80, key);
}
line('vpsa-product', 'Biomethane to buffer tank', 'vpsa-valve-skid.product', 'buffer-tank.in', 'biomethane', 50, 'productGas', { path: 'x53.5 z12', on: [['pcv-product', 3.8]] });
line('vpsa-vacuum', 'Off-gas to vacuum pump', 'vpsa-valve-skid.vacuum', 'vacuum-pump.in', 'off-gas', 200, 'vacuumGas', { path: 'x54 z16.5' });
// Has a pressure of its own, so it goes round the pump and joins behind it, at the silencer
line('vpsa-letdown', 'Let-down gas past the vacuum pump', 'vpsa-valve-skid.letDown', 'vacuum-pump.letDown', 'off-gas', 80, 'letDownGas', { path: 'x49.65 z16.84' });
line('offgas-line', 'Off-gas line to stack', 'vacuum-pump.out', 'offgas-stack.in', 'off-gas', 150, 'offGas', { on: [['at-offgas', 3.2]] });
line('instrument-air', 'Instrument air to VPSA valves', 'instrument-air-compressor.out', 'vpsa-valve-skid.air', 'air', 25, 'instrumentAir', { path: 'x72 y2.4' });
// Dispatch
line('buffer-to-dryer', 'Biomethane to dryer', 'buffer-tank.out', 'gas-dryer.in', 'biomethane', 50, 'productGas', { path: 'x47.5 y2.6 z23 y1' });
line('dryer-to-analyser', 'Dry biomethane to analyser', 'gas-dryer.out', 'gas-analyser.in', 'biomethane', 50, 'productGas');
line('analyser-to-compressor', 'Good gas to high-pressure compressor', 'gas-analyser.out', 'hp-compressor.in', 'biomethane', 50, 'compressedGas', { on: [['xv-product', 1.8]] });
line('offspec-return', 'Off-spec gas back to gas holder', 'gas-analyser.offspec', 'gas-holder.return', 'biomethane', 50, 'offSpecGas', { path: 'y5.5 x53 z-9.3 y0.6', on: [['v-offspec', 1.6]] });
line('compressor-to-cascade', 'High-pressure CBG to cascade', 'hp-compressor.out', 'cbg-cascade.in', 'biomethane', 20, 'compressedGas', { on: [['nrv-cascade', 1.6], ['pt-cascade', 3.8]] });
line('cascade-to-filling', 'CBG to filling point', 'cbg-cascade.out', 'filling-point.in', 'biomethane', 20, 'fillGas', { on: [['pcv-fill', 1.6], ['ft-fill', 3.6]] });
line('filling-hose', 'Filling hose', 'filling-point.hose', 'cascade-truck.fill', 'biomethane', 15, 'fillGas', { on: [['breakaway-coupling', 1]], kind: 'hose' });
// Digestate
line('digestate-outlet', 'Digestate to pump', 'secondary-digester.out', 'digestate-pump.in', 'digestate', 200, 'digestate', { path: 'z-29.4 y0.6', on: [['v-digestate', 0.7]] });
line('digestate-to-separator', 'Digestate to separator', 'digestate-pump.out', 'separator.in', 'digestate', 150, 'digestate', { path: 'z-34 x24.3 y8.2 z-40.4 x22.55' });
line('separator-solids', 'Separated solids to store', 'separator.solids', 'solids-store.in', 'digestate-solids', 400, 'separatedSolids', { path: 'x17 y3.4', kind: 'conveyor' });
line('separator-liquid', 'Separated liquid to tank', 'separator.liquid', 'liquid-tank.in', 'digestate', 200, 'separatedLiquid', { path: 'x25 y2.6 z-39' });
line('recycle-suction', 'Liquid to recycle pump', 'liquid-tank.recycle', 'recycle-pump.in', 'recycle-liquid', 150, 'recycle');
line('recycle-line', 'Recycle line to mixing tank', 'recycle-pump.out', 'mixing-tank.recycle', 'recycle-liquid', 100, 'recycle', { path: 'x26.5 z-46.5 x-40 z8 x-36 y5.1', on: [['v-recycle', 4], ['ft-recycle', 6.5]] });
line('liquid-export', 'Liquid manure to loading point', 'liquid-tank.out', 'digestate-loading.in', 'digestate', 100, 'surplusLiquid');
// Safety and utilities (cables and fire main are buried)
line('fire-suction', 'Fire water to pump', 'fire-water-tank.out', 'fire-pump.in', 'fire-water', 200, 'fireWater');
line('fire-main-1', 'Fire main to dispatch hydrant', 'fire-pump.out', 'hydrant-dispatch.main', 'fire-water', 150, 'fireWater', { path: 'x23 y-1.2 z34 x40' });
line('fire-main-2', 'Fire main to upgrading hydrant', 'hydrant-dispatch.main', 'hydrant-upgrading.main', 'fire-water', 150, 'fireWater', { path: 'y-1.2 x73 z10' });
line('fire-main-3', 'Fire main to gas holder hydrant', 'hydrant-upgrading.main', 'hydrant-holder.main', 'fire-water', 150, 'fireWater', { path: 'y-1.2 z-6 x62' });
line('fire-main-4', 'Fire main to digester hydrant', 'hydrant-holder.main', 'hydrant-digester.main', 'fire-water', 150, 'fireWater', { path: 'y-1.2 z-29.6 x-2 z-33' });
line('fire-main-5', 'Fire main to feed hydrant', 'hydrant-digester.main', 'hydrant-feed.main', 'fire-water', 150, 'fireWater', { path: 'y-1.2 x-42 z-4 x-47' });
line('gas-detection-loop', 'Gas detector cable loop', 'control-room.gasOut', 'control-room.gasIn', 'signal', 30, 'signal', {
  path: 'z35 y-0.5 z29 x-1 z9 x32 z-7.5 x63 z-27 x70 z36 x56 z38 x36 z45.5 x-20 y0.2', kind: 'cable',
  on: [['gd-boiler', 42.7], ['gd-cleaning', 125.7], ['gd-holder', 145.7], ['gd-vpsa', 192.2], ['gd-dispatch', 208.7], ['gd-filling', 221.7]],
});
line('esd-loop', 'Emergency stop cable loop', 'control-room.esdOut', 'control-room.esdIn', 'signal', 30, 'signal', {
  path: 'z34 y-0.7 z30 x0 z8.6 x31 z-8.5 x71 z28.5 x57 z34.5 x37 z46.5 x-18 y0.2', kind: 'cable',
  on: [['esd-digestion', 37.9], ['esd-holder', 104.3], ['esd-upgrading', 163.9], ['esd-dispatch', 189.4]],
});
line('power-control', 'Power to control room', 'electrical-panel.control', 'control-room.power', 'electrical', 60, 'power', { path: 'x-11 y-0.9 x-14 y0.2', kind: 'cable' });
line('power-feed', 'Power to feed area', 'electrical-panel.feed', 'shredder.power', 'electrical', 60, 'power', { path: 'z36 y-0.9 z19 x-59 z14.9 y0.3', kind: 'cable' });
line('power-digester', 'Power to digester agitators', 'electrical-panel.digester', 'primary-digester.power', 'electrical', 60, 'power', { path: 'z35.5 y-0.9 z20 x-12 z1 y0.3', kind: 'cable' });
line('power-upgrading', 'Power to gas compressors', 'electrical-panel.upgrading', 'feed-compressor.power', 'electrical', 80, 'power', { path: 'z34 y-0.9 z19.5 x69 z3.5 y0.3', kind: 'cable' });
line('power-digestate', 'Power to digestate area', 'electrical-panel.digestate', 'digestate-pump.power', 'electrical', 60, 'power', { path: 'z33.5 y-0.9 z21 x-1.8 z-31.5 x15 y0.3', kind: 'cable' });
line('power-dispatch', 'Power to high-pressure compressor', 'electrical-panel.dispatch', 'hp-compressor.power', 'electrical', 80, 'power', { path: 'z33 y-0.9 z26 x59 y0.3', kind: 'cable' });
line('power-fire', 'Power to fire pump', 'electrical-panel.fire', 'fire-pump.power', 'electrical', 60, 'power', { path: 'x0 y-0.9 z44 x20 y0.3', kind: 'cable' });

if (inlineItems.size) throw new Error(`Items never placed on a line: ${[...inlineItems.keys()].join(', ')}`);

export const EQUIPMENT: readonly EquipmentItem[] = items;
export const CONNECTIONS: readonly Connection[] = connections;

const itemIndex = new Map(items.map((i) => [i.id, i]));
const connectionIndex = new Map(connections.map((q) => [q.id, q]));
export function getItem(id: string): EquipmentItem {
  const it = itemIndex.get(id);
  if (!it) throw new Error(`No equipment with id ${id}`);
  return it;
}
export function getConnection(id: string): Connection {
  const q = connectionIndex.get(id);
  if (!q) throw new Error(`No connection with id ${id}`);
  return q;
}
/** Every connection that touches an item: ends, items on the line, and those of its children. */
export function connectionsOf(id: string): Connection[] {
  const family = new Set([id, ...items.filter((i) => i.parentId === id).map((i) => i.id)]);
  return connections.filter((q) => family.has(q.from.item) || family.has(q.to.item) || q.inline.some((n) => family.has(n.item)));
}

/** Drawn with a clear body, so the inside shows without a cutaway; the pipe leaves a gap there. */
export const hasClearBody = (i: { readonly id: string; readonly type: string }): boolean => i.type === 'valve-shutdown' || i.type === 'valve-control' || i.id === 'v-upgrading-inlet' || i.id === 'ft-raw-gas';
