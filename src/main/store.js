'use strict';
/* Persistencia en un archivo JSON junto a la app (portable, sin AppData).
   Escritura atómica: se escribe un .tmp y luego se renombra.
   Las reglas (tareas, pasos, ajustes, fusión con la nube) viven en src/shared/ y son las
   mismas que usa la app de Android. */
const fs = require('fs');
const path = require('path');
const Occ = require('../shared/occ');
const Tasks = require('../shared/tasks');
const { StoreCore, defaultData, loadData } = require('../shared/store-core');

function canWrite(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, `.probe-${process.pid}`);
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

/**
 * ¿La app se instaló con el instalador (NSIS)? Entonces la carpeta del programa
 * se borra/reemplaza al desinstalar o actualizar, así que los datos NO pueden ir ahí.
 */
function isInstalledCopy() {
  if (process.env.PORTABLE_EXECUTABLE_DIR) return false;
  try {
    return fs.readdirSync(path.dirname(process.execPath)).some((f) => /^Uninstall .*\.exe$/i.test(f));
  } catch {
    return false;
  }
}

/** Decide la carpeta de datos. */
function resolveDataDir(app, override) {
  if (override) return override;
  if (!app.isPackaged) return path.join(app.getAppPath(), 'data');
  // Instalada: datos en AppData del usuario (sobreviven a actualizaciones y desinstalaciones).
  if (isInstalledCopy()) return path.join(app.getPath('userData'), 'data');
  const candidates = [];
  // El ejecutable portable se descomprime en una carpeta temporal: los datos van junto al .exe real.
  if (process.env.PORTABLE_EXECUTABLE_DIR) candidates.push(path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'data'));
  candidates.push(path.join(path.dirname(process.execPath), 'data'));
  for (const c of candidates) if (canWrite(c)) return c;
  // Último recurso (p. ej. instalado en una carpeta protegida).
  return path.join(app.getPath('userData'), 'data');
}

class Store extends StoreCore {
  constructor(dir, { seed = true } = {}) {
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'tareafacil.json');
    let data;
    let fresh = false;
    if (fs.existsSync(file)) {
      try {
        data = loadData(JSON.parse(fs.readFileSync(file, 'utf8')));
      } catch (err) {
        // Archivo dañado: se guarda una copia y se empieza de cero.
        const bak = `${file}.danado-${Date.now()}`;
        try { fs.copyFileSync(file, bak); } catch { /* nada */ }
        console.error('[store] JSON inválido, copia en', bak, err.message);
        data = defaultData();
      }
    } else {
      data = loadData(null, { seedDate: seed ? Occ.toISO(new Date()) : null });
      fresh = true;
    }
    super(data);
    this.dir = dir;
    this.file = file;
    if (fresh) this.persist();
  }

  persist() {
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmp, this.file);
  }

  /** Compatibilidad con código viejo. */
  _write() { this.persist(); }
}

const { normalizeTask, seedTasks, SEED, uid } = Tasks;
/** Compatibilidad: la primera tarea de ejemplo. */
const seedTask = (dateISO) => seedTasks(dateISO)[0];

module.exports = { Store, resolveDataDir, isInstalledCopy, normalizeTask, seedTask, seedTasks, SEED, uid };
