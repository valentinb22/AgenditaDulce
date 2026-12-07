/* Sorpresas escondidas de Agendita Dulce (para mami, de su hijo).
   - 7 toques al logo: corazón de tajaditas de sandía y florcitas con «Te amo, mami 💕».
   - Mantener apretado el logo 1,5 s (o escribir "mami" con un teclado): lluvia de corazones.
   - 13/05 (cumple de mami) y el Día de la Madre (tercer domingo de octubre): la app amanece decorada.
   - 11:11 (a. m. y p. m.): una abejita dorada se posa y pide un deseo.
   - La sandía dormida de "Nada por hoy" se despierta con un toque.
   Todo con transform/opacity, en capas con pointer-events: none que se borran al terminar.
   Con "reducir movimiento": solo el mensaje y el sonido. El parlante silencia los sonidos,
   pero lo visual sigue. Las decoraciones de ambiente respetan ventana oculta y reposo. */
(function () {
  'use strict';
  const { melonSlice, flower, petal, bee, flyer, HEART_D, heartSticker } = window.Icons;
  const Fx = window.Fx;
  const S = window.Sounds;
  const Special = window.Special;
  const Occ = window.Occ;
  const TF = () => window.TF || { toast() {}, settings: () => ({}), setSettings: () => Promise.resolve() };

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const heartSvg = (cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${HEART_D}" fill="currentColor"/></svg>`;
  const PASTEL = ['f-pink', 'f-lavender', 'f-mint', 'f-peach', 'f-sky'];
  const make = (cls, html = '') => {
    const el = document.createElement('div');
    el.className = cls;
    if (html) el.innerHTML = html;
    return el;
  };

  // ---------- Reloj (falso solo en pruebas: --fake-date o __tf.setFakeDate) ----------
  let offset = 0;
  function setFake(s) {
    const d = s ? Special.parseFake(s) : null;
    offset = d ? d.getTime() - Date.now() : 0;
    return !!d;
  }
  const qFake = new URLSearchParams(location.search).get('fakeDate');
  if (qFake) setFake(qFake);
  const now = () => new Date(Date.now() + offset);

  // ---------- Capa propia (sobre el toast, debajo de las chispitas) y mensaje grande ----------
  const layer = make('fx-layer fx-egg');
  layer.id = 'fx-egg';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  // El mensaje vive fuera de la capa (que es aria-hidden) para que lo lean los lectores de pantalla.
  const say = make('egg-say');
  say.id = 'egg-say';
  say.setAttribute('role', 'status');
  say.setAttribute('aria-live', 'polite');
  document.body.appendChild(say);
  let sayTimer = null;
  let sayClear = null;
  function message(text, ms = 3500, kind = '') {
    clearTimeout(sayTimer);
    clearTimeout(sayClear);
    say.className = `egg-say ${kind}`;
    say.innerHTML = `<span class="egg-say-card">${heartSvg('egg-say-ico')}<span class="egg-say-text">${esc(text)}</span></span>`;
    void say.offsetWidth;
    say.classList.add('show');
    sayTimer = setTimeout(() => {
      say.classList.remove('show');
      sayClear = setTimeout(() => { if (!say.classList.contains('show')) say.textContent = ''; }, 450);
    }, ms);
  }
  function hideMessage() {
    clearTimeout(sayTimer);
    say.classList.remove('show');
    sayClear = setTimeout(() => { say.textContent = ''; }, 450);
  }

  /** Dibujo suelto (con su caja para mover y su SVG para "aletear"): por defecto pétalo, flor u hoja. */
  function bf(cls, color, art) {
    return make(`${cls} ${color}`, art || flyer('fly'));
  }
  const at = (x, y, extra = '') => `translate(${Math.round(x)}px, ${Math.round(y)}px)${extra}`;

  // =====================================================================
  // 1) Corazón de tajaditas y florcitas (7 toques en el logo)
  // =====================================================================
  const HEART_HOLD = 7000; // ms desde el inicio hasta que se van volando
  let heartRun = null;

  /** Curva del corazón: x = 16 sin³t, y = 13 cos t − 5 cos 2t − 2 cos 3t − cos 4t (y hacia arriba). */
  const hx = (t) => 16 * Math.sin(t) ** 3;
  const hy = (t) => 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);

  /** n puntos repartidos a distancias iguales sobre el contorno. */
  function outline(n) {
    const STEPS = 720;
    const pts = [];
    let len = 0;
    let prev = null;
    for (let i = 0; i <= STEPS; i++) {
      const t = (i / STEPS) * Math.PI * 2;
      const p = { x: hx(t), y: hy(t) };
      if (prev) len += Math.hypot(p.x - prev.x, p.y - prev.y);
      pts.push({ ...p, d: len });
      prev = p;
    }
    const out = [];
    let j = 0;
    for (let k = 0; k < n; k++) {
      const want = (k / n) * len;
      while (j < pts.length - 1 && pts[j + 1].d < want) j++;
      out.push({ x: pts[j].x, y: pts[j].y });
    }
    return out;
  }
  // Unos pocos adentro, lejos del texto (que va en el centro): en los lóbulos y hacia la punta.
  const INSIDE = [{ x: -8.5, y: 5.5 }, { x: 8.5, y: 5.5 }, { x: -3, y: -9 }, { x: 3, y: -9 }];
  const HEART_PTS = outline(32).concat(INSIDE);
  // Caja de la curva (para centrar el corazón en la ventana).
  const HB = (() => {
    let x0 = Infinity; let x1 = -Infinity; let y0 = Infinity; let y1 = -Infinity;
    for (let i = 0; i <= 360; i++) {
      const t = (i / 360) * Math.PI * 2;
      x0 = Math.min(x0, hx(t)); x1 = Math.max(x1, hx(t)); y0 = Math.min(y0, hy(t)); y1 = Math.max(y1, hy(t));
    }
    return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
  })();

  /** Secretitos: anota (una vez por sesión) que mami descubrió esta sorpresa. */
  const foundNow = new Set();
  function markFound(id) {
    if (foundNow.has(id)) return;
    foundNow.add(id);
    const s = TF().settings() || {};
    if (Array.isArray(s.found) && s.found.includes(id)) return;
    Promise.resolve(TF().setSettings({ found: [id] })).catch(() => { foundNow.delete(id); });
  }

  function heartEgg() {
    if (heartRun) return false;
    markFound('corazon');
    S.play('heartMelody');
    if (reduced()) {
      message('Te amo, mami 💕', 4500, 'is-love');
      const run = { reduced: true, start: performance.now() };
      run.leave = () => { clearTimeout(run.timer); hideMessage(); if (heartRun === run) heartRun = null; };
      run.timer = setTimeout(() => { if (heartRun === run) heartRun = null; }, 4600);
      heartRun = run;
      return true;
    }
    const W = innerWidth;
    const H = innerHeight;
    // Pantalla angosta (celular): el corazón ocupa casi todo el ancho y las piezas son más chicas.
    const narrow = W < 600;
    const sc = Math.min((W * (narrow ? 0.86 : 0.6)) / HB.w, (H * (narrow ? 0.6 : 0.74)) / HB.h); // px por unidad de la curva
    const cx = W / 2;
    const cy = H / 2 + ((HB.y0 + HB.y1) / 2) * sc; // centro de la caja del corazón = centro de la ventana
    const toPx = (p) => ({ x: cx + p.x * sc, y: cy - p.y * sc });
    const size = Math.round(narrow ? Math.max(24, Math.min(30, sc * 2.6)) : Math.max(30, Math.min(46, sc * 2.25)));

    const wrap = make('egg-heart');
    wrap.style.setProperty('--bf-size', `${size}px`);
    const veil = make('egg-veil');
    wrap.appendChild(veil);
    // El texto va en el centro del corazón (un poco abajo de lo más ancho), en una línea.
    const text = make('egg-love', `<span>Te amo, mami 💕</span>`);
    const textW = Math.round(HB.w * sc * (narrow ? 0.7 : 0.76));
    text.style.width = `${textW}px`;
    text.style.transform = at(cx - textW / 2, cy + 2.2 * sc); // y = −2.2 en la curva (centro óptico)
    wrap.appendChild(text);

    const flies = HEART_PTS.map((p, i) => {
      const t = toPx(p);
      // Llega desde el borde, en la dirección de su lugar (los caminos no se cruzan).
      const ang = Math.atan2(t.y - H / 2, t.x - cx) + rnd(-0.35, 0.35);
      const R = Math.hypot(W, H) * 0.62;
      const s = { x: cx + Math.cos(ang) * R, y: H / 2 + Math.sin(ang) * R };
      const el = bf('egg-piece', PASTEL[i % PASTEL.length], i % 2 ? flower('fly') : melonSlice('fly'));
      el.style.transform = at(s.x - size / 2, s.y - size / 2);
      wrap.appendChild(el);
      const rest = rnd(-12, 12);
      const tilt = Math.max(-28, Math.min(28, (t.x - s.x) * 0.04));
      const mx = (s.x + t.x) / 2 + rnd(-60, 60);
      const my = (s.y + t.y) / 2 + rnd(-60, 60);
      const dur = rnd(1800, 2400);
      const delay = i * 28 + rnd(0, 260);
      const a = el.animate([
        { transform: at(s.x - size / 2, s.y - size / 2, ` rotate(${tilt}deg)`) },
        { transform: at(mx - size / 2, my - size / 2, ` rotate(${tilt * 0.6}deg)`), offset: 0.55 },
        { transform: at(t.x - size / 2, t.y - size / 2, ` rotate(${rest}deg)`) },
      ], { duration: dur, delay, easing: 'cubic-bezier(.25,.6,.3,1)', fill: 'both' });
      a.finished.then(() => el.classList.add('landed')).catch(() => {});
      return { el, t, rest };
    });
    layer.appendChild(wrap);
    // Achicar la letra hasta que entre en el ancho (otra fuente de emoji puede medir distinto).
    const span = text.firstElementChild;
    let fs = Math.round(Math.max(narrow ? 20 : 26, Math.min(56, sc * 2.3)));
    span.style.fontSize = `${fs}px`;
    while (span.scrollWidth > textW && fs > (narrow ? 16 : 22)) { fs -= 2; span.style.fontSize = `${fs}px`; }
    void wrap.offsetWidth;
    wrap.classList.add('on');

    const run = { wrap, flies, start: performance.now(), leaving: false, size, cx, cy: H / 2, W, H };
    run.leave = () => leaveHeart(run);
    run.timer = setTimeout(run.leave, HEART_HOLD);
    heartRun = run;
    return true;
  }

  function leaveHeart(run) {
    if (run.leaving) return;
    run.leaving = true;
    clearTimeout(run.timer);
    run.wrap.classList.add('out');
    const { size, cx, cy, W, H } = run;
    run.flies.forEach(({ el, t }) => {
      // Desde donde esté (si todavía venía volando, desde ese punto).
      const from = getComputedStyle(el).transform;
      el.getAnimations().forEach((a) => a.cancel());
      el.classList.remove('landed');
      el.classList.add('leaving');
      const ang = Math.atan2(t.y - cy, t.x - cx) + rnd(-0.6, 0.6);
      const R = Math.hypot(W, H) * 0.7;
      const ex = cx + Math.cos(ang) * R;
      const ey = cy + Math.sin(ang) * R;
      const tilt = Math.max(-30, Math.min(30, (ex - t.x) * 0.03));
      el.animate([
        { transform: from === 'none' ? at(t.x - size / 2, t.y - size / 2) : from, opacity: 1 },
        { transform: at(ex - size / 2, ey - size / 2, ` rotate(${tilt}deg)`), opacity: 0.2 },
      ], { duration: rnd(1300, 1900), delay: rnd(0, 280), easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'both' });
    });
    setTimeout(() => {
      run.wrap.remove();
      if (heartRun === run) heartRun = null;
    }, 2400);
  }

  // Terminar antes: clic en cualquier lado o Esc (el efecto no bloquea nada: los clics pasan igual).
  document.addEventListener('pointerdown', () => {
    if (heartRun && !heartRun.reduced && !heartRun.leaving && performance.now() - heartRun.start > 800) heartRun.leave();
  }, { capture: true, passive: true });
  // Teclado: Esc lo termina y se "consume" (no cierra además otra cosa que esté abierta);
  // cualquier otra tecla también lo termina (así nada queda escondido detrás del velo).
  document.addEventListener('keydown', (e) => {
    if (!heartRun || heartRun.leaving) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      heartRun.leave();
    } else if (!heartRun.reduced && !['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key) && performance.now() - heartRun.start > 800) {
      heartRun.leave();
    }
  }, true);
  /** Termina el corazón ya, sin vuelo de salida (ventana oculta). */
  function dropHeart() {
    const run = heartRun;
    if (!run) return;
    clearTimeout(run.timer);
    run.leaving = true;
    if (run.wrap) run.wrap.remove();
    if (run.reduced) hideMessage();
    heartRun = null;
  }

  // Conteo de clics del logo: 7 seguidos (sin pausas de más de 3 s). Del 1 al 6, saltito + "tin" que sube.
  const logo = document.getElementById('logo');
  let logoClicks = 0;
  let logoLast = -1e9;
  // En el celular (sin teclado) "mami" se dispara manteniendo apretado el logo ~1,5 s.
  const LONG_PRESS_MS = 1500;
  let press = null;
  let swallowClick = false;
  if (logo) {
    const cancelPress = () => { if (press) { clearTimeout(press.timer); logo.classList.remove('egg-pressing'); press = null; } };
    logo.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return; // con mouse: los 7 clics de siempre
      cancelPress();
      press = { x: e.clientX, y: e.clientY };
      logo.classList.add('egg-pressing');
      press.timer = setTimeout(() => {
        logo.classList.remove('egg-pressing');
        press = null;
        swallowClick = true;
        setTimeout(() => { swallowClick = false; }, 700);
        logoClicks = 0;
        mamiEgg();
      }, LONG_PRESS_MS);
    });
    logo.addEventListener('pointermove', (e) => {
      if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 12) cancelPress();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => logo.addEventListener(ev, cancelPress));
    logo.addEventListener('contextmenu', (e) => e.preventDefault()); // sin menú del sistema al mantener apretado
    logo.addEventListener('click', (e) => {
      if (swallowClick) { swallowClick = false; e.stopImmediatePropagation(); return; }
      if (heartRun) return;
      const t = performance.now();
      if (t - logoLast > 3000) logoClicks = 0;
      logoLast = t;
      logoClicks += 1;
      if (logoClicks >= 7) { logoClicks = 0; heartEgg(); return; }
      // exact: sin la variación de tono al azar, para que la escalera de "tin" quede afinada.
      S.play('logoTink', { i: logoClicks - 1, exact: true });
      Fx.replay(logo, 'egg-hop', 420);
    });
  }

  // =====================================================================
  // 2) "mami" con el teclado
  // =====================================================================
  let keyBuf = '';
  let keyLast = -1e9;
  let mamiRun = false;
  function typingIn(el) {
    if (!el || el === document.body) return false;
    if (el.isContentEditable) return true;
    return !!(el.closest && el.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));
  }
  document.addEventListener('keydown', (e) => {
    if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey || e.repeat || !e.key || e.key.length !== 1) return;
    if (typingIn(e.target) || typingIn(document.activeElement)) { keyBuf = ''; return; }
    const t = performance.now();
    if (t - keyLast > 2000) keyBuf = '';
    keyLast = t;
    keyBuf = (keyBuf + e.key.toLowerCase()).slice(-4);
    if (keyBuf === 'mami') { keyBuf = ''; mamiEgg(); }
  });

  /** Lluvia de corazones de arriba hacia abajo. */
  function heartRain(n, colors, { minDur = 2200, maxDur = 3400, spread = 1400 } = {}) {
    if (reduced()) return 0;
    const W = innerWidth;
    const H = innerHeight;
    let longest = 0;
    for (let i = 0; i < n; i++) {
      const el = make(`egg-drop ${pick(colors)}`, heartSvg());
      const sz = Math.round(rnd(12, 26));
      el.style.width = `${sz}px`;
      el.style.height = `${sz}px`;
      const x = rnd(0.03, 0.97) * W;
      const sway = rnd(-50, 50);
      const r0 = rnd(-25, 25);
      const dur = rnd(minDur, maxDur);
      const delay = rnd(0, spread);
      layer.appendChild(el);
      el.animate([
        { transform: at(x, -40, ` rotate(${r0}deg)`), opacity: 0 },
        { transform: at(x + sway * 0.4, H * 0.25, ` rotate(${-r0 * 0.5}deg)`), opacity: 1, offset: 0.2 },
        { transform: at(x - sway * 0.3, H * 0.65, ` rotate(${r0 * 0.6}deg)`), opacity: 1, offset: 0.65 },
        { transform: at(x + sway, H + 30, ` rotate(${-r0}deg)`), opacity: 0.6 },
      ], { duration: dur, delay, easing: 'cubic-bezier(.35,.1,.55,1)', fill: 'both' });
      longest = Math.max(longest, dur + delay);
      setTimeout(() => el.remove(), dur + delay + 60);
    }
    return longest;
  }

  function mamiEgg() {
    if (mamiRun) return false;
    mamiRun = true;
    markFound('mami');
    S.play('mami');
    message('Tu hijo te ama muchísimo, mami 💕', 3500, 'is-mami');
    heartRain(36, ['h-pink', 'h-rose', 'h-lav', 'h-peach']);
    setTimeout(() => { mamiRun = false; }, 3700);
    return true;
  }

  // =====================================================================
  // 3) Días especiales: 13/05 cumple de mami, Día de la Madre (tercer domingo de octubre)
  // =====================================================================
  let special = null; // día especial aplicado ahora
  let celebrating = false;
  let ambTimer = null;
  const DAY_LOOK = {
    birthday: { colors: ['f-gold', 'f-peach', 'f-gold'], hearts: 1, rain: ['h-gold', 'h-pink', 'h-peach', 'h-lav', 'h-mint'], sound: 'birthday' },
    mothers: { colors: ['f-pink', 'f-peach', 'f-lavender'], hearts: 3, rain: ['h-pink', 'h-rose', 'h-peach', 'h-lav'], sound: 'heartMelody' },
  };

  function banner(sp) {
    const app = document.getElementById('app');
    const el = document.createElement('div');
    el.className = `egg-banner is-${sp.id}`;
    el.id = 'egg-banner';
    el.innerHTML = `<span class="egg-bunting egg-bunting-l" aria-hidden="true"></span><p class="egg-banner-text">${esc(sp.banner)}</p><span class="egg-bunting egg-bunting-r" aria-hidden="true"></span>`;
    app.insertBefore(el, app.firstChild);
    app.classList.add('has-banner');
  }

  function applyDay() {
    const sp = Special.specialDay(now());
    const keyOf = (s) => (s ? `${s.id}-${s.year}` : '');
    if (keyOf(sp) === keyOf(special)) return special;
    // Sacar lo del día anterior.
    const root = document.documentElement;
    root.classList.remove('egg-birthday', 'egg-mothers');
    const old = document.getElementById('egg-banner');
    if (old) old.remove();
    const app = document.getElementById('app');
    if (app) app.classList.remove('has-banner');
    document.querySelectorAll('.sky-heart.egg-extra').forEach((h) => h.remove());
    document.querySelectorAll('.egg-balloon, .egg-rise').forEach((b) => b.remove());
    clearTimeout(ambTimer);
    Fx.setAmbient({});
    special = sp;
    if (!sp) return null;
    const look = DAY_LOOK[sp.id];
    markFound(sp.id === 'birthday' ? 'cumple' : 'madre');
    root.classList.add(`egg-${sp.id}`);
    banner(sp);
    Fx.setAmbient({ colors: look.colors, hearts: look.hearts });
    if (sp.id === 'mothers') {
      // Más corazones en el cielo del encabezado.
      const skyEl = document.querySelector('.sky');
      ['sh-4', 'sh-5', 'sh-6'].forEach((c) => {
        const h = document.createElement('span');
        h.className = `sky-heart egg-extra ${c}`;
        h.innerHTML = heartSticker();
        if (skyEl) skyEl.appendChild(h);
      });
    }
    scheduleAmbient(true);
    maybeCelebrate();
    return sp;
  }

  // Ambiente del día: globos que suben despacio (cumple) o flores que caen (Día de la Madre).
  function scheduleAmbient(first) {
    clearTimeout(ambTimer);
    if (!special) return;
    ambTimer = setTimeout(() => {
      if (special && Fx.ambientOk) {
        if (special.id === 'birthday') { if (document.querySelectorAll('.egg-balloon').length < 2) balloon(); }
        else fallFlowers(4);
      }
      scheduleAmbient(false);
    }, first ? rnd(4000, 8000) : rnd(16000, 28000));
  }

  const BALLOON = '<svg class="bl" viewBox="0 0 40 72" aria-hidden="true" focusable="false"><path class="bl-string" d="M20 47c-3 5 3 8 0 12s2 7 0 12" fill="none"/><path class="bl-body" d="M20 2C9.5 2 3 10.5 3 20.5 3 32 12 42 20 44.5c8-2.5 17-12.5 17-24C37 10.5 30.5 2 20 2z"/><path class="bl-knot" d="M17 44.2h6l-1.4 3.2h-3.2z"/><path class="bl-shine" d="M10.5 14c1.4-3.2 4-5 7.2-5.4" fill="none"/></svg>';
  const BALLOON_COLORS = ['b-pink', 'b-lav', 'b-mint', 'b-peach', 'b-sky', 'b-gold'];

  /** Un globo que sube despacio. opts { x, y, freeze, color } lo deja quieto (capturas). */
  function balloon(opts = {}) {
    const sky = Fx.layers.sky;
    const el = make(`egg-balloon ${opts.color || pick(BALLOON_COLORS)}`, BALLOON);
    sky.appendChild(el);
    if (opts.freeze) {
      el.style.transform = at(opts.x, opts.y);
      el.classList.add('parked');
      return el;
    }
    const W = innerWidth;
    const H = innerHeight;
    const x = rnd(0.08, 0.92) * W;
    const sway = rnd(30, 60) * (Math.random() < 0.5 ? -1 : 1);
    const dur = rnd(14000, 18000);
    el.animate([
      { transform: at(x, H + 20, ' rotate(-3deg)') },
      { transform: at(x + sway, H * 0.62, ' rotate(4deg)') },
      { transform: at(x - sway * 0.6, H * 0.25, ' rotate(-4deg)') },
      { transform: at(x + sway * 0.4, -110, ' rotate(3deg)') },
    ], { duration: dur, easing: 'linear', fill: 'both' }).onfinish = () => el.remove();
    return el;
  }

  /** Florcitas y pétalos que caen despacio desde arriba (Día de la Madre). */
  function fallFlowers(n) {
    const sky = Fx.layers.sky;
    const W = innerWidth;
    const H = innerHeight;
    for (let i = 0; i < n; i++) {
      const el = make(`egg-rise ${pick(['f-pink', 'f-peach', 'f-lavender'])}`, Math.random() < 0.5 ? flower() : petal());
      sky.appendChild(el);
      const x = rnd(0.06, 0.94) * W;
      const fall = H * rnd(0.55, 0.9);
      const sway = rnd(-40, 40);
      const dur = rnd(6000, 8000);
      el.animate([
        { transform: at(x, -30, ' rotate(0deg) scale(.7)'), opacity: 0 },
        { transform: at(x + sway, fall * 0.4, ' rotate(120deg) scale(1)'), opacity: 0.9, offset: 0.3 },
        { transform: at(x - sway * 0.5, fall, ' rotate(260deg) scale(1)'), opacity: 0 },
      ], { duration: dur, delay: i * rnd(500, 900), easing: 'ease-in-out', fill: 'both' }).onfinish = () => el.remove();
    }
  }

  /** Festejo del día especial: una vez por año, la primera vez que se ve la ventana ese día. */
  function maybeCelebrate(force) {
    if (!special || celebrating || document.hidden) return false;
    const eggs = TF().settings().eggs || {};
    if (!force && eggs[special.setting] === special.year) return false;
    TF().setSettings({ eggs: { [special.setting]: special.year } });
    celebrate(special);
    return true;
  }

  function celebrate(sp) {
    const look = DAY_LOOK[sp.id];
    celebrating = true;
    setTimeout(() => { celebrating = false; }, 5200);
    S.play(look.sound);
    message(sp.greeting, 4200, `is-${sp.id}`);
    if (reduced()) return;
    heartRain(34, look.rain, { minDur: 2600, maxDur: 3800, spread: 1600 });
    // Florcitas y tajaditas que suben desde abajo.
    const W = innerWidth;
    const H = innerHeight;
    for (let i = 0; i < 8; i++) {
      const el = bf('egg-party-bf', look.colors[i % look.colors.length], i % 2 ? melonSlice('fly') : flower('fly'));
      layer.appendChild(el);
      const x = rnd(0.08, 0.92) * W;
      const rise = H * rnd(0.6, 1);
      const sway = rnd(-50, 50);
      const dur = rnd(2400, 3400);
      el.animate([
        { transform: at(x, H + 20, ' scale(.7)'), opacity: 0 },
        { transform: at(x + sway * 0.5, H - rise * 0.35, ' scale(1)'), opacity: 1, offset: 0.25 },
        { transform: at(x - sway * 0.4, H - rise * 0.75, ' scale(1)'), opacity: 1, offset: 0.7 },
        { transform: at(x + sway, H - rise, ' scale(.9)'), opacity: 0 },
      ], { duration: dur, delay: rnd(0, 900), easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'both' }).onfinish = () => el.remove();
    }
  }

  // =====================================================================
  // 4) 11:11 — pedí un deseo
  // =====================================================================
  let lastWish = '';
  let wishRun = false;
  function wish() {
    if (wishRun) return false;
    wishRun = true;
    markFound('deseo');
    if (reduced()) {
      S.play('twinkle');
      TF().toast('Pedí un deseo ✨');
      setTimeout(() => { wishRun = false; }, 2500);
      return true;
    }
    const W = innerWidth;
    const H = innerHeight;
    const size = 46;
    const P = { x: W * 0.5, y: H * 0.46 };
    const box = make('egg-wish');
    const el = bf('egg-wish-bf', 'f-gold', bee('fly'));
    const bubble = make('egg-bubble', '<span>Pedí un deseo ✨</span>');
    const star = make('egg-star f-pink', flower()); // la florcita donde se posa
    bubble.style.transform = at(P.x, P.y - size / 2 - 14);
    // Posición con `translate` (no transform): así el rotate/scale de su animación gira en el lugar.
    star.style.translate = `${Math.round(P.x - 14)}px ${Math.round(P.y + 10)}px`; // a sus pies
    box.append(star, el, bubble);
    layer.appendChild(box);
    const p = (x, y, r = 0) => ({ transform: at(x - size / 2, y - size / 2, ` rotate(${r}deg)`) });
    const inA = el.animate([
      p(-60, H * 0.3, 18), p(W * 0.18, H * 0.22, 12), p(W * 0.36, H * 0.5, 6), p(P.x, P.y, 0),
    ], { duration: 3400, easing: 'cubic-bezier(.3,.5,.3,1)', fill: 'both' });
    inA.finished.then(() => {
      el.classList.add('rest');
      box.classList.add('pause'); // burbuja y estrellita a sus pies
      S.play('twinkle');
      setTimeout(() => {
        el.classList.remove('rest');
        box.classList.add('bye');
        el.getAnimations().forEach((a) => a.cancel());
        el.animate([p(P.x, P.y, 0), p(W * 0.72, H * 0.3, 14), p(W + 70, H * 0.08, 20)], { duration: 2600, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'both' });
        setTimeout(() => { box.remove(); wishRun = false; }, 2800);
      }, 2600);
    }).catch(() => { box.remove(); wishRun = false; });
    return true;
  }

  // =====================================================================
  // 5) Sandía dormida de "Nada por hoy"
  // =====================================================================
  const away = new Set(); // días (iso) cuya sandía salió a pasear
  const RETURN_MS = 8000; // vuelve ~9 s después del clic y se posa a los ~11 s
  function flyFrom(r, to, ms) {
    const size = 34;
    const el = bf('egg-sleepy-fly', 'f-sleepy', melonSlice('fly'));
    Fx.layers.sky.appendChild(el);
    const a = el.animate([
      { transform: at(r.x - size / 2, r.y - size / 2, ' scale(.8)') },
      { transform: at((r.x + to.x) / 2 + 40, (r.y + to.y) / 2, ` rotate(${to.x > r.x ? 14 : -14}deg) scale(1)`), offset: 0.5 },
      { transform: at(to.x - size / 2, to.y - size / 2, ' scale(.9)') },
    ], { duration: ms, easing: 'cubic-bezier(.4,.1,.5,1)', fill: 'both' });
    return { el, a };
  }
  const sleepyBtn = (iso) => document.querySelector(`[data-sleepy="${CSS.escape(iso)}"]`);
  function centerOf(btn) {
    const r = btn.querySelector('.sleepy-wrap').getBoundingClientRect();
    return { x: r.left + r.width * 0.45, y: r.top + r.height * 0.6 };
  }
  const waking = new Set(); // por día: si el tablero se redibuja mientras bosteza, no se despierta dos veces
  function wake(btn) {
    const iso = btn.dataset.sleepy;
    if (away.has(iso) || waking.has(iso)) return false;
    markFound('sandia');
    S.play('yawn');
    if (reduced()) { TF().toast('¡Buen día, sandía! 🍉'); return true; }
    waking.add(iso);
    btn.classList.add('waking'); // las "z" explotan y bosteza
    setTimeout(() => {
      waking.delete(iso);
      const b = sleepyBtn(iso) || btn;
      const c = b.isConnected ? centerOf(b) : { x: innerWidth / 2, y: innerHeight / 2 };
      b.classList.remove('waking');
      b.classList.add('is-away');
      away.add(iso);
      const out = { x: c.x + (c.x < innerWidth / 2 ? 1 : -1) * rnd(140, 260), y: -60 };
      const { el, a } = flyFrom(c, out, 1900);
      a.onfinish = () => el.remove();
      setTimeout(() => el.remove(), 2500);
      setTimeout(() => comeBack(iso), RETURN_MS);
    }, 950);
    return true;
  }
  function comeBack(iso) {
    const btn = sleepyBtn(iso);
    let landed = false;
    const done = () => {
      if (landed) return;
      landed = true;
      away.delete(iso);
      const b = sleepyBtn(iso);
      if (b) { b.classList.remove('is-away'); Fx.replay(b, 'settling', 700); }
    };
    if (!btn || document.hidden || reduced()) { done(); return; }
    const c = centerOf(btn);
    const { el, a } = flyFrom({ x: c.x - 180, y: -60 }, c, 1800);
    const land = () => { el.remove(); done(); };
    a.onfinish = land;
    // Por si la animación no llega a terminar (cancelada, ventana sin cuadros): vuelve igual.
    setTimeout(land, 2400);
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-sleepy]');
    if (b) wake(b);
  });

  // =====================================================================
  // Reloj de minutos: 11:11 y cambio de día (sin timers por segundo)
  // =====================================================================
  let minuteTimer = null;
  function checkClock() {
    const d = now();
    applyDay();
    const h = d.getHours();
    if (d.getMinutes() === 11 && (h === 11 || h === 23) && !document.hidden) {
      const key = `${Occ.toISO(d)}-${h}`;
      if (key !== lastWish) { lastWish = key; wish(); }
    }
  }
  function tickMinute() {
    clearTimeout(minuteTimer);
    const d = now();
    const ms = 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 120;
    minuteTimer = setTimeout(() => { checkClock(); tickMinute(); }, ms);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // Sin decoraciones de ambiente para nadie, y el corazón no queda "colgado" para cuando vuelva.
      document.querySelectorAll('.egg-balloon:not(.parked), .egg-rise').forEach((b) => b.remove());
      dropHeart();
      return;
    }
    checkClock();
    maybeCelebrate();
  });

  // ---------- API ----------
  window.Eggs = {
    start() {
      applyDay();
      tickMinute();
      // Primera vista del día especial: el festejo, apenas terminan de entrar las tarjetas.
      setTimeout(() => maybeCelebrate(), 900);
    },
    afterRender(board) {
      away.forEach((iso) => {
        const b = board.querySelector(`[data-sleepy="${CSS.escape(iso)}"]`);
        if (b) b.classList.add('is-away');
      });
    },
    heart: heartEgg,
    mami: mamiEgg,
    wish,
    /** Botón "atrás" de Android: termina el corazón si está en pantalla (true = lo consumió). */
    dismiss() {
      if (heartRun && !heartRun.leaving) { heartRun.leave(); return true; }
      return false;
    },
    get special() { return special && special.id; },
  };

  // Ganchos de prueba (smoke y capturas). Este archivo carga antes que app.js, que suma los suyos;
  // app.js llama a Eggs.start() cuando ya tiene los datos (ajustes) cargados.
  Object.assign(window.__tf || (window.__tf = {}), {
    /** Hace de cuenta que hoy es esa fecha ('YYYY-MM-DD' o con 'THH:MM'); null vuelve a la real. */
    setFakeDate: (s) => { setFake(s); tickMinute(); return (applyDay() || {}).id || null; },
    eggHeart: () => heartEgg(),
    eggMami: () => mamiEgg(),
    eggWish: () => wish(),
    eggClock: () => { checkClock(); return lastWish; },
    eggCelebrate: () => maybeCelebrate(true),
    eggBalloon: (o) => !!balloon(o || {}),
    wakeSleepy: () => { const b = document.querySelector('[data-sleepy]'); return b ? wake(b) : false; },
    eggState: () => ({
      heart: !!heartRun,
      heartFlies: document.querySelectorAll('.egg-piece').length,
      say: say.classList.contains('show') ? say.textContent : '',
      special: special && special.id,
      banner: (document.getElementById('egg-banner') || {}).textContent || '',
      wish: !!document.querySelector('.egg-wish'),
      away: [...away],
      layerKids: layer.childElementCount,
      celebrated: TF().settings().eggs || {},
    }),
    endEggs: () => {
      dropHeart();
      waking.clear();
      layer.replaceChildren();
      document.querySelectorAll('.egg-balloon, .egg-rise, .egg-sleepy-fly').forEach((b) => b.remove());
      clearTimeout(sayTimer);
      say.classList.remove('show');
      say.textContent = '';
      mamiRun = false;
      wishRun = false;
      celebrating = false;
      return true;
    },
  });
})();
