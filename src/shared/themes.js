/* Los 10 temas de Agendita Dulce (colores del boceto aprobado, docs/temas-boceto.html).
   Solo colores fijos (nada de color-mix): el WebView del celular puede ser viejo.
   UMD mínimo: en Node module.exports, en el navegador window.Themes. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Themes = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Ajustes de contraste respecto del boceto (mismo tono, un poco más oscuro, para llegar a 4,5:1):
  //   primary de sandia, menta, durazno, lavanda, cielo, rosas, huerta y coral; accentInk de limonada.
  // Verde de "tarea hecha" de los temas claros que no traen el suyo.
  const DONE = { doneBg: '#E9F8EE', doneBorder: '#BFE8CB', doneInk: '#2F7A45' };

  const LIST = [
    { id: 'sandia', name: 'Sandía clásica', desc: 'Rosa sandía y verde cáscara.', dark: false,
      colors: Object.assign({ bg: '#FFF1F3', card: '#FFFFFF', ink: '#7A1F33', soft: '#9C4A5C', primary: '#C5485F', onPrimary: '#FFFFFF', today: '#CDEFD4', onToday: '#1E5A2E', accentInk: '#2F7A45', border: '#FAD3DB', track: '#FBE0E6', flower: '#F7A8B8', leaf: '#7CC48A' }, DONE) },
    { id: 'menta', name: 'Menta fresca', desc: 'Verde agua con toques de sandía.', dark: false,
      colors: { bg: '#ECF9F2', card: '#FFFFFF', ink: '#1F4D35', soft: '#4B7A61', primary: '#BF4F64', onPrimary: '#FFFFFF', today: '#FFD9E0', onToday: '#7A1F33', accentInk: '#C23D58', border: '#C9EBD8', track: '#D7F1E3', doneBg: '#DDF4E7', doneBorder: '#A9DFC0', doneInk: '#2A7048', flower: '#F7A8B8', leaf: '#6DBE8A' } },
    { id: 'durazno', name: 'Durazno', desc: 'Cálido y suave, como una tarde de verano.', dark: false,
      colors: Object.assign({ bg: '#FFF4EC', card: '#FFFFFF', ink: '#6E2E14', soft: '#94543A', primary: '#B45B3B', onPrimary: '#FFFFFF', today: '#FFDCC7', onToday: '#6E2E14', accentInk: '#B5502A', border: '#FADCC9', track: '#FCE6D8', flower: '#FBB892', leaf: '#8CC98F' }, DONE) },
    { id: 'lavanda', name: 'Lavanda en flor', desc: 'Violeta clarito con florcitas.', dark: false,
      colors: Object.assign({ bg: '#F6F1FF', card: '#FFFFFF', ink: '#43256B', soft: '#6C5390', primary: '#8262C8', onPrimary: '#FFFFFF', today: '#E3D8FF', onToday: '#36195E', accentInk: '#6E4CC2', border: '#E4DAFA', track: '#ECE5FC', flower: '#C9B5F5', leaf: '#86C79A' }, DONE) },
    { id: 'cielo', name: 'Cielo de verano', desc: 'Celeste tranquilo, se lee muy claro.', dark: false,
      colors: Object.assign({ bg: '#EEF6FF', card: '#FFFFFF', ink: '#1D3B66', soft: '#4A6590', primary: '#4176B5', onPrimary: '#FFFFFF', today: '#D3E6FF', onToday: '#1D3B66', accentInk: '#2F6BB5', border: '#D4E5FA', track: '#E0ECFC', flower: '#A9CCF5', leaf: '#86C79A' }, DONE) },
    { id: 'limonada', name: 'Limonada', desc: 'Amarillo manteca, alegre y luminoso.', dark: false,
      colors: Object.assign({ bg: '#FFFBEA', card: '#FFFFFF', ink: '#5B3E05', soft: '#806120', primary: '#F2B632', onPrimary: '#4A3000', today: '#FFEFB8', onToday: '#5B3E05', accentInk: '#996800', border: '#F7E9B5', track: '#FBF0C8', flower: '#F9D46B', leaf: '#8CC98F' }, DONE) },
    { id: 'rosas', name: 'Jardín de rosas', desc: 'Rosa intenso con rosas y hojas.', dark: false,
      colors: Object.assign({ bg: '#FFF0F6', card: '#FFFFFF', ink: '#6B1D44', soft: '#93486F', primary: '#C34780', onPrimary: '#FFFFFF', today: '#FFD3E6', onToday: '#6B1D44', accentInk: '#B23574', border: '#F9D0E3', track: '#FCE0EC', flower: '#F49BC4', leaf: '#7CC48A' }, DONE) },
    { id: 'huerta', name: 'Huerta', desc: 'Verde salvia, como sus plantas.', dark: false,
      colors: { bg: '#F2F7EC', card: '#FFFFFF', ink: '#2E4320', soft: '#58704A', primary: '#578039', onPrimary: '#FFFFFF', today: '#D9EBC6', onToday: '#2E4320', accentInk: '#4C7A2C', border: '#DCE9CD', track: '#E5F0D9', doneBg: '#DCEFD0', doneBorder: '#B9DBA2', doneInk: '#3D6B22', flower: '#F4A3B4', leaf: '#7FB062' } },
    { id: 'coral', name: 'Coral', desc: 'Entre rosa y naranja, con mucha energía.', dark: false,
      colors: Object.assign({ bg: '#FFF2EF', card: '#FFFFFF', ink: '#6A2219', soft: '#924B40', primary: '#BC5349', onPrimary: '#FFFFFF', today: '#FFD6CF', onToday: '#6A2219', accentInk: '#C0443A', border: '#FAD5CE', track: '#FCE2DD', flower: '#F8A79C', leaf: '#7CC48A' }, DONE) },
    { id: 'noche', name: 'Noche de sandía', desc: 'Modo oscuro para la noche, sin encandilar.', dark: true,
      colors: { bg: '#1E1A22', card: '#2A2430', ink: '#FCE9EE', soft: '#D8B9C3', primary: '#FF8FA3', onPrimary: '#2A0E16', today: '#3E6B4C', onToday: '#E6FFEE', accentInk: '#8FDCA8', border: '#3B3242', track: '#3B3242', doneBg: '#22392B', doneBorder: '#35593F', doneInk: '#8FDCA8', flower: '#F48DA3', leaf: '#6FBF84' } },
  ];

  const DEFAULT = 'sandia';
  const IDS = LIST.map((t) => t.id);
  const byId = Object.fromEntries(LIST.map((t) => [t.id, t]));

  /** Tema por id (o el de por defecto si no existe). */
  function get(id) {
    return byId[id] || byId[DEFAULT];
  }

  function luminance(hex) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  /** Contraste WCAG entre dos colores #RRGGBB (1 a 21). */
  function contrast(a, b) {
    const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  }

  return { LIST, IDS, DEFAULT, get, contrast };
});
