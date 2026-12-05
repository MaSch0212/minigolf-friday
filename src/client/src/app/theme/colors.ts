import { createThemePart } from '@awdlab/jig-themes/api';
import { colorsTemplate, novaColorValues } from '@awdlab/jig-themes/nova/base';

type Shades = Record<string, string>;

/** 500 is the resting color, 600 and 700 are hover and pressed. */
function accent(c500: string, c600: string, c700: string, contrast: string): Shades {
  return {
    '500': c500,
    '600': c600,
    '700': c700,
    '500-contrast': contrast,
    '600-contrast': contrast,
    '700-contrast': contrast,
  };
}

function shades(values: string[]): Shades {
  const levels = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
  return Object.fromEntries(levels.map((level, i) => [level, values[i]]));
}

function colors(options: {
  dark: boolean;
  primary: Shades;
  error: Shades;
  warning: Shades;
  success: Shades;
  info: Shades;
  surface: string[];
  background: string;
  border: string;
  text: string;
}) {
  const base = novaColorValues(options.primary['500'], options.dark);
  const { background, border, text } = options;
  const surface = shades(options.surface);
  return {
    ...base,
    primary: { ...base.primary, ...options.primary },
    error: { ...base.error, ...options.error },
    warning: { ...base.warning, ...options.warning },
    success: { ...base.success, ...options.success },
    info: { ...base.info, ...options.info },
    surface: { ...base.surface, ...surface },
    background,
    border,
    text,
    disabled: { text: surface['500'], border, background: surface['100'] },
    invalid: { ...base.invalid, text: options.error['500'], border: options.error['500'] },
  };
}

const white = '#ffffff';
const ink = '#030712';

const light = colors({
  dark: false,
  primary: { ...accent('#8b5cf6', '#764ed1', '#6141ac', white), '50': '#f9f7ff', '400': '#a17bf8' },
  error: accent('#ef4444', '#dc2626', '#b91c1c', white),
  warning: accent('#f97316', '#ea580c', '#c2410c', white),
  success: accent('#22c55e', '#16a34a', '#15803d', white),
  info: accent('#3b82f6', '#2563eb', '#1d4ed8', white),
  surface: [
    '#f9fafb',
    '#f3f4f6',
    '#e5e7eb',
    '#d1d5db',
    '#9ca3af',
    '#6b7280',
    '#4b5563',
    '#374151',
    '#1f2937',
    '#111827',
    '#030712',
  ],
  background: white,
  border: '#d1d5db',
  text: '#4b5563',
});

const dark = colors({
  dark: true,
  primary: accent('#818cf8', '#99a2f9', '#b3b9fb', ink),
  error: accent('#f87171', '#fca5a5', '#fecaca', ink),
  warning: accent('#fb923c', '#fdba74', '#fed7aa', ink),
  success: accent('#4ade80', '#86efac', '#bbf7d0', ink),
  info: accent('#60a5fa', '#93c5fd', '#bfdbfe', ink),
  // Reversed in dark mode: 50 is the darkest.
  surface: [
    '#111827',
    '#374151',
    '#424b57',
    '#4b5563',
    '#6b7280',
    '#9ca3af',
    '#d1d5db',
    '#e5e7eb',
    '#f3f4f6',
    '#f9fafb',
    '#ffffff',
  ],
  background: '#1f2937',
  border: '#424b57',
  text: '#e2e3e5',
});

/** Violet in light mode, indigo in dark mode, on gray surfaces. */
export const appColors = createThemePart({
  scope: 'color',
  variables: [colorsTemplate],
  root: { values: light },
  dark: { values: dark },
});
