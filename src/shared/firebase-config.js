/* Configuración web de Firebase (cuenta y sincronización).
   Agendita Dulce funciona sin cuenta: vale null y la app no muestra nada de cuentas
   (las tareas quedan en el celular y entran en la copia de seguridad de Google).
   UMD mínimo: en Node module.exports, en el navegador window.TF_FIREBASE_CONFIG. */
(function (root) {
  'use strict';
  const config = null;
  if (typeof module === 'object' && module.exports) module.exports = config;
  else root.TF_FIREBASE_CONFIG = config;
})(typeof self !== 'undefined' ? self : this);
