/** Feed mix: three sliders that always add up to 100%. Pure functions. */
export type Mix = readonly [napier: number, dung: number, pressMud: number];

/** Set one share and let the other two share the rest in the proportion they already had. */
export function linkMix(mix: Mix, index: 0 | 1 | 2, value: number): Mix {
  const total = mix[0] + mix[1] + mix[2] || 1;
  const now = mix.map((x) => (100 * x) / total);
  const v = Math.min(100, Math.max(0, value));
  const others = now.reduce((n, x, i) => (i === index ? n : n + x), 0);
  return now.map((x, i) => (i === index ? v : others > 1e-9 ? (x / others) * (100 - v) : (100 - v) / 2)) as unknown as Mix;
}
/** Whole percentages that still add up to 100. */
export function wholePercents(mix: Mix): Mix {
  const total = mix[0] + mix[1] + mix[2] || 1;
  const exact = mix.map((x) => (100 * x) / total);
  const out = exact.map(Math.floor);
  const order = [0, 1, 2].sort((a, b) => exact[b]! - out[b]! - (exact[a]! - out[a]!));
  for (let i = 0, left = 100 - out[0]! - out[1]! - out[2]!; i < left; i++) out[order[i % 3]!]! += 1;
  return out as unknown as Mix;
}
