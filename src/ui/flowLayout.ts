/**
 * Where things sit on the 2D flow diagram, keyed by the IDs in equipment.ts. Drawing positions only:
 * names, sections, media and what-connects-to-what all come from the equipment data. Checked by tests/flowLayout.test.ts.
 */
import type { SectionId } from '../data/equipment';

export const DIAGRAM = { width: 1400, height: 706, fontSize: 17 } as const;

/** [left, top, right, bottom] */
export const BANDS: Readonly<Record<SectionId, readonly [number, number, number, number]>> = {
  feed: [6, 4, 310, 504],
  digestion: [326, 4, 640, 504],
  cleaning: [674, 4, 962, 504],
  upgrading: [968, 4, 1214, 504],
  dispatch: [1230, 4, 1394, 504],
  digestate: [6, 520, 640, 702],
  safety: [674, 520, 1394, 702],
};

const [r1, r2, r3, r4, r5, r6] = [92, 167, 242, 317, 392, 467];
const [b1, b2] = [578, 662];

/** Node centre x, y and optional width, height */
export type NodeBox = readonly [x: number, y: number, w?: number, h?: number];
export const NODE_W = 124;
export const NODE_H = 48;
export const NODES: Readonly<Record<string, NodeBox>> = {
  weighbridge: [74, r1], 'feed-bunker': [240, r1], shredder: [240, r2], 'feed-conveyor': [74, r2], 'stone-metal-trap': [74, r3],
  'mixing-tank': [240, r3, NODE_W, 58], 'reject-bin': [74, r4], 'feed-pump': [240, r4], 'cotton-pretreatment': [74, r5], 'process-water-tank': [74, r6],
  'air-dosing-blower': [396, r2], 'gas-holder': [566, r2], 'primary-digester': [410, r4], 'secondary-digester': [566, r4], boiler: [566, r6],
  'condensate-trap': [744, r2], 'biogas-blower': [744, r3], 'h2s-scrubber': [744, r4], 'gas-cooler': [892, r4], chiller: [892, r5], 'carbon-filter': [892, r3],
  'vpsa-vessel-a': [1001, r1, 56], 'vpsa-vessel-b': [1061, r1, 56], 'vpsa-vessel-c': [1121, r1, 56], 'vpsa-vessel-d': [1181, r1, 56],
  'vpsa-valve-skid': [1091, r2, 236], 'feed-compressor': [1026, r3, 102], 'buffer-tank': [1160, r3, 102], 'vacuum-pump': [1093, r4], 'offgas-stack': [1093, r5],
  'gas-dryer': [1308, r1], 'gas-analyser': [1308, r2], 'hp-compressor': [1308, r3], 'cbg-cascade': [1308, r4], 'filling-point': [1308, r5], 'cascade-truck': [1308, r6],
  'digestate-pump': [570, b1, 112], separator: [428, b1, 112], 'liquid-tank': [286, b1, 112], 'recycle-pump': [144, b1, 112],
  'solids-store': [428, b2, 112], 'digestate-loading': [286, b2, 124],
  flare: [744, b1], 'control-room': [888, b1], 'esd-panel': [1032, b1, 132], 'electrical-panel': [1176, b1], 'fire-water-tank': [1318, b1], 'fire-pump': [1318, b2],
};

/** Which side of the node a line leaves or enters, with an offset along that side: 'r', 't:-12' */
export type Side = string;
export interface EdgeLayout { readonly from: Side; readonly to: Side; /** Axis moves, as in equipment.ts: 'x650 y568' */ readonly path?: string }
const e = (from: Side, to: Side, path?: string): EdgeLayout => (path ? { from, to, path } : { from, to });

export const EDGES: Readonly<Record<string, EdgeLayout>> = {
  'haul-feed': e('r', 'l'), 'bunker-to-shredder': e('b', 't'), 'shredder-to-conveyor': e('l', 'r'), 'conveyor-to-trap': e('b', 't'),
  'trap-to-mixing': e('r:-18', 'l:-18'), 'trap-rejects': e('b', 't'),
  'cotton-to-mixing': e('r', 'l:-5', `x147 y${r3 - 5}`), 'water-to-mixing': e('r', 'l:8', `x157 y${r3 + 8}`), 'mixing-to-pump': e('b', 't'),
  'feed-line': e('r', 'l'), 'digester-transfer': e('r', 'l'),
  'gas-primary': e('t:44', 'l', `y${r3} x488 y${r2}`), 'gas-secondary': e('t', 'b'), 'dosing-air': e('b:-12', 't:-26'),
  'hot-supply-primary': e('l:-8', 'b:38', 'x448'), 'hot-return-primary': e('b:16', 'l:8', `y${r6 + 8}`),
  'hot-supply-secondary': e('t:-16', 'b:-16'), 'hot-return-secondary': e('b:16', 't:16'),
  'boiler-gas': e('b', 'r', `y${r6}`), 'flare-line': e('r:12', 'l', `x667 y${b1}`), 'gas-main': e('r:-8', 'l:-8'),
  'trap-to-blower': e('b', 't'), 'blower-to-scrubber': e('b', 't'), 'scrubber-to-cooler': e('r', 'l'), 'cooler-to-carbon': e('t', 'b'),
  'chilled-supply': e('t:-14', 'b:-14'), 'chilled-return': e('b:14', 't:14'), 'carbon-to-compressor': e('r', 'l'),
  'compressor-to-vpsa': e('t', 'b:-65'),
  'vpsa-a-bottom': e('t:-100', 'b:-10'), 'vpsa-a-top': e('b:10', 't:-80'), 'vpsa-b-bottom': e('t:-40', 'b:-10'), 'vpsa-b-top': e('b:10', 't:-20'),
  'vpsa-c-bottom': e('t:20', 'b:-10'), 'vpsa-c-top': e('b:10', 't:40'), 'vpsa-d-bottom': e('t:80', 'b:-10'), 'vpsa-d-top': e('b:10', 't:100'),
  'vpsa-product': e('b:69', 't'), 'vpsa-vacuum': e('b:-5', 't:-7'), 'vpsa-letdown': e('b:7', 'r', 'y280 x1168 y317'), 'offgas-line': e('b', 't'),
  'buffer-to-dryer': e('r', 'l', `x1222 y${r1}`), 'dryer-to-analyser': e('b', 't'), 'analyser-to-compressor': e('b', 't'),
  'offspec-return': e('r', 't', `x1384 y48 x566`), 'compressor-to-cascade': e('b', 't'), 'cascade-to-filling': e('b', 't'), 'filling-hose': e('b', 't'),
  'digestate-outlet': e('r:12', 'r', `x649 y${b1}`), 'digestate-to-separator': e('l', 'r'), 'separator-solids': e('b', 't'), 'separator-liquid': e('l', 'r'),
  'recycle-suction': e('l', 'r'), 'recycle-line': e('t:24', 'l:21', `y${r3 + 21}`), 'liquid-export': e('b', 't'),
  'fire-suction': e('b', 't'),
};

/**
 * Important valves and safety devices drawn as small symbols on their line.
 * The number is how far along the line's longest straight part the symbol sits (0 = start, 1 = end).
 */
export const SYMBOLS: Readonly<Record<string, number>> = {
  'nrv-feed': 0.42, 'v-transfer': 0.34, 'tcv-primary': 0.5, 'tcv-secondary': 0.5, 'xv-gas-main': 0.2, 'fa-gas-main': 0.59,
  'xv-flare': 0.33, 'fa-flare': 0.68, 'v-digestate': 0.2, 'fa-boiler': 0.33, 'v-boiler-gas': 0.67, 'v-offspec': 0.5, 'v-recycle': 0.45,
};
