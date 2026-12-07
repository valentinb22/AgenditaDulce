/* Almacén de datos compartido: el de Windows (src/main/store.js, archivo JSON) y el de Android
   (src/renderer/platform-mobile.js, Preferences) son esta misma clase con otra forma de guardar.
   UMD mínimo: en Node module.exports, en el navegador window.StoreCore. */
(function (root, factory) {
  const isNode = typeof module === 'object' && module.exports;
  const api = factory(isNode ? require('./occ') : root.Occ, isNode ? require('./tasks') : root.Tasks);
  if (isNode) module.exports = api;
  else root.StoreCore = api;
})(typeof self !== 'undefined' ? self : this, function (Occ, Tasks) {
  'use strict';

  const TOMB_DAYS = 120; // las marcas de "borrada" se olvidan después de 4 meses
  const FUTURE_MS = 24 * 3600 * 1000; // lo mismo que aceptan las reglas de Firestore (firestore.rules)

  function defaultData() {
    return { version: 2, tasks: [], tombstones: {}, notified: {}, settings: Tasks.defaultSettings() };
  }

  /** Datos leídos (o null la primera vez) -> datos limpios. seedDate: fecha de las tareas de ejemplo. */
  function loadData(raw, { seedDate = null } = {}) {
    if (!raw) {
      const d = defaultData();
      if (seedDate) d.tasks.push(...Tasks.seedTasks(seedDate));
      return d;
    }
    const d = Object.assign(defaultData(), raw);
    d.version = 2;
    d.settings = Tasks.cleanSettings(raw.settings);
    d.tasks = (raw.tasks || []).map(Tasks.normalizeTask);
    d.notified = raw.notified && typeof raw.notified === 'object' ? raw.notified : {};
    const limit = Date.now() - TOMB_DAYS * 24 * 3600 * 1000;
    d.tombstones = {};
    for (const [id, at] of Object.entries(raw.tombstones || {})) if (Number(at) > limit) d.tombstones[id] = Number(at);
    return d;
  }

  class StoreCore {
    constructor(data) {
      this.data = data;
      this.listeners = new Set();
    }

    /** Guarda en disco/almacenamiento. Lo implementa cada plataforma. */
    persist() {}

    /** meta: { origin: 'local' | 'remote', ids: [...] } — llega a los oyentes (la sincronización no hace eco). */
    commit(meta = { origin: 'local' }) {
      this.persist();
      for (const fn of this.listeners) {
        try { fn(this.data, meta); } catch (e) { console.error(e); }
      }
    }

    onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

    /** Lo que ve la interfaz (sin claves internas de notificación). */
    publicState() {
      return { tasks: this.data.tasks, settings: this.data.settings, tombstones: this.data.tombstones };
    }

    getTask(id) { return this.data.tasks.find((t) => t.id === id); }

    saveTask(input) {
      const task = Tasks.saveTask(this.data.tasks, input);
      delete this.data.tombstones[task.id];
      this.commit({ origin: 'local', ids: [task.id] });
      return task;
    }

    deleteTask(id) {
      const t = this.getTask(id);
      this.data.tasks = this.data.tasks.filter((x) => x.id !== id);
      this.data.tombstones[id] = Tasks.stamp(Math.max(t ? t.updatedAt : 0, this.data.tombstones[id] || 0));
      this.commit({ origin: 'local', ids: [id] });
    }

    setDone(id, date, done) {
      const t = this.getTask(id);
      if (!t) return;
      Tasks.setDone(t, date, done);
      this.commit({ origin: 'local', ids: [id] });
    }

    setCheck(id, date, itemId, done) {
      const t = this.getTask(id);
      if (!t || !Tasks.setCheck(t, date, itemId, done)) return;
      this.commit({ origin: 'local', ids: [id] });
    }

    setSettings(patch) {
      const eggs = Tasks.applySettings(this.data.settings, patch || {});
      this.commit({ origin: 'local', ids: [], settings: true, eggs });
    }

    /**
     * Cambios que llegan de la nube: { upserts: [tarea], deletes: [{ id, updatedAt }], eggs }.
     * Gana el más nuevo; una tarea borrada no revive con una edición más vieja.
     * Devuelve los ids que cambiaron (y avisa a los oyentes con origin 'remote').
     */
    applyRemote({ upserts = [], deletes = [], eggs = null, fixClock = false } = {}) {
      const changed = [];
      const tasks = this.data.tasks;
      const tombs = this.data.tombstones;
      // fixClock: cambios hechos con el reloj adelantado más de un día (la nube no los acepta)
      // pasan a "ahora", así se pueden subir apenas el reloj esté bien.
      if (fixClock) {
        const now = Date.now();
        const limit = now + FUTURE_MS;
        for (const t of tasks) if (t.updatedAt > limit) { t.updatedAt = now; changed.push(t.id); }
        for (const [id, at] of Object.entries(tombs)) if (at > limit) { tombs[id] = now; changed.push(id); }
      }
      for (const raw of upserts) {
        if (!raw || typeof raw.id !== 'string') continue;
        const r = Tasks.normalizeTask(raw);
        if ((tombs[r.id] || 0) >= r.updatedAt) continue;
        const i = tasks.findIndex((t) => t.id === r.id);
        if (i === -1) { tasks.push(r); delete tombs[r.id]; changed.push(r.id); }
        else if (Tasks.newer(r, tasks[i])) { tasks[i] = r; changed.push(r.id); }
      }
      for (const d of deletes) {
        if (!d || typeof d.id !== 'string') continue;
        const at = Number(d.updatedAt) || 0;
        const i = tasks.findIndex((t) => t.id === d.id);
        if (i !== -1 && tasks[i].updatedAt <= at) { tasks.splice(i, 1); changed.push(d.id); }
        if (i === -1 || tasks.findIndex((t) => t.id === d.id) === -1) tombs[d.id] = Math.max(tombs[d.id] || 0, at);
      }
      let eggsChanged = false;
      if (eggs) {
        const merged = Tasks.mergeEggs(this.data.settings.eggs, eggs);
        if (!Tasks.sameEggs(merged, this.data.settings.eggs)) {
          this.data.settings.eggs = Object.assign({}, this.data.settings.eggs, merged);
          eggsChanged = true;
        }
      }
      if (changed.length || eggsChanged) this.commit({ origin: 'remote', ids: changed, eggs: eggsChanged });
      return changed;
    }

    wasNotified(key) { return !!this.data.notified[key]; }

    markNotified(key) {
      this.data.notified[key] = Date.now();
      // Se olvidan las claves de más de 3 días.
      const limit = Date.now() - 3 * 24 * 3600 * 1000;
      for (const [k, v] of Object.entries(this.data.notified)) if (v < limit) delete this.data.notified[k];
      this.persist(); // no hace falta avisar a la UI
    }
  }

  return { StoreCore, defaultData, loadData };
});
