/* Lógica compartida (main + renderer): fechas locales y ocurrencias de tareas.
   UMD mínimo: en Node exporta con module.exports, en el navegador expone window.Occ. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Occ = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const pad = (n) => String(n).padStart(2, '0');

  /** Date -> 'YYYY-MM-DD' en hora local. */
  function toISO(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  /** 'YYYY-MM-DD' -> Date a las 00:00 locales. */
  function fromISO(s) {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(d, n) {
    const r = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    return r;
  }

  /** Lunes de la semana de `d` (semana empieza en lunes). */
  function mondayOf(d) {
    const day = (d.getDay() + 6) % 7; // 0 = lunes
    return addDays(d, -day);
  }

  /** 'HH:MM' -> minutos desde medianoche. */
  function timeToMin(t) {
    const [h, m] = String(t || '0:0').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  /** ¿La tarea ocurre en la fecha ISO dada? */
  function occursOn(task, iso) {
    if (task.date === iso) return true;
    if (!task.repeatWeekly) return false;
    if (iso < task.date) return false;
    return fromISO(iso).getDay() === fromISO(task.date).getDay();
  }

  /** Estado de una ocurrencia: { done, checks: {itemId: bool} } */
  function occState(task, iso) {
    const list = task.checklist || [];
    if (task.repeatWeekly) {
      const o = (task.occurrences && task.occurrences[iso]) || {};
      const checks = {};
      for (const it of list) checks[it.id] = !!(o.checks && o.checks[it.id]);
      return { done: !!o.done, checks };
    }
    const checks = {};
    for (const it of list) checks[it.id] = !!it.done;
    return { done: !!task.done, checks };
  }

  function progress(task, iso) {
    const st = occState(task, iso);
    const total = (task.checklist || []).length;
    const done = Object.values(st.checks).filter(Boolean).length;
    return { total, done, isDone: st.done };
  }

  /** Ocurrencias en una fecha: primero las sin hora, después por hora (y por título). */
  function tasksOn(tasks, iso) {
    return tasks
      .filter((t) => occursOn(t, iso))
      .sort((a, b) => (a.time ? 1 : 0) - (b.time ? 1 : 0) || timeToMin(a.time) - timeToMin(b.time) || a.title.localeCompare(b.title, 'es'));
  }

  return { pad, toISO, fromISO, addDays, mondayOf, timeToMin, occursOn, occState, progress, tasksOn };
});
