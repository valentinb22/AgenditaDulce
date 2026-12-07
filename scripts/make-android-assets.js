'use strict';
/* Recursos de Android de Agendita Dulce (tajada de sandía), sin dependencias:
   - ícono del lanzador: clásico (cuadrado redondeado y redondo) y adaptativo (frente + fondo
     pastel + monocromo para los íconos temáticos de Android 13+),
   - ícono chiquito de las notificaciones (silueta blanca del corazón),
   - pantalla de inicio (tajada de sandía sobre rosa pastel),
   - sonido del canal "Recordatorios": la melodía de cajita musical de la app (sounds.js
     → reminder), sintetizada a WAV.
   Uso: npm run icons:android */
const fs = require('fs');
const path = require('path');
const { encodePNG, sample } = require('./make-icons');

const res = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BLUSH = hex('#FFF1F3');
const PINK = hex('#FAD3DB');
const LAV = hex('#CDEFD4'); // toque verde cáscara abajo

/** Rasteriza con supermuestreo. fn(x, y) en [-1, 1] -> [r, g, b, a(0..1)] o null. */
function raster(size, fn) {
  const SS = size <= 64 ? 5 : size <= 256 ? 3 : 2;
  const buf = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0; let g = 0; let b = 0; let a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = ((px + (sx + 0.5) / SS) / size) * 2 - 1;
          const y = ((py + (sy + 0.5) / SS) / size) * 2 - 1;
          const c = fn(x, y);
          if (c) { r += c[0] * c[3]; g += c[1] * c[3]; b += c[2] * c[3]; a += c[3]; }
        }
      }
      const i = (py * size + px) * 4;
      if (a > 0) {
        buf[i] = Math.round(r / a); buf[i + 1] = Math.round(g / a); buf[i + 2] = Math.round(b / a);
        buf[i + 3] = Math.round((a / (SS * SS)) * 255);
      }
    }
  }
  return encodePNG(size, buf);
}

const OUT = hex('#2F6B3A');
const RIND = hex('#5DAE63');
const WHITE = hex('#EAF8DC');
const FLESH = hex('#F4677F');
const SEED = hex('#3B2A2A');
const SEEDS = [[-0.42, 0.05], [0, 0.32], [0.42, 0.05], [-0.2, -0.12], [0.2, -0.12]];
/** Tajada de sandía en [-1, 1]: medialuna con la parte plana arriba (centro de la curva en y = -0.38). */
function melon(x, y, solid) {
  const cy = -0.38;
  if (y < cy - 0.06) return null;
  const d = Math.hypot(x, y - cy);
  if (d > 1) return null;
  const c = (v) => (solid ? [255, 255, 255, 1] : v.concat(1));
  if (solid) return c();
  if (d > 0.93 || y < cy) return c(OUT);
  if (d > 0.8) return c(RIND);
  if (d > 0.72) return c(WHITE);
  for (const [sx, sy] of SEEDS) if (((x - sx) / 0.05) ** 2 + ((y - sy) / 0.085) ** 2 <= 1) return c(SEED);
  return c(FLESH);
}
/** La sandía ocupando `scale` del lienzo (centrada a lo alto). */
const art = (x, y, scale, solid = false) => melon(x / scale, y / scale + 0.09, solid);
/** Corazón (ícono de las notificaciones), el mismo dibujo de siempre. */
const heartArt = (x, y, scale) => sample((x * 2.7) / scale / 2, (y * 2.7) / scale / 2, false);
/** Fondo pastel: rosa clarito al centro, más rosa abajo con un toque lavanda. */
const bg = (x, y) => {
  const d = Math.min(1, Math.hypot(x * 0.9, (y + 0.35) * 0.9) / 1.35);
  const c = BLUSH.map((v, i) => v + (PINK[i] - v) * d);
  const t = Math.max(0, (y - 0.2) / 0.8) * 0.35;
  return c.map((v, i) => v + (LAV[i] - v) * t).concat(1);
};
const over = (top, under) => {
  if (!top) return under;
  const a = top[3];
  return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1);
};
const roundRect = (x, y, r = 0.36) => {
  const qx = Math.max(Math.abs(x) - (1 - r), 0);
  const qy = Math.max(Math.abs(y) - (1 - r), 0);
  return Math.hypot(qx, qy) <= r;
};

function write(dir, name, data) {
  fs.mkdirSync(path.join(res, dir), { recursive: true });
  fs.writeFileSync(path.join(res, dir, name), data);
}

function icons() {
  for (const [d, k] of Object.entries(DENS)) {
    const s48 = Math.round(48 * k);
    const s108 = Math.round(108 * k);
    // Clásico (Android < 8): cuadrado redondeado y redondo, con margen como pide Material.
    write(`mipmap-${d}`, 'ic_launcher.png', raster(s48, (x, y) => {
      const u = x / 0.92; const v = y / 0.92;
      return roundRect(u, v) ? over(art(u, v, 0.78), bg(u, v)) : null;
    }));
    write(`mipmap-${d}`, 'ic_launcher_round.png', raster(s48, (x, y) => {
      const u = x / 0.92; const v = y / 0.92;
      return Math.hypot(u, v) <= 1 ? over(art(u, v, 0.74), bg(u, v)) : null;
    }));
    // Adaptativo (Android 8+): 108 dp, lo visible seguro son los 66 dp del centro.
    write(`mipmap-${d}`, 'ic_launcher_foreground.png', raster(s108, (x, y) => art(x, y, 0.56)));
    write(`mipmap-${d}`, 'ic_launcher_background.png', raster(s108, (x, y) => bg(x, y)));
    write(`mipmap-${d}`, 'ic_launcher_monochrome.png', raster(s108, (x, y) => art(x, y, 0.5, true)));
    // Notificaciones: silueta blanca del corazón (24 dp, Android la tiñe).
    write(`drawable-${d}`, 'ic_stat_heart.png', raster(Math.round(24 * k), (x, y) => (heartArt(x, y, 0.84) ? [255, 255, 255, 1] : null)));
  }
  // Pantalla de inicio: sandía en el círculo central de 288 dp (Android 12+) y en la de antes.
  for (const [d, k] of Object.entries({ mdpi: 1, xhdpi: 2, xxxhdpi: 4 })) {
    write(`drawable-${d}`, 'splash_icon.png', raster(Math.round(288 * k), (x, y) => art(x, y, 0.46)));
  }
  console.log('Íconos de Android generados (lanzador, adaptativo, monocromo, notificación, inicio).');
}

// ---------- Sonido: la melodía "reminder" de sounds.js (cajita musical) en WAV ----------
function reminderWav() {
  const RATE = 44100;
  const N = { C6: 1046.5, E6: 1318.51, G6: 1567.98, A6: 1760.0, C7: 2093.0 };
  const notes = [];
  const bell = (f, at, dur, vol) => { notes.push({ f, at, dur, vol }); notes.push({ f: f * 3, at, dur: dur * 0.5, vol: vol * 0.18 }); };
  [N.C6, N.E6, N.G6, N.E6, N.A6, N.G6].forEach((f, i) => bell(f, i * 0.16, 0.9, 0.55));
  bell(N.C7, 6 * 0.16 + 0.05, 1.2, 0.45);
  const total = Math.ceil((6 * 0.16 + 0.05 + 1.3) * RATE);
  const mix = new Float32Array(total);
  for (const nt of notes) {
    const start = Math.floor(nt.at * RATE);
    const len = Math.floor((nt.dur + 0.05) * RATE);
    for (let i = 0; i < len && start + i < total; i++) {
      const t = i / RATE;
      // Envolvente exponencial como en sounds.js: ataque de 12 ms y caída hasta "dur".
      const env = t < 0.012 ? (t / 0.012) * nt.vol : nt.vol * Math.pow(0.0001 / nt.vol, (t - 0.012) / (nt.dur - 0.012));
      mix[start + i] += Math.sin(2 * Math.PI * nt.f * t) * Math.max(0, env);
    }
  }
  // Limitador suave (como el compresor de la app) y volumen general.
  let peak = 0;
  for (const v of mix) peak = Math.max(peak, Math.abs(v));
  const gain = 0.85 / peak;
  const pcm = Buffer.alloc(total * 2);
  for (let i = 0; i < total; i++) {
    const fade = i > total - 2205 ? (total - i) / 2205 : 1;
    pcm.writeInt16LE(Math.round(Math.tanh(mix[i] * gain * 1.1) * 0.92 * fade * 32767), i * 2);
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  write('raw', 'recordatorio.wav', Buffer.concat([h, pcm]));
  console.log(`Sonido de recordatorio: res/raw/recordatorio.wav (${(total / RATE).toFixed(1)} s)`);
}

if (require.main === module) {
  icons();
  reminderWav();
}
module.exports = { raster, icons, reminderWav };
