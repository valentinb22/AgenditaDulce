/* Sonidos de Agendita Dulce: pequeños tonos de "cajita musical", kalimba y copita de
   cristal, sintetizados con Web Audio (no hay archivos de audio). Todo en escala
   mayor pentatónica, ataque suave y volumen bajo, para que siempre suenen dulces.

   Cada categoría tiene su voz:
   - cajita musical (bell):  logros — completar, guardar, recordatorio, celebración
   - kalimba (pluck):        clics y botones
   - cristal (glass):        hover, foco, selección, destellos
   - burbuja (bubble):       tildar / destildar, pasos
   Un compresor/limitador al final evita que los sonidos superpuestos saturen. */
(function () {
  'use strict';

  let ctx = null;
  let bus = null;
  let enabled = true;
  let P = 1; // variación de tono de la reproducción actual (±2.5 %)
  // El contexto de audio se suspende cuando no suena nada: un AudioContext activo
  // mantiene vivo el hilo de audio y gasta CPU aunque esté en silencio.
  const SUSPEND_AFTER = 3500; // ms (los sonidos comunes duran ≤2.4 s)
  // Melodías largas de las sorpresas: el contexto espera a que terminen antes de suspenderse.
  const LONG = { heartMelody: 6800, birthday: 4200, mami: 2800, twinkle: 2600 };
  let suspendTimer = null;
  let busyUntil = 0;
  function idleSoon(ms = SUSPEND_AFTER) {
    busyUntil = Math.max(busyUntil, performance.now() + ms);
    clearTimeout(suspendTimer);
    suspendTimer = setTimeout(() => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }, busyUntil - performance.now());
  }

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // bus → compresor (limitador suave) → volumen general → salida
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 14;
      comp.ratio.value = 10;
      comp.attack.value = 0.003;
      comp.release.value = 0.2;
      const master = ctx.createGain();
      master.gain.value = 0.24; // volumen general bajito
      bus = ctx.createGain();
      bus.gain.value = 1;
      bus.connect(comp);
      comp.connect(master);
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function env(t, vol, attack, dur) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(bus);
    return g;
  }
  // Al terminar, cada voz se desconecta (oscilador + su envolvente): nada queda colgado del bus.
  function done(o, g) { o.onended = () => { o.disconnect(); g.disconnect(); }; }
  function osc(type, freq, t, dur, dest, to) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6);
    o.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
    done(o, dest);
  }

  // Cajita musical: seno + armónico suave, caída larga.
  function bell(freq, at, { dur = 0.55, vol = 0.6, shimmer = true } = {}) {
    const t = ctx.currentTime + at;
    const f = freq * P;
    osc('sine', f, t, dur, env(t, vol, 0.012, dur));
    if (shimmer) osc('sine', f * 3, t, dur * 0.5, env(t, vol * 0.18, 0.01, dur * 0.5));
  }

  // Kalimba: fundamental redonda + parcial inarmónico muy corto (el "tac" de la lengüeta).
  function pluck(freq, at = 0, { dur = 0.22, vol = 0.4 } = {}) {
    const t = ctx.currentTime + at;
    const f = freq * P;
    osc('sine', f, t, dur, env(t, vol, 0.004, dur));
    osc('triangle', f * 2, t, dur * 0.4, env(t, vol * 0.12, 0.003, dur * 0.4));
    osc('sine', f * 5.4, t, 0.05, env(t, vol * 0.08, 0.002, 0.05));
  }

  // Copita de cristal: seno agudo + parcial 2.76x, muy corto.
  function glass(freq, at = 0, { dur = 0.12, vol = 0.1 } = {}) {
    const t = ctx.currentTime + at;
    const f = freq * P;
    osc('sine', f, t, dur, env(t, vol, 0.006, dur));
    osc('sine', f * 2.76, t, dur * 0.5, env(t, vol * 0.25, 0.004, dur * 0.5));
  }

  // Burbuja: un tono que se desliza.
  function bubble(from, to, at = 0, vol = 0.5, dur = 0.16) {
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(from * P, t);
    o.frequency.exponentialRampToValueAtTime(to * P, t + dur * 0.56);
    const g = env(t, vol, 0.01, dur);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.04);
    done(o, g);
  }

  // Notas (Hz). Pentatónica de Do mayor: C D E G A.
  const N = {
    C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.0, B5: 987.77,
    F6: 1396.91, // F y B solo en la fanfarria de cumpleaños (Do mayor completo)
    C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, A6: 1760.0,
    C7: 2093.0, D7: 2349.32, E7: 2637.02, G7: 3135.96,
  };
  const SCALE = [N.C6, N.D6, N.E6, N.G6, N.A6, N.C7, N.D7, N.E7];
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const SOUNDS = {
    // ---- tildar / pasos (burbuja) ----
    check: () => bubble(900, 1500, 0, 0.45),
    uncheck: () => bubble(1100, 700, 0, 0.3),
    stepAdd: () => { bubble(700, 1250, 0, 0.32); glass(N.E7, 0.07, { vol: 0.07 }); },
    stepDel: () => bubble(950, 520, 0, 0.26, 0.2),

    // ---- logros (cajita musical) ----
    done: () => {
      [N.C6, N.E6, N.G6, N.C7].forEach((f, i) => bell(f, i * 0.07, { dur: 0.7, vol: 0.5 }));
      bell(N.E6 * 2, 0.32, { dur: 0.5, vol: 0.18, shimmer: false });
    },
    save: () => { bell(N.G5, 0, { dur: 0.5, vol: 0.5 }); bell(N.C6, 0.11, { dur: 0.75, vol: 0.55 }); },
    delete: () => { bell(N.E5, 0, { dur: 0.35, vol: 0.4, shimmer: false }); bell(N.C5, 0.1, { dur: 0.5, vol: 0.35, shimmer: false }); },
    reminder: () => {
      const mel = [N.C6, N.E6, N.G6, N.E6, N.A6, N.G6];
      mel.forEach((f, i) => bell(f, i * 0.16, { dur: 0.9, vol: 0.55 }));
      bell(N.C7, mel.length * 0.16 + 0.05, { dur: 1.2, vol: 0.45 });
    },
    // Día completo: sigue al arpegio de "done" con una cascada y un acorde final.
    celebrate: () => {
      const d = 0.38;
      [N.G6, N.E6, N.C7, N.G6, N.E7, N.C7].forEach((f, i) => glass(f, d + i * 0.06, { dur: 0.3, vol: 0.09 }));
      [N.C6, N.E6, N.G6].forEach((f) => bell(f, d + 0.42, { dur: 1.3, vol: 0.32 }));
      bell(N.C7, d + 0.5, { dur: 1.4, vol: 0.3 });
    },
    on: () => { bell(N.C6, 0, { dur: 0.35, vol: 0.4 }); bell(N.G6, 0.08, { dur: 0.5, vol: 0.4 }); },
    // Modo noche/claro: destello mágico.
    theme: () => {
      [N.E6, N.A6, N.C7].forEach((f, i) => bell(f, i * 0.05, { dur: 0.45, vol: 0.28 }));
      glass(N.E7, 0.17, { vol: 0.08, dur: 0.3 });
    },
    toast: () => { bell(N.C7, 0, { dur: 0.3, vol: 0.12, shimmer: false }); glass(N.E7, 0.06, { vol: 0.05, dur: 0.2 }); },
    // Ventana mostrada desde la bandeja: "holi" de kalimba.
    wake: () => { pluck(N.G5, 0, { vol: 0.3 }); pluck(N.C6, 0.07, { vol: 0.3 }); pluck(N.E6, 0.14, { vol: 0.3, dur: 0.4 }); },

    // ---- botones (kalimba) ----
    tap: () => pluck(pick([N.E6, N.G6]), 0, { vol: 0.3 }),
    open: () => { pluck(N.A6, 0, { vol: 0.22 }); glass(N.E7, 0.05, { vol: 0.05 }); },
    page: () => { bubble(1300, 980, 0, 0.18, 0.14); bubble(1500, 1150, 0.06, 0.08, 0.12); },
    set: () => pluck(N.A5, 0, { vol: 0.26 }),
    toggleOn: () => { pluck(N.G5, 0, { vol: 0.3 }); pluck(N.D6, 0.07, { vol: 0.3 }); },
    toggleOff: () => { pluck(N.D6, 0, { vol: 0.24 }); pluck(N.G5, 0.07, { vol: 0.22 }); },
    ask: () => { pluck(N.D5, 0, { vol: 0.3, dur: 0.3 }); pluck(N.A5, 0.1, { vol: 0.2, dur: 0.35 }); },
    back: () => bubble(800, 1100, 0, 0.22, 0.14),
    // Error de validación: "uh-oh" de dos notas que bajan, suave.
    error: () => {
      bell(N.A5, 0, { dur: 0.22, vol: 0.3, shimmer: false });
      bubble(N.E5, N.D5, 0.17, 0.3, 0.36);
    },

    // ---- selección (cristal, la nota depende de la opción) ----
    select: (o) => {
      const i = Number.isFinite(o && o.i) ? Math.abs(o.i) % SCALE.length : 2;
      glass(SCALE[i], 0, { vol: 0.16, dur: 0.22 });
      pluck(SCALE[i] / 2, 0, { vol: 0.12, dur: 0.18 });
    },

    // ---- panel lateral: barrido con destellos ----
    drawerOpen: () => {
      bubble(520, 1250, 0, 0.12, 0.22);
      [N.E6, N.G6, N.C7].forEach((f, i) => glass(f, 0.05 + i * 0.045, { vol: 0.07, dur: 0.16 }));
    },
    drawerClose: () => {
      bubble(1200, 560, 0, 0.1, 0.2);
      [N.C7, N.G6, N.E6].forEach((f, i) => glass(f, 0.03 + i * 0.04, { vol: 0.05, dur: 0.14 }));
    },

    // ---- sorpresas (eggs.js) ----
    // Logo, clics 1 a 6: un "tin" que sube un escalón por clic (algo se está armando).
    logoTink: (o) => {
      const i = Number.isFinite(o && o.i) ? Math.max(0, Math.min(7, o.i)) : 0;
      glass(SCALE[i], 0, { vol: 0.14, dur: 0.2 });
      bell(SCALE[i], 0.01, { dur: 0.3, vol: 0.12, shimmer: false });
    },
    // Corazón de florcitas: cajita musical lenta (~5 s), pentatónica, con bajos suaves.
    heartMelody: () => {
      const b = 0.3;
      const mel = [
        [N.E6, 0, 1], [N.G6, 1, 1], [N.A6, 2, 1], [N.G6, 3, 1],
        [N.E6, 4, 1], [N.D6, 5, 1], [N.C6, 6, 2],
        [N.E6, 8, 1], [N.G6, 9, 1], [N.C7, 10, 1.5], [N.A6, 11.5, 0.5],
        [N.G6, 12, 1], [N.E6, 13, 1], [N.G6, 14, 3],
      ];
      mel.forEach(([f, at, len]) => bell(f, at * b, { dur: Math.max(0.6, len * b * 1.6), vol: 0.42 }));
      [[N.C5, 0], [N.A5, 4], [N.C5, 8], [N.G5, 12]].forEach(([f, at]) => bell(f, at * b, { dur: 1.6, vol: 0.2, shimmer: false }));
      [N.C7, N.E7, N.G7].forEach((f, i) => glass(f, 14 * b + 0.3 + i * 0.08, { vol: 0.06, dur: 0.4 }));
    },
    // "Mami": dos notas que dicen mi-xi, y una cascadita de cristal.
    mami: () => {
      [N.C6, N.E6, N.G6].forEach((f, i) => pluck(f, i * 0.06, { vol: 0.24 }));
      bell(N.A6, 0.24, { dur: 0.55, vol: 0.45 });
      bell(N.E7, 0.46, { dur: 0.9, vol: 0.4 });
      [N.G7, N.E7, N.C7, N.D7, N.G7].forEach((f, i) => glass(f, 0.7 + i * 0.07, { vol: 0.06, dur: 0.25 }));
      bell(N.C7, 1.1, { dur: 1, vol: 0.22 });
    },
    // Bostezo: inspira (sube) y suelta largo (baja), redondito.
    yawn: () => {
      bubble(620, 980, 0, 0.18, 0.3);
      bubble(1000, 430, 0.26, 0.26, 0.85);
      glass(N.E6, 1.05, { vol: 0.05, dur: 0.18 });
    },
    // 11:11 — destello de deseo.
    twinkle: () => {
      [N.G6, N.C7, N.E7, N.G7].forEach((f, i) => glass(f, i * 0.07, { vol: 0.08, dur: 0.35 }));
      bell(N.E7, 0.32, { dur: 1.3, vol: 0.22 });
      glass(N.D7, 0.7, { vol: 0.05, dur: 0.4 });
    },
    // Cumpleaños: fanfarria propia de cajita musical (Do mayor, ~3 s). No es la canción conocida.
    birthday: () => {
      const b = 0.19;
      const mel = [
        [N.G5, 0], [N.G5, 0.75], [N.C6, 1], [N.E6, 2], [N.D6, 2.75], [N.C6, 3],
        [N.G6, 4], [N.E6, 5], [N.F6, 6], [N.E6, 6.5], [N.D6, 7], [N.B5, 7.5], [N.C6, 8],
      ];
      mel.forEach(([f, at], i) => bell(f, at * b, { dur: i === mel.length - 1 ? 1.6 : 0.55, vol: 0.42 }));
      [N.C6, N.E6, N.G6, N.C7].forEach((f) => bell(f, 8 * b + 0.02, { dur: 1.8, vol: 0.18, shimmer: false }));
      [N.C7, N.E7, N.G7, N.C7 * 2].forEach((f, i) => glass(f, 8 * b + 0.25 + i * 0.07, { vol: 0.06, dur: 0.4 }));
    },

    // ---- casi imperceptibles ----
    // Graves para la copita (≤2.35 kHz): a lo largo de un día, un "tink" agudo cansa.
    hover: () => glass(pick([N.G6, N.A6, N.C7, N.D7]), 0, { vol: 0.03, dur: 0.07 }),
    type: () => glass(pick([N.E6, N.G6, N.A6, N.C7]), 0, { vol: 0.025, dur: 0.045 }),
    typeDel: () => glass(pick([N.D6, N.E6]), 0, { vol: 0.025, dur: 0.045 }),
  };

  // Separación mínima entre repeticiones del mismo sonido (ms).
  const MIN_GAP = { hover: 120, type: 60, typeDel: 60, set: 60, tap: 40, select: 40, page: 60 };
  // Sonidos "ambiente": no cuentan como acción principal.
  const QUIET = new Set(['hover', 'type', 'typeDel']);
  const last = Object.create(null);
  let lastMain = -1e9;
  const history = []; // últimos sonidos pedidos (para la prueba automática)

  window.Sounds = {
    names: Object.keys(SOUNDS),
    /** play(name, { i, force, strict }) — force ignora mute y espaciado; strict propaga errores. */
    play(name, opts = {}) {
      if (!SOUNDS[name]) {
        if (opts.strict) throw new Error(`sonido desconocido: ${name}`);
        return false;
      }
      if (!enabled && !opts.force) return false;
      const now = performance.now();
      if (!opts.force) {
        if (MIN_GAP[name] && now - (last[name] || -1e9) < MIN_GAP[name]) return false;
        // El "chin" del aviso sobra si acaba de sonar otra acción.
        if (name === 'toast' && now - lastMain < 300) return false;
      }
      last[name] = now;
      if (!QUIET.has(name) && name !== 'toast') lastMain = now;
      history.push(name);
      if (history.length > 40) history.shift();
      try {
        if (!audio()) return false;
        P = opts.exact ? 1 : 1 + (Math.random() * 2 - 1) * 0.025;
        SOUNDS[name](opts);
        idleSoon(LONG[name] || SUSPEND_AFTER);
        return true;
      } catch (err) {
        if (opts.strict) throw err;
        return false; // sin audio disponible: seguimos en silencio
      } finally { P = 1; }
    },
    setEnabled(v) { enabled = !!v; },
    get history() { return history.slice(); },
    get enabled() { return enabled; },
  };
})();
