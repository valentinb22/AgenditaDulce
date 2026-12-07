'use strict';
/* Canales de datos entre la interfaz y el almacén (los usan main.js y la prueba de sincronización). */

/** getStore: () => Store. Registra los manejadores en ipcMain. */
function registerDataIpc(ipcMain, getStore) {
  const s = () => getStore();
  ipcMain.handle('state:get', () => s().publicState());
  ipcMain.handle('task:save', (_e, task) => {
    if (!task || typeof task !== 'object') throw new Error('Tarea inválida');
    const saved = s().saveTask(task);
    return { state: s().publicState(), task: saved };
  });
  ipcMain.handle('task:delete', (_e, id) => { s().deleteTask(String(id)); return s().publicState(); });
  ipcMain.handle('task:done', (_e, { id, date, done }) => { s().setDone(String(id), String(date), !!done); return s().publicState(); });
  ipcMain.handle('task:check', (_e, { id, date, itemId, done }) => {
    s().setCheck(String(id), String(date), String(itemId), !!done);
    return s().publicState();
  });
  ipcMain.handle('settings:set', (_e, patch) => {
    s().setSettings(patch || {});
    return s().publicState();
  });
  // Cambios que llegan de la nube (los manda el módulo de sincronización de la interfaz).
  ipcMain.handle('sync:apply', (_e, payload) => {
    const p = payload && typeof payload === 'object' ? payload : {};
    const changed = s().applyRemote({
      upserts: Array.isArray(p.upserts) ? p.upserts : [],
      deletes: Array.isArray(p.deletes) ? p.deletes : [],
      eggs: p.eggs && typeof p.eggs === 'object' ? p.eggs : null,
      fixClock: p.fixClock === true,
    });
    return { changed, state: s().publicState() };
  });
}

module.exports = { registerDataIpc };
