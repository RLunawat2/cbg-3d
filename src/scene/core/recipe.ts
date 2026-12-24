/** The feed mix chosen in the controls. Pure numbers. */
import type { Controls } from '../../sim/types';

/** 0 = napier grass, 1 = dung, 2 = press mud: the order of the bays and of every list about feed */
export type Feed = 0 | 1 | 2;
export const FEED_PAINTS = ['grass', 'dung', 'pressMud'] as const;
/** Share of each feed, together 1 */
export const shares = (q: Controls): readonly [number, number, number] => {
  const all = q.napierPart + q.dungPart + q.pressMudPart || 1;
  return [q.napierPart / all, q.dungPart / all, q.pressMudPart / all];
};
/** Which feed a piece is, from a fixed number 0..1 of its own */
export const feedOf = (c: number, [a, b]: readonly [number, number, number]): Feed => (c < a ? 0 : c < a + b ? 1 : 2);
