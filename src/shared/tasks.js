/* Reglas de datos compartidas (proceso principal de Windows, app de Android y sincronización):
   normalizar tareas, tareas de ejemplo, tildar pasos, marcar hechas, ajustes y fusión de cambios.
   UMD mínimo como occ.js: en Node module.exports, en el navegador window.Tasks.
   Una sola copia de estas reglas = la compu y el celu nunca se comportan distinto. */
(function (root, factory) {
  const isNode = typeof module === 'object' && module.exports;
  const api = factory(isNode ? require('./occ') : root.Occ, isNode ? require('./themes') : root.Themes);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Tasks = api;
})(typeof self !== 'undefined' ? self : this, function (Occ, Themes) {
  'use strict';

  const COLORS = ['rosa', 'lavanda', 'menta', 'manteca', 'cielo', 'durazno'];
  const REMINDERS = [0, 5, 10, 15, 30, 60];
  const THEMES = Themes.IDS;
  const EGG_KEYS = ['birthdayCelebrated', 'mothersDayCelebrated'];
  // Secretitos: las sorpresas que mami puede descubrir (la hoja de Ajustes las lista en este orden).
  const SECRETS = ['corazon', 'mami', 'cumple', 'madre', 'deseo', 'sandia'];
  /** Une listas de secretitos: solo ids conocidos, sin repetir, en el orden en que se descubrieron. */
  function addFound(list, more) {
    const out = [];
    for (const id of [].concat(Array.isArray(list) ? list : [], Array.isArray(more) ? more : [])) {
      if (SECRETS.includes(id) && !out.includes(id)) out.push(id);
    }
    return out;
  }

  /** Id corto al azar (12 hex). Usa crypto de la plataforma (navegador, Electron y Node ≥ 19). */
  function uid() {
    const a = new Uint8Array(6);
    globalThis.crypto.getRandomValues(a);
    return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  /** Marca de tiempo de un cambio: siempre crece para la misma tarea (aunque el reloj dé un salto atrás). */
  function stamp(prev) {
    return Math.max(Date.now(), (Number(prev) || 0) + 1);
  }

  // Tareas de ejemplo de la primera vez (hoy, sin repetir, aviso a la hora).
  const SEED = [
    {
      time: '10:00', color: 'menta', title: 'Regar las plantas 🌱',
      steps: ['Regar las de adentro', 'Regar las del balcón', 'Sacar las hojitas secas', 'Darles un poquito de amor'],
    },
    {
      time: '15:00', color: 'rosa', title: 'Llamar a mi hijo 💕',
      steps: ['Prepararme un mate', 'Llamarlo', 'Contarle cómo estoy', 'Mandarle un beso grande'],
    },
    {
      time: '18:30', color: 'durazno', title: 'Comprar una sandía 🍉',
      steps: ['Ir a la verdulería', 'Elegir la más pesada', 'Ponerla en la heladera', 'Comerla fresquita'],
    },
  ];

  /**
   * Las tres tareas de ejemplo para `dateISO`. Los ids dependen solo de la fecha
   * (seed-AAAA-MM-DD-n): si la compu y el celu las crean el mismo día, al sincronizar
   * son la misma tarea y no aparecen repetidas.
   */
  function seedTasks(dateISO) {
    return SEED.map((s, n) => normalizeTask({
      id: `seed-${dateISO}-${n + 1}`,
      date: dateISO,
      time: s.time,
      title: s.title,
      note: '',
      color: s.color,
      checklist: s.steps.map((text, k) => ({ id: `seed-${dateISO}-${n + 1}-${k + 1}`, text, done: false })),
      reminderMinutes: 0,
      repeatWeekly: false,
      done: false,
      updatedAt: 1,
    }));
  }

  /** ¿Es una tarea de ejemplo que nadie tocó? (para no duplicarla al juntar dos dispositivos) */
  function isPristineSeed(t) {
    const s = SEED.find((x) => x.title === t.title);
    if (!s || t.time !== s.time || t.color !== s.color || t.note || t.done || t.repeatWeekly || t.reminderMinutes !== 0) return false;
    if (Object.keys(t.occurrences || {}).length) return false;
    const list = t.checklist || [];
    return list.length === s.steps.length && list.every((it, i) => it.text === s.steps[i] && !it.done);
  }

  /** Valida y limpia una tarea (venga de la interfaz, del archivo o de la nube). */
  function normalizeTask(t) {
    const out = {};
    out.id = typeof t.id === 'string' && t.id ? t.id.slice(0, 64) : uid();
    out.date = /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : Occ.toISO(new Date());
    out.time = /^([01]\d|2[0-3]):[0-5]\d$/.test(t.time) ? t.time : ''; // '' = sin hora
    out.title = String(t.title || '').trim().slice(0, 120) || 'Sin título';
    out.note = String(t.note || '').slice(0, 2000);
    out.color = COLORS.includes(t.color) ? t.color : 'rosa';
    // Ícono elegido (id de task-icons.js); '' = el sticker de su color (tareas de antes).
    out.icon = typeof t.icon === 'string' && /^[a-z0-9-]{1,32}$/.test(t.icon) ? t.icon : '';
    out.checklist = Array.isArray(t.checklist)
      ? t.checklist
          .filter((i) => i && String(i.text || '').trim())
          .slice(0, 50)
          .map((i) => ({ id: typeof i.id === 'string' && i.id ? i.id.slice(0, 64) : uid(), text: String(i.text).trim().slice(0, 200), done: !!i.done }))
      : [];
    out.reminderMinutes = out.time && REMINDERS.includes(t.reminderMinutes) ? t.reminderMinutes : null; // sin hora, sin aviso
    out.repeatWeekly = !!t.repeatWeekly;
    out.done = !!t.done;
    out.occurrences = {};
    if (t.occurrences && typeof t.occurrences === 'object') {
      for (const [k, o] of Object.entries(t.occurrences)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !o || typeof o !== 'object') continue;
        const checks = {};
        if (o.checks && typeof o.checks === 'object') for (const [ck, cv] of Object.entries(o.checks)) checks[String(ck).slice(0, 64)] = !!cv;
        out.occurrences[k] = { done: !!o.done, checks };
      }
    }
    // Tareas viejas (antes de sincronizar) quedan como "muy antiguas": cualquier cambio real les gana.
    out.updatedAt = Number.isFinite(t.updatedAt) && t.updatedAt > 0 ? Math.floor(t.updatedAt) : 1;
    return out;
  }

  /** Guarda (crea o edita) una tarea en la lista. Devuelve la tarea guardada. */
  function saveTask(tasks, input) {
    const existing = input.id ? tasks.find((t) => t.id === input.id) : null;
    const task = normalizeTask(Object.assign({}, existing || {}, input, existing ? { occurrences: existing.occurrences } : {}));
    task.updatedAt = stamp(existing && existing.updatedAt);
    if (existing) {
      // Si se quitaron pasos, se limpian sus marcas en las ocurrencias.
      const ids = new Set(task.checklist.map((i) => i.id));
      for (const occ of Object.values(task.occurrences)) {
        if (occ && occ.checks) for (const k of Object.keys(occ.checks)) if (!ids.has(k)) delete occ.checks[k];
      }
      Object.assign(existing, task);
      return existing;
    }
    tasks.push(task);
    return task;
  }

  function occ(task, date) {
    if (!task.occurrences[date]) task.occurrences[date] = { done: false, checks: {} };
    return task.occurrences[date];
  }

  function setDone(task, date, done) {
    if (task.repeatWeekly) occ(task, date).done = !!done;
    else task.done = !!done;
    task.updatedAt = stamp(task.updatedAt);
  }

  /** Tildar un paso. Completar todos marca la tarea como hecha; destildar uno la reabre. */
  function setCheck(task, date, itemId, done) {
    const item = task.checklist.find((i) => i.id === itemId);
    if (!item) return false;
    if (task.repeatWeekly) occ(task, date).checks[itemId] = !!done;
    else item.done = !!done;
    const st = Occ.occState(task, date);
    const all = task.checklist.length > 0 && task.checklist.every((i) => st.checks[i.id]);
    if (task.repeatWeekly) occ(task, date).done = all ? true : (done ? st.done : false);
    else task.done = all ? true : (done ? task.done : false);
    task.updatedAt = stamp(task.updatedAt);
    return true;
  }

  function defaultSettings() {
    return { theme: Themes.DEFAULT, notificationsPaused: false, trayHintShown: false, soundsOn: true, eggs: {}, found: [] };
  }

  /** Ajustes guardados -> ajustes limpios (un tema viejo o desconocido vuelve al de por defecto). */
  function cleanSettings(raw) {
    const s = Object.assign(defaultSettings(), raw || {});
    if (!THEMES.includes(s.theme)) s.theme = Themes.DEFAULT;
    s.found = addFound(s.found);
    return s;
  }

  function cleanEggs(e) {
    const out = {};
    for (const k of EGG_KEYS) if (e && /^\d{4}$/.test(String(e[k]))) out[k] = String(e[k]);
    return out;
  }

  /** Aplica un parche de ajustes. Devuelve true si cambió algo que se sincroniza (las sorpresas). */
  function applySettings(s, patch) {
    if ('theme' in patch && THEMES.includes(patch.theme)) s.theme = patch.theme;
    if ('notificationsPaused' in patch) s.notificationsPaused = !!patch.notificationsPaused;
    if ('trayHintShown' in patch) s.trayHintShown = !!patch.trayHintShown;
    if ('soundsOn' in patch) s.soundsOn = !!patch.soundsOn;
    if (Array.isArray(patch.found)) s.found = addFound(s.found, patch.found); // solo suma, nunca borra
    // Sorpresas: año en que ya se festejó cada día especial (para festejar una vez por año).
    if (patch.eggs && typeof patch.eggs === 'object') {
      const e = Object.assign({}, s.eggs);
      for (const k of EGG_KEYS) {
        if (k in patch.eggs) e[k] = /^\d{4}$/.test(String(patch.eggs[k])) ? String(patch.eggs[k]) : null;
      }
      s.eggs = e;
      return true;
    }
    return false;
  }

  /** Une dos juegos de "ya festejado": por cada día especial, el año más reciente. */
  function mergeEggs(a, b) {
    const out = cleanEggs(a);
    const other = cleanEggs(b);
    for (const k of EGG_KEYS) if (other[k] && (!out[k] || other[k] > out[k])) out[k] = other[k];
    return out;
  }
  const sameEggs = (a, b) => JSON.stringify(cleanEggs(a)) === JSON.stringify(cleanEggs(b));

  /** Gana el cambio más nuevo (por updatedAt). Empate: se queda la local. */
  const newer = (remote, local) => !local || (remote.updatedAt || 0) > (local.updatedAt || 0);

  return {
    COLORS, REMINDERS, THEMES, EGG_KEYS, SECRETS, SEED, addFound,
    uid, stamp, seedTasks, isPristineSeed, normalizeTask, saveTask, setDone, setCheck,
    defaultSettings, cleanSettings, applySettings, mergeEggs, sameEggs, cleanEggs, newer,
  };
});
