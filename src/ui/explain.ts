/** All explanation texts by item id. */
import { cleaning } from '../data/content/explain/cleaning';
import { digestate } from '../data/content/explain/digestate';
import { digestion } from '../data/content/explain/digestion';
import { dispatch } from '../data/content/explain/dispatch';
import { feed } from '../data/content/explain/feed';
import { safety } from '../data/content/explain/safety';
import type { ExplanationSet } from '../data/content/explain/types';
import { upgrading } from '../data/content/explain/upgrading';

export const EXPLANATIONS: ExplanationSet = { ...feed, ...digestion, ...digestate, ...cleaning, ...upgrading, ...dispatch, ...safety };
