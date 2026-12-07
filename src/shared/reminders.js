/* Avisos compartidos: texto de la notificación y qué ocurrencias avisar (Windows y Android).
   UMD mínimo: en Node module.exports, en el navegador window.Reminders. */
(function (root, factory) {
  const isNode = typeof module === 'object' && module.exports;
  const api = factory(isNode ? require('./occ') : root.Occ);
  if (isNode) module.exports = api;
  else root.Reminders = api;
})(typeof self !== 'undefined' ? self : this, function (Occ) {
  'use strict';

  const WINDOW_MS = 2 * 60 * 1000; // se avisa si el momento pasó hace menos de ~2 min
  const timeFmt = new Intl.DateTimeFormat('es-AR', { hour: 'numeric', minute: '2-digit', hour12: true });

  function formatTime(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    return timeFmt.format(new Date(2000, 0, 1, h, m));
  }

  function bodyFor(task, date) {
    const p = Occ.progress(task, date);
    const pending = p.total - p.done;
    let tail;
    if (p.total > 0 && pending > 0) tail = pending === 1 ? '1 paso pendiente' : `${pending} pasos pendientes`;
    else if (task.reminderMinutes === 60) tail = 'empieza en 1 hora';
    else if (task.reminderMinutes) tail = `empieza en ${task.reminderMinutes} min`;
    else tail = 'es ahora';
    return `${formatTime(task.time)} · ${tail}`;
  }

  /** Momento del aviso de una ocurrencia. */
  function reminderAt(task, day) {
    const [h, m] = task.time.split(':').map(Number);
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m - task.reminderMinutes);
  }

  const hasReminder = (t) => !!t.time && t.reminderMinutes !== null && t.reminderMinutes !== undefined;

  /**
   * Avisos que tocan ahora (Windows revisa cada 30 s). Se miran las ocurrencias de ayer, hoy y
   * mañana: un aviso "15 min antes" de una tarea a las 00:05 cae el día anterior (23:50), y uno
   * de las 23:59 puede caer en la ventana de gracia ya pasada la medianoche.
   */
  function dueReminders(tasks, now = new Date()) {
    const out = [];
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (const offset of [-1, 0, 1]) {
      const day = Occ.addDays(base, offset);
      const date = Occ.toISO(day);
      for (const task of Occ.tasksOn(tasks, date)) {
        if (!hasReminder(task)) continue;
        if (Occ.occState(task, date).done) continue;
        const diff = now - reminderAt(task, day);
        if (diff < 0 || diff > WINDOW_MS) continue;
        out.push({ task, date });
      }
    }
    return out;
  }

  /**
   * Próximos avisos a programar de antemano (Android): ocurrencias pendientes con aviso en los
   * próximos `days` días, en orden, como mucho `cap`.
   */
  function upcomingReminders(tasks, now = new Date(), { days = 14, cap = 60 } = {}) {
    const out = [];
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (let offset = 0; offset <= days; offset++) {
      const day = Occ.addDays(base, offset);
      const date = Occ.toISO(day);
      for (const task of Occ.tasksOn(tasks, date)) {
        if (!hasReminder(task) || Occ.occState(task, date).done) continue;
        const at = reminderAt(task, day);
        if (at <= now) continue;
        out.push({ task, date, at });
      }
    }
    out.sort((a, b) => a.at - b.at);
    return out.slice(0, cap);
  }

  /** Id numérico estable (31 bits) para la notificación de una ocurrencia. */
  function notifId(taskId, date) {
    let h = 2166136261;
    const s = `${taskId}|${date}`;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 1) || 1;
  }

  return { formatTime, bodyFor, dueReminders, upcomingReminders, notifId, reminderAt };
});
