'use strict';
/* Genera los íconos (PNG + ICO multi-tamaño) sin dependencias: rasteriza un corazón con alas de
   mariposa por supermuestreo y escribe PNG con zlib. Uso: node scripts/make-icons.js */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const root = path.join(__dirname, '..');

// ---------- PNG ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- Dibujo ----------
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const OUTLINE = hex('#BE185D');
const FILL_TOP = hex('#F9A8D4');
const FILL_BOT = hex('#EC4899');
const WING = hex('#C4B5FD');
const WING_LINE = hex('#7C3AED');
const WHITE = [255, 255, 255];

// Corazón implícito: (x² + y² − 1)³ − x² y³ ≤ 0
const heart = (x, y) => {
  const a = x * x + y * y - 1;
  return a * a * a - x * x * y * y * y <= 0;
};
const ellipse = (x, y, cx, cy, rx, ry, rot) => {
  const c = Math.cos(rot), s = Math.sin(rot);
  const dx = x - cx, dy = y - cy;
  const u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry;
  return u * u + v * v <= 1;
};

/** Devuelve [r,g,b,a] (0..1 alpha) para un punto del lienzo normalizado (-1.5..1.5). */
function sample(x, y, withWings) {
  // Coordenadas del corazón (y hacia arriba).
  const hs = withWings ? 1.0 : 1.18;
  const hx = x / hs, hy = (-y + 0.12) / hs;
  if (heart(hx, hy)) {
    const inner = heart(hx / 0.84, (hy + 0.03) / 0.84);
    if (!inner) return [...OUTLINE, 1];
    // brillo
    if (ellipse(hx, hy, -0.5, 0.55, 0.2, 0.11, -0.6)) return [...WHITE, 0.9];
    const t = Math.min(1, Math.max(0, (0.9 - hy) / 1.9));
    return [0, 1, 2].map((i) => FILL_TOP[i] + (FILL_BOT[i] - FILL_TOP[i]) * t).concat(1);
  }
  if (withWings) {
    // Alitas de mariposa detrás del corazón.
    for (const sgn of [-1, 1]) {
      const up = ellipse(x, y, sgn * 1.0, -0.42, 0.62, 0.36, sgn * -0.75);
      const upIn = ellipse(x, y, sgn * 1.0, -0.42, 0.53, 0.27, sgn * -0.75);
      if (up) return upIn ? [...WING, 1] : [...WING_LINE, 1];
      const lo = ellipse(x, y, sgn * 0.92, 0.5, 0.42, 0.26, sgn * 0.6);
      const loIn = ellipse(x, y, sgn * 0.92, 0.5, 0.33, 0.17, sgn * 0.6);
      if (lo) return loIn ? [...FILL_TOP, 1] : [...WING_LINE, 1];
    }
  }
  return null;
}

function render(size, withWings) {
  const SS = size <= 32 ? 6 : 4;
  const buf = Buffer.alloc(size * size * 4);
  const span = withWings ? 3.1 : 2.7;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = ((px + (sx + 0.5) / SS) / size - 0.5) * span;
          const y = ((py + (sy + 0.5) / SS) / size - 0.5) * span;
          const c = sample(x, y, withWings);
          if (c) { r += c[0] * c[3]; g += c[1] * c[3]; b += c[2] * c[3]; a += c[3]; }
        }
      }
      const n = SS * SS;
      const i = (py * size + px) * 4;
      if (a > 0) {
        buf[i] = Math.round(r / a); buf[i + 1] = Math.round(g / a); buf[i + 2] = Math.round(b / a);
        buf[i + 3] = Math.round((a / n) * 255);
      }
    }
  }
  return encodePNG(size, buf);
}

function encodeICO(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4);
  const dir = Buffer.alloc(16 * pngs.length);
  let offset = 6 + dir.length;
  pngs.forEach(({ size, data }, i) => {
    const o = i * 16;
    dir[o] = size >= 256 ? 0 : size; dir[o + 1] = size >= 256 ? 0 : size;
    dir[o + 2] = 0; dir[o + 3] = 0;
    dir.writeUInt16LE(1, o + 4); dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(data.length, o + 8); dir.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  return Buffer.concat([header, dir, ...pngs.map((p) => p.data)]);
}

module.exports = { encodePNG, sample, render };

if (require.main === module) {
  fs.mkdirSync(path.join(root, 'build'), { recursive: true });
  fs.mkdirSync(path.join(root, 'assets'), { recursive: true });

  // Bandeja: corazón solo (más legible a 16 px). App: corazón con alitas.
  fs.writeFileSync(path.join(root, 'assets', 'tray.png'), render(16, false));
  fs.writeFileSync(path.join(root, 'assets', 'tray@2x.png'), render(32, false));
  fs.writeFileSync(path.join(root, 'assets', 'icon.png'), render(256, true));
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const ico = encodeICO(sizes.map((s) => ({ size: s, data: render(s, s >= 32) })));
  fs.writeFileSync(path.join(root, 'build', 'icon.ico'), ico);
  fs.writeFileSync(path.join(root, 'build', 'icon.png'), render(512, true));
  console.log('Íconos generados: assets/tray.png, assets/tray@2x.png, assets/icon.png, build/icon.ico, build/icon.png');
}
