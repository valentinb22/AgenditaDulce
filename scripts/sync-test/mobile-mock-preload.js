'use strict';
/* Plugins de Capacitor DE MENTIRA para probar la app de Android dentro de Electron/Chromium
   (sin teléfono ni emulador). Corre antes que la página (contextIsolation: false) y deja
   window.TFNative listo, así native-bridge.js no lo pisa. Registra lo que la app pide en
   window.__mock (avisos programados, vibraciones, barras, botón atrás...). */

const arg = (name) => {
  const a = process.argv.find((x) => x.startsWith(`--tf-${name}=`));
  return a ? decodeURIComponent(a.slice(name.length + 6)) : null;
};
const SEED_JSON = arg('prefs'); // datos iniciales del almacén (opcional)
const NOTIF_PERM = arg('notif') || 'granted';
const EXACT = arg('exact') || 'granted';

const mock = {
  pending: new Map(), // id -> notificación
  scheduledCalls: 0,
  haptics: [],
  bars: [],
  listeners: {},
  exited: false,
  splashHidden: false,
  channels: [],
  // Actualizaciones de mentira: la prueba cambia mock.update.mode en cualquier momento.
  //   none = la release publicada es la versión instalada; new = hay una 9.9.9 con su APK;
  //   offline = sin internet; error = GitHub responde 404.
  update: { mode: arg('update') || 'none', canInstall: true, downloads: [], installed: [], openedSettings: 0 },
  version: require('../../package.json').version,
};
window.__mock = mock;

// fetch de mentira solo para la dirección de las releases; lo demás pasa de largo.
const realFetch = window.fetch.bind(window);
window.fetch = async (url, opts) => {
  if (!String(url).startsWith('https://api.github.com/repos/valentinb22/AgenditaDulce/releases/latest')) return realFetch(url, opts);
  await new Promise((r) => setTimeout(r, 600)); // se ve el «Buscando…»
  const m = mock.update.mode;
  if (m === 'hang') { // conexión colgada: solo termina si la app la corta (AbortController)
    return new Promise((_, rej) => { if (opts && opts.signal) opts.signal.addEventListener('abort', () => rej(new DOMException('Aborted', 'AbortError'))); });
  }
  if (m === 'offline') throw new TypeError('Failed to fetch');
  if (m === 'error') return new Response('{"message":"Not Found"}', { status: 404 });
  const v = m === 'new' ? '9.9.9' : mock.version;
  return new Response(JSON.stringify({ tag_name: `v${v}`, draft: false, prerelease: false, assets: [{
    name: `AgenditaDulce-${v}.apk`, size: 3600000,
    browser_download_url: `https://github.com/valentinb22/AgenditaDulce/releases/download/v${v}/AgenditaDulce-${v}.apk`,
  }] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};

const prefix = 'CapacitorStorage.';
try {
  if (SEED_JSON && !localStorage.getItem(`${prefix}agenditadulce`)) localStorage.setItem(`${prefix}agenditadulce`, SEED_JSON);
} catch { /* nada */ }

const on = (plugin) => (ev, fn) => {
  const k = `${plugin}:${ev}`;
  (mock.listeners[k] = mock.listeners[k] || []).push(fn);
  return Promise.resolve({ remove: () => {} });
};
mock.fire = (plugin, ev, data) => (mock.listeners[`${plugin}:${ev}`] || []).forEach((fn) => fn(data));

window.TFNative = {
  Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
  Preferences: {
    get: async ({ key }) => ({ value: localStorage.getItem(prefix + key) }),
    set: async ({ key, value }) => { localStorage.setItem(prefix + key, value); },
    remove: async ({ key }) => { localStorage.removeItem(prefix + key); },
  },
  LocalNotifications: {
    createChannel: async (c) => { mock.channels.push(c); },
    checkPermissions: async () => ({ display: NOTIF_PERM }),
    requestPermissions: async () => ({ display: NOTIF_PERM === 'prompt' ? 'granted' : NOTIF_PERM }),
    checkExactNotificationSetting: async () => ({ exact_alarm: EXACT }),
    changeExactNotificationSetting: async () => { mock.openedExact = true; return { exact_alarm: 'granted' }; },
    getPending: async () => ({ notifications: [...mock.pending.values()].map((n) => ({ id: n.id, title: n.title, body: n.body, extra: n.extra })) }),
    cancel: async ({ notifications }) => { notifications.forEach((n) => mock.pending.delete(n.id)); },
    schedule: async ({ notifications }) => {
      mock.scheduledCalls += 1;
      notifications.forEach((n) => mock.pending.set(n.id, n));
      return { notifications: notifications.map((n) => ({ id: n.id })) };
    },
    addListener: on('LocalNotifications'),
  },
  App: {
    addListener: on('App'),
    exitApp: async () => { mock.exited = true; },
    getInfo: async () => ({ version: mock.version, build: '1', id: 'com.agenditadulce.app', name: 'Agendita Dulce' }),
  },
  SystemBars: { set: async (o) => { mock.bars.push(o); } },
  updateTimeoutMs: 1500, // en las pruebas la búsqueda se corta rápido
  Updater: {
    addListener: on('Updater'),
    download: async ({ url, name }) => {
      mock.update.downloads.push({ url, name });
      for (const done of [1200000, 2400000, 3600000]) {
        await new Promise((r) => setTimeout(r, 250));
        mock.fire('Updater', 'progress', { done, total: 3600000 });
      }
      return { path: `/data/cache/updates/${name}` };
    },
    canInstall: async () => ({ value: mock.update.canInstall }),
    openInstallSettings: async () => { mock.update.openedSettings += 1; },
    install: async ({ path }) => { mock.update.installed.push(path); },
  },
  Haptics: { impact: async (o) => { mock.haptics.push(o.style); } },
  SplashScreen: { hide: async () => { mock.splashHidden = true; } },
};
