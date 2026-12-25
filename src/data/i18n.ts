/**
 * Hindi, looked up by the English text at the moment something is shown. English stays the only place where content is written,
 * and numbers always come from it: "About 37 °C" is looked up as "About {1}" and the Hindi puts {1} where it belongs.
 */
export type Lang = 'en' | 'hi';
/** English pattern to Hindi pattern */
export type Dictionary = Readonly<Record<string, string>>;

let words: Map<string, string> | null = null;
export const setDictionary = (d: Dictionary | null): void => { words = d && new Map(Object.entries(d).map(([k, v]) => [k.toLowerCase(), v])); };
export const inHindi = (): boolean => words !== null;

// A number with its unit is one slot. Not inside names such as H2S, CO2 or WB-101
const NUMBER = /(?<![\p{L}\d.,\-–/₂{])[−-]?\d+(?:,\d{3})*(?:\.\d+)?(?:\s?(?:% LEL|%|°C|kg\/h|kg|t\/h|t\/day|t|Nm³\/h|Nm³\/day|Nm³|m³\/h|m³|mg\/m³|mbar\(g\)|bar\(g\)|bar\(a\)|bar|kWh|kW|ppm|mm|m|g\/L))?(?![\p{L}\d])/gu;
/** The text as it is looked up, and the numbers that were taken out. */
export function pattern(text: string): { key: string; numbers: string[] } {
  const numbers: string[] = [];
  return { key: text.replace(NUMBER, (n) => `{${numbers.push(n)}}`), numbers };
}
function find(text: string): string | null {
  const { key, numbers } = pattern(text);
  const hit = words!.get(key.toLowerCase());
  return hit === undefined ? null : hit.replace(/\{(\d+)\}/g, (_, i: string) => numbers[Number(i) - 1] ?? '');
}
const END: Readonly<Record<string, string>> = { '.': '।' };
/** The text in the chosen language. What has no translation stays English; a test keeps that list empty. */
export function tr(text: string): string {
  if (!words || !/[A-Za-z]/.test(text)) return text;
  const [, before, core, after] = /^(\s*)(.*?)(\s*)$/su.exec(text)!;
  return before! + whole(core!) + after!;
}
function whole(text: string): string {
  const hit = find(text);
  if (hit !== null) return hit;
  const end = /[.,:]$/.exec(text)?.[0];
  const bare = end ? find(text.slice(0, -1)) : null;
  if (bare !== null) return bare + (END[end!] ?? end);
  // Several sentences, or a list of names, put together while the app runs
  for (const cut of [/(?<=[.!?।]) +/u, /(?<=,) /u]) {
    const parts = text.split(cut);
    if (parts.length > 1) return parts.map(tr).join(' ');
  }
  return text;
}
/** A sentence with names in it: fill('Part of: {x}.', { x: 'Boiler' }). Both the sentence and the names are translated. */
export function fill(sentence: string, names: Readonly<Record<string, string>>): string {
  return tr(sentence).replace(/\{([a-z]+)\}/g, (_, k: string) => tr(names[k]!));
}

export async function loadLanguage(lang: Lang): Promise<void> {
  if (lang === 'hi') setDictionary((await import('./content/hi')).hindi);
}
