/* Animaciones lindas de Agendita Dulce: florcitas que cruzan la ventana, chispitas al
   hacer clic, festejos al completar, entradas de tarjetas y barras que brillan.
   Todo con transform/opacity, en capas con pointer-events: none, y apagado con
   "reducir movimiento". Las animaciones de ambiente se pausan con la ventana oculta. */
(function () {
  'use strict';
  const { flyer, melonSlice, flower, HEART_D } = window.Icons;
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TEST = /[?&]test=1\b/.test(location.search);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const SPARK_D = 'M12 2c.9 5.6 4.4 9.1 10 10-5.6.9-9.1 4.4-10 10-.9-5.6-4.4-9.1-10-10 5.6-.9 9.1-4.4 10-10z';
  const BF_COLORS = ['f-pink', 'f-lavender', 'f-mint'];

  // ---------- Capas ----------
  function layer(id, cls) {
    const el = document.createElement('div');
    el.id = id;
    el.className = `fx-layer ${cls}`;
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    return el;
  }
  const sky = layer('fx-sky', 'fx-sky');     // florcitas que cruzan (debajo del panel)
  const party = layer('fx-party', 'fx-party'); // festejo del día (sobre el panel)
  const top = layer('fx-top', 'fx-top');     // chispitas de clic y de tildar

  const svg = (d, cls) => `<svg class="${cls}" viewBox="0 0 24 24"><path d="${d}" fill="currentColor"/></svg>`;
  const kill = (el, ms) => setTimeout(() => el.remove(), ms);

  // ---------- Chispitas al hacer clic ----------
  function sparkles(x, y, n = 4) {
    if (reduced()) return;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = `spark ${pick(['s-pink', 's-lav', 's-butter'])}`;
      s.innerHTML = i % 2 ? svg(HEART_D, 'spark-ico') : svg(SPARK_D, 'spark-ico');
      const ang = (Math.PI * 2 * i) / n + rnd(-0.5, 0.5);
      const dist = rnd(14, 24);
      s.style.left = `${x}px`;
      s.style.top = `${y}px`;
      s.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      s.style.setProperty('--dy', `${Math.sin(ang) * dist - 6}px`);
      s.style.setProperty('--r', `${rnd(-60, 60)}deg`);
      top.appendChild(s);
      kill(s, 480);
    }
  }
  document.addEventListener('click', (e) => {
    if (!e.detail || (!e.clientX && !e.clientY)) return; // teclado: sin chispitas
    sparkles(e.clientX, e.clientY, 3 + Math.round(Math.random() * 2));
  }, true);

  // ---------- Corazones (tildar) ----------
  function hearts(el, n = 7) {
    if (!el || reduced()) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'burst';
      s.innerHTML = svg(HEART_D, '');
      const ang = (Math.PI * 2 * i) / n - Math.PI / 2 + rnd(-0.2, 0.2);
      const dist = rnd(22, 34);
      s.style.left = `${cx}px`;
      s.style.top = `${cy}px`;
      s.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      s.style.setProperty('--dy', `${Math.sin(ang) * dist}px`);
      top.appendChild(s);
      kill(s, 800);
    }
  }

  // Tarea hecha: corazones + una mini sandía que salta de la tarjeta.
  function cardDone(el) {
    if (!el || reduced()) return;
    hearts(el, 8);
    const r = el.getBoundingClientRect();
    const m = document.createElement('span');
    m.className = `mini-fly ${pick(BF_COLORS)}`;
    m.innerHTML = melonSlice('fly');
    m.style.left = `${r.left + r.width / 2}px`;
    m.style.top = `${r.top + r.height / 2}px`;
    m.style.setProperty('--sx', `${rnd(-26, 26)}px`);
    top.appendChild(m);
    kill(m, 1000);
    for (let i = 0; i < 3; i++) {
      const h = document.createElement('span');
      h.className = 'float-heart';
      h.innerHTML = svg(HEART_D, '');
      h.style.left = `${r.left + r.width / 2 + rnd(-18, 18)}px`;
      h.style.top = `${r.top + r.height / 2}px`;
      h.style.animationDelay = `${i * 90}ms`;
      top.appendChild(h);
      kill(h, 1100);
    }
  }

  // ---------- Festejo: todas las tareas de hoy hechas ----------
  function dayParty() {
    if (reduced()) return;
    const board = document.getElementById('board');
    const r = board ? board.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    const items = [];
    for (let i = 0; i < 6; i++) items.push('bf');
    for (let i = 0; i < 10; i++) items.push('heart');
    items.forEach((kind, i) => {
      const el = document.createElement('span');
      const x = r.left + rnd(0.06, 0.94) * r.width;
      const y0 = r.top + r.height + 10;
      const rise = r.height * rnd(0.55, 0.95);
      if (kind === 'bf') {
        el.className = `party-fly ${BF_COLORS[i % 3]}`;
        el.innerHTML = i % 2 ? melonSlice('fly') : flower('fly');
      } else {
        el.className = `party-heart ${pick(['s-pink', 's-lav', 's-pink'])}`;
        el.innerHTML = svg(HEART_D, '');
      }
      el.style.left = `${x}px`;
      el.style.top = `${y0}px`;
      party.appendChild(el);
      const dur = rnd(1700, 2500);
      const sway = rnd(-40, 40);
      el.animate([
        { transform: 'translate(-50%, 0) scale(.6)', opacity: 0 },
        { transform: `translate(calc(-50% + ${sway * 0.5}px), ${-rise * 0.3}px) scale(1)`, opacity: 1, offset: 0.25 },
        { transform: `translate(calc(-50% - ${sway * 0.4}px), ${-rise * 0.7}px) scale(1)`, opacity: 0.9, offset: 0.7 },
        { transform: `translate(calc(-50% + ${sway}px), ${-rise}px) scale(.9)`, opacity: 0 },
      ], { duration: dur, delay: rnd(0, 600), easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'both' });
      kill(el, dur + 700);
    });
  }

  // ---------- Florcitas que cruzan la ventana ----------
  let spawnTimer = null;
  const MAX_FLYERS = 2;
  const flyers = () => sky.querySelectorAll('.flyer:not(.parked)').length;

  let palette = BF_COLORS; // los días especiales (eggs.js) cambian los colores
  function makeFlyer(color) {
    const el = document.createElement('div');
    el.className = `flyer ${color || pick(palette)}`;
    el.innerHTML = `<div class="flyer-wave"><div class="flyer-tilt">${flyer('fly')}</div></div>`;
    sky.appendChild(el);
    return el;
  }

  /** opts: { at: selector } la deja quieta encima de ese elemento (prueba);
            { x, y, freeze } la deja quieta en un punto (capturas). */
  function spawnDrifter(opts = {}) {
    if (opts.at || opts.freeze) {
      const el = makeFlyer(opts.color);
      el.classList.add('parked');
      let x = opts.x || innerWidth / 2;
      let y = opts.y || innerHeight / 2;
      if (opts.at) {
        const t = document.querySelector(opts.at);
        if (t) { const r = t.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
      }
      el.style.transform = `translate(${x - 14}px, ${y - 14}px)`;
      if (!opts.keep) kill(el, opts.ms || 6000);
      return el;
    }
    if (reduced() || document.hidden || idle || flyers() >= MAX_FLYERS) return null;
    const el = makeFlyer(opts.color);
    const board = document.getElementById('board');
    const br = board ? board.getBoundingClientRect() : { top: 80, bottom: innerHeight };
    const ltr = Math.random() < 0.5;
    const y0 = rnd(br.top + 20, Math.max(br.top + 40, br.bottom - 90));
    const y1 = Math.min(Math.max(y0 + rnd(-110, 110), br.top + 10), br.bottom - 60);
    const x0 = ltr ? -50 : innerWidth + 50;
    const x1 = ltr ? innerWidth + 50 : -50;
    el.classList.add(ltr ? 'ltr' : 'rtl');
    const dur = rnd(10000, 15000);
    const mid = (a, b, f) => a + (b - a) * f;
    el.animate([
      { transform: `translate(${x0}px, ${y0}px)` },
      { transform: `translate(${mid(x0, x1, 0.33)}px, ${mid(y0, y1, 0.33) - rnd(20, 50)}px)` },
      { transform: `translate(${mid(x0, x1, 0.66)}px, ${mid(y0, y1, 0.66) + rnd(10, 40)}px)` },
      { transform: `translate(${x1}px, ${y1}px)` },
    ], { duration: dur, easing: 'ease-in-out', fill: 'both' }).onfinish = () => el.remove();
    return el;
  }

  function schedule(first) {
    clearTimeout(spawnTimer);
    spawnTimer = null;
    if (TEST || document.hidden || idle || reduced()) return;
    spawnTimer = setTimeout(() => {
      spawnDrifter();
      // A veces vienen de a dos.
      if (Math.random() < 0.3) setTimeout(() => spawnDrifter(), rnd(1200, 2600));
      schedule(false);
    }, first ? rnd(8000, 16000) : rnd(20000, 40000));
  }
  function clearSky() {
    sky.querySelectorAll('.flyer:not(.parked)').forEach((f) => f.remove());
    party.replaceChildren();
    top.replaceChildren();
  }

  // ---------- Reposo ----------
  // Con la ventana visible pero sin nadie usándola (20 s sin mouse/teclado, o 4 s sin
  // foco), los loops de ambiente se congelan y no vuelan florcitas nuevas: así la app
  // no gasta CPU dibujando para nadie. Cualquier movimiento los despierta al instante.
  const IDLE_MS = 20000;
  const BLUR_IDLE_MS = 4000;
  let idle = false;
  let idleTimer = null;
  let lastPoke = -1e9;
  let idleClassTimer = null;
  function setIdle(v) {
    if (idle === v) return;
    idle = v;
    clearTimeout(idleClassTimer);
    if (v) {
      clearTimeout(spawnTimer); spawnTimer = null; stopPulses();
      // Si justo está respirando, lo deja terminar (todo vuelve a su pose de reposo) y recién
      // ahí congela: nada queda a mitad de aleteo ni "salta" al volver.
      idleClassTimer = setTimeout(() => { if (idle) document.documentElement.classList.add('fx-idle'); }, burstLeft());
    } else {
      document.documentElement.classList.remove('fx-idle');
      schedule(true);
      schedulePulse(Math.max(1200, burstLeft() + 300));
    }
  }
  function armIdle(ms) {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => setIdle(true), ms);
  }
  function poke() {
    const now = performance.now();
    if (!idle && now - lastPoke < 500) return; // pointermove llega muy seguido
    lastPoke = now;
    setIdle(false);
    armIdle(document.hasFocus() ? IDLE_MS : BLUR_IDLE_MS);
  }
  for (const ev of ['pointermove', 'pointerdown', 'keydown', 'wheel']) {
    document.addEventListener(ev, poke, { capture: true, passive: true });
  }
  window.addEventListener('focus', () => { lastPoke = -1e9; poke(); });
  window.addEventListener('blur', () => armIdle(BLUR_IDLE_MS));

  // Ventana oculta: se pausan los loops CSS y se frena el generador de florcitas.
  let hiddenAt = 0;
  function onVisibility() {
    const hidden = document.hidden;
    document.documentElement.classList.toggle('fx-paused', hidden);
    if (hidden) { hiddenAt = performance.now(); clearTimeout(spawnTimer); spawnTimer = null; clearTimeout(idleTimer); stopPulses(); clearSky(); }
    else {
      // Un respiro que quedó en pausa sigue desde donde estaba: el próximo espera a que termine.
      if (hiddenAt && burstLeft(hiddenAt) > 0) lastPulse += performance.now() - hiddenAt;
      hiddenAt = 0;
      lastPoke = -1e9; poke(); schedule(true); schedulePulse(Math.max(800, burstLeft() + 300));
    }
  }

  // ---------- Respiros del ambiente ----------
  // En vez de loops infinitos (que obligan a dibujar 60 cuadros por segundo para siempre),
  // cada PULSE_MS todo el ambiente se mueve junto ~3.6 s y después queda quieto. Ver fx.css.
  const PULSE_MS = 10000;
  const BURST_MS = 3700; // lo que dura el respiro más largo (con sus demoras), ver fx.css
  let lastPulse = -1e9;
  /** ms que le faltan al respiro en curso (0 si no hay ninguno andando). */
  function burstLeft(at = performance.now()) { return Math.max(0, lastPulse + BURST_MS - at); }
  let pulseTimer = null;
  let heartTurn = 0;
  let risers = 1; // corazones que suben por respiro (Día de la Madre: más)
  let drifterX = 0;
  function pulse() {
    const root = document.documentElement;
    lastPulse = performance.now();
    const skyHearts = document.querySelectorAll('.sky-heart');
    skyHearts.forEach((h) => h.classList.remove('rise'));
    for (let k = 0; k < Math.min(risers, skyHearts.length); k++) skyHearts[(heartTurn + k) % skyHearts.length].classList.add('rise');
    heartTurn += risers;
    // La abejita del cielo vuela a otro lugar (la transición la lleva; aletea mientras vuela).
    const d = document.getElementById('drifter');
    const w = d && d.parentElement ? d.parentElement.clientWidth - 30 : 0;
    if (d) d.classList.remove('flying');
    root.classList.remove('amb-go');
    void root.offsetWidth; // reinicia las animaciones del respiro (un solo reflow cada 10 s)
    root.classList.add('amb-go');
    if (d && w > 8) {
      let x = Math.random() * w;
      if (Math.abs(x - drifterX) < w * 0.3) x = (drifterX + w * 0.5) % w;
      drifterX = x;
      d.style.transform = `translateX(${Math.round(x)}px)`;
      d.classList.add('flying');
    }
  }
  function stopPulses() { clearTimeout(pulseTimer); pulseTimer = null; }
  function schedulePulse(ms) {
    stopPulses();
    if (document.hidden || idle || reduced()) return;
    pulseTimer = setTimeout(() => { pulse(); schedulePulse(PULSE_MS); }, ms);
  }
  document.addEventListener('visibilitychange', onVisibility);
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { clearSky(); schedule(true); });

  // ---------- Utilidades para app.js ----------
  /** Reinicia una animación por clase (remueve, fuerza reflow, agrega). */
  function replay(el, cls, ms = 900) {
    if (!el || reduced()) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    clearTimeout(el[`__fx_${cls}`]);
    el[`__fx_${cls}`] = setTimeout(() => el.classList.remove(cls), ms);
  }

  /** Barra de progreso: escala de "from" a "to" (0..1) y brilla si crece. */
  function bar(i, to, from) {
    if (!i) return;
    if (from === undefined || from === null || from === to || reduced()) { i.style.setProperty('--p', String(to)); return; }
    i.style.setProperty('--p', String(from));
    void i.offsetWidth;
    i.style.setProperty('--p', String(to));
    if (to > from) replay(i.parentElement, 'grow', 800);
  }

  /** Corazones y florcitas en el cielo del encabezado (decoración). */
  function decorateSky(skyEl, sparkleFn, heartFn) {
    if (!skyEl) return;
    const add = (cls, html) => {
      const s = document.createElement('span');
      s.className = cls;
      s.innerHTML = html;
      skyEl.appendChild(s);
    };
    add('sky-spark sk-1', sparkleFn());
    add('sky-spark sk-2', sparkleFn());
    add('sky-spark sk-3', sparkleFn());
    add('sky-heart sh-1', heartFn());
    add('sky-heart sh-2', heartFn());
    add('sky-heart sh-3', heartFn());
  }

  window.Fx = {
    reduced, sparkles, hearts, cardDone, dayParty, spawnDrifter, replay, bar, decorateSky,
    start: () => { onVisibility(); },
    clearSky,
    setIdle,
    get idle() { return idle; },
    get flyers() { return flyers(); },
    get testMode() { return TEST; },
    pulse,
    layers: { sky, party, top },
    /** Días especiales (eggs.js): colores de las florcitas que cruzan y corazones por respiro. */
    setAmbient({ colors, hearts } = {}) {
      palette = colors && colors.length ? colors : BF_COLORS;
      risers = hearts || 1;
    },
    /** ¿Se puede generar decoración de ambiente ahora? (visible, en uso, con movimiento, sin modo prueba) */
    get ambientOk() { return !TEST && !document.hidden && !idle && !reduced(); },
  };
})();
