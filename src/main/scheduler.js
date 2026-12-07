'use strict';
/* Revisa cada 30 s si hay avisos que mostrar. */
const { Notification } = require('electron');

const { formatTime, bodyFor, dueReminders } = require('../shared/reminders');

class Scheduler {
  constructor({ store, iconPath, onClick, onSound }) {
    this.store = store;
    this.iconPath = iconPath;
    this.onClick = onClick;
    this.onSound = onSound;
    this.timer = null;
    this.live = new Set(); // referencias para que el GC no se lleve los handlers de clic
  }

  start() {
    this.tick();
    this.timer = setInterval(() => this.tick(), 30 * 1000);
  }

  stop() { clearInterval(this.timer); }

  tick(now = new Date()) {
    const { tasks, settings } = this.store.data;
    if (settings.notificationsPaused) return;
    if (!Notification.isSupported()) return;
    for (const { task, date } of dueReminders(tasks, now)) {
      const key = `${task.id}|${date}|${task.reminderMinutes}`;
      if (this.store.wasNotified(key)) continue;
      this.store.markNotified(key);
      this.show(task, date);
    }
  }

  show(task, date) {
    // Con sonidos activados la app toca su propia melodía (cajita musical) y el
    // aviso de Windows va en silencio; si no, suena el sonido normal de Windows.
    // Si la interfaz no puede tocarlo (todavía cargando), suena el de Windows: un aviso nunca va mudo por error.
    const ownSound = this.store.data.settings.soundsOn !== false && typeof this.onSound === 'function' && this.onSound('reminder') !== false;
    const n = new Notification({ title: task.title, body: bodyFor(task, date), icon: this.iconPath, silent: ownSound });
    this.live.add(n);
    const forget = () => this.live.delete(n);
    n.on('click', () => { forget(); this.onClick(task.id, date); });
    n.on('close', forget);
    n.show();
    setTimeout(forget, 10 * 60 * 1000);
  }
}

module.exports = { Scheduler, formatTime, dueReminders };
