/** Small display with live words and numbers, facing +z and centred on the origin. One draw call; redrawn only when its text changes, and calmly at any time speed. */
import * as THREE from 'three';
import { tr } from '../../data/i18n';
import { colourOf, PALETTE } from './palette';
import type { PaintName } from './palette';
import { adopt } from './geo';
import type { Geo } from './geo';

export interface Screen { readonly geo: Geo; readonly material: THREE.Material; show(lines: readonly string[], tone?: PaintName): void; dispose(): void }

/** `tone` colours the last line's bar: green for fine, red for a fault. Lines are shared out over the height; long ones are squeezed to fit. */
export function screen(w: number, h: number): Screen {
  const material = new THREE.MeshLambertMaterial({ name: 'screen', color: colourOf('window') });
  const geo = adopt(new THREE.PlaneGeometry(w, h), 'window');
  let map: THREE.CanvasTexture | null = null;
  let now = '';
  let drawnAt = -Infinity;
  return {
    geo, material,
    show(lines, tone = 'machineDark') {
      const next = lines.join('\n') + tone;
      if (next === now || typeof document === 'undefined') return; // unit tests have no page
      if (performance.now() - drawnAt < 400) return;
      drawnAt = performance.now();
      now = next;
      if (!map) {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = Math.round((512 * h) / w);
        map = new THREE.CanvasTexture(c);
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = 4;
        material.map = map;
        material.color.set('#ffffff');
        // The plant's geometry has no texture coordinates, so they come from the position
        material.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `vMapUv = position.xy / vec2(${w.toFixed(4)}, ${h.toFixed(4)}) + 0.5;`); };
        material.customProgramCacheKey = () => `screen${w}x${h}`;
        material.needsUpdate = true;
      }
      const c = map.image as HTMLCanvasElement;
      const g = c.getContext('2d')!;
      const row = c.height / lines.length;
      g.fillStyle = '#dfe3da';
      g.fillRect(0, 0, c.width, c.height);
      g.textBaseline = 'middle';
      lines.forEach((l, i) => {
        const last = i === lines.length - 1;
        if (last) { g.fillStyle = PALETTE[tone]; g.fillRect(0, i * row, c.width, row); }
        g.fillStyle = last ? '#f2f2ea' : '#27302c';
        g.font = `600 ${Math.round(row * 0.66)}px 'Segoe UI', system-ui, sans-serif`;
        g.fillText(tr(l), 18, (i + 0.54) * row, c.width - 36);
      });
      map.needsUpdate = true;
    },
    dispose() { map?.dispose(); material.dispose(); },
  };
}
