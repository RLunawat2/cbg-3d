import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/ui/flowDiagram.css', () => ({}));
import { CONNECTIONS, EQUIPMENT, getConnection, getItem } from '../src/data/equipment';
import { drawnItem, edgePoints, symbolPositions, wrapName } from '../src/ui/flowDiagram';
import { BANDS, DIAGRAM, EDGES, NODE_H, NODE_W, NODES, SYMBOLS } from '../src/ui/flowLayout';

const box = (id: string) => {
  const [x, y, w = NODE_W, h = NODE_H] = NODES[id]!;
  return { l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 };
};
/** Connections left out of the overview on purpose. Anything new must be drawn or added here. */
const LEFT_OUT = [
  'trap-drain', 'cooler-drain', 'condensate-return', 'instrument-air', 'gas-detection-loop', 'esd-loop',
  ...CONNECTIONS.filter((q) => q.id.startsWith('fire-main-') || q.medium === 'electrical').map((q) => q.id),
];

describe('flow diagram layout follows the equipment data', () => {
  it('uses only ids that exist', () => {
    for (const id of [...Object.keys(NODES), ...Object.keys(SYMBOLS)]) expect(getItem(id).id).toBe(id);
    for (const id of Object.keys(EDGES)) expect(getConnection(id).id).toBe(id);
  });
  it('draws every connection except the listed ones', () => {
    expect(CONNECTIONS.filter((q) => !EDGES[q.id]).map((q) => q.id).sort()).toEqual([...LEFT_OUT].sort());
  });
  it('draws every major machine that is not part of another', () => {
    expect(EQUIPMENT.filter((i) => i.major && !i.parentId && !NODES[i.id]).map((i) => i.id)).toEqual([]);
  });
  it('puts each box inside its own section', () => {
    for (const id of Object.keys(NODES)) {
      const [l, t, r, b] = BANDS[getItem(id).section];
      const n = box(id);
      expect(n.l >= l && n.r <= r && n.t >= t + 28 && n.b <= b, id).toBe(true);
      expect(r <= DIAGRAM.width && b <= DIAGRAM.height).toBe(true);
    }
  });
  it('boxes do not overlap', () => {
    const ids = Object.keys(NODES);
    ids.forEach((a, i) => ids.slice(i + 1).forEach((c) => {
      const [p, q] = [box(a), box(c)];
      expect(p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b, `${a} / ${c}`).toBe(false);
    }));
  });
  it('lines are square and do not cross unrelated boxes', () => {
    for (const id of Object.keys(EDGES)) {
      const q = getConnection(id);
      const pts = edgePoints(id);
      for (let i = 1; i < pts.length; i++) {
        const [[ax, ay], [bx, by]] = [pts[i - 1]!, pts[i]!];
        expect(ax === bx || ay === by, `${id} leg ${i} is slanted: ${pts[i - 1]} to ${pts[i]}`).toBe(true);
        for (const other of Object.keys(NODES)) {
          if (other === drawnItem(q.from.item) || other === drawnItem(q.to.item)) continue;
          const n = box(other);
          const hit = Math.min(ax, bx) < n.r && Math.max(ax, bx) > n.l && Math.min(ay, by) < n.b && Math.max(ay, by) > n.t;
          expect(hit, `${id} runs through ${other}`).toBe(false);
        }
      }
    }
  });
  it('symbols sit on drawn lines and do not touch each other', () => {
    const all = Object.keys(EDGES).flatMap((id) => symbolPositions(id));
    expect(all.map((s) => s.id).sort()).toEqual(Object.keys(SYMBOLS).sort());
    all.forEach((a, i) => all.slice(i + 1).forEach((c) => expect(Math.hypot(a.x - c.x, a.y - c.y), `${a.id} / ${c.id}`).toBeGreaterThan(20)));
  });
  it('wraps names evenly', () => {
    expect(wrapName('Product buffer tank', 11)).toEqual(['Product', 'buffer tank']);
    expect(wrapName('Boiler', 11)).toEqual(['Boiler']);
  });
});
