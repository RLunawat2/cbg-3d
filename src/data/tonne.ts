/** What becomes of one tonne of fresh feed on a normal day, worked out from BALANCE. The guided tour shows it stop by stop. */
import { BALANCE as b, gasMass } from './balance';
import { d } from './design';

/** How far along the plant our tonne is, in order */
export const STAGES = ['fresh', 'sorted', 'mixed', 'primary', 'secondary', 'stored', 'washed', 'heated', 'dried', 'upgraded', 'pressed'] as const;
export type Stage = (typeof STAGES)[number];
export type PieceId = 'feed' | 'stones' | 'slurry' | 'digestate' | 'fibre' | 'returned' | 'manure' | 'gas' | 'surplus' | 'sulphur' | 'boilerGas' | 'water' | 'cbg' | 'offGas';
export interface Piece { readonly id: PieceId; readonly kg: number; /** Dry gas volume, where it is a gas */ readonly nm3?: number }
export interface Account {
  readonly pieces: readonly Piece[];
  /** What was added to the tonne on the way, kg */
  readonly joined: { readonly water: number; readonly recycled: number; readonly air: number };
}

/** Amount per tonne of fresh feed: t/day gives kg, and kg/day or Nm3/day divided by 1,000 gives kg or Nm3 */
const share = (tonnes: number): number => (tonnes * 1000) / b.feedTotal;
const gasShare = (id: PieceId, g: { nm3: number }, kg: number): Piece => ({ id, kg: share(kg / 1000), nm3: share(g.nm3 / 1000) });

export const PER_TONNE = {
  offGasCO2: share(b.offGas.CO2 / 1000),
  offGasCH4: share(b.offGas.CH4 / 1000),
} as const;

export function accountAt(stage: Stage): Account {
  const past = (s: Stage) => STAGES.indexOf(stage) >= STAGES.indexOf(s);
  const joined = { water: past('mixed') ? share(d('freshWater')) : 0, recycled: past('mixed') ? share(d('recycleLiquid')) : 0, air: past('primary') ? share(b.airMass / 1000) : 0 };
  const raw = share(gasMass(b.rawGas) / 1000);
  const stones = share(d('rejects'));
  const pieces: Piece[] = [];

  // Solids and liquid
  if (!past('mixed')) pieces.push({ id: 'feed', kg: 1000 - (past('sorted') ? stones : 0) });
  else if (!past('primary')) pieces.push({ id: 'slurry', kg: share(b.slurry) });
  else if (!past('secondary')) pieces.push({ id: 'slurry', kg: share(b.slurry) + joined.air - raw * d('primaryGasShare') });
  else if (!past('pressed')) pieces.push({ id: 'digestate', kg: share(b.digestate) });
  else pieces.push({ id: 'fibre', kg: share(b.solids) }, { id: 'manure', kg: share(b.surplusLiquid) }, { id: 'returned', kg: share(d('recycleLiquid')) });

  // Gas: each step takes its part away from what is left
  if (past('primary')) {
    const made = past('secondary') ? 1 : d('primaryGasShare');
    const surplus = share(((b.flareNm3 / b.rawTotal) * gasMass(b.rawGas)) / 1000);
    const used = b.rawToUpgrading + b.boilerGas;
    const washedOut = share((used * (d('rawH2S') - d('scrubberOutH2S') / 1e6) * d('densityH2S')) / 1000);
    const boiler = gasShare('boilerGas', b.boilerStream, gasMass(b.boilerStream));
    let [kg, nm3] = [raw * made, share((b.rawTotal * made) / 1000)];
    const off: Piece[] = [];
    const take = (p: Piece) => { kg -= p.kg; nm3 -= p.nm3 ?? 0; off.push(p); };
    if (past('stored')) take({ id: 'surplus', kg: surplus, nm3: share(b.flareNm3 / 1000) });
    if (past('washed')) take({ id: 'sulphur', kg: past('dried') ? share(b.h2sRemoved / 1000) : washedOut });
    if (past('heated')) take(boiler);
    if (past('dried')) take({ id: 'water', kg: share(b.condensate / 1000) });
    if (past('upgraded')) take(gasShare('offGas', b.offGas, gasMass(b.offGas)));
    pieces.push({ id: past('upgraded') ? 'cbg' : 'gas', kg, nm3 }, ...off);
  }
  if (past('sorted')) pieces.push({ id: 'stones', kg: stones });
  return { pieces, joined };
}
