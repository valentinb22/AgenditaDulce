/* Sincronización con Firebase (Auth con correo + Cloud Firestore).
   Se empaqueta con esbuild en src/renderer/vendor/firebase-sync.js (npm run build:web) y lo usan
   igual la app de Windows y la de Android: habla con el almacén local solo por window.api
   (getState, applyRemote, onState). El almacén local sigue siendo la fuente de verdad: la nube
   es una copia que se junta con él.

   Modelo:  users/{uid}/tasks/{taskId}  la tarea completa + updatedAt (ms) + serverUpdatedAt
                                        (o { id, deleted: true, updatedAt } si se borró)
            users/{uid}/meta/settings   { eggs: { birthdayCelebrated, valentineCelebrated } }
   Gana el cambio más nuevo por tarea (updatedAt). Las reglas de Firestore rechazan una escritura
   más vieja que la guardada, así que un cambio hecho sin conexión nunca pisa uno posterior. */
import { initializeApp } from 'firebase/app';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, connectAuthEmulator,
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, signOut,
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentSingleTabManager, connectFirestoreEmulator,
  collection, doc, onSnapshot, setDoc, serverTimestamp, disableNetwork, enableNetwork,
  waitForPendingWrites, getDocFromServer,
} from 'firebase/firestore';

const FIRST_SERVER_WAIT = 10000; // primera vez en una cuenta: espera a ver la nube (máx. 10 s)
const RETRY_MS = 60000; // con error (no de permisos), se reintenta solo cada minuto

const api = () => window.api;
const listeners = new Set();
let auth = null;
let db = null;
let user = null;
let session = null; // sincronización en curso de la cuenta activa
let lastError = null;
let lastSync = 0;
let status = 'loading';
let authKnown = false; // hasta que Firebase diga si hay sesión guardada

function emit() {
  const st = getState();
  for (const fn of listeners) { try { fn(st); } catch (e) { console.error(e); } }
}

function getState() {
  const error = session && session.rejected.size && !session.failed ? 'rejected' : lastError;
  return { status, user: user ? { uid: user.uid, email: user.email } : null, lastSync, error };
}

function computeStatus() {
  let next;
  if (!authKnown) next = 'loading';
  else if (!user) next = 'signed-out';
  else if (!session) next = 'syncing';
  // Error de la nube (reglas, sesión vencida) o cambios rechazados: se dice claro, sin ruedita eterna.
  else if (session.failed || session.rejected.size) next = 'error';
  else if (!navigator.onLine || session.offline || (session.serverSeen && session.fromCache)) next = 'offline';
  else if (!session.ready || session.pending > 0 || !session.serverSeen) next = 'syncing';
  else next = 'synced';
  if (next === 'synced' && status !== 'synced') lastSync = Date.now();
  if (next === 'synced') lastSync = Date.now();
  if (next !== status) { status = next; emit(); }
  else if (next === 'synced') emit();
}

const tasksCol = (uid) => collection(db, 'users', uid, 'tasks');
const metaDoc = (uid) => doc(db, 'users', uid, 'meta', 'settings');
const mergedKey = (uid) => `tf-sync-merged:${uid}`;
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* nada */ } };

/** Tarea -> documento de Firestore. */
function toDoc(t) {
  return {
    id: t.id, date: t.date, time: t.time, title: t.title, note: t.note || '', color: t.color,
    checklist: (t.checklist || []).map((i) => ({ id: i.id, text: i.text, done: !!i.done })),
    reminderMinutes: t.reminderMinutes === undefined ? null : t.reminderMinutes,
    repeatWeekly: !!t.repeatWeekly, done: !!t.done, occurrences: t.occurrences || {},
    updatedAt: t.updatedAt, deleted: false, serverUpdatedAt: serverTimestamp(),
  };
}

class Session {
  constructor(u) {
    this.uid = u.uid;
    this.known = new Map(); // id -> updatedAt que ya está en la nube (visto o subido)
    this.pending = 0;
    this.ready = false;
    this.serverSeen = false;
    this.fromCache = true;
    this.offline = false;
    this.firstMerge = !lsGet(mergedKey(u.uid));
    this.started = Date.now();
    this.remoteEggs = null;
    this.stopped = false;
    this.unsubs = [];
    this.failed = null; // código del error que cortó la escucha de la nube
    this.rejected = new Set(); // tareas que la nube rechazó sin tener una versión más nueva
  }

  start() {
    this.unsubs.push(onSnapshot(tasksCol(this.uid), { includeMetadataChanges: true }, (snap) => this.onTasks(snap), (err) => this.onError(err)));
    this.unsubs.push(onSnapshot(metaDoc(this.uid), (snap) => this.onMeta(snap), (err) => this.onError(err)));
    const off = api().onState((s) => { if (this.ready && !this.stopped) this.pushLocal(s); });
    if (typeof off === 'function') this.unsubs.push(off);
    // Primera vez sin poder ver la nube: a los 10 s se junta igual con lo que haya.
    this.waitTimer = setTimeout(() => { if (!this.ready && this.lastSnap) this.onTasks(this.lastSnap); }, FIRST_SERVER_WAIT + 50);
  }

  stop() {
    this.stopped = true;
    clearTimeout(this.waitTimer);
    clearTimeout(this.retryTimer);
    this.unsubs.forEach((u) => { try { u(); } catch { /* nada */ } });
    this.unsubs = [];
  }

  /** Error de una escucha (la escucha queda cortada): estado "error" y reintento. */
  onError(err) {
    if (this.stopped) return;
    console.warn('[sync]', err && err.code, err && err.message);
    lastError = err && err.code ? err.code : 'error';
    this.failed = lastError;
    // Sin permiso (reglas sin publicar, sesión vencida) no se insiste solo: se reintenta al volver
    // a la app, al volver internet o con «Reintentar». Otros errores: cada minuto.
    if (lastError !== 'permission-denied' && lastError !== 'unauthenticated') {
      clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(() => { if (session === this) retry(); }, RETRY_MS);
    }
    computeStatus();
  }

  async onTasks(snap) {
    if (this.stopped) return;
    this.lastSnap = snap;
    this.fromCache = snap.metadata.fromCache;
    if (!this.fromCache) this.serverSeen = true;
    if (!this.ready) {
      // La primera vez en esta cuenta se espera a la nube para no subir repetidas las tareas de ejemplo.
      if (this.firstMerge && !this.serverSeen && Date.now() - this.started < FIRST_SERVER_WAIT) { computeStatus(); return; }
      if (this.merging) return;
      this.merging = true;
      try { await this.initialMerge(snap); } finally { this.merging = false; }
      computeStatus();
      return;
    }
    const upserts = [];
    const deletes = [];
    for (const ch of snap.docChanges({ includeMetadataChanges: true })) {
      if (ch.type === 'removed' || ch.doc.metadata.hasPendingWrites) continue;
      this.collect(ch.doc.data(), upserts, deletes);
    }
    if (upserts.length || deletes.length) await api().applyRemote({ upserts, deletes });
    computeStatus();
  }

  collect(d, upserts, deletes) {
    if (!d || typeof d.id !== 'string') return;
    const at = Number(d.updatedAt) || 0;
    this.known.set(d.id, Math.max(this.known.get(d.id) || 0, at));
    if (d.deleted) deletes.push({ id: d.id, updatedAt: at });
    else upserts.push(d);
  }

  async initialMerge(snap) {
    const upserts = [];
    const deletes = [];
    snap.docs.forEach((ds) => { if (!ds.metadata.hasPendingWrites) this.collect(ds.data(), upserts, deletes); });
    if (this.firstMerge) {
      // Tareas de ejemplo sin tocar de este dispositivo que la cuenta ya tiene (con otro id, p. ej.
      // creadas otro día en la compu): no se suben, así no aparecen dos veces.
      const local = await api().getState();
      const titles = new Set(upserts.map((d) => d.title));
      for (const t of local.tasks) {
        if (this.known.has(t.id) || !titles.has(t.title) || !window.Tasks.isPristineSeed(t)) continue;
        deletes.push({ id: t.id, updatedAt: t.updatedAt });
        this.known.set(t.id, t.updatedAt);
      }
    }
    // fixClock: lo que quedó con fecha de más de un día en el futuro (reloj adelantado, ya corregido)
    // pasa a "ahora" para poder subirse.
    const res = await api().applyRemote({ upserts, deletes, fixClock: true });
    if (this.stopped) return;
    this.ready = true;
    clearTimeout(this.waitTimer);
    lsSet(mergedKey(this.uid), String(Date.now()));
    this.pushLocal(res && res.state ? res.state : await api().getState());
  }

  /** Sube lo local que es más nuevo que lo que hay en la nube. */
  pushLocal(state) {
    if (!state || !Array.isArray(state.tasks)) return;
    for (const t of state.tasks) {
      if ((t.updatedAt || 0) > (this.known.get(t.id) || 0)) this.write(t.id, toDoc(t), t.updatedAt);
    }
    for (const [id, at] of Object.entries(state.tombstones || {})) {
      if (at > (this.known.get(id) || 0)) this.write(id, { id, deleted: true, updatedAt: at, serverUpdatedAt: serverTimestamp() }, at);
    }
    const eggs = state.settings && state.settings.eggs;
    if (eggs && this.remoteEggs !== null && !window.Tasks.sameEggs(window.Tasks.mergeEggs(this.remoteEggs, eggs), this.remoteEggs)) {
      const merged = window.Tasks.mergeEggs(this.remoteEggs, eggs);
      this.remoteEggs = merged;
      this.track(setDoc(metaDoc(this.uid), { eggs: merged, updatedAt: Date.now() }));
    }
  }

  write(id, data, at) {
    this.known.set(id, at);
    this.track(setDoc(doc(tasksCol(this.uid), id), data), id, at);
  }

  /** Cuenta las escrituras que la nube todavía no confirmó (sin conexión quedan en cola). */
  track(promise, id, at) {
    this.pending += 1;
    computeStatus();
    return promise.catch((err) => {
      // permission-denied: normalmente la nube ya tenía algo más nuevo (gana el más nuevo) y la copia
      // local de Firestore vuelve sola a lo de la nube. Si no (p. ej. el reloj de este dispositivo
      // está adelantado más de un día), se avisa en vez de quedar "sincronizado" sin subir nada.
      if (err && err.code === 'permission-denied') { if (id) this.checkRejected(id, at); }
      else if (!this.stopped) {
        console.warn('[sync] escritura', err && err.code, err && err.message);
        lastError = err && err.code ? err.code : 'error';
      }
    }).finally(() => { this.pending -= 1; computeStatus(); });
  }

  /** ¿La nube rechazó este cambio porque tenía uno más nuevo (normal) o por otra cosa? */
  async checkRejected(id, at) {
    try {
      const s = await getDocFromServer(doc(tasksCol(this.uid), id));
      const remoteAt = s.exists() ? Number(s.data().updatedAt) || 0 : 0;
      if (this.stopped) return;
      if (remoteAt < at) { console.warn('[sync] la nube rechazó', id); this.rejected.add(id); }
      else this.known.set(id, Math.max(this.known.get(id) || 0, remoteAt));
    } catch (err) {
      if (!this.stopped && err && err.code === 'permission-denied') this.onError(err);
    }
    computeStatus();
  }

  async onMeta(snap) {
    if (this.stopped) return;
    const remote = snap.exists() ? window.Tasks.cleanEggs((snap.data() || {}).eggs) : {};
    const first = this.remoteEggs === null;
    this.remoteEggs = remote;
    if (Object.keys(remote).length) await api().applyRemote({ eggs: remote });
    if (first && this.ready) this.pushLocal(await api().getState());
  }
}

/** Vuelve a empezar la sincronización de la cuenta activa (después de un error). */
function retry() {
  if (!user) return;
  lastError = null;
  startSession(user);
}

function startSession(u) {
  if (session) session.stop();
  session = null;
  if (!u) { computeStatus(); return; }
  session = new Session(u);
  session.start();
  computeStatus();
}

/** opts: { emulator: { host } } para usar los emuladores locales. */
function init(config, opts = {}) {
  if (auth) return window.TFSync;
  const app = initializeApp(config);
  auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  auth.languageCode = 'es';
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentSingleTabManager() }) });
  if (opts.emulator) {
    const host = opts.emulator.host || '127.0.0.1';
    connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, host, 8080);
  }
  const retryIfFailed = () => { if (status === 'error') retry(); else computeStatus(); };
  window.addEventListener('online', retryIfFailed);
  window.addEventListener('offline', computeStatus);
  // Al volver a la app (Android: desde segundo plano) se reintenta si había quedado con error.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) retryIfFailed(); });
  onAuthStateChanged(auth, (u) => {
    user = u || null;
    authKnown = true;
    lastError = null;
    startSession(user);
    emit();
  });
  return window.TFSync;
}

window.TFSync = {
  init,
  get state() { return getState(); },
  onChange(fn) { listeners.add(fn); fn(getState()); return () => listeners.delete(fn); },
  signIn: (email, password) => signInWithEmailAndPassword(auth, String(email).trim(), password),
  signUp: (email, password) => createUserWithEmailAndPassword(auth, String(email).trim(), password),
  resetPassword: (email) => sendPasswordResetEmail(auth, String(email).trim()),
  signOut: async () => { startSession(null); await signOut(auth); },
  retry,
  /** Solo para pruebas automáticas. */
  __test: {
    goOffline: async () => { if (session) session.offline = true; await disableNetwork(db); computeStatus(); },
    goOnline: async () => { if (session) session.offline = false; await enableNetwork(db); computeStatus(); },
    flush: () => waitForPendingWrites(db),
    info: () => (session ? { ready: session.ready, pending: session.pending, serverSeen: session.serverSeen, fromCache: session.fromCache, known: session.known.size, failed: session.failed, rejected: [...session.rejected] } : null),
  },
};
