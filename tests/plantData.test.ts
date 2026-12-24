import { describe, expect, it } from 'vitest';
import { ROLES } from '../src/data/content/roles';
import { d } from '../src/data/design';
import { DESIGN_FLOWS } from '../src/data/balance';
import { CONNECTIONS, EQUIPMENT, getItem, SECTIONS, SITE } from '../src/data/equipment';
import type { Connection, EquipmentItem, Vec3 } from '../src/data/equipment';
import { MEDIA } from '../src/data/media';
import {
  checkChildren, checkConnected, checkFootprints, checkIds, checkInlineSpacing, checkPipeClearance, checkReferences, checkRoutes, checkSpecItems, footprintGap,
} from '../src/data/validate';

const changeItem = (id: string, change: Partial<EquipmentItem>) => EQUIPMENT.map((i) => (i.id === id ? { ...i, ...change } : i));
const changeLine = (id: string, change: Partial<Connection>) => CONNECTIONS.map((q) => (q.id === id ? { ...q, ...change } : q));

describe('plant data is valid', () => {
  it('ids and tags are unique', () => expect(checkIds(EQUIPMENT, CONNECTIONS)).toEqual([]));
  it('every endpoint, port, inline item and parent exists', () => expect(checkReferences(EQUIPMENT, CONNECTIONS)).toEqual([]));
  it('every item is connected and every port is used', () => expect(checkConnected(EQUIPMENT, CONNECTIONS)).toEqual([]));
  it('footprints do not overlap', () => expect(checkFootprints(EQUIPMENT)).toEqual([]));
  it('children sit on their parents', () => expect(checkChildren(EQUIPMENT)).toEqual([]));
  it('routes are complete, square and clear of equipment', () => expect(checkRoutes(EQUIPMENT, CONNECTIONS)).toEqual([]));
  it('pipes do not run through each other', () => expect(checkPipeClearance(CONNECTIONS)).toEqual([]));
  it('valves and instruments have room', () => expect(checkInlineSpacing(CONNECTIONS)).toEqual([]));
  it('every item in the spec is present', () => expect(checkSpecItems(EQUIPMENT, CONNECTIONS)).toEqual([]));
  it('every section, medium and flow key is used', () => {
    expect(SECTIONS.filter((s) => !EQUIPMENT.some((i) => i.section === s.id))).toEqual([]);
    expect(Object.keys(MEDIA).filter((m) => !CONNECTIONS.some((q) => q.medium === m))).toEqual([]);
    expect(Object.keys(DESIGN_FLOWS).filter((k) => !CONNECTIONS.some((q) => q.flowKey === k))).toEqual([]);
  });
  it('every item has a one-line role and there are no spare ones', () => {
    expect(Object.keys(ROLES).sort()).toEqual(EQUIPMENT.map((i) => i.id).sort());
    expect(Object.values(ROLES).filter((r) => !r.endsWith('.') || r.length < 20)).toEqual([]);
  });
});

describe('site layout makes sense', () => {
  it('the flare stands clear of every ground item', () => {
    const flare = getItem('flare');
    const close = EQUIPMENT.filter((i) => i.id !== 'flare' && !i.parentId && !i.inline && i.type !== 'hydrant' && footprintGap(i, flare) < d('flareClearance'));
    // The loading point holds liquid manure, not gas
    expect(close.map((i) => i.id).filter((id) => id !== 'digestate-loading')).toEqual([]);
  });
  it('the control room is upwind of the gas areas', () => {
    const along = (i: EquipmentItem) => i.position[0] * SITE.windFrom[0] + i.position[2] * SITE.windFrom[2];
    const room = along(getItem('control-room'));
    for (const id of ['flare', 'gas-holder', 'feed-compressor', 'hp-compressor', 'primary-digester']) expect(along(getItem(id))).toBeLessThan(room);
  });
  it('everything stands inside the fence and off the road', () => {
    const { road, bounds } = SITE;
    const h = road.width / 2;
    for (const i of EQUIPMENT) {
      const [x, , z] = i.position;
      expect(x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ, i.id).toBe(true);
      if (i.id === 'weighbridge' || i.parentId === 'weighbridge') continue;
      const [sx, , sz] = i.size;
      expect(x - sx / 2 > road.minX + h && x + sx / 2 < road.maxX - h && z - sz / 2 > road.minZ + h && z + sz / 2 < road.maxZ - h, `${i.id} is on the road`).toBe(true);
    }
  });
});

describe('the checks catch bad data', () => {
  it('duplicate id', () => expect(checkIds([...EQUIPMENT, EQUIPMENT[0]!], CONNECTIONS)).not.toEqual([]));
  it('unknown endpoint and port', () => {
    expect(checkReferences(EQUIPMENT, changeLine('feed-line', { to: { item: 'nowhere', port: 'x' } }))).not.toEqual([]);
    expect(checkReferences(EQUIPMENT, changeLine('feed-line', { to: { item: 'primary-digester', port: 'x' } }))).not.toEqual([]);
  });
  it('unknown parent', () => expect(checkReferences(changeItem('pvrv-primary', { parentId: 'nowhere' }), CONNECTIONS)).not.toEqual([]));
  it('unconnected item', () => expect(checkConnected(EQUIPMENT, CONNECTIONS.filter((q) => q.id !== 'flare-line'))).not.toEqual([]));
  it('overlapping footprints', () => expect(checkFootprints(changeItem('boiler', { position: [-20, 0, 0] }))).not.toEqual([]));
  it('a pipe through a machine', () => expect(checkRoutes(changeItem('fire-water-tank', { position: [-16, 0, 5] }), CONNECTIONS).join()).toContain('passes through fire-water-tank'));
  it('a slanted leg', () => {
    const route: Vec3[] = [...CONNECTIONS.find((q) => q.id === 'gas-primary')!.route];
    route.splice(2, 1);
    expect(checkRoutes(EQUIPMENT, changeLine('gas-primary', { route })).join()).toContain('not along one axis');
  });
  it('clashing pipes', () => {
    const other = CONNECTIONS.find((q) => q.id === 'gas-primary')!;
    expect(checkPipeClearance(changeLine('gas-secondary', { route: other.route }))).not.toEqual([]);
  });
});
