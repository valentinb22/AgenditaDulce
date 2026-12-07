/* Agendita Dulce en Android (Capacitor): arma window.api con la MISMA forma que el puente de
   Electron (src/preload.js), así la interfaz es una sola para los dos.
   - Datos: StoreCore (src/shared/store-core.js, las mismas reglas que en Windows) guardado en
     @capacitor/preferences (clave "agenditadulce").
   - Avisos: @capacitor/local-notifications. Con cada cambio se reprograman las ocurrencias de
     los próximos 14 días (máx. 60) en el canal "Recordatorios"; al tocar uno se abre esa tarea.
   - Botón atrás, barra de estado pastel, vibración al tildar y pantalla de inicio.
   Los plugins llegan en window.TFNative (native-bridge.js, empaquetado por build-mobile). */
(function () {
  'use strict';
  if (window.api) return; // Electron ya trae su propio puente

  const N = window.TFNative || {};
  const { StoreCore, loadData } = window.StoreCore;
  const Occ = window.Occ;
  const R = window.Reminders;
  const KEY = 'agenditadulce';
  const CHANNEL = 'recordatorios';
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const subs = { state: new Set(), open: new Set(), sound: new Set() };
  const later = (fn) => setTimeout(fn, 0);
  let core = null;
  let uiReady = false;
  let pendingOpen = null;
  let notifAllowed = null; // null = todavía no se sabe
  let writing = Promise.resolve();

  const prefsGet = async (k) => { try { const r = await N.Preferences.get({ key: k }); return r ? r.value : null; } catch { return null; } };
  const prefsSet = (k, v) => { writing = writing.then(() => N.Preferences.set({ key: k, value: v })).catch((e) => console.warn('[datos]', e && e.message)); return writing; };

  // ---------- Datos ----------
  const loaded = (async () => {
    let raw = null;
    const text = await prefsGet(KEY);
    if (text) {
      try { raw = JSON.parse(text); } catch (e) {
        console.error('[datos] JSON inválido, se guarda una copia', e.message);
        await prefsSet(`${KEY}.danado-${Date.now()}`, text);
      }
    }
    core = new StoreCore(loadData(raw, { seedDate: raw ? null : Occ.toISO(new Date()) }));
    core.persist = () => { prefsSet(KEY, JSON.stringify(core.data)); };
    if (!raw) core.persist();
    core.onChange((_d, meta) => {
      const s = Object.assign(clone(core.publicState()), { change: meta || null });
      later(() => subs.state.forEach((fn) => fn(s)));
      applyStatusBar();
      scheduleReminders();
    });
    return core;
  })();

  const pub = () => clone(core.publicState());
  const withCore = (fn) => loaded.then(fn);

  // ---------- Barras del sistema: del color de fondo del tema (oscuras solo en "noche") ----------
  let barsKey = '';
  function applyStatusBar() {
    if (!N.SystemBars || !core) return;
    const t = window.Themes.get(core.data.settings.theme);
    const color = t.colors.bg;
    const key = `${color}|${t.dark}`;
    if (key === barsKey) return;
    barsKey = key;
    N.SystemBars.set({ color, dark: t.dark }).catch(() => { barsKey = ''; });
  }

  // ---------- Avisos ----------
  let schedTimer = null;
  let schedChain = Promise.resolve();
  function scheduleReminders() {
    clearTimeout(schedTimer);
    schedTimer = setTimeout(() => { schedChain = schedChain.then(reschedule).catch((e) => console.warn('[avisos]', e && e.message)); }, 300);
  }
  async function reschedule() {
    const LN = N.LocalNotifications;
    if (!LN || !core) return;
    // Lo hecho en otro dispositivo (al sincronizar) o acá mismo deja de avisarse.
    const pending = await LN.getPending();
    const ids = ((pending && pending.notifications) || []).map((n) => ({ id: n.id }));
    if (ids.length) await LN.cancel({ notifications: ids });
    if (core.data.settings.notificationsPaused || notifAllowed === false) return;
    const list = R.upcomingReminders(core.data.tasks, new Date(), { days: 14, cap: 60 });
    if (!list.length) return;
    await LN.schedule({
      notifications: list.map(({ task, date, at }) => ({
        id: R.notifId(task.id, date),
        title: task.title,
        body: R.bodyFor(task, date),
        largeBody: task.note ? `${R.bodyFor(task, date)}\n${task.note}` : undefined,
        schedule: { at, allowWhileIdle: true },
        channelId: CHANNEL,
        smallIcon: 'ic_stat_heart',
        iconColor: '#DB2777',
        autoCancel: true,
        extra: { id: task.id, date },
      })),
    });
  }

  async function setupNotifications() {
    const LN = N.LocalNotifications;
    if (!LN) return;
    try {
      await LN.createChannel({
        id: CHANNEL,
        name: 'Recordatorios',
        description: 'Avisos de tus tareas a la hora elegida',
        importance: 4,
        visibility: 1,
        sound: 'recordatorio.wav',
        vibration: true,
        lights: true,
        lightColor: '#F9A8D4',
      });
    } catch (e) { console.warn('[avisos] canal', e && e.message); }
    try {
      let p = await LN.checkPermissions();
      if (p.display === 'prompt' || p.display === 'prompt-with-rationale') p = await LN.requestPermissions();
      notifAllowed = p.display === 'granted';
      if (!notifAllowed && !(await prefsGet('tf-notif-denied-told'))) {
        prefsSet('tf-notif-denied-told', '1');
        setTimeout(() => window.TF && window.TF.toast('Sin permiso para avisos: activalo en Ajustes de Android'), 1500);
      }
    } catch { notifAllowed = true; }
    await checkExact();
    scheduleReminders();
  }

  /** Android 12+: sin "alarmas exactas" los avisos pueden llegar unos minutos tarde. */
  async function checkExact(force) {
    const LN = N.LocalNotifications;
    if (!LN || !LN.checkExactNotificationSetting || !notifAllowed) return;
    let st;
    try { st = await LN.checkExactNotificationSetting(); } catch { return; }
    if (!st || st.exact_alarm === 'granted') return;
    if (!force && (await prefsGet('tf-exact-told'))) return;
    prefsSet('tf-exact-told', '1');
    const show = () => {
      if (!window.TF || !window.TF.openSheet || window.TF.sheetMode()) { setTimeout(show, 1500); return; }
      const { icons, flower } = window.Icons;
      window.TF.openSheet('exact', `<div class="d-head c-manteca">
          <span class="d-art" aria-hidden="true">${flower()}</span>
          <h2 id="drawer-title">Avisos a la hora justa</h2>
          <button type="button" class="btn-icon" data-act="close" aria-label="Cerrar">${icons.x}</button></div>
        <div class="d-body"><p>Para que los recordatorios lleguen exactamente a la hora, Android pide activar
          <strong>«Alarmas y recordatorios»</strong> para Agendita Dulce.</p>
          <p class="hint sheet-note">Si no lo activás, los avisos igual llegan, pero pueden atrasarse unos minutos.</p></div>
        <div class="d-foot"><button type="button" class="btn btn-ghost" data-act="close">Ahora no</button>
          <button type="button" class="btn btn-primary" data-exact="open">${icons.bell}Abrir ajustes</button></div>`, null);
    };
    show();
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-exact="open"]')) return;
    if (N.LocalNotifications && N.LocalNotifications.changeExactNotificationSetting) N.LocalNotifications.changeExactNotificationSetting().catch(() => {});
    if (window.TF) window.TF.closeSheet();
  });

  function openFromNotification(extra) {
    if (!extra || !extra.id) return;
    const p = { id: String(extra.id), date: String(extra.date || '') };
    if (uiReady && subs.open.size) subs.open.forEach((fn) => fn(p));
    else pendingOpen = p;
  }

  function setupNative() {
    const LN = N.LocalNotifications;
    if (LN) {
      LN.addListener('localNotificationActionPerformed', (ev) => openFromNotification(ev && ev.notification && ev.notification.extra));
      // Con la app abierta: además del aviso, suena la cajita musical (si los sonidos están activados).
      LN.addListener('localNotificationReceived', () => subs.sound.forEach((fn) => fn('reminder')));
    }
    if (N.App) {
      N.App.addListener('backButton', () => {
        if (window.TF && window.TF.back && window.TF.back()) return;
        N.App.exitApp();
      });
      // Al volver a la app: el permiso de avisos pudo cambiar en Ajustes de Android (sin volver a pedirlo).
      N.App.addListener('appStateChange', async ({ isActive }) => {
        if (!isActive) return;
        if (notifAllowed !== null && N.LocalNotifications) {
          try { notifAllowed = (await N.LocalNotifications.checkPermissions()).display === 'granted'; } catch { /* se deja como estaba */ }
        }
        scheduleReminders();
        checkExact(false);
      });
    }
  }

  // ---------- Puente (misma forma que src/preload.js) ----------
  window.api = {
    platform: 'android',
    getState: () => withCore(pub),
    ready: () => withCore(() => {
      uiReady = true;
      applyStatusBar();
      if (pendingOpen) { const p = pendingOpen; pendingOpen = null; setTimeout(() => subs.open.forEach((fn) => fn(p)), 50); }
      if (N.SplashScreen) N.SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => {});
      setupNotifications();
      return true;
    }),
    saveTask: (task) => withCore(() => {
      if (!task || typeof task !== 'object') throw new Error('Tarea inválida');
      const saved = core.saveTask(task);
      return { state: pub(), task: clone(saved) };
    }),
    deleteTask: (id) => withCore(() => { core.deleteTask(String(id)); return pub(); }),
    setDone: (id, date, done) => withCore(() => { core.setDone(String(id), String(date), !!done); return pub(); }),
    setCheck: (id, date, itemId, done) => withCore(() => { core.setCheck(String(id), String(date), String(itemId), !!done); return pub(); }),
    setSettings: (patch) => withCore(() => {
      core.setSettings(patch || {});
      if (patch && patch.notificationsPaused === false) checkExact(true);
      return pub();
    }),
    applyRemote: (payload) => withCore(() => {
      const p = payload && typeof payload === 'object' ? payload : {};
      const changed = core.applyRemote({
        upserts: Array.isArray(p.upserts) ? p.upserts : [],
        deletes: Array.isArray(p.deletes) ? p.deletes : [],
        eggs: p.eggs && typeof p.eggs === 'object' ? p.eggs : null,
        fixClock: p.fixClock === true,
      });
      return { changed, state: pub() };
    }),
    onState: (cb) => { subs.state.add(cb); return () => subs.state.delete(cb); },
    onOpenTask: (cb) => { subs.open.add(cb); return () => subs.open.delete(cb); },
    onPlaySound: (cb) => { subs.sound.add(cb); return () => subs.sound.delete(cb); },
    /** Vibración cortita (tildar, completar). */
    haptic: (kind) => {
      if (!N.Haptics) return;
      N.Haptics.impact({ style: kind === 'medium' ? 'MEDIUM' : 'LIGHT' }).catch(() => {});
    },

    // Actualizaciones (hoja de Ajustes): GitHub Releases -> APK -> instalador de Android.
    /** Versión instalada ('1.0.0'), o '' si no se sabe. */
    appVersion: async () => {
      try { return N.App && N.App.getInfo ? String((await N.App.getInfo()).version || '') : ''; } catch { return ''; }
    },
    /**
     * Busca la última release. Devuelve { state: 'latest'|'new'|'offline'|'error', version?, url?, size? }.
     * 'offline' = no hubo respuesta (sin internet); 'error' = respondió mal o la release no sirve.
     */
    checkUpdate: async () => {
      const local = await window.api.appVersion();
      let res;
      // Conexión colgada (wifi sin internet, señal muy débil): se corta a los 15 s.
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), N.updateTimeoutMs || 15000);
      try {
        res = await fetch(Update.RELEASES_URL, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store', signal: ctl.signal });
      } catch {
        return { state: 'offline' };
      } finally {
        clearTimeout(timer);
      }
      try {
        if (!res.ok) return { state: 'error' };
        const info = Update.parseRelease(await res.json());
        if (!info || !local) return { state: 'error' };
        return Update.isNewer(info.version, local) ? Object.assign({ state: 'new' }, info) : { state: 'latest', version: local };
      } catch {
        return { state: 'error' };
      }
    },
    /** Baja el APK (info de checkUpdate) avisando el avance; devuelve la ruta local. */
    downloadUpdate: async (info, onProgress) => {
      if (!N.Updater) throw new Error('sin actualizador');
      const sub = await N.Updater.addListener('progress', (p) => { if (onProgress) onProgress(p.done, p.total); });
      try {
        const r = await N.Updater.download({ url: info.url, name: `AgenditaDulce-${info.version}.apk` });
        return r.path;
      } finally {
        if (sub && sub.remove) sub.remove();
      }
    },
    /** ¿Android deja instalar desde esta app? (la primera vez hay que permitirlo en Ajustes). */
    canInstall: async () => {
      try { return !!(N.Updater && (await N.Updater.canInstall()).value); } catch { return false; }
    },
    openInstallSettings: () => (N.Updater ? N.Updater.openInstallSettings().catch(() => {}) : Promise.resolve()),
    installUpdate: (path) => (N.Updater ? N.Updater.install({ path }) : Promise.reject(new Error('sin actualizador'))),
  };

  document.documentElement.classList.add('is-mobile');
  setupNative();

  // Solo para pruebas automáticas.
  window.__mobile = { loaded, reschedule: () => reschedule(), get core() { return core; } };
})();
