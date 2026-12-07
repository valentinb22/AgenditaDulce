'use strict';
/* npm run themes — genera src/renderer/themes.css desde src/shared/themes.js.
   Cada tema queda con TODOS sus tokens como colores fijos (hex o rgba): nada de color-mix,
   así se ve igual en WebViews viejos. Volver a correrlo después de tocar themes.js. */
const fs = require('fs');
const path = require('path');
const Themes = require('../src/shared/themes');

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (r) => `#${r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
/** Mezcla a con b: t = cuánto de b (0..1). */
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
const rgba = (h, a) => `rgba(${rgb(h).join(', ')}, ${a})`;

function tokens(t) {
  const c = t.colors;
  const d = t.dark;
  return {
    'color-scheme': d ? 'dark' : 'light',
    '--bg': c.bg,
    '--bg-deco': mix(c.bg, c.border, 0.55),
    '--card': c.card,
    '--ink': c.ink,
    '--ink-soft': c.soft,
    '--primary': c.primary,
    '--primary-hover': d ? mix(c.primary, '#FFFFFF', 0.25) : mix(c.primary, '#000000', 0.15),
    '--on-primary': c.onPrimary,
    '--pink': c.flower,
    '--border': c.border,
    '--field-border': mix(c.soft, c.card, 0.15),
    '--field-bg': d ? mix(c.card, c.bg, 0.5) : c.card,
    '--lane': mix(c.bg, c.track, 0.6),
    '--lavender': c.today,
    '--lavender-ink': c.onToday,
    '--on-lavender': c.onToday,
    '--today': mix(c.today, c.card, 0.55),
    '--mint': c.doneBorder,
    '--mint-ink': c.doneInk,
    '--done-bg': c.doneBg,
    '--done-border': c.doneBorder,
    '--done-line': mix(c.doneInk, c.doneBg, 0.4),
    '--check-bg': d ? c.doneInk : c.doneBorder,
    '--check-ink': d ? c.bg : '#065F46',
    '--butter': d ? '#3A2C17' : '#FEF3C7',
    '--butter-ink': d ? '#FDE68A' : '#92400E',
    '--danger': d ? '#F87171' : '#DC2626',
    '--danger-ink': d ? '#FCA5A5' : '#B91C1C',
    '--danger-bg': d ? '#3A1520' : '#FEF2F2',
    '--danger-solid': d ? '#F87171' : '#DC2626',
    '--danger-solid-hover': d ? '#FCA5A5' : '#B91C1C',
    '--on-danger': d ? c.bg : '#FFFFFF',
    '--bar-bg': c.track,
    '--track': c.track,
    '--accent-ink': c.accentInk,
    '--flower': c.flower,
    '--leaf': c.leaf,
    '--focus-ring': rgba(c.primary, 0.35),
    '--today-ring': rgba(c.today, 0.55),
    '--today-glow': rgba(c.today, 0.7),
    '--scrim': d ? 'rgba(8, 3, 12, 0.6)' : rgba(c.ink, 0.26),
    '--toast-bg': c.ink,
    '--toast-ink': c.bg,
    '--shadow': d ? '0 6px 20px rgba(0, 0, 0, 0.28)' : `0 6px 20px ${rgba(c.primary, 0.1)}`,
    '--shadow-lift': d ? '0 10px 28px rgba(0, 0, 0, 0.36)' : `0 10px 28px ${rgba(c.primary, 0.16)}`,
    '--drawer-shadow': d ? '-16px 0 48px rgba(0, 0, 0, 0.45)' : `-16px 0 48px ${rgba(c.ink, 0.18)}`,
    '--egg-veil': `radial-gradient(ellipse 66% 72% at 50% 52%, ${rgba(c.bg, 0.97)} 0%, ${rgba(c.bg, 0.93)} 50%, ${rgba(mix(c.bg, c.border, 0.5), 0.75)} 80%, ${d ? 'rgba(8, 3, 12, 0.6)' : rgba(c.ink, 0.22)} 100%)`,
    '--egg-love': c.ink,
    '--egg-love-glow': `0 0 2px ${c.bg}, 0 0 16px ${rgba(c.flower, 0.95)}, 0 0 34px ${rgba(c.primary, 0.45)}`,
  };
}

function block(t) {
  const sel = t.id === Themes.DEFAULT ? `:root,\n:root[data-theme="${t.id}"]` : `:root[data-theme="${t.id}"]`;
  const body = Object.entries(tokens(t)).map(([k, v]) => `  ${k}: ${v};`).join('\n');
  return `/* ${t.name}: ${t.desc} */\n${sel} {\n${body}\n}\n`;
}

/** Muestra del tema en la hoja de temas (clases: la CSP no deja estilos en línea). */
function swatch(t) {
  const c = t.colors;
  return `.sw-${t.id} { background: ${c.bg}; border-color: ${c.border}; }
.sw-${t.id} i:nth-child(1) { background: ${c.card}; border-color: ${c.border}; }
.sw-${t.id} i:nth-child(2) { background: ${c.primary}; }
.sw-${t.id} i:nth-child(3) { background: ${c.today}; }
`;
}

const out = `/* Agendita Dulce — los 10 temas. GENERADO por scripts/make-themes-css.js desde
   src/shared/themes.js: no editar a mano. Colores fijos (sin color-mix). */\n\n${Themes.LIST.map(block).join('\n')}\n/* Muestras de la hoja de temas */\n${Themes.LIST.map(swatch).join('')}`;
fs.writeFileSync(path.join(__dirname, '..', 'src', 'renderer', 'themes.css'), out);
console.log('themes.css OK');
