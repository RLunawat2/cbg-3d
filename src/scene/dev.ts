/** Test page for the 3D view alone. ?paused ?quality=low ?view=digestion ?select=boiler ?cut=boiler ?apart (with cut) ?speed=600 ?reduced */
import { createSim } from '../sim';
import { EXPLANATIONS } from '../ui/explain';
import { createPlantView } from './index';
import type { NamedView, Picked } from './api';

const q = new URLSearchParams(location.search);
const sim = createSim();
if (q.has('speed')) sim.setControl('timeSpeed', Number(q.get('speed')));
const box = document.querySelector<HTMLElement>('#view')!;
let paused = q.has('paused');
const log: Array<Picked | null> = [];
const view = createPlantView(box, {
  sim,
  quality: q.get('quality') === 'low' ? 'low' : 'high',
  reducedMotion: q.has('reduced'),
  partNames: (id) => EXPLANATIONS[id]?.parts ?? [],
  onFrame: (dt) => { if (!paused) sim.step(Math.min(0.05, dt) * sim.controls.timeSpeed); },
  onSelect: (p) => log.push(p),
});
view.setPaused(paused);
if (q.has('view')) view.goToView(q.get('view') as NamedView);
if (q.has('select')) { view.select(q.get('select')); view.flyTo(q.get('select')!); }
if (q.has('cut')) { view.setCutaway(q.get('cut')!, true); if (q.has('apart')) view.setExploded(q.get('cut')!, 1); view.flyTo(q.get('cut')!); }
const setPaused = (p: boolean): void => { paused = p; view.setPaused(p); };
Object.assign(window, { __view: view, __sim: sim, __log: log, __setPaused: setPaused, __ready: true });
declare global { interface Window { __view: typeof view; __sim: typeof sim; __log: typeof log; __setPaused: typeof setPaused; __ready: boolean } }
