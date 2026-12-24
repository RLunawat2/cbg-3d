/** Loads the 3D view. The panels and the flow diagram keep working if the browser cannot draw it. */
import type { PlantView, PlantViewOptions } from '../scene/api';

function hasWebGL(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
}
/** The view, or what to tell the reader instead */
export async function loadPlantView(container: HTMLElement, options: PlantViewOptions): Promise<PlantView | { title: string; message: string }> {
  if (!hasWebGL()) return { title: 'This browser cannot show the 3D view', message: 'It needs WebGL 2, which is switched off or missing here. Turning on hardware acceleration in the browser settings, or using another browser, may help.' };
  try {
    const { createPlantView } = await import('../scene');
    // The view measures its labels once, so it must be laid out while it is made, even if the diagram is showing
    const hidden = container.closest('[hidden]');
    hidden?.removeAttribute('hidden');
    try {
      return createPlantView(container, options);
    } finally {
      hidden?.setAttribute('hidden', '');
    }
  } catch (err) {
    console.warn('The 3D view could not start.', err);
    container.replaceChildren();
    return { title: 'The 3D view could not start', message: 'Reloading the page may help.' };
  }
}
