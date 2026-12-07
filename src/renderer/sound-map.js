/* Sonido para todo lo interactivo, desde un único lugar (delegación en document).
   Los elementos nuevos suenan solos: un botón cualquiera hace "tap", un checkbox
   "check"/"uncheck", un switch "toggleOn"/"toggleOff", etc.

   Reglas, en orden:
   1. data-sfx="nombre" en el elemento (o un ancestro) manda; data-sfx="none" = mudo
      (lo usa app.js cuando el sonido depende del resultado: hecha, guardar, error...).
   2. MAP: selectores con un sonido propio.
   3. SILENT: botones cuyo sonido lo toca la acción misma (p. ej. abrir el panel).
   4. Cualquier otro botón: "tap". */
(function () {
  'use strict';
  const S = window.Sounds;

  const MAP = [
    ['#prev, #next, #today', 'page'],
    ['.theme-opt', 'theme'],
    ['#settings', 'open'],
    ['[data-chip]', 'select'],
    ['[data-del-item]', 'stepDel'],
    ['[data-act="edit"]', 'open'],
  ];
  // Suenan desde su propia lógica en app.js (abrir/cerrar panel, hecha, guardar, error, eliminar...).
  const SILENT = '#new, #upd-check, #upd-allow, [data-open], [data-add], [data-done], [data-act], button[type="submit"]';
  const HOVERABLE = 'button, .swatch, .check-row, .switch-row, select, input[type="date"], input[type="time"]';

  // Nota del chip = día de la semana (lunes grave → domingo agudo). Se calcula desde
  // la fecha porque el chip puede haberse re-dibujado antes de que llegue este evento.
  const indexIn = (el) => {
    const d = new Date(`${el.dataset.chip}T12:00:00`);
    return Number.isNaN(d.getTime()) ? 2 : (d.getDay() + 6) % 7;
  };

  function explicit(el) {
    const x = el.closest('[data-sfx]');
    return x ? x.dataset.sfx : null;
  }

  function clickSound(target) {
    const el = target.closest('button, [role="button"]');
    if (!el || el.disabled) return null;
    const ex = explicit(el);
    if (ex) return ex === 'none' ? null : { name: ex };
    for (const [sel, name] of MAP) {
      if (el.matches(sel)) return { name, i: name === 'select' ? indexIn(el) : undefined };
    }
    if (el.matches(SILENT)) return null;
    return { name: 'tap' };
  }

  function changeSound(el) {
    const ex = explicit(el);
    if (ex) return ex === 'none' ? null : { name: ex };
    if (el.matches('input[type="checkbox"][role="switch"]')) return { name: el.checked ? 'toggleOn' : 'toggleOff' };
    if (el.matches('input[type="checkbox"]')) return { name: el.checked ? 'check' : 'uncheck' };
    if (el.matches('input[type="radio"]')) {
      const group = el.form ? el.form.querySelectorAll(`input[type="radio"][name="${CSS.escape(el.name)}"]`) : document.getElementsByName(el.name);
      return { name: 'select', i: Array.prototype.indexOf.call(group, el) };
    }
    if (el.matches('select')) return { name: 'select', i: el.selectedIndex };
    if (el.matches('input[type="date"], input[type="time"]')) return { name: 'set' };
    return null;
  }

  const play = (s) => { if (s) S.play(s.name, { i: s.i }); };

  // Clics (mouse, Enter, Espacio): fase de burbuja, después de los manejadores de la app.
  document.addEventListener('click', (e) => play(clickSound(e.target)));
  document.addEventListener('change', (e) => play(changeSound(e.target)));

  // Escribir: tic suave, con espaciado mínimo de 45 ms (lo controla Sounds).
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.matches('input[type="text"], input[type="email"], input:not([type]), input[type="search"], textarea')) return;
    if (explicit(el) === 'none') return;
    S.play(/^delete/.test(e.inputType || '') ? 'typeDel' : 'type');
  });

  // Hover: "tink" casi imperceptible al entrar a un elemento nuevo; nunca al hacer scroll.
  let hovered = null;
  let lastMove = -1e9;
  let lastScroll = -1e9;
  document.addEventListener('pointermove', () => { lastMove = performance.now(); }, { capture: true, passive: true });
  document.addEventListener('wheel', () => { lastScroll = performance.now(); }, { capture: true, passive: true });
  document.addEventListener('scroll', () => { lastScroll = performance.now(); }, { capture: true, passive: true });
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const el = e.target.closest ? e.target.closest(HOVERABLE) : null;
    if (el === hovered) return;
    hovered = el;
    if (!el || el.disabled || el.inert || el.closest('[inert]')) return;
    const now = performance.now();
    // Un "pointerover" sin movimiento real viene de un cambio de la página o de un scroll.
    if (now - lastMove > 90 || now - lastScroll < 200) return;
    S.play('hover');
  }, { passive: true });

  // Foco con Tab: el mismo "tink".
  let lastTab = -1e9;
  document.addEventListener('keydown', (e) => { if (e.key === 'Tab') lastTab = performance.now(); }, true);
  document.addEventListener('focusin', () => {
    if (performance.now() - lastTab < 250) S.play('hover');
  });

  // Para la prueba automática: cada sonido que puede pedir este mapa existe.
  window.SoundMap = {
    names: ['page', 'theme', 'select', 'stepDel', 'open', 'tap', 'toggleOn', 'toggleOff', 'check', 'uncheck', 'set', 'type', 'typeDel', 'hover'],
  };
})();
