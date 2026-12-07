'use strict';
/* Puente mínimo entre la interfaz y el proceso principal. */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getState: () => ipcRenderer.invoke('state:get'),
  ready: () => ipcRenderer.invoke('renderer:ready'),
  saveTask: (task) => ipcRenderer.invoke('task:save', task),
  deleteTask: (id) => ipcRenderer.invoke('task:delete', id),
  setDone: (id, date, done) => ipcRenderer.invoke('task:done', { id, date, done }),
  setCheck: (id, date, itemId, done) => ipcRenderer.invoke('task:check', { id, date, itemId, done }),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch),
  // Sincronización: cambios que llegan de la nube (no vuelven a subirse).
  applyRemote: (payload) => ipcRenderer.invoke('sync:apply', payload),
  platform: 'desktop',
  onState: (cb) => {
    const fn = (_e, s) => cb(s);
    ipcRenderer.on('state', fn);
    return () => ipcRenderer.removeListener('state', fn);
  },
  onOpenTask: (cb) => {
    const fn = (_e, p) => cb(p);
    ipcRenderer.on('open-task', fn);
    return () => ipcRenderer.removeListener('open-task', fn);
  },
  onPlaySound: (cb) => {
    const fn = (_e, name) => cb(String(name));
    ipcRenderer.on('play-sound', fn);
    return () => ipcRenderer.removeListener('play-sound', fn);
  },
});
