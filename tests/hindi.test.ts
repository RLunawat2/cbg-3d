import { afterEach, describe, expect, it } from 'vitest';
import explain from '../src/data/content/hi/explain.json';
import names from '../src/data/content/hi/names.json';
import texts from '../src/data/content/hi/texts.json';
import ui from '../src/data/content/hi/ui.json';
import { fill, pattern, setDictionary, tr } from '../src/data/i18n';
import { hindiKeys } from './hindiKeys';

const files: Record<string, Record<string, string>> = { explain, names, texts, ui };
const all = Object.entries(files).flatMap(([file, d]) => Object.entries(d).map(([en, hi]) => ({ file, en, hi })));
const slots = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(' ');

describe('Hindi texts', () => {
  const wanted = hindiKeys();
  const have = new Set(all.map((x) => x.en.toLowerCase()));
  it('exist for every text of the content and the live values', () => {
    expect(Object.values(wanted).flat().filter((k) => !have.has(k.toLowerCase()))).toEqual([]);
  }, 60_000);
  it('are not left over from English texts that have changed', () => {
    const used = new Set(Object.values(wanted).flat().map((k) => k.toLowerCase()));
    expect(all.filter((x) => x.file !== 'ui' && !used.has(x.en.toLowerCase())).map((x) => x.en)).toEqual([]);
  });
  it('keep every number and name of the English', () => expect(all.filter((x) => slots(x.en) !== slots(x.hi)).map((x) => `${x.en} | ${x.hi}`)).toEqual([]));
  it('end their sentences with the Hindi full stop', () => expect(all.filter((x) => /[\u0900-\u097f)]\.(\s|$)/.test(x.hi)).map((x) => x.hi)).toEqual([]));
  it('give one English text one meaning', () => {
    const seen = new Map<string, string>();
    expect(all.filter((x) => { const k = x.en.toLowerCase(); const twice = seen.has(k); seen.set(k, x.hi); return twice; }).map((x) => x.en)).toEqual([]);
  });
});

describe('looking texts up', () => {
  afterEach(() => setDictionary(null));
  it('takes numbers with their unit out, but not from names', () => {
    expect(pattern('About 1,000 kg at 37 °C, 75% of it')).toEqual({ key: 'About {1} at {2}, {3} of it', numbers: ['1,000 kg', '37 °C', '75%'] });
    expect(pattern('H2S after WB-101 and CO2, 5 more').key).toBe('H2S after WB-101 and CO2, {1} more');
  });
  it('puts numbers and names where Hindi wants them', () => {
    setDictionary({ 'Stop {1} of {2}': 'कुल {2} में से {1}', 'Part of: {x}.': '{x} का हिस्सा।', Boiler: 'बॉयलर', 'It is hot.': 'यह गर्म है।' });
    expect(tr('Stop 3 of 20')).toBe('कुल 20 में से 3');
    expect(fill('Part of: {x}.', { x: 'Boiler' })).toBe('बॉयलर का हिस्सा।');
    expect(tr('Boiler. It is hot.')).toBe('बॉयलर। यह गर्म है।');
    expect(tr(' Boiler, WB-101')).toBe(' बॉयलर, WB-101');
  });
  it('leaves everything as it is in English', () => {
    expect(tr('Stop 3 of 20')).toBe('Stop 3 of 20');
    expect(fill('Part of: {x}.', { x: 'Boiler' })).toBe('Part of: Boiler.');
  });
});
