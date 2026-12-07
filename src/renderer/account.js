/* Cuenta y sincronización (Firebase): botón del encabezado y hoja "Tu cuenta".
   - Sin configuración de Firebase (src/shared/firebase-config.js = null) o en las pruebas
     automáticas (?local=1): no hace nada, la app funciona solo en este dispositivo.
   - Con configuración: carga vendor/firebase-sync.js (Firebase empaquetado, sin CDN) recién ahí.
   La app nunca se bloquea: sin cuenta o sin conexión todo sigue andando en el dispositivo. */
(function () {
  'use strict';
  const { icons, flower } = window.Icons;
  const q = new URLSearchParams(location.search);
  const env = window.TF_ENV || {};
  const LOCAL_ONLY = q.has('local') || env.localOnly === true;
  const EMULATOR = q.get('emulator') === '1' || env.emulator === true;
  const TEST = q.get('test') === '1';
  // Proyecto de mentira para los emuladores locales (nunca toca la nube real).
  const DEMO = { apiKey: 'demo-key', authDomain: 'demo-agenditadulce.firebaseapp.com', projectId: 'demo-agenditadulce', appId: '1:000000000000:web:demo' };
  const config = LOCAL_ONLY ? null : EMULATOR ? DEMO : window.TF_FIREBASE_CONFIG || null;
  const btn = document.getElementById('account');
  const SKIP_KEY = 'tf-account-skip';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* nada */ } };

  if (!config || !btn) {
    if (btn) btn.hidden = true;
    window.Account = { enabled: false };
    return;
  }

  const STATUS = {
    'signed-out': { icon: 'account', text: 'Sin cuenta', short: 'sin cuenta' },
    syncing: { icon: 'cloudSync', text: 'Sincronizando…', short: 'sincronizando' },
    synced: { icon: 'cloudCheck', text: 'Sincronizado ✓', short: 'sincronizado' },
    offline: { icon: 'cloudOff', text: 'Sin conexión', short: 'sin conexión' },
    error: { icon: 'cloudOff', text: 'No se pudo sincronizar', short: 'sin sincronizar' },
    loading: { icon: 'account', text: 'Cargando…', short: 'cargando' },
  };
  let st = { status: 'loading', user: null, lastSync: 0 };
  let mode = 'signin'; // o 'signup'
  let busy = false;
  let notice = null; // { kind: 'err' | 'ok', text }
  let draft = { email: '', password: '' };

  // ---------- Errores en castellano ----------
  /** Campo al que corresponde un error (se muestra debajo de ese campo). */
  function errorField(err) {
    const code = (err && err.code) || '';
    if (/invalid-email|missing-email|user-not-found|email-already-in-use/.test(code)) return 'email';
    if (/weak-password|missing-password|wrong-password/.test(code)) return 'pass';
    return null;
  }
  /** Por qué no se sincroniza (estado "error" de la sincronización). */
  function syncErrorText(code) {
    if (code === 'rejected') return 'Algunos cambios no se pudieron subir. Revisá que la fecha y la hora de este dispositivo sean correctas y tocá «Reintentar».';
    if (code === 'permission-denied') return 'La nube no aceptó la conexión. Tus tareas siguen guardadas acá; probá de nuevo más tarde.';
    if (code === 'unauthenticated') return 'Tu sesión venció. Cerrá sesión y volvé a entrar.';
    return 'Hubo un problema con la nube. Tus tareas siguen guardadas acá y se reintenta solo.';
  }
  function errorText(err) {
    const code = (err && err.code) || '';
    const map = {
      'auth/invalid-credential': 'El correo o la contraseña no coinciden. Revisalos y probá de nuevo.',
      'auth/wrong-password': 'La contraseña no es correcta. Probá de nuevo o tocá «Olvidé mi contraseña».',
      'auth/user-not-found': 'No hay ninguna cuenta con ese correo. ¿Querés crear una?',
      'auth/invalid-login-credentials': 'El correo o la contraseña no coinciden. Revisalos y probá de nuevo.',
      'auth/email-already-in-use': 'Ya hay una cuenta con ese correo. Elegí «Iniciar sesión».',
      'auth/weak-password': 'La contraseña es muy corta: usá al menos 6 caracteres.',
      'auth/missing-password': 'Falta la contraseña.',
      'auth/invalid-email': 'Ese correo no parece válido. Revisá que tenga @ y el dominio.',
      'auth/missing-email': 'Falta el correo.',
      'auth/network-request-failed': 'No hay conexión a internet. Probá de nuevo cuando tengas señal.',
      'auth/too-many-requests': 'Hubo demasiados intentos. Esperá unos minutos y probá de nuevo.',
      'auth/user-disabled': 'Esta cuenta está desactivada.',
      'auth/operation-not-allowed': 'El inicio de sesión con correo no está activado en Firebase.',
    };
    return map[code] || 'No se pudo completar. Probá de nuevo en un ratito.';
  }

  // ---------- Botón del encabezado ----------
  function paintButton() {
    const s = STATUS[st.status] || STATUS.loading;
    btn.hidden = false;
    btn.dataset.state = st.status;
    btn.innerHTML = `${icons.account}<span class="acct-badge" aria-hidden="true"></span>`;
    const who = st.user ? `${st.user.email}. ${s.text}` : 'Iniciar sesión para sincronizar';
    btn.setAttribute('aria-label', `Cuenta: ${who}`);
    btn.title = st.user ? `Cuenta: ${s.text}` : 'Cuenta: iniciar sesión para sincronizar';
  }

  // ---------- Hoja ----------
  const head = (title) => `<div class="d-head c-lavanda">
      <span class="d-art" aria-hidden="true">${flower()}</span>
      <h2 id="drawer-title">${title}</h2>
      <button type="button" class="btn-icon" data-act="close" aria-label="Cerrar" title="Cerrar (Esc)">${icons.x}</button>
    </div>`;

  function lastSyncText() {
    if (!st.lastSync) return '';
    const mins = Math.floor((Date.now() - st.lastSync) / 60000);
    if (mins < 1) return 'Última sincronización: recién.';
    if (mins < 60) return `Última sincronización: hace ${mins} min.`;
    return `Última sincronización: ${new Intl.DateTimeFormat('es-AR', { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(st.lastSync))}.`;
  }

  function signedInHTML() {
    const s = STATUS[st.status] || STATUS.syncing;
    const help = {
      synced: 'Tus tareas están iguales en todos los dispositivos donde entraste con esta cuenta.',
      syncing: 'Subiendo y bajando los últimos cambios.',
      offline: 'Podés seguir usando la app: los cambios quedan guardados acá y se suben solos cuando vuelva internet.',
      error: syncErrorText(st.error),
    }[st.status] || '';
    const retry = st.status === 'error' ? `<button type="button" class="btn btn-secondary" data-acct="retry">${icons.cloudSync}Reintentar</button>` : '';
    return `${head('Tu cuenta')}
      <div class="d-body acct-body">
        <div class="acct-status s-${st.status}" role="status" aria-live="polite">
          <span class="acct-status-ico" aria-hidden="true">${icons[s.icon]}</span>
          <span><strong>${esc(s.text)}</strong><small>${esc(help)}${st.status === 'synced' && lastSyncText() ? ` ${esc(lastSyncText())}` : ''}</small></span>
        </div>
        <p class="acct-who"><span class="pill">${icons.mail}<span>${esc(st.user.email || '')}</span></span></p>
        <p class="hint">Los avisos, el tema y los sonidos son de cada dispositivo. Las tareas, sus pasos y lo tildado se comparten.</p>
      </div>
      <div class="d-foot">
        <span class="spacer"></span>
        ${retry}
        <button type="button" class="btn ${retry ? 'btn-ghost' : 'btn-secondary'}" data-acct="signout" ${busy ? 'disabled aria-busy="true"' : ''}>${icons.logout}${busy ? 'Cerrando sesión…' : 'Cerrar sesión'}</button>
      </div>`;
  }

  function signedOutHTML() {
    const up = mode === 'signup';
    const msg = (where) => {
      if (!notice || (notice.field || null) !== where) return '';
      const err = notice.kind === 'err';
      return `<p class="${err ? 'err' : 'acct-ok'}" id="acct-msg" role="${err ? 'alert' : 'status'}">${err ? icons.x : icons.heart}<span>${esc(notice.text)}</span></p>`;
    };
    const bad = (where) => (notice && notice.kind === 'err' && notice.field === where ? ' aria-invalid="true" aria-describedby="acct-msg"' : '');
    const passErr = notice && notice.kind === 'err' && notice.field === 'pass';
    return `${head('Tu cuenta')}
      <form id="acct-form" novalidate>
        <div class="d-body acct-body">
          <p class="acct-lead">Con una cuenta, tus tareas se guardan en la nube y aparecen iguales en la compu y en el celu.</p>
          <div class="seg" role="group" aria-label="¿Ya tenés cuenta?">
            <button type="button" class="seg-btn" data-acct="mode-signin" aria-pressed="${!up}">Iniciar sesión</button>
            <button type="button" class="seg-btn" data-acct="mode-signup" aria-pressed="${up}">Crear cuenta</button>
          </div>
          <div class="field">
            <label for="acct-email">Correo</label>
            <input class="input" id="acct-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" maxlength="200" value="${esc(draft.email)}" placeholder="tu@correo.com" required${bad('email')}>
            ${msg('email')}
          </div>
          <div class="field">
            <label for="acct-pass">Contraseña</label>
            <div class="pass-row">
              <input class="input" id="acct-pass" name="password" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="200" value="${esc(draft.password)}" ${passErr ? bad('pass') : up ? 'aria-describedby="acct-pass-hint"' : ''} required>
              <button type="button" class="btn-icon" data-acct="peek" aria-pressed="false" aria-controls="acct-pass" aria-label="Mostrar contraseña" title="Mostrar contraseña">${icons.eye}</button>
            </div>
            ${up && !passErr ? '<p class="hint" id="acct-pass-hint">Al menos 6 caracteres.</p>' : ''}
            ${msg('pass')}
          </div>
          ${msg(null)}
          <button type="submit" class="btn btn-primary btn-block" ${busy ? 'disabled aria-busy="true"' : ''}>${icons.heartLine}${busy ? (up ? 'Creando la cuenta…' : 'Entrando…') : (up ? 'Crear cuenta' : 'Iniciar sesión')}</button>
          ${up ? '' : '<button type="button" class="btn btn-ghost btn-block" data-acct="forgot">Olvidé mi contraseña</button>'}
        </div>
        <div class="d-foot">
          <button type="button" class="btn btn-ghost btn-block" data-acct="skip">Seguir sin cuenta</button>
        </div>
      </form>`;
  }

  function sheetHTML() { return st.user ? signedInHTML() : signedOutHTML(); }

  function open(trigger) {
    notice = null;
    window.TF.openSheet('account', sheetHTML(), trigger || btn, st.user ? null : '#acct-email');
  }

  /** Redibuja la hoja si está abierta, sin perder lo escrito ni el foco. */
  function refreshSheet() {
    if (!window.TF || window.TF.sheetMode() !== 'account') return;
    const el = document.getElementById('drawer');
    const focusId = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : null;
    readDraft();
    el.innerHTML = `<div class="sheet-grip" aria-hidden="true"><span></span></div>${sheetHTML()}`;
    const f = (focusId && document.getElementById(focusId)) || document.getElementById('drawer-title');
    if (f) { if (f.id === 'drawer-title') f.tabIndex = -1; f.focus(); }
  }

  function readDraft() {
    const e = document.getElementById('acct-email');
    const p = document.getElementById('acct-pass');
    if (e) draft.email = e.value;
    if (p) draft.password = p.value;
  }

  async function submit() {
    readDraft();
    const email = draft.email.trim();
    if (busy) return;
    if (!email) { fieldError('email', 'Falta el correo.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fieldError('email', 'Ese correo no parece válido. Revisá que tenga @ y el dominio.'); return; }
    if (!draft.password) { fieldError('pass', 'Falta la contraseña.'); return; }
    if (mode === 'signup' && draft.password.length < 6) { fieldError('pass', 'La contraseña es muy corta: usá al menos 6 caracteres.'); return; }
    busy = true;
    notice = null;
    refreshSheet();
    try {
      const sync = await ready;
      if (mode === 'signup') await sync.signUp(email, draft.password);
      else await sync.signIn(email, draft.password);
      draft = { email: '', password: '' };
      busy = false;
      Sounds.play('save');
      window.TF.closeSheet();
      window.TF.toast(mode === 'signup' ? '¡Cuenta creada! Tus tareas se sincronizan' : '¡Hola de nuevo! Sincronizando tus tareas');
    } catch (err) {
      busy = false;
      fieldError(errorField(err), errorText(err));
    }
  }

  /** Muestra un error debajo del campo que hay que corregir (o arriba del botón) y lleva el foco ahí. */
  function fieldError(field, text) {
    notice = { kind: 'err', text, field };
    Sounds.play('error');
    refreshSheet();
    const el = field === 'email' ? document.getElementById('acct-email') : field === 'pass' ? document.getElementById('acct-pass') : null;
    if (el) el.focus();
  }

  async function forgot() {
    readDraft();
    const email = draft.email.trim();
    if (!email) { fieldError('email', 'Escribí tu correo y tocá de nuevo «Olvidé mi contraseña».'); return; }
    try {
      const sync = await ready;
      await sync.resetPassword(email);
      notice = { kind: 'ok', text: `Te mandamos un correo a ${email} para crear una contraseña nueva. Mirá también en «Spam».`, field: null };
      Sounds.play('save');
      refreshSheet();
    } catch (err) {
      fieldError(errorField(err), errorText(err));
    }
  }

  document.getElementById('drawer').addEventListener('click', async (e) => {
    const a = e.target.closest('[data-acct]');
    if (!a || window.TF.sheetMode() !== 'account') return;
    switch (a.dataset.acct) {
      case 'mode-signin': case 'mode-signup':
        readDraft();
        mode = a.dataset.acct === 'mode-signup' ? 'signup' : 'signin';
        notice = null;
        refreshSheet();
        break;
      case 'peek': {
        const p = document.getElementById('acct-pass');
        const show = p.type === 'password';
        p.type = show ? 'text' : 'password';
        a.setAttribute('aria-pressed', String(show));
        a.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
        a.title = a.getAttribute('aria-label');
        a.innerHTML = show ? icons.eyeOff : icons.eye;
        break;
      }
      case 'forgot': forgot(); break;
      case 'skip':
        lsSet(SKIP_KEY, '1');
        window.TF.closeSheet();
        window.TF.toast('Listo: tus tareas quedan solo en este dispositivo');
        break;
      case 'retry': {
        const sync = await ready;
        sync.retry();
        break;
      }
      case 'signout': {
        if (busy) break;
        busy = true;
        refreshSheet();
        try {
          const sync = await ready;
          await sync.signOut();
          busy = false;
          window.TF.closeSheet();
          window.TF.toast('Sesión cerrada. Tus tareas siguen en este dispositivo');
        } catch (err) {
          busy = false;
          console.warn('[cuenta]', err && err.message);
          refreshSheet();
          window.TF.toast('No se pudo cerrar la sesión. Probá de nuevo');
        }
        break;
      }
      default:
    }
  });
  document.getElementById('drawer').addEventListener('submit', (e) => {
    if (e.target.id !== 'acct-form') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    submit();
  }, true);

  // Enter (o "Siguiente" del teclado del celu) en el correo pasa a la contraseña si está vacía.
  document.getElementById('drawer').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.id !== 'acct-email') return;
    const p = document.getElementById('acct-pass');
    if (p && !p.value) { e.preventDefault(); p.focus(); }
  });

  btn.addEventListener('click', () => open(btn));

  // ---------- Carga de Firebase (recién ahora, y solo si hay configuración) ----------
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`no se pudo cargar ${src}`));
      document.head.appendChild(s);
    });
  }
  let firstState = true;
  const ready = loadScript('vendor/firebase-sync.js').then(() => {
    const sync = window.TFSync.init(config, EMULATOR ? { emulator: { host: env.emulatorHost || '127.0.0.1' } } : {});
    sync.onChange((s) => {
      const was = st.status;
      st = s;
      paintButton();
      if (was !== s.status || window.TF.sheetMode() === 'account') refreshSheet();
      // Primera vez con la app conectada a Firebase y sin cuenta: se ofrece crear una (una sola vez).
      if (firstState && s.status === 'signed-out' && !lsGet(SKIP_KEY) && !TEST) {
        setTimeout(() => { if (!st.user && !window.TF.sheetMode()) open(btn); }, 1200);
      }
      if (s.status !== 'loading') firstState = false;
    });
    return sync;
  });
  ready.catch((err) => { console.warn('[cuenta]', err.message); btn.hidden = true; });
  paintButton();

  window.Account = {
    enabled: true,
    open,
    get state() { return st; },
    ready,
  };
})();
