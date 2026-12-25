import { describe, expect, it } from 'vitest';
import { cleaning } from '../src/data/content/explain/cleaning';
import { dispatch } from '../src/data/content/explain/dispatch';
import { safety } from '../src/data/content/explain/safety';
import type { Explanation, ExplanationSet } from '../src/data/content/explain/types';
import { upgrading } from '../src/data/content/explain/upgrading';
import { EQUIPMENT, getItem } from '../src/data/equipment';

const SETS: Readonly<Record<string, ExplanationSet>> = { cleaning, upgrading, dispatch, safety };
const ALL = Object.values(SETS).flatMap((s) => Object.entries(s));

/** Every text of an explanation, in the order a reader meets it */
const texts = (e: Explanation): string[] => [
  e.purpose, ...(e.likeThis === undefined ? [] : [e.likeThis]), ...e.steps, ...e.parts.flatMap((p) => [p.name, p.does]),
  ...(e.flowNote === undefined ? [] : [e.flowNote]), ...e.failures.flatMap((f) => [f.name, f.sign, f.cause, f.action]),
  e.ifRemoved, ...e.learnMore.flatMap((m) => [m.title, m.text]),
];
/** Texts made of full sentences: no names or titles */
const prose = (e: Explanation): string[] => [
  e.purpose, ...(e.likeThis === undefined ? [] : [e.likeThis]), ...e.steps, ...e.parts.map((p) => p.does),
  ...(e.flowNote === undefined ? [] : [e.flowNote]), ...e.failures.flatMap((f) => [f.sign, f.cause, f.action]),
  e.ifRemoved, ...e.learnMore.map((m) => m.text),
];
const sentences = (s: string) => s.split(/(?<=[.!?])\s+/).filter(Boolean);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
/** Names of the items that break a rule, so that a failure says where to look */
const offenders = (bad: (e: Explanation, id: string) => boolean) => ALL.filter(([id, e]) => bad(e, id)).map(([id]) => id);

describe('explanations of cleaning, upgrading, dispatch and safety', () => {
  for (const [section, set] of Object.entries(SETS)) {
    it(`${section}: every item is explained, and nothing else`, () =>
      expect(Object.keys(set).sort()).toEqual(EQUIPMENT.filter((i) => i.section === section).map((i) => i.id).sort()));
  }

  it('has no empty or untidy text', () => {
    expect(offenders((e) => texts(e).some((s) => s.trim() === '' || s !== s.trim() || s.includes('  ')))).toEqual([]);
    expect(offenders((e) => prose(e).some((s) => !/[.!?]$/.test(s)))).toEqual([]);
  });

  it('has no unresolved words or odd numbers', () =>
    expect(offenders((e) => texts(e).some((s) => /TODO|TBD|FIXME|undefined|NaN|Infinity|null|\[object|\$\{|\d\.\d{4,}/.test(s)))).toEqual([]));

  it('has enough steps, parts, failures and detail', () => {
    const outside = (n: number, min: number, max: number) => n < min || n > max;
    expect(offenders((e, id) => getItem(id).major
      && (outside(e.steps.length, 4, 6) || outside(e.parts.length, 5, 11) || outside(e.failures.length, 2, 4) || outside(e.learnMore.length, 1, 4)))).toEqual([]);
    expect(offenders((e, id) => !getItem(id).major
      && (outside(e.steps.length, 2, 3) || outside(e.parts.length, 2, 4) || outside(e.failures.length, 1, 2) || outside(e.learnMore.length, 0, 1)))).toEqual([]);
  });

  it('part keys are kebab-case and unique within an item', () => {
    expect(offenders((e) => e.parts.some((p) => !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(p.key)))).toEqual([]);
    expect(offenders((e) => new Set(e.parts.map((p) => p.key)).size !== e.parts.length)).toEqual([]);
  });

  it('the four VPSA vessels use the same part keys, so the 3D model can share them', () => {
    const keys = ['a', 'b', 'c', 'd'].map((v) => upgrading[`vpsa-vessel-${v}`]!.parts.map((p) => p.key));
    expect(keys.every((k) => k.join() === keys[0]!.join())).toBe(true);
  });

  it('sentences are short', () => {
    const long = ALL.flatMap(([id, e]) => prose(e).flatMap(sentences).filter((s) => words(s) > 32).map((s) => `${id}: ${s}`));
    expect(long).toEqual([]);
    expect(offenders((e) => {
      const list = prose(e).flatMap(sentences);
      return list.reduce((n, s) => n + words(s), 0) / list.length >= 18;
    })).toEqual([]);
  });

  it('no two items share the same purpose, steps or "if removed" text', () => {
    for (const pick of [(e: Explanation) => e.purpose, (e: Explanation) => e.ifRemoved, (e: Explanation) => e.steps.join(' ')])
      expect(new Set(ALL.map(([, e]) => pick(e))).size).toBe(ALL.length);
  });

  it('spells out short forms the first time an item uses them', () => {
    const TERMS: ReadonlyArray<readonly [RegExp, RegExp]> = [
      [/\bVPSA\b/, /VPSA \(vacuum pressure swing adsorption\)/],
      [/\bLEL\b/, /LEL \(lower explosive limit/],
      [/\bCBG\b/, /CBG \(compressed biogas\)/],
      [/\bESD\b/, /ESD \(emergency shutdown\)/],
      [/\bH2S\b/, /hydrogen sulphide \(H2S\)/],
      [/\bppm\b/, /parts per million \(ppm\)/],
      [/\bmbar\b/, /mbar \(thousandths of a bar/],
      [/\d bar\b/, /\d bar \(one bar is about normal air pressure\)/],
      [/Nm³/, /Nm³ \(normal cubic metre/],
    ];
    const missing = ALL.flatMap(([id, e]) => {
      const all = texts(e).join('\n');
      return TERMS.filter(([short, full]) => {
        const first = all.search(short);
        const spelled = all.search(full);
        // The spelled-out form may start a little before the short form, or contain it
        return first >= 0 && (spelled < 0 || spelled > first + 2);
      }).map(([short]) => `${id}: ${short.source}`);
    });
    expect(missing).toEqual([]);
  });
});
