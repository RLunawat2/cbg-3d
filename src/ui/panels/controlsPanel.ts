/** All the settings of the plant. The sliders always follow sim.controls, because a fault response can move them. */
import { CONTROL_TEXT } from '../../data/content/controls';
import { d } from '../../data/design';
import { fill } from '../../data/i18n';
import { CONTROL_SPECS, NORMAL_CONTROLS } from '../../sim';
import type { ControlKey, Controls, NumberControl } from '../../sim';
import type { App, Panel } from '../context';
import { button, h, newId, setAttr, setText, show } from '../dom';
import { icon } from '../icons';
import { formatNumber, formatValue, prettyUnit } from '../logic/format';
import { linkMix, wholePercents } from '../logic/mix';
import type { Mix } from '../logic/mix';

type SwitchKey = { [K in ControlKey]: Controls[K] extends boolean ? K : never }[ControlKey];
const MIX_KEYS = ['napierPart', 'dungPart', 'pressMudPart'] as const;

export function controlsPanel(app: App): Panel {
  const { sim } = app;
  const syncers: (() => void)[] = [];
  const mixNow = (): Mix => [sim.controls.napierPart, sim.controls.dungPart, sim.controls.pressMudPart];
  const percents = (m: Mix): readonly number[] => wholePercents(m);
  const normalMix: Mix = [NORMAL_CONTROLS.napierPart, NORMAL_CONTROLS.dungPart, NORMAL_CONTROLS.pressMudPart];

  function slider(key: NumberControl): HTMLElement {
    const [spec, text] = [CONTROL_SPECS[key], CONTROL_TEXT[key]];
    const mixAt = MIX_KEYS.indexOf(key as (typeof MIX_KEYS)[number]);
    const id = newId('ctl');
    const unit = mixAt >= 0 ? '%' : spec.unit;
    const normal = mixAt >= 0 ? percents(normalMix)[mixAt]! : NORMAL_CONTROLS[key];
    const say = (x: number) => (mixAt >= 0 ? `${x}%` : Number.isInteger(x) ? `${formatNumber(x, 'kg/day')}${unit === '%' ? '%' : ` ${prettyUnit(unit)}`}` : formatValue(x, unit));
    const input = h('input', { type: 'range', id, min: spec.min, max: spec.max, step: mixAt >= 0 ? 1 : spec.step, 'aria-describedby': `${id}-help`, 'data-control': key });
    const value = h('output', { class: 'value', for: id });
    const back = h('button', { class: 'link back', type: 'button', text: `Normal: ${say(normal)}`, 'aria-label': fill('Set {x} back to normal, {y}', { x: text.label, y: say(normal) }) });
    const at = (x: number) => (x - spec.min) / (spec.max - spec.min);
    const wrap = h('div', { class: 'range', style: `--normal:${at(normal)}` }, input, h('span', { class: 'normal-mark', 'aria-hidden': 'true' }));
    const row = h('div', { class: 'control', 'data-row': key },
      h('div', { class: 'control-top' }, h('label', { for: id, text: text.label }), value), wrap,
      h('p', { class: 'help', id: `${id}-help`, text: text.help }), back);
    const put = (x: number) => {
      if (mixAt >= 0) linkMix(mixNow(), mixAt as 0 | 1 | 2, x).forEach((v, i) => sim.setControl(MIX_KEYS[i]!, v));
      else sim.setControl(key, x);
      update();
    };
    input.addEventListener('input', () => {
      put(Number(input.value));
      app.touched();
    });
    back.addEventListener('click', () => {
      if (mixAt >= 0) MIX_KEYS.forEach((k) => sim.setControl(k, NORMAL_CONTROLS[k]));
      else sim.setControl(key, NORMAL_CONTROLS[key]);
      input.focus();
      update();
      app.touched();
    });
    function sync(): void {
      const x = mixAt >= 0 ? percents(mixNow())[mixAt]! : sim.controls[key];
      if (Math.abs(Number(input.value) - x) > spec.step * 0.51) input.value = String(x);
      setText(value, say(x));
      setAttr(input, 'aria-valuetext', say(x));
      input.style.setProperty('--at', String(at(x)));
      show(back, Math.abs(x - normal) > spec.step * 0.51);
    }
    syncers.push(sync);
    return row;
  }

  function toggle(key: SwitchKey): HTMLElement {
    const text = CONTROL_TEXT[key];
    const id = newId('ctl');
    const word = h('span', { class: 'switch-word' });
    const b = h('button', { class: 'switch', type: 'button', role: 'switch', id, 'aria-labelledby': `${id}-label`, 'aria-describedby': `${id}-help`, 'data-control': key }, h('span', { class: 'knob', 'aria-hidden': 'true' }), word);
    const sync = () => {
      const on = sim.controls[key];
      setAttr(b, 'aria-checked', String(on));
      setText(word, on ? 'On' : 'Off');
    };
    b.addEventListener('click', () => {
      sim.setControl(key, !sim.controls[key]);
      sync();
      app.touched();
    });
    syncers.push(sync);
    return h('div', { class: 'control', 'data-row': key }, h('div', { class: 'control-top' }, h('span', { id: `${id}-label`, class: 'control-name', text: text.label }), b), h('p', { class: 'help', id: `${id}-help`, text: text.help }));
  }

  const group = (title: string, note: string, ...rows: HTMLElement[]) => h('details', { class: 'control-group', open: true }, h('summary', null, icon('down'), h('span', { text: title })), note ? h('p', { class: 'help group-note', text: note }) : null, ...rows);

  // Emergency stop: one press, no question, because stopping is always safe and can be undone
  const stopNote = h('p', { class: 'help' });
  const stopButton = button('Emergency stop', () => {
    if (!sim.state.esd) {
      sim.pressEsd();
      refused = '';
    } else if (sim.resetEsd()) refused = '';
    else refused = `Not reset. A gas detector still reads ${formatValue(sim.readings.highestLEL, '% LEL')}. It must be below ${formatValue(d('gasAlarmLow'), '% LEL')} first, or the gas could catch fire.`;
    update();
    app.touched();
  }, { class: 'btn stop' }, icon('stop'));
  let refused = '';

  const el = h('div', { class: 'scroll controls' },
    h('section', { class: 'whole-plant', 'aria-label': 'Whole plant' }, stopButton, stopNote,
      h('div', { class: 'btn-row' },
        button('Back to normal', () => { sim.resetControls(); update(); app.say('All settings are back to normal. The plant recovers at its own pace.'); }, { title: 'Puts every setting back. The plant then recovers at its own pace' }, icon('reset')),
        button('Restart plant', () => app.restart(), { title: 'Everything starts again as a normal first day' }))),
    group('Feed', '', slider('feedRate'), h('div', { class: 'mix', role: 'group', 'aria-label': 'Feed mix' }, h('p', { class: 'mix-title', text: 'Feed mix (always adds up to 100%)' }), ...MIX_KEYS.map(slider)), slider('cottonFeed'), toggle('cottonPretreat')),
    group('Digesters', 'Digesters react over days. To see an effect sooner, pick a faster time speed at the bottom of the page.', slider('digesterTemp'), slider('retentionDays'), toggle('agitatorOn'), slider('agitatorSpeed')),
    group('Gas cleaning', '', slider('h2sLevel'), slider('airDosing')),
    group('Upgrading', '', toggle('compressorOn'), slider('compressorLoad'), slider('vpsaPressure')),
    group('Dispatch', '', toggle('truckAvailable')));

  function update(): void {
    for (const s of syncers) s();
    const on = sim.state.esd;
    if (!on) refused = '';
    stopButton.classList.toggle('is-on', on);
    setText(stopButton.lastElementChild!, on ? 'Reset the shutdown' : 'Emergency stop');
    setText(stopNote, refused || (on ? `Shutdown active, started by ${sim.state.esdCause === 'gas' ? 'a gas detector' : 'you'}. Gas valves are closed and machines have stopped. Surplus gas burns safely in the flare.` : 'Closes the gas valves and stops the machines. You can undo it.'));
    stopNote.classList.toggle('is-refused', !!refused);
  }
  update();
  return { el, update };
}
