/** Plain line icons, drawn here so no image files or fonts are needed. Always paired with a word or a label. */
const PATHS = {
  ok: 'M4.5 10.5l3.6 3.6 7.4-8',
  warn: 'M10 3.2l7.4 13.3H2.6zM10 8v4M10 14.2v.3',
  alarm: 'M6.7 2.5h6.6l4.2 4.2v6.6l-4.2 4.2H6.7l-4.2-4.2V6.7zM10 6v5M10 13.6v.3',
  notice: 'M10 2.6a7.4 7.4 0 100 14.8 7.4 7.4 0 000-14.8zM10 9v5M10 6v.3',
  play: 'M6 3.8l10 6.2-10 6.2z',
  pause: 'M6.5 4v12M13.5 4v12',
  motion: 'M2.5 7h8.5M2.5 13h11M12 4l3.5 3L12 10M14.5 10.500l3 2.500-3 2.500',
  label: 'M3 4.500h8l6 5.500-6 5.500H3zM6.500 10v.1',
  quality: 'M3 15.500h14M5 15.500V11M10 15.500V7.500M15 15.500V4',
  search: 'M8.700 3.200a5.500 5.500 0 100 11 5.500 5.500 0 000-11zM12.800 12.800l4 4',
  close: 'M5 5l10 10M15 5L5 15',
  left: 'M12.500 4.500L7 10l5.500 5.500',
  right: 'M7.500 4.500L13 10l-5.500 5.500',
  down: 'M4.500 7.500L10 13l5.500-5.500',
  fly: 'M10 2.500v4M10 13.500v4M2.500 10h4M13.500 10h4M10 7.200a2.800 2.800 0 100 5.600 2.800 2.800 0 000-5.600z',
  help: 'M7.300 7.500a2.700 2.700 0 114 2.400c-.9.500-1.300 1-1.300 2M10 14.800v.2M10 2.600a7.400 7.400 0 100 14.800 7.400 7.400 0 000-14.800z',
  part: 'M10 2.800l6.300 3.600v7.200L10 17.200l-6.300-3.600V6.400zM3.700 6.400L10 10l6.300-3.600M10 10v7.200',
  reset: 'M4 10a6 6 0 101.800-4.300M4 3.500v3.800h3.800',
  stop: 'M6.700 2.500h6.600l4.200 4.200v6.600l-4.200 4.200H6.700l-4.200-4.200V6.700z',
} as const;
export type IconName = keyof typeof PATHS;
const FILLED: ReadonlySet<IconName> = new Set(['play', 'stop']);

export function icon(name: IconName, size = 20): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `icon icon-${name}`);
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', PATHS[name]);
  p.setAttribute('fill', FILLED.has(name) ? 'currentColor' : 'none');
  p.setAttribute('stroke', 'currentColor');
  p.setAttribute('stroke-width', '1.8');
  p.setAttribute('stroke-linecap', 'round');
  p.setAttribute('stroke-linejoin', 'round');
  svg.append(p);
  return svg;
}
/** Swap an icon inside a button without rebuilding it. */
export function setIcon(svg: SVGSVGElement, name: IconName): void {
  if (svg.classList.contains(`icon-${name}`)) return;
  svg.setAttribute('class', `icon icon-${name}`);
  const p = svg.firstElementChild!;
  p.setAttribute('d', PATHS[name]);
  p.setAttribute('fill', FILLED.has(name) ? 'currentColor' : 'none');
}
