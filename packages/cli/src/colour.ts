// Colour maths for `halo-ds theme`: turn one brand colour into the brand variables for light and dark.

export type Rgb = [number, number, number];

/** Reads #RGB or #RRGGBB, with or without the #. Returns null when it isn't a hex colour. */
export function parseHex(input: string): Rgb | null {
  const hex = input.trim().replace(/^#/, '');
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
}

export const toHex = (rgb: Rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

/** Mixes `rgb` into `base`: amount 0 is all base, 1 is all rgb. */
export const mix = (rgb: Rgb, base: Rgb, amount: number): Rgb => rgb.map((v, i) => base[i]! + (v - base[i]!) * amount) as Rgb;

function toHsl([r, g, b]: Rgb): [number, number, number] {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === rn ? (gn - bn) / d + (gn < bn ? 6 : 0) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function fromHsl([h, s, l]: [number, number, number]): Rgb {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const ch = (t: number) => {
    const tt = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [ch(h + 1 / 3) * 255, ch(h) * 255, ch(h - 1 / 3) * 255];
}

/** Turns the hue by `turns` (a full circle is 1), keeping saturation and lightness. */
export function rotate(rgb: Rgb, turns: number): Rgb {
  const [h, s, l] = toHsl(rgb);
  return fromHsl([(((h + turns) % 1) + 1) % 1, s, l]);
}

/** Moves the lightness by `delta` (-1 to 1), keeping the hue. */
export function shade(rgb: Rgb, delta: number): Rgb {
  const [h, s, l] = toHsl(rgb);
  return fromHsl([h, s, Math.min(1, Math.max(0, l + delta))]);
}

function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: Rgb, b: Rgb) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Steps the lightness until the colour reaches `target` contrast on `background`. */
function readableOn(rgb: Rgb, background: Rgb, target: number, step = luminance(background) > 0.5 ? -0.02 : 0.02): Rgb {
  let out = rgb;
  for (let i = 0; i < 50 && contrast(out, background) < target; i++) out = shade(out, step);
  return out;
}

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];
const PAGE_DARK: Rgb = [28, 28, 28];

/** White labels stay while they reach this on the brand: Halo's buttons and fills are bold UI, the line the CLI has always used */
const WHITE_LABEL_MIN = 3;
/** A dark label, once it is needed, aims for full text contrast */
const LABEL_CONTRAST = 4.5;

/**
 * The text and icon colour on brand fills: white when it reads well, otherwise the brand
 * itself taken dark enough to read on it. `note` says which and why.
 */
export function brandLabel(brand: Rgb) {
  const white = contrast(WHITE, brand);
  if (white >= WHITE_LABEL_MIN) {
    return { colour: WHITE, white: true, contrast: white, note: `White labels on ${toHex(brand)} (${white.toFixed(1)}:1).` };
  }
  // A deep shade of the brand reads better than black and still looks like the brand
  let colour = readableOn(brand, brand, LABEL_CONTRAST, -0.02);
  if (contrast(colour, brand) < LABEL_CONTRAST) colour = BLACK;
  const dark = contrast(colour, brand);
  return {
    colour,
    white: false,
    contrast: dark,
    note: `Dark labels (${toHex(colour)}, ${dark.toFixed(1)}:1) on ${toHex(brand)}, because white is only ${white.toFixed(1)}:1 and needs at least ${WHITE_LABEL_MIN}:1.`,
  };
}

/** The Premium button's gradient: the brand in the middle, its hue turned a little each way at the ends, each stop kept readable under the label. */
function premiumStops(brand: Rgb, label: Rgb) {
  // No stop reads worse than the brand itself: under white labels a stop gets deeper, under dark labels lighter
  const target = Math.max(WHITE_LABEL_MIN, Math.min(LABEL_CONTRAST, contrast(label, brand)));
  const fit = (rgb: Rgb) => toHex(readableOn(rgb, label, target, luminance(label) > 0.5 ? -0.02 : 0.02));
  return {
    '--halo-button-premium-start': fit(rotate(brand, -0.07)),
    '--halo-button-premium-middle': fit(brand),
    '--halo-button-premium-end': fit(rotate(brand, 0.07)),
  };
}

/** The brand variables for one colour, in light and dark mode. Same names as the Theming guide. */
export function brandVariables(brand: Rgb) {
  const label = brandLabel(brand);
  // Hover moves away from the label: deeper under white labels, lighter under dark ones, so the label never gets harder to read
  const hover = shade(brand, label.white ? -0.08 : 0.08);
  // Shared by both modes: the brand fills are the same colour in light and dark, so their labels and the gradient are too
  const onBrand = {
    '--halo-text-on-brand': toHex(label.colour),
    '--halo-icon-on-brand': toHex(label.colour),
    ...premiumStops(brand, label.colour),
  };
  const light: Record<string, string> = {
    '--halo-button-primary': toHex(brand),
    '--halo-button-primary-hover': toHex(hover),
    '--halo-button-primary-pressed': toHex(hover),
    '--halo-fill-brand': toHex(brand),
    '--halo-fill-brand-hover': toHex(hover),
    '--halo-surface-brand': toHex(mix(brand, WHITE, 0.08)),
    '--halo-surface-brand-secondary': toHex(mix(brand, WHITE, 0.25)),
    '--halo-surface-brand-contrast': toHex(hover),
    '--halo-surface-brand-heavy-contrast': toHex(shade(brand, -0.25)),
    '--halo-text-brand': toHex(readableOn(brand, WHITE, 4.5)),
    '--halo-text-link': toHex(brand),
    '--halo-border-contrast': toHex(brand),
    '--halo-border-focus': toHex(mix(brand, WHITE, 0.25)),
    '--halo-illustration-accent': toHex(mix(brand, WHITE, 0.18)),
    '--halo-illustration-accent-strong': toHex(mix(brand, WHITE, 0.65)),
    ...onBrand,
  };
  const tintDark = mix(brand, PAGE_DARK, 0.35);
  const textDark = readableOn(mix(brand, WHITE, 0.6), PAGE_DARK, 4.5);
  const dark: Record<string, string> = {
    '--halo-surface-brand': toHex(mix(brand, PAGE_DARK, 0.22)),
    '--halo-surface-brand-secondary': toHex(tintDark),
    '--halo-surface-brand-heavy-contrast': toHex(textDark),
    '--halo-text-brand': toHex(textDark),
    '--halo-text-link': toHex(textDark),
    '--halo-border-focus': toHex(tintDark),
    '--halo-illustration-accent': toHex(tintDark),
    '--halo-illustration-accent-strong': toHex(textDark),
    ...onBrand,
  };
  return { light, dark, label };
}

/** The brand variables as CSS, light then dark. The Theming guide shows exactly this, so the guide and the command can't drift apart. */
export function brandBlocks(brand: Rgb) {
  const { light, dark, label } = brandVariables(brand);
  const block = (vars: Record<string, string>, indent: string) =>
    Object.entries(vars)
      .map(([k, v]) => `${indent}${k}: ${v};`)
      .join('\n');
  return {
    note: label.note,
    light: (indent = '  ') => block(light, indent),
    dark: (indent = '  ') => block(dark, indent),
  };
}

/** The page itself: Halo styles its components, and this makes the page behind them follow light and dark mode too. */
const PAGE_CSS = `/* The page follows Halo: its background, text colour and font change with light and dark mode. */

body {
  margin: 0;
  background: var(--halo-surface-primary);
  color: var(--halo-text-primary);
  font-family: var(--halo-font-family-body);
}
`;

/** The CSS file `halo-ds init` and `halo-ds theme` write. Plain CSS, so it wins over Halo's layered defaults. An empty brand keeps Halo purple. */
export function themeCss(brandHex: string) {
  if (!brandHex) return PAGE_CSS;
  const brand = parseHex(brandHex)!;
  const { note, light, dark } = brandBlocks(brand);
  return `${PAGE_CSS}
/* Your brand colour for Halo, made by \`npx halo-ds theme ${toHex(brand)}\`. Edit freely.
   ${note} */

:root,
[data-theme='light'] {
${light('  ')}
}

[data-theme='dark'] {
${dark('  ')}
}

@media (prefers-color-scheme: dark) {
  [data-theme='system'] {
${dark('    ')}
  }
}
`;
}
