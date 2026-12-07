'use strict';
/* Ícono en la bandeja del sistema (abajo a la derecha de la barra de tareas). */
const { Tray, Menu, nativeImage } = require('electron');
const Occ = require('../shared/occ');
const { formatTime } = require('./scheduler');

function nextToday(tasks, now = new Date()) {
  const today = Occ.toISO(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const list = Occ.tasksOn(tasks, today).filter((t) => !Occ.occState(t, today).done);
  return list.find((t) => Occ.timeToMin(t.time) >= nowMin) || null;
}

class AppTray {
  constructor({ iconPath, store, actions }) {
    this.store = store;
    this.actions = actions; // { toggleWindow, showWindow, openTask, setPaused, setLogin, getLogin, quit }
    const img = nativeImage.createFromPath(iconPath);
    this.tray = new Tray(img);
    this.tray.on('click', () => this.actions.toggleWindow());
    this.tray.on('double-click', () => this.actions.showWindow());
    this.refresh();
    // La "próxima" tarea cambia con la hora aunque no cambien los datos.
    this.timer = setInterval(() => this.refresh(), 60 * 1000);
  }

  refresh() {
    if (!this.tray || this.tray.isDestroyed()) return;
    const { tasks, settings } = this.store.data;
    const now = new Date();
    const today = Occ.toISO(now);
    const next = nextToday(tasks, now);
    let tip = next ? `TareaFácil — próxima: ${next.title}, ${formatTime(next.time)}` : 'TareaFácil — nada pendiente hoy';
    if (settings.notificationsPaused) tip += ' (avisos en pausa)';
    // Cumpleaños y San Valentín: ese día el globito de la bandeja saluda.
    const special = this.actions.specialDay ? this.actions.specialDay() : null;
    if (special) tip = special.tray;
    this.tray.setToolTip(tip.length > 127 ? `${tip.slice(0, 126)}…` : tip);

    const todays = Occ.tasksOn(tasks, today);
    const items = todays.slice(0, 5).map((t) => {
      const done = Occ.occState(t, today).done;
      return {
        label: `${formatTime(t.time)}  ${t.title.length > 40 ? `${t.title.slice(0, 39)}…` : t.title}${done ? '  (hecha)' : ''}`,
        click: () => this.actions.openTask(t.id, today),
      };
    });
    if (todays.length === 0) items.push({ label: 'Nada por hoy', enabled: false });
    if (todays.length > 5) items.push({ label: `y ${todays.length - 5} más…`, click: () => this.actions.showWindow() });

    const menu = Menu.buildFromTemplate([
      { label: 'Abrir TareaFácil', click: () => this.actions.showWindow() },
      { type: 'separator' },
      { label: 'Hoy', enabled: false },
      ...items,
      { type: 'separator' },
      {
        label: 'Pausar notificaciones',
        type: 'checkbox',
        checked: !!settings.notificationsPaused,
        click: (mi) => this.actions.setPaused(mi.checked),
      },
      {
        label: 'Iniciar con Windows',
        type: 'checkbox',
        checked: this.actions.getLogin(),
        click: (mi) => this.actions.setLogin(mi.checked),
      },
      { type: 'separator' },
      { label: 'Salir', click: () => this.actions.quit() },
    ]);
    this.tray.setContextMenu(menu);
  }

  destroy() {
    clearInterval(this.timer);
    if (this.tray && !this.tray.isDestroyed()) this.tray.destroy();
  }
}

module.exports = { AppTray };
