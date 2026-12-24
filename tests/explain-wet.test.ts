/** Checks the learner explanations for the wet side of the plant: feed, digestion and digestate. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { digestate } from '../src/data/content/explain/digestate';
import { digestion } from '../src/data/content/explain/digestion';
import { feed } from '../src/data/content/explain/feed';
import type { Explanation, ExplanationSet } from '../src/data/content/explain/types';
import { EQUIPMENT, getItem } from '../src/data/equipment';

const SETS: Readonly<Record<'feed' | 'digestion' | 'digestate', ExplanationSet>> = { feed, digestion, digestate };
const ALL: ReadonlyArray<readonly [string, Explanation]> = Object.values(SETS).flatMap((s) => Object.entries(s));

/** Every piece of text in an explanation, in the order a learner reads it, with a label for error messages. */
const texts = (e: Explanation): Array<readonly [string, string]> => [
  ['purpose', e.purpose],
  ...(e.likeThis === undefined ? [] : [['likeThis', e.likeThis] as const]),
  ...e.steps.map((s, i) => [`step ${i + 1}`, s] as const),
  ...e.parts.flatMap((p) => [[`part ${p.key} name`, p.name] as const, [`part ${p.key}`, p.does] as const]),
  ...(e.flowNote === undefined ? [] : [['flowNote', e.flowNote] as const]),
  ...e.failures.flatMap((f) => (['name', 'sign', 'cause', 'action'] as const).map((k) => [`failure ${f.name} ${k}`, f[k]] as const)),
  ['ifRemoved', e.ifRemoved],
  ...e.learnMore.flatMap((l) => [['learnMore title', l.title] as const, [`learnMore ${l.title}`, l.text] as const]),
];
/** Special words, and what the text has to contain where an item uses the word for the first time */
const TERMS: ReadonlyArray<readonly [string, RegExp, RegExp]> = [
  ['slurry', /\bslurry\b/i, /slurry \(|slurry, the|slurry is a|\(slurry|digested slurry|into slurry|the slurry that is left/i],
  ['digestate', /\bdigestate\b(?! (pump|separator|liquid|solids|outlet))/i, /digestate \(|digestate, the slurry|called digestate/i],
  ['H2S', /H2S/, /hydrogen sulphide \(H2S|H2S \(hydrogen sulphide/i],
  ['agitator', /\bagitators?\b/i, /agitators? \(|stirs|stirrer/i],
  ['separator', /\bseparator\b/i, /press|squeezes/i],
  ['mbar', /\bmbar\b/, /mbar \(millibar/],
  ['pH', /\bpH\b/, /pH \(|pH, a scale/],
  ['VFA', /\bVFA\b/, /VFA \(volatile fatty acids/],
  ['ppm', /\bppm\b/i, /parts per million/],
  ['upgrading', /\bupgrading\b/i, /carbon dioxide/],
];
/** Headings and names are not sentences */
const isLabel = (label: string) => / name$|title$/.test(label);
const sentences = (text: string) => text.split(/(?<=[.!?])\s+/).filter(Boolean);
const words = (sentence: string) => sentence.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const isMachine = (id: string) => {
  const it = getItem(id);
  return it.major || it.type === 'agitator' || it.type === 'heating-coil';
};
/** Lists every item and text that fails a check, so a failure says exactly what to fix. */
const problems = (check: (id: string, e: Explanation) => string[]) => ALL.flatMap(([id, e]) => check(id, e).map((p) => `${id}: ${p}`));

describe('coverage', () => {
  for (const [section, set] of Object.entries(SETS))
    it(`${section}: every item is explained and there are no extra ids`, () =>
      expect(Object.keys(set).sort()).toEqual(EQUIPMENT.filter((i) => i.section === section).map((i) => i.id).sort()));
});

describe('shape', () => {
  it('has enough steps, parts, failures and detail for the kind of item', () => {
    const range = (name: string, x: number, min: number, max: number) => (x < min || x > max ? [`${name}: ${x}, expected ${min} to ${max}`] : []);
    expect(problems((id, e) => (isMachine(id)
      ? [...range('steps', e.steps.length, 4, 6), ...range('parts', e.parts.length, 5, 10), ...range('failures', e.failures.length, 2, 4), ...range('learnMore', e.learnMore.length, 1, 4)]
      : [...range('steps', e.steps.length, 2, 3), ...range('parts', e.parts.length, 2, 4), ...range('failures', e.failures.length, 1, 2), ...range('learnMore', e.learnMore.length, 0, 1)]))).toEqual([]);
  });
  it('part keys are kebab-case and unique within an item', () =>
    expect(problems((_, e) => [
      ...e.parts.filter((p) => !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(p.key)).map((p) => `bad key ${p.key}`),
      ...e.parts.filter((p, i) => e.parts.findIndex((q) => q.key === p.key) !== i).map((p) => `key used twice ${p.key}`),
    ])).toEqual([]));
});

describe('text', () => {
  it('has no empty or unresolved text', () =>
    expect(problems((_, e) => texts(e)
      .filter(([, t]) => t.trim() === '' || t !== t.trim() || /undefined|NaN|Infinity|null|\[object|\$\{|TODO|TBD|FIXME|XXX| {2}/.test(t))
      .map(([label, t]) => `${label}: "${t}"`))).toEqual([]));
  it('is written in full sentences', () =>
    expect(problems((_, e) => texts(e).filter(([label, t]) => !isLabel(label) && !/^[A-Z0-9].*[.?!]$/s.test(t)).map(([label, t]) => `${label}: "${t}"`))).toEqual([]));
  it('keeps sentences short', () =>
    expect(problems((_, e) => {
      const all = texts(e).filter(([label]) => !isLabel(label)).flatMap(([, t]) => sentences(t));
      const average = all.reduce((sum, s) => sum + words(s), 0) / all.length;
      return [
        ...(average < 16 ? [] : [`average sentence is ${average.toFixed(1)} words`]),
        ...all.filter((s) => words(s) > 30).map((s) => `${words(s)} words: "${s}"`),
      ];
    })).toEqual([]));
  it('explains special words the first time an item uses them', () =>
    expect(problems((id, e) => TERMS.flatMap(([term, use, gloss]) => {
      if (term === 'agitator' && getItem(id).type === 'agitator') return []; // its purpose already says that it stirs
      const first = texts(e).find(([label, t]) => !isLabel(label) && use.test(t));
      return first && !gloss.test(first[1]) ? [`${term} in ${first[0]}: "${first[1]}"`] : [];
    }))).toEqual([]));
  it('no two items share a purpose, an "if removed" text or a comparison', () => {
    for (const key of ['purpose', 'ifRemoved', 'likeThis'] as const) {
      const seen = ALL.flatMap(([id, e]) => (e[key] === undefined ? [] : [[e[key].toLowerCase(), id] as const]));
      expect(seen.filter(([t], i) => seen.findIndex(([u]) => u === t) !== i).map(([, id]) => id), key).toEqual([]);
    }
  });
  it('no two items share the same steps or learn-more text', () => {
    const seen = ALL.flatMap(([id, e]) => [...e.steps, ...e.learnMore.map((l) => l.text)].map((t) => [t, id] as const));
    expect(seen.filter(([t], i) => seen.findIndex(([u]) => u === t) !== i).map(([t, id]) => `${id}: ${t}`)).toEqual([]);
  });
});

describe('numbers', () => {
  it('come from the design files, never typed into the text', () => {
    for (const section of Object.keys(SETS)) {
      const source = readFileSync(new URL(`../src/data/content/explain/${section}.ts`, import.meta.url), 'utf8');
      const body = source.slice(source.indexOf(`export const ${section}`));
      const typed = body.split('\n')
        .map((line) => line
          .replace(/\$\{[^{}]*\}/g, '') // values read from design.ts or balance.ts
          .replace(/^\s*'?[a-z0-9-]+'?: \{\s*$/, '') // item ids such as agitator-p1
          .replace(/key: '[^']*'/g, '')
          .replace(/H2S|CO2|CH4/g, ''))
        .filter((line) => /\d/.test(line));
      expect(typed, section).toEqual([]);
    }
  });
});
