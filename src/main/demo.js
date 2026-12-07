'use strict';
/* Datos de ejemplo SOLO para las capturas de pantalla (--screenshot). */
const Occ = require('../shared/occ');

function fill(store) {
  const mon = Occ.mondayOf(new Date());
  const d = (n) => Occ.toISO(Occ.addDays(mon, n));
  const today = Occ.toISO(new Date());
  const items = (arr) => arr.map(([text, done]) => ({ text, done: !!done }));

  // La primera tarea de ejemplo queda con 2 de 4 pasos hechos.
  const seed = store.data.tasks[0];
  if (seed && seed.checklist.length >= 2) {
    seed.checklist[0].done = true;
    seed.checklist[1].done = true;
  }

  const demo = [
    { date: d(0), time: '09:30', title: 'Turno con la dermatóloga', color: 'cielo', reminderMinutes: 30, checklist: items([['Llevar la orden'], ['Credencial de la obra social']]) },
    { date: d(0), time: '18:00', title: 'Yoga', color: 'menta', repeatWeekly: true, reminderMinutes: 15 },
    { date: d(1), time: '10:00', title: 'Entregar TP de historia', color: 'rosa', done: true, checklist: items([['Imprimir', 1], ['Anillar', 1], ['Entregar en bedelía', 1]]) },
    { date: today, time: '08:00', title: 'Regar las plantas', color: 'menta', done: true },
    { date: d(3), time: '19:30', title: 'Cena con Sofi', color: 'durazno', reminderMinutes: 60, note: 'Reservar mesa afuera.' },
    { date: d(4), time: '11:00', title: 'Comprar regalo para mamá', color: 'manteca', reminderMinutes: 10, checklist: items([['Elegir perfume', 1], ['Tarjeta'], ['Papel de regalo'], ['Moño'], ['Envolver']]) },
    { date: d(6), time: '17:00', title: 'Llamar a la abuela', color: 'lavanda', reminderMinutes: 0 },
  ];
  for (const t of demo) store.saveTask(t);
}

/** Un jueves cargado: muchas tareas, título largo, tareas de 0 y 1 paso. */
function fillBusy(store) {
  const thu = Occ.toISO(Occ.addDays(Occ.mondayOf(new Date()), 3));
  const busy = [
    ['07:00', 'Desayuno', 'durazno', []],
    ['08:15', 'Pasear al perro por la plaza grande y comprar pan en la panadería de la esquina antes de que cierre', 'cielo', [['Correa']]],
    ['09:00', 'Clase de inglés', 'lavanda', [['Llevar el cuaderno', 1]]],
    ['10:30', 'Llamar al dentista', 'rosa', []],
    ['12:00', 'Almuerzo con Cami', 'menta', [['Reservar']]],
    ['14:00', 'Estudiar para el parcial', 'manteca', [['Capítulo 1', 1], ['Capítulo 2'], ['Resumen']]],
    ['16:30', 'Pilates', 'menta', []],
    ['18:00', 'Pagar la luz', 'durazno', [['Buscar la factura']]],
    ['21:00', 'Skincare', 'rosa', [['Limpiar', 1], ['Sérum', 1]]],
  ];
  for (const [time, title, color, steps] of busy) {
    store.saveTask({ date: thu, time, title, color, reminderMinutes: 10, checklist: steps.map(([text, done]) => ({ text, done: !!done })) });
  }
}

module.exports = { fill, fillBusy };
