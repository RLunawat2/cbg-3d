/**
 * Shape of the explanation shown when a learner opens an item. Text only: no 3D, no engine code.
 *
 * What goes in and out is NOT written here: the panel builds that list from the connections in equipment.ts,
 * and live values come from sim.itemReadings(id). `flowNote` may add one sentence of context.
 *
 * Numbers that come from the design must be read from src/data/design.ts (or balance.ts), never typed in by hand.
 */
export interface Explanation {
  /** One or two plain sentences: why the plant has this. */
  readonly purpose: string;
  /** An everyday comparison, where a true one helps. */
  readonly likeThis?: string;
  /** What happens inside, in order. Three to six short steps for a machine, two or three for a small item. */
  readonly steps: readonly string[];
  /** The pieces a learner can point at in the 3D model. `key` is a stable short name the 3D model uses for the same piece. */
  readonly parts: ReadonlyArray<{ readonly key: string; readonly name: string; readonly does: string }>;
  readonly flowNote?: string;
  /** How it goes wrong: what you would notice, the usual cause, what the operator does. */
  readonly failures: ReadonlyArray<{ readonly name: string; readonly sign: string; readonly cause: string; readonly action: string }>;
  /** What would happen to the plant if this item were taken away. */
  readonly ifRemoved: string;
  /** Deeper detail behind the "Learn more" button. */
  readonly learnMore: ReadonlyArray<{ readonly title: string; readonly text: string }>;
}
export type ExplanationSet = Readonly<Record<string, Explanation>>;
