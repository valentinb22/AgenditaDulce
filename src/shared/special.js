/* Días especiales (main + renderer). UMD mínimo como occ.js: en Node module.exports,
   en el navegador window.Special. Las fechas son locales (día y mes, cualquier año). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Special = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const pad = (n) => String(n).padStart(2, '0');

  // Días fijos (día y mes, cualquier año).
  const DAYS = {
    '05-13': {
      id: 'birthday',
      banner: '¡Feliz cumple, mami! 🎂',
      greeting: '¡Feliz cumpleaños, mami! 🎂',
      setting: 'birthdayCelebrated',
    },
  };

  // Día de la Madre (Argentina): tercer domingo de octubre, cambia cada año.
  const MOTHERS = {
    id: 'mothers',
    banner: '¡Feliz Día de la Madre, mami! 🌷',
    greeting: '¡Feliz Día de la Madre, mami! 🌷',
    setting: 'mothersDayCelebrated',
  };

  /** Fecha (00:00 local) del Día de la Madre del año dado. */
  function mothersDay(year) {
    const first = 1 + ((7 - new Date(year, 9, 1).getDay()) % 7);
    return new Date(year, 9, first + 14);
  }

  /** Date -> datos del día especial (con `year`) o null. */
  function specialDay(d) {
    const md = mothersDay(d.getFullYear());
    const isMothers = d.getMonth() === md.getMonth() && d.getDate() === md.getDate();
    const day = isMothers ? MOTHERS : DAYS[`${pad(d.getMonth() + 1)}-${pad(d.getDate())}`];
    return day ? Object.assign({ year: String(d.getFullYear()) }, day) : null;
  }

  /** 'YYYY-MM-DD' o 'YYYY-MM-DDTHH:MM' -> Date local (o null si no es válida). Solo para pruebas. */
  function parseFake(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/.exec(String(s || '').trim());
    if (!m) return null;
    const now = new Date();
    const d = m[4] !== undefined
      ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], 0)
      : new Date(+m[1], +m[2] - 1, +m[3], now.getHours(), now.getMinutes(), now.getSeconds());
    return Number.isNaN(d.getTime()) || d.getMonth() !== +m[2] - 1 ? null : d;
  }

  return { DAYS, MOTHERS, mothersDay, specialDay, parseFake };
});
