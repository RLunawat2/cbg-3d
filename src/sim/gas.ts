/** Gas packets: amounts in Nm3 of CH4, CO2, N2, O2, H2S and water vapour, always in this order. */
import { d } from '../data/design';

export const CH4 = 0;
export const CO2 = 1;
export const N2 = 2;
export const O2 = 3;
export const H2S = 4;
export const H2O = 5;
export type Gas = Float64Array;
export const newGas = (): Gas => new Float64Array(6);
export const RHO = Float64Array.of(d('densityCH4'), d('densityCO2'), d('densityN2'), d('densityO2'), d('densityH2S'), d('densityH2O'));

/** Dry volume, Nm3: everything except water vapour. */
export const dryNm3 = (g: Gas): number => g[0]! + g[1]! + g[2]! + g[3]! + g[4]!;
export const wetNm3 = (g: Gas): number => dryNm3(g) + g[5]!;
export function gasKg(g: Gas): number {
  let sum = 0;
  for (let i = 0; i < 6; i++) sum += g[i]! * RHO[i]!;
  return sum;
}
/** Share of one species in the dry gas. */
export function share(g: Gas, species: number): number {
  const total = dryNm3(g);
  return total > 1e-12 ? g[species]! / total : 0;
}
/** Move a fraction of everything in `from` into `to`. */
export function moveFraction(from: Gas, to: Gas, fraction: number): void {
  const f = Math.min(1, Math.max(0, fraction));
  for (let i = 0; i < 6; i++) {
    const n = from[i]! * f;
    from[i] = from[i]! - n;
    to[i] = to[i]! + n;
  }
}
/** Move up to `nm3` (dry) from one store to another. */
export function moveDry(from: Gas, to: Gas, nm3: number): void {
  const total = dryNm3(from);
  if (total > 0 && nm3 > 0) moveFraction(from, to, nm3 / total);
}
export function addAir(to: Gas, nm3: number): void {
  to[N2] = to[N2]! + 0.79 * nm3;
  to[O2] = to[O2]! + 0.21 * nm3;
}
export const AIR_KG = 0.79 * RHO[N2]! + 0.21 * RHO[O2]!;
export const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);
