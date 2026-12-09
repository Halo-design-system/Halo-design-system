import { useEffect, type RefObject } from 'react';

/*
 * Liquid glass for one element: what sits behind it bends at the rounded edges like a lens,
 * with a slight colour fringe. It works by drawing a displacement map that fits the element,
 * then pointing the element's backdrop-filter at an SVG filter that uses that map.
 * Only Chromium can use an SVG filter as a backdrop, so other browsers keep the frosted look.
 */

type Options = {
  /** How far in from the edge the bend reaches, in px */
  depth?: number;
  /** How far the backdrop moves at the very edge, in px */
  bend?: number;
  /** How much more red bends than blue, 0 to 1 */
  dispersion?: number;
  /** Blur applied before the bend, in px */
  frost?: number;
};

const supportsLiquid = () =>
  typeof navigator !== 'undefined' &&
  // Chromium is the one engine that renders url() filters on a backdrop
  !!(navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands.some((b) => b.brand === 'Chromium');

let count = 0;

/** Draws the lens: each pixel says which way (red = x, green = y) and how far to look */
function lensMap(width: number, height: number, radius: number, depth: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  const r = Math.min(radius, width / 2, height / 2);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - width / 2;
      const py = y + 0.5 - height / 2;
      // Distance from the rounded edge, measured inwards, and the direction pointing out of it
      const qx = Math.abs(px) - (width / 2 - r);
      const qy = Math.abs(py) - (height / 2 - r);
      let nx = 0;
      let ny = 0;
      let inside: number;
      if (qx > 0 && qy > 0) {
        const len = Math.hypot(qx, qy) || 1;
        inside = r - len;
        nx = (qx / len) * Math.sign(px);
        ny = (qy / len) * Math.sign(py);
      } else if (qx > qy) {
        inside = r - qx;
        nx = Math.sign(px);
      } else {
        inside = r - qy;
        ny = Math.sign(py);
      }
      // Strongest right at the edge, easing to nothing at `depth`
      const t = Math.max(0, 1 - Math.max(0, inside) / depth);
      const strength = t * t * (3 - 2 * t);
      // Look inwards, so the edge magnifies like the rim of a lens
      const i = (y * width + x) * 4;
      img.data[i] = 128 - nx * strength * 127;
      img.data[i + 1] = 128 - ny * strength * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

export function useLiquidGlass(ref: RefObject<HTMLElement | null>, { depth = 18, bend = 22, dispersion = 0.35, frost = 2 }: Options = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !supportsLiquid()) return;

    const id = `liquid-glass-${++count}`;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    document.body.appendChild(svg);

    const draw = () => {
      const width = Math.round(el.offsetWidth);
      const height = Math.round(el.offsetHeight);
      if (!width || !height) return;
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const map = lensMap(width, height, radius, depth);
      // Red bends the most and blue the least, which gives the faint fringe at the edge
      const channel = (name: string, scale: number, keep: string) => `
        <feDisplacementMap in="frosted" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="${name}-moved" />
        <feColorMatrix in="${name}-moved" type="matrix" values="${keep}" result="${name}" />`;
      svg.innerHTML = `
        <filter id="${id}" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="${frost}" result="frosted" />
          <feImage href="${map}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="none" result="map" />
          ${channel('red', bend, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0')}
          ${channel('green', bend * (1 - dispersion / 2), '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0')}
          ${channel('blue', bend * (1 - dispersion), '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0')}
          <feBlend in="red" in2="green" mode="screen" result="rg" />
          <feBlend in="rg" in2="blue" mode="screen" />
        </filter>`;
      el.style.setProperty('--liquid-filter', `url(#${id})`);
      el.dataset.liquid = 'on';
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    return () => {
      observer.disconnect();
      svg.remove();
      delete el.dataset.liquid;
      el.style.removeProperty('--liquid-filter');
    };
  }, [ref, depth, bend, dispersion, frost]);
}
