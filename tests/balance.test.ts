import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BALANCE as b, DESIGN_FLOWS, gasMass } from '../src/data/balance';
import { d, DESIGN } from '../src/data/design';

const within = (a: number, c: number, fraction: number) => expect(Math.abs(a - c) / c).toBeLessThan(fraction);

describe('design balance', () => {
  it('5 t/day of CBG needs 11,000 to 12,000 Nm3/day of raw gas', () => {
    // Worked out again here, independently of balance.ts
    const density = 0.95 * 0.7175 + 0.035 * 1.977 + 0.013 * 1.2504 + 0.002 * 1.429;
    const raw = ((5000 / density) * 0.95) / 0.97 / 0.55;
    expect(raw).toBeGreaterThan(11_000);
    expect(raw).toBeLessThan(12_000);
    expect(b.rawToUpgrading).toBeCloseTo(raw, 3);
  });
  it('total mass closes within 0.5%', () => within(b.massOut, b.massIn, 0.005));
  it('methane closes within 0.5%, with a small surplus', () => {
    within(b.ch4Out, b.ch4Generated, 0.005);
    expect(b.flareNm3).toBeGreaterThanOrEqual(0);
  });
  it('each gas mixture adds up to 100%', () => {
    expect(d('rawCH4') + d('rawCO2') + d('rawN2') + d('rawO2') + d('rawH2S')).toBeCloseTo(1, 9);
    expect(d('cbgCH4') + d('cbgCO2') + d('cbgN2') + d('cbgO2')).toBeCloseTo(1, 9);
  });
  it('no gas is created in the off-gas', () => {
    for (const k of ['CH4', 'CO2', 'N2', 'O2', 'H2S', 'H2O'] as const) expect(b.offGas[k], k).toBeGreaterThanOrEqual(0);
    expect(b.productGas.nm3 * b.productDensity).toBeCloseTo(d('cbgOutput'), 6);
    expect(gasMass(b.productGas)).toBeCloseTo(d('cbgOutput'), 0);
  });
  it('solids balance across the separator', () => {
    expect(b.solids + b.liquid).toBeCloseTo(b.digestate, 6);
    expect(b.solids * d('solidsTS') + b.liquid * b.liquidTS).toBeCloseTo(b.digestate * b.digestateTS, 6);
  });
  it('the digesters are a sensible size', () => {
    expect(b.slurryTS).toBeGreaterThan(0.08);
    expect(b.slurryTS).toBeLessThan(0.12);
    expect(b.hrtTotal).toBeGreaterThan(30);
    expect(b.hrtTotal).toBeLessThan(45);
    expect(b.olrPrimary).toBeLessThan(d('olrMax'));
    expect(b.boilerFuel).toBeLessThan(d('boilerRating'));
    expect(d('flareCapacity')).toBeGreaterThan(b.rawTotal / 24);
    expect((d('feedPumpFlow') * 24) / b.slurryVolume).toBeGreaterThan(1);
  });
  it('the product meets the IS 16087 limits quoted in assumptions.md', () => {
    expect(d('cbgCH4')).toBeGreaterThanOrEqual(0.9);
    expect(d('cbgCO2')).toBeLessThanOrEqual(0.04);
    expect(d('cbgO2')).toBeLessThanOrEqual(0.005);
    expect(d('cbgCO2') + d('cbgN2') + d('cbgO2')).toBeLessThanOrEqual(0.1);
  });
  it('every flow is a real number', () => {
    for (const [k, f] of Object.entries(DESIGN_FLOWS)) expect(Number.isFinite(f.value) && f.value >= 0, k).toBe(true);
  });
});

describe('assumptions.md', () => {
  const text = readFileSync('docs/assumptions.md', 'utf8');
  const rows = new Map(
    text.split('\n').filter((l) => /^\| [A-Z]-\d\d \|/.test(l)).map((l) => {
      const cells = l.split('|').slice(1, -1).map((s) => s.trim());
      return [cells[0]!, cells] as const;
    }),
  );
  it.each(Object.entries(DESIGN))('%s has a matching row', (_key, c) => {
    const row = rows.get(c.id);
    expect(row, `${c.id} has no row`).toBeDefined();
    expect(Number(row![2])).toBe(c.value);
    expect(row![3]).toBe(c.unit);
    expect(['sourced', 'calculated', 'assumed']).toContain(row![5]);
    if (row![5] === 'sourced') expect(row![4]).toMatch(/S\d|spec/);
  });
  it('has no spare or repeated constant rows', () => {
    const used = Object.values(DESIGN).map((c) => c.id);
    expect(new Set(used).size).toBe(used.length);
    expect([...rows.keys()].filter((id) => !id.startsWith('C-') && !used.includes(id))).toEqual([]);
  });
  it('every quoted source is in the source list', () => {
    const listed = new Set([...text.matchAll(/^\| (S\d+) \|/gm)].map((m) => m[1]));
    const quoted = new Set([...text.matchAll(/\bS\d{1,2}\b/g)].map((m) => m[0]));
    expect([...quoted].filter((s) => !listed.has(s))).toEqual([]);
  });
  it('the calculated table matches the code', () => {
    const has = (id: string, ...shown: string[]) => shown.forEach((s) => expect(rows.get(id)![2], id).toContain(s));
    const n = (v: number, digits = 0) => v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
    has('C-01', n(b.feedTotal));
    has('C-02', n(b.slurry, 1));
    has('C-03', n(b.slurryTS * 100, 1));
    has('C-04', n(b.vsIn, 1));
    has('C-06', n(b.hrtPrimary, 1), n(b.hrtTotal, 1));
    has('C-07', n(b.olrPrimary, 1), n(b.olrTotal, 1));
    has('C-08', n(b.ch4Generated));
    has('C-09', n(b.rawTotal));
    has('C-10', n(b.boilerGas));
    has('C-11', n(b.rawToUpgrading));
    has('C-12', n(b.flareNm3));
    has('C-13', n(b.productNm3));
    has('C-14', n(b.offGas.nm3));
    has('C-15', n(b.digestate));
    has('C-16', n(b.solids), n(b.liquid));
    has('C-17', n(b.surplusLiquid));
    has('C-18', n(b.holderVolume), n(b.holderHours, 1));
    has('C-19', n(b.cascadeKg));
    has('C-20', n(b.vpsaPowerKW), n(b.compressorPowerKW));
    has('C-21', n(DESIGN_FLOWS.hotWaterPrimary.value, 1), n(DESIGN_FLOWS.hotWaterSecondary.value, 1));
    has('C-22', n(DESIGN_FLOWS.chilledWater.value, 1));
  });
});
