'use strict';
/* Copia las fuentes woff2 necesarias desde node_modules a src/renderer/fonts (funciona empaquetado y offline). */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'src', 'renderer', 'fonts');
fs.mkdirSync(out, { recursive: true });

const wanted = [
  ['fredoka', [600, 700]],
  ['nunito', [400, 600, 700]],
];

let css = '/* Generado por scripts/copy-fonts.js — fuentes de @fontsource (SIL OFL 1.1) */\n';
for (const [fam, weights] of wanted) {
  for (const w of weights) {
    const file = `${fam}-latin-${w}-normal.woff2`;
    fs.copyFileSync(path.join(root, 'node_modules', '@fontsource', fam, 'files', file), path.join(out, file));
    const name = fam[0].toUpperCase() + fam.slice(1);
    css += `@font-face{font-family:'${name}';font-style:normal;font-weight:${w};font-display:block;src:url('./${file}') format('woff2');}\n`;
  }
}
fs.writeFileSync(path.join(out, 'fonts.css'), css);
console.log('Fuentes copiadas en', out);
