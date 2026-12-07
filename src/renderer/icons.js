/* Íconos SVG dibujados a mano (trazo 1.75, puntas redondeadas) y stickers decorativos. */
(function () {
  'use strict';
  const line = (d, extra = '') =>
    `<svg class="ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}${extra}</svg>`;
  const p = (d) => `<path d="${d}"/>`;

  const HEART_D = 'M12 20.5s-7.2-4.4-9.3-8.8C1.2 8.4 3.1 4.8 6.6 4.8c2.1 0 3.6 1.1 5.4 3.1 1.8-2 3.3-3.1 5.4-3.1 3.5 0 5.4 3.6 3.9 6.9-2.1 4.4-9.3 8.8-9.3 8.8z';

  const icons = {
    chevL: line(p('M14.5 6l-6 6 6 6')),
    chevR: line(p('M9.5 6l6 6-6 6')),
    plus: line(p('M12 5v14M5 12h14')),
    bell: line(p('M6.5 16.5v-5.2a5.5 5.5 0 0 1 11 0v5.2l1.5 1.8H5z') + p('M10 21a2.2 2.2 0 0 0 4 0')),
    sound: line(p('M4 9.5h3.5L12 5.5v13l-4.5-4H4z') + p('M15.5 9a4 4 0 0 1 0 6') + p('M18 6.5a7.5 7.5 0 0 1 0 11')),
    soundOff: line(p('M4 9.5h3.5L12 5.5v13l-4.5-4H4z') + p('M16 9.5l5 5M21 9.5l-5 5')),
    bellOff: line(p('M6.5 16.5v-5.2a5.5 5.5 0 0 1 8.4-4.7M17.5 11v5.5l1.5 1.8H8') + p('M10 21a2.2 2.2 0 0 0 4 0') + p('M4 4l16 16')),
    moon: line(p('M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.2 6.2 0 0 0 10.1 10.1z')),
    sun: line('<circle cx="12" cy="12" r="4"/>' + p('M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4')),
    gear: line(p('M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z'), '<circle cx="12" cy="12" r="3"/>'),
    palette: line(p('M12 3.2c-5 0-8.8 3.7-8.8 8.4 0 4.6 3.6 8.2 8 8.2 1.3 0 2-.8 2-1.8 0-.6-.3-1-.6-1.4-.3-.4-.5-.8-.5-1.3 0-1 .8-1.7 1.8-1.7h2.2c2.6 0 4.7-2.1 4.7-4.7 0-3.3-3.9-5.7-8.8-5.7z') + '<circle cx="7.6" cy="11.4" r="1.3" fill="currentColor"/><circle cx="10.4" cy="7.6" r="1.3" fill="currentColor"/><circle cx="15" cy="7.8" r="1.3" fill="currentColor"/>'),
    themeAuto: line('<circle cx="12" cy="12" r="8.5"/>' + '<path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>'),
    check: line(p('M5 12.5l4.5 4.5L19 7.5')),
    x: line(p('M6.5 6.5l11 11M17.5 6.5l-11 11')),
    trash: line(p('M4.5 7h15M9.5 7V4.8h5V7M6.8 7l.9 12.2h8.6l.9-12.2M10.2 10.5v5.5M13.8 10.5v5.5')),
    pencil: line(p('M4.5 19.5h4l10.2-10.2a2.1 2.1 0 0 0-4-4L4.5 15.5z') + p('M13.5 6.5l4 4')),
    repeat: line(p('M16.5 3.5l3 3-3 3') + p('M4.5 11V9.5a3 3 0 0 1 3-3h12') + p('M7.5 20.5l-3-3 3-3') + p('M19.5 13v1.5a3 3 0 0 1-3 3h-12')),
    circle: line('<circle cx="12" cy="12" r="7.5"/>'),
    clock: line('<circle cx="12" cy="12" r="8.5"/>' + p('M12 7.5V12l3 2')),
    heart: `<svg class="ico" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="${HEART_D}" fill="currentColor"/></svg>`,
    heartLine: line(p(HEART_D)),
    // Cuenta: personita con un corazoncito en el pecho.
    account: line('<circle cx="12" cy="7.8" r="3.6"/>' + p('M4.8 20.2c.6-4 3.5-6.4 7.2-6.4s6.6 2.4 7.2 6.4') + '<path d="M12 19.2s-2-1.2-2.5-2.4c-.4-.9.1-1.9 1-1.9.6 0 1 .3 1.5.9.5-.6.9-.9 1.5-.9.9 0 1.4 1 1 1.9-.5 1.2-2.5 2.4-2.5 2.4z" fill="currentColor" stroke="none"/>'),
    cloud: line(p('M7 18.5h10.2a4 4 0 0 0 .6-7.95A5.8 5.8 0 0 0 6.6 9.7 4.4 4.4 0 0 0 7 18.5z')),
    cloudCheck: line(p('M7 18.5h10.2a4 4 0 0 0 .6-7.95A5.8 5.8 0 0 0 6.6 9.7 4.4 4.4 0 0 0 7 18.5z') + p('M9.4 13.6l1.9 1.9 3.6-3.6')),
    cloudSync: line(p('M7 18.5h10.2a4 4 0 0 0 .6-7.95A5.8 5.8 0 0 0 6.6 9.7 4.4 4.4 0 0 0 7 18.5z') + p('M10 12.2a2.4 2.4 0 0 1 4.2-.6M14 15a2.4 2.4 0 0 1-4.2.6') + p('M14.4 10.4v1.4H13M9.6 16.2v-1.4H11')),
    cloudOff: line(p('M9.2 7.1a5.8 5.8 0 0 1 8.6 3.45 4 4 0 0 1 2 6.9M16.5 18.5H7a4.4 4.4 0 0 1-.6-8.75') + p('M4 4l16 16')),
    logout: line(p('M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14') + p('M10.5 8l-4 4 4 4M6.5 12H15')),
    mail: line('<rect x="3.5" y="5.5" width="17" height="13" rx="3"/>' + p('M4.5 7.5l7.5 5.5 7.5-5.5')),
    lock: line('<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/>' + p('M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5')),
    eye: line(p('M2.8 12s3.4-6 9.2-6 9.2 6 9.2 6-3.4 6-9.2 6-9.2-6-9.2-6z') + '<circle cx="12" cy="12" r="2.6"/>'),
    eyeOff: line(p('M10 6.2c.6-.1 1.3-.2 2-.2 5.8 0 9.2 6 9.2 6a15 15 0 0 1-2.6 3.2M6.6 7.6C4.2 9.2 2.8 12 2.8 12s3.4 6 9.2 6c1.7 0 3.2-.5 4.5-1.2') + p('M4 4l16 16') + p('M9.9 10a2.6 2.6 0 0 0 3.9 3.6')),
  };

  /* Dibujos de Agendita Dulce: sandías, flores, hojitas y abejitas. Todos son SVG de 48×48
     con la clase "art"; lo que se mueve va dentro de <g class="bf-wing"> (las animaciones de
     fx.css pliegan esa parte hacia el centro). Colores por variables CSS (--bf-a, --bf-b,
     --bf-line, --leaf), salvo la sandía, que es igual en todos los temas. */
  const svgArt = (kind, cls, inner) =>
    `<svg class="art ${kind} ${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${inner}</svg>`;

  /** Tajada de sandía (medialuna): cáscara verde, franja clara, pulpa y semillitas. */
  const melonSlice = (cls = '') => svgArt('melon', cls, `<g class="bf-wing">
      <path d="M2 15h44a22 22 0 0 1-44 0z" fill="#5DAE63" stroke="#2F6B3A" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M5.2 15h37.6a18.8 18.8 0 0 1-37.6 0z" fill="#EAF8DC"/>
      <path d="M7.8 15h32.4a16.2 16.2 0 0 1-32.4 0z" fill="#F4677F"/>
      <g fill="#3B2A2A"><ellipse cx="16" cy="21" rx="1.3" ry="2"/><ellipse cx="24" cy="26" rx="1.3" ry="2"/><ellipse cx="32" cy="21" rx="1.3" ry="2"/><ellipse cx="20" cy="18" rx="1.1" ry="1.7"/><ellipse cx="28" cy="18" rx="1.1" ry="1.7"/></g>
      <path d="M11 16.5h7" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>
    </g>`);

  const PETAL = 'M24 24c-4.2-3.2-5.6-9.6-2.6-13.6 1.1-1.4 4.1-1.4 5.2 0 3 4 1.6 10.4-2.6 13.6z';
  /** Florcita de 5 pétalos (color --bf-a, borde --bf-line) con centro amarillo. */
  const flower = (cls = '') => svgArt('flower', cls, `<g class="bf-wing">
      ${[0, 72, 144, 216, 288].map((r) => `<path class="fl-petal" d="${PETAL}" transform="rotate(${r} 24 24)"/>`).join('')}
      <circle cx="24" cy="24" r="5" fill="#FFD66B" stroke="#D49A1C" stroke-width="1.3"/>
    </g>`);

  /** Un pétalo suelto. */
  const petal = (cls = '') => svgArt('petal', cls, `<g class="bf-wing">
      <path class="fl-petal" d="M24 41C14 33 11 19 18 10c2.6-3.3 9.4-3.3 12 0 7 9 4 23-6 31z"/>
      <path d="M24 37c-2-8-2-16 0-24" fill="none" stroke="var(--bf-line)" stroke-width="1.1" stroke-linecap="round" opacity="0.35"/>
    </g>`);

  /** Hojita. */
  const leaf = (cls = '') => svgArt('leaf', cls, `<g class="bf-wing">
      <path d="M8 40C9 20 22 8 41 7c0 20-13 33-33 33z" fill="var(--leaf)" stroke="#3E7A4A" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M10 38C18 29 26 20 36 12" fill="none" stroke="#3E7A4A" stroke-width="1.3" stroke-linecap="round" opacity="0.7"/>
    </g>`);

  /** Abejita: el cuerpo quieto, las alas en .bf-wing. */
  const bee = (cls = '') => svgArt('bee', cls, `
      <g class="bf-wing"><ellipse cx="17" cy="15" rx="7" ry="9" transform="rotate(-25 17 15)" fill="#FFFFFF" fill-opacity="0.85" stroke="#7AA7C7" stroke-width="1.3"/>
        <ellipse cx="31" cy="15" rx="7" ry="9" transform="rotate(25 31 15)" fill="#FFFFFF" fill-opacity="0.85" stroke="#7AA7C7" stroke-width="1.3"/></g>
      <ellipse cx="24" cy="29" rx="11" ry="9.5" fill="var(--bee-body, #FFD66B)" stroke="#3B2A2A" stroke-width="1.6"/>
      <path d="M20 20.5v17M27.5 20.5v17" stroke="#3B2A2A" stroke-width="3.2"/>
      <circle cx="31.5" cy="27" r="1.4" fill="#3B2A2A"/><circle cx="33.5" cy="31.5" r="1.4" fill="#F49BB0"/>
      <path d="M13 29l-3.5 1" stroke="#3B2A2A" stroke-width="1.6" stroke-linecap="round"/>`);

  /** Lo que cruza la pantalla: pétalos y hojitas, a veces una florcita, 1 de cada 5 una abejita. */
  function flyer(cls = '') {
    const r = Math.random();
    if (r < 0.2) return bee(cls);
    if (r < 0.5) return petal(cls);
    if (r < 0.75) return flower(cls);
    return leaf(cls);
  }

  /** Sticker de la tarjeta según el color de la tarea. */
  // Sin estilos en línea (la CSP no los deja): el color de la flor va por clase (.stk-lavanda...).
  function stickerFor(color) {
    if (color === 'menta') return leaf('stk');
    if (['lavanda', 'cielo', 'manteca'].includes(color)) return flower(`stk stk-${color}`);
    return melonSlice('stk');
  }

  /* Sandía dormida (días vacíos): entera, con carita. Las "z" van en capas SVG propias
     encima: así su animación la mueve el compositor (animar nodos internos de un SVG obliga a
     recalcular estilo y layout en cada cuadro). */
  const zLayer = (n, d) => `<svg class="sleepy sl-zs sl-zs${n}" viewBox="0 0 96 72" aria-hidden="true" focusable="false"><path class="sl-z" d="${d}" fill="none"/></svg>`;
  const sleepy = `<span class="sleepy-wrap" aria-hidden="true"><svg class="sleepy sl-main" viewBox="0 0 96 72" aria-hidden="true" focusable="false">
      <ellipse class="sl-shadow" cx="44" cy="66" rx="30" ry="4"/>
      <ellipse class="ml-rind" cx="44" cy="44" rx="30" ry="21"/>
      <path class="ml-stripe" d="M22 28c-4 10-4 22 0 31M33 24c-3 12-3 26 0 40M45 23c-2 13-2 29 0 42M57 24c3 12 3 26 0 40M67 29c4 10 4 21 0 30"/>
      <path class="sl-eye" d="M33 45q3.5 3 7 0M48 45q3.5 3 7 0" fill="none"/>
      <circle class="sl-blush" cx="30.5" cy="50.5" r="2.6"/><circle class="sl-blush" cx="57.5" cy="50.5" r="2.6"/>
      <path class="sl-eye" d="M41.5 53q2.5 1.8 5 0" fill="none"/>
      <path class="ml-stem" d="M44 23c1-4 3-6 6-7" fill="none"/>
    </svg>${zLayer(1, 'M66 20h7l-7 8h7')}${zLayer(2, 'M77 9h5l-5 6h5')}${zLayer(3, 'M86 1h3.5L86 5.5h3.5')}</span>`;

  const heartSticker = (cls = '') =>
    `<svg class="sticker heart ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="hs-fill" d="${HEART_D}"/><path class="hs-shine" d="M6.4 8.2c.6-1 1.6-1.4 2.6-1.2" fill="none"/></svg>`;
  const sparkle = (cls = '') =>
    `<svg class="sticker sparkle ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="sp-fill" d="M12 2c.9 5.6 4.4 9.1 10 10-5.6.9-9.1 4.4-10 10-.9-5.6-4.4-9.1-10-10 5.6-.9 9.1-4.4 10-10z"/></svg>`;


  /* Logo de arriba a la izquierda: un dibujito por tema (colores fijos, se ven sobre la tarjeta
     clara u oscura). Lo que "aletea" en las animaciones del logo va en .bf-wing. */
  const logoSvg = (id, inner) =>
    `<svg class="art logo-art" data-logo="${id}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g class="bf-wing">${inner}</g></svg>`;
  const LOGOS = {
    // Tajada de sandía (la de siempre).
    sandia: `<path d="M2 15h44a22 22 0 0 1-44 0z" fill="#5DAE63" stroke="#2F6B3A" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M5.2 15h37.6a18.8 18.8 0 0 1-37.6 0z" fill="#EAF8DC"/>
      <path d="M7.8 15h32.4a16.2 16.2 0 0 1-32.4 0z" fill="#F4677F"/>
      <g fill="#3B2A2A"><ellipse cx="16" cy="21" rx="1.3" ry="2"/><ellipse cx="24" cy="26" rx="1.3" ry="2"/><ellipse cx="32" cy="21" rx="1.3" ry="2"/><ellipse cx="20" cy="18" rx="1.1" ry="1.7"/><ellipse cx="28" cy="18" rx="1.1" ry="1.7"/></g>
      <path d="M11 16.5h7" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>`,
    // Ramita de menta: tallo y tres pares de hojas.
    menta: `<path d="M24 45V9" stroke="#2F7A55" stroke-width="2" stroke-linecap="round"/>
      ${[[13, 1], [23, 0.85], [33, 0.7]].map(([y, s]) => `<path d="M24 ${y + 4}c-2-6-8-9-15-8 1 6 7 10 15 8z" fill="#7DD3A6" stroke="#2F7A55" stroke-width="1.4" stroke-linejoin="round" transform="translate(24 ${y}) scale(${s}) translate(-24 -${y})"/>
      <path d="M24 ${y + 4}c2-6 8-9 15-8-1 6-7 10-15 8z" fill="#7DD3A6" stroke="#2F7A55" stroke-width="1.4" stroke-linejoin="round" transform="translate(24 ${y}) scale(${s}) translate(-24 -${y})"/>`).join('')}
      <path d="M24 9c-3-2-3-5 0-7 3 2 3 5 0 7z" fill="#A6E5C2" stroke="#2F7A55" stroke-width="1.3"/>`,
    // Durazno con hojita.
    durazno: `<path d="M24 12c-11-3-20 5-19 16 1 10 9 16 19 16s18-6 19-16c1-11-8-19-19-16z" fill="#FFB38A" stroke="#C8663A" stroke-width="1.6"/>
      <path d="M24 13c-4 8-4 22 0 30" fill="none" stroke="#E08A60" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>
      <ellipse cx="14" cy="24" rx="4" ry="6" fill="#FFD9C2" opacity="0.8"/>
      <path d="M24 12c0-4 2-7 5-9" stroke="#7A4A2A" stroke-width="1.8" stroke-linecap="round" fill="none"/>
      <path d="M27 7c5-4 12-3 14 0-4 4-10 4-14 0z" fill="#6DBB6E" stroke="#3E7A4A" stroke-width="1.3" stroke-linejoin="round"/>`,
    // Ramito de lavanda: tres tallos con capullos.
    lavanda: `<path d="M24 46V18M17 46l3-26M31 46l-3-26" stroke="#4E8A5A" stroke-width="1.8" stroke-linecap="round" fill="none"/>
      ${[[24, 4], [17.5, 10], [30.5, 10]].map(([x, y0]) => [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${x + (i % 2 ? 2 : -2)}" cy="${y0 + i * 4}" rx="2.4" ry="3.2" fill="${i % 2 ? '#9B7BE0' : '#B79BF0'}" stroke="#6A4FB0" stroke-width="0.9"/>`).join('')).join('')}
      <path d="M17 40c4 2 10 2 14 0" stroke="#E7A3C0" stroke-width="3" stroke-linecap="round" fill="none"/>`,
    // Nube con sol.
    cielo: `<g stroke="#E8A317" stroke-width="2" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((r) => `<path d="M31 6v4" transform="rotate(${r} 31 17)"/>`).join('')}</g>
      <circle cx="31" cy="17" r="7" fill="#FFD66B" stroke="#E8A317" stroke-width="1.5"/>
      <path d="M12 40h23a8 8 0 0 0 0-16 10 10 0 0 0-19-2 8 8 0 0 0-4 18z" fill="#FFFFFF" stroke="#5E8FC7" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M15 33h14" stroke="#CFE2F7" stroke-width="2" stroke-linecap="round"/>`,
    // Vaso de limonada con rodaja de limón y pajita.
    limonada: `<path d="M31 4l-4 14" stroke="#F06B8A" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M11 14h26l-3.5 29a3 3 0 0 1-3 2.6H17.5a3 3 0 0 1-3-2.6z" fill="#FFF7C2" stroke="#6E9CC2" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M12.8 22h22.4l-2.6 21a2 2 0 0 1-2 1.6H17.4a2 2 0 0 1-2-1.6z" fill="#FFE066"/>
      <circle cx="20" cy="31" r="1.6" fill="#FFFFFF" opacity="0.9"/><circle cx="27" cy="36" r="1.2" fill="#FFFFFF" opacity="0.9"/>
      <circle cx="12" cy="14" r="6.5" fill="#FFE066" stroke="#D9A400" stroke-width="1.5"/>
      <path d="M12 8.5v11M6.5 14h11M8.2 10.2l7.6 7.6M15.8 10.2l-7.6 7.6" stroke="#F2C230" stroke-width="1"/>`,
    // Rosa con dos hojas.
    rosas: `<path d="M24 34v12" stroke="#3E7A4A" stroke-width="2" stroke-linecap="round"/>
      <path d="M24 40c-4-4-10-4-13-1 3 4 9 4 13 1z" fill="#6DBB6E" stroke="#3E7A4A" stroke-width="1.3"/>
      <path d="M24 38c4-4 10-4 13-1-3 4-9 4-13 1z" fill="#6DBB6E" stroke="#3E7A4A" stroke-width="1.3"/>
      <path d="M24 35c-9 0-14-6-13-14 1-6 6-11 13-11s12 5 13 11c1 8-4 14-13 14z" fill="#F57DA6" stroke="#B83A6B" stroke-width="1.6"/>
      <path d="M24 29c-5 0-8-3-7.5-7.5C17 17 20 15 24 15s7 2.5 7.5 6.5C32 26 29 29 24 29z" fill="#FBA3C2" stroke="#B83A6B" stroke-width="1.3"/>
      <path d="M21 22c0-2.5 1.5-4 3.5-4s3 1.5 3 3.2-1.4 2.8-3 2.8" fill="none" stroke="#B83A6B" stroke-width="1.4" stroke-linecap="round"/>`,
    // Maceta con brote.
    huerta: `<path d="M24 30V17" stroke="#3E7A4A" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M24 21c-2-7-9-10-15-8 1 7 8 10 15 8z" fill="#7CC47F" stroke="#3E7A4A" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M24 17c2-7 9-11 15-9-1 7-8 11-15 9z" fill="#9AD69B" stroke="#3E7A4A" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M11 30h26l-3 15H14z" fill="#E08A60" stroke="#9A4E2C" stroke-width="1.6" stroke-linejoin="round"/>
      <rect x="9" y="27" width="30" height="6" rx="2" fill="#EFA27C" stroke="#9A4E2C" stroke-width="1.6"/>`,
    // Flor coral de seis pétalos redondos.
    coral: `${[0, 60, 120, 180, 240, 300].map((r) => `<ellipse cx="24" cy="12" rx="7" ry="9" fill="#FF8A78" stroke="#C4493A" stroke-width="1.4" transform="rotate(${r} 24 24)"/>`).join('')}
      <circle cx="24" cy="24" r="7" fill="#FFD66B" stroke="#D49A1C" stroke-width="1.4"/>
      <g fill="#D49A1C"><circle cx="22" cy="22.5" r="1"/><circle cx="26" cy="23" r="1"/><circle cx="24" cy="26.5" r="1"/></g>`,
    // Luna con una tajadita de sandía y estrellitas.
    noche: `<path d="M30 5a19 19 0 1 0 13 30A16 16 0 0 1 30 5z" fill="#FFE7A3" stroke="#D9A400" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M8 31h18a9 9 0 0 1-18 0z" fill="#5DAE63" stroke="#2F6B3A" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M10.4 31h13.2a6.6 6.6 0 0 1-13.2 0z" fill="#F4677F"/>
      <g fill="#3B2A2A"><circle cx="14" cy="33.5" r="0.9"/><circle cx="17" cy="35.5" r="0.9"/><circle cx="20" cy="33.5" r="0.9"/></g>
      <path d="M38 8l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#FFE7A3"/>
      <path d="M42 22l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" fill="#FFE7A3"/>`,
  };
  /** Logo del tema (uno desconocido usa la sandía). */
  const logoFor = (id) => (LOGOS[id] ? logoSvg(id, LOGOS[id]) : logoSvg('sandia', LOGOS.sandia));

  const api = { icons, melonSlice, flower, petal, leaf, bee, flyer, stickerFor, sleepy, heartSticker, sparkle, HEART_D, logoFor, LOGO_IDS: Object.keys(LOGOS) };
  if (typeof module === 'object' && module.exports) module.exports = api; // pruebas (node:test)
  else window.Icons = api;
})();
