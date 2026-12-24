/** What flows in each pipe, with one shared colour used by the diagram, the 3D pipes and all legends. */
export type MediumId =
  | 'feed-solids' | 'slurry' | 'raw-biogas' | 'clean-biogas' | 'biomethane' | 'off-gas'
  | 'digestate' | 'digestate-solids' | 'recycle-liquid' | 'process-water'
  | 'hot-water-supply' | 'hot-water-return' | 'chilled-water' | 'condensate'
  | 'air' | 'fire-water' | 'electrical' | 'signal';

export interface Medium {
  readonly id: MediumId;
  readonly name: string;
  readonly colour: string;
  /** Beginner-level description */
  readonly note: string;
  readonly kind: 'solid' | 'liquid' | 'gas' | 'energy';
}

const m = (id: MediumId, name: string, colour: string, kind: Medium['kind'], note: string): Medium => ({ id, name, colour, kind, note });

export const MEDIA: Readonly<Record<MediumId, Medium>> = {
  'feed-solids': m('feed-solids', 'Feed solids', '#94794a', 'solid', 'Grass, dung and press mud on the way in'),
  slurry: m('slurry', 'Slurry', '#66692f', 'liquid', 'Feed mixed with liquid so it can be pumped'),
  'raw-biogas': m('raw-biogas', 'Raw biogas', '#bd7434', 'gas', 'About 55% methane, wet, with some hydrogen sulphide'),
  'clean-biogas': m('clean-biogas', 'Clean biogas', '#c4a23a', 'gas', 'Biogas after hydrogen sulphide has been removed'),
  biomethane: m('biomethane', 'Biomethane (CBG)', '#3d8a68', 'gas', 'About 95% methane, the product'),
  'off-gas': m('off-gas', 'Off-gas', '#88719c', 'gas', 'Mostly carbon dioxide, with a little lost methane'),
  digestate: m('digestate', 'Digestate', '#6b4c39', 'liquid', 'What is left after digestion'),
  'digestate-solids': m('digestate-solids', 'Digestate solids', '#a08468', 'solid', 'Damp fibre used as organic manure'),
  'recycle-liquid': m('recycle-liquid', 'Recycle liquid', '#7d9c62', 'liquid', 'Digestate liquid used again to thin new feed'),
  'process-water': m('process-water', 'Fresh water', '#4a78a6', 'liquid', 'Top-up water for mixing'),
  'hot-water-supply': m('hot-water-supply', 'Hot water out', '#b4544b', 'liquid', 'Hot water going to the digesters'),
  'hot-water-return': m('hot-water-return', 'Hot water back', '#cf958a', 'liquid', 'Cooler water returning to the boiler'),
  'chilled-water': m('chilled-water', 'Chilled water', '#4e98b8', 'liquid', 'Cold water used to cool the gas'),
  condensate: m('condensate', 'Condensate', '#86aebb', 'liquid', 'Water that drops out of the gas as it cools'),
  air: m('air', 'Air', '#8b9aa5', 'gas', 'Dosing air and instrument air'),
  'fire-water': m('fire-water', 'Fire water', '#9a4166', 'liquid', 'Water kept ready for fire-fighting'),
  electrical: m('electrical', 'Power cable', '#50597a', 'energy', 'Electricity to the motors'),
  signal: m('signal', 'Signal cable', '#747ba3', 'energy', 'Readings and trip signals to the control room'),
};
