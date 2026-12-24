/** What the app remembers between visits. Storage can be blocked or full, so every access is guarded. */
export interface Settings { quality: 'high' | 'low'; labels: boolean; motionPaused: boolean; /** The offer of the guided tour was answered */ tourSeen: boolean }
const KEY = 'cbg-plant-explorer';

export function loadSettings(reducedMotion: boolean): Settings {
  const out: Settings = { quality: 'high', labels: true, motionPaused: reducedMotion, tourSeen: false };
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (raw && typeof raw === 'object') {
      const r = raw as Partial<Settings>;
      if (r.quality === 'high' || r.quality === 'low') out.quality = r.quality;
      if (typeof r.labels === 'boolean') out.labels = r.labels;
      if (typeof r.motionPaused === 'boolean') out.motionPaused = r.motionPaused;
      if (typeof r.tourSeen === 'boolean') out.tourSeen = r.tourSeen;
    }
  } catch {
    // Blocked or damaged storage: start with the usual settings
  }
  return out;
}
export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Not remembered this time; the app works without it
  }
}
