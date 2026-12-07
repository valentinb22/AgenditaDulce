'use strict';
/* Los 100 íconos que se eligen para cada tarea (campo "Ícono" del formulario).
   5 categorías de 20: frutas, flores, plantas, animalitos y cositas.
   Mismo estilo que la tajada de sandía: 48x48, colores fijos pastel, borde un poco más oscuro.
   Sin estilos en línea ni ids (CSP y muchos íconos juntos en la misma pantalla).
   En el navegador queda en window.TaskIcons; en Node, module.exports (pruebas). */
(function () {
  const n = (v) => Math.round(v * 10) / 10;
  const S = (id, inner) => `<svg class="art ticon" viewBox="0 0 48 48" data-ticon="${id}" aria-hidden="true">${inner}</svg>`;
  const INK = '#3B2A2A';
  const G = '#6DBB6E';
  const GL = '#3E7A4A';
  const ring = (count, fn) => Array.from({ length: count }, (_, i) => fn(n((i * 360) / count))).join('');
  const at = (cx, cy, s, inner) => `<g transform="translate(${n(cx - 24 * s)} ${n(cy - 24 * s)}) scale(${s})">${inner}</g>`;
  const leaf = (d, fill = G, line = GL) => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="1.3" stroke-linejoin="round"/>`;
  const stem = (d, color = '#7A4E2A', w = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  const shine = (d) => `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const eyes = (cx, cy, gap, r = 1.9) => dot(n(cx - gap), cy, r, INK) + dot(n(cx + gap), cy, r, INK);
  const smile = (cx, cy, w = 2) => `<path d="M${n(cx - w)} ${cy}q${w} ${w} ${2 * w} 0" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>`;
  const blush = (cx, cy, gap, r = 2.2) => `<circle cx="${n(cx - gap)}" cy="${cy}" r="${r}" fill="#F7A0B5" opacity="0.75"/><circle cx="${n(cx + gap)}" cy="${cy}" r="${r}" fill="#F7A0B5" opacity="0.75"/>`;
  const face = (cx, cy, gap = 5, r = 1.9) => eyes(cx, cy, gap, r) + smile(cx, n(cy + 3.5)) + blush(cx, n(cy + 3), n(gap + 3.2));
  const heart = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0c-3-3-6 0-3 3l3 2 3-2c3-3 0-6-3-3z" fill="${fill}"/>`;
  const petals = (count, rx, ry, dist, fill, line) => ring(count, (a) =>
    `<ellipse cx="24" cy="${n(24 - dist)}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${line}" stroke-width="1.2" transform="rotate(${a} 24 24)"/>`);
  const flower = (count, rx, ry, dist, fill, line, center, cline, cr) =>
    petals(count, rx, ry, dist, fill, line) +
    `<circle cx="24" cy="24" r="${cr}" fill="${center}" stroke="${cline}" stroke-width="1.4"/>` +
    shine(`M${n(24 - cr / 2)} ${n(24 - cr / 4)}a${n(cr / 2)} ${n(cr / 2)} 0 0 1 ${n(cr / 2)}-${n(cr / 2)}`);
  const tulip = (fill, line, vein) => `
    <path d="M24 30v15" stroke="${GL}" stroke-width="2" stroke-linecap="round"/>
    ${leaf('M24 41c-3-6-9-8-13-7 2 5 8 8 13 7z')}
    <path d="M13 12c0 12 4 19 11 19s11-7 11-19l-5.5 5L24 9l-5.5 8z" fill="${fill}" stroke="${line}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M24 9v20" stroke="${vein}" stroke-width="1.2" opacity="0.7"/>`;
  const pot = (y, fill, line) =>
    `<path d="M13 ${y}h22l-3 ${44 - y}H16z" fill="${fill}" stroke="${line}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<rect x="11.5" y="${y}" width="25" height="4.5" rx="1.5" fill="${fill}" stroke="${line}" stroke-width="1.5"/>`;
  const starPts = (cx, cy, ro, ri, k = 5) => Array.from({ length: k * 2 }, (_, i) => {
    const r = i % 2 ? ri : ro;
    const a = (Math.PI / k) * i - Math.PI / 2;
    return `${n(cx + r * Math.cos(a))},${n(cy + r * Math.sin(a))}`;
  }).join(' ');
  // Varios círculos con un solo borde por fuera (nubes, copas de árbol, lana).
  const blob = (circles, fill, line) =>
    circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${line}" stroke-width="2.6"/>`).join('') +
    circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');

  const PINK = ['#F7A0C0', '#C2557F'];
  const SKY = ['#9CC9F2', '#3F76A6'];
  const YEL = ['#FFE066', '#C9A400'];

  const FRUTAS = [
    ['sandia', 'Sandía', `
      <path d="M4 15h40a20 20 0 0 1-40 0z" fill="${G}" stroke="${GL}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M7 15h34a17 17 0 0 1-34 0z" fill="#E8F7D8"/>
      <path d="M9 15h30a15 15 0 0 1-30 0z" fill="#F4677F"/>
      ${[[17, 21], [24, 24], [31, 21], [20, 28], [28, 28]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1" ry="1.7" fill="${INK}"/>`).join('')}`],
    ['frutilla', 'Frutilla', `
      <path d="M24 44C14 38 8 28 9 20c1-6 7-8 15-8s14 2 15 8c1 8-5 18-15 24z" fill="#F4677F" stroke="#B8324C" stroke-width="1.6" stroke-linejoin="round"/>
      <g fill="#FFE7A3">${[[17, 21], [24, 19], [31, 21], [14, 28], [21, 27], [28, 27], [34, 28], [18, 34], [25, 34], [31, 34], [22, 40], [27, 40]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1" ry="1.5"/>`).join('')}</g>
      <path d="M24 13c-3-4-9-5-13-3 3 3 8 5 13 3zM24 13c3-4 9-5 13-3-3 3-8 5-13 3zM24 13c-1-4 0-7 2-9" fill="${G}" stroke="${GL}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/>`],
    ['cerezas', 'Cerezas', `
      <path d="M17 30C19 18 25 10 33 6M31 31C30 20 31 12 33 6" fill="none" stroke="#5E8A3A" stroke-width="1.8" stroke-linecap="round"/>
      ${leaf('M33 6c4-1 8 1 9 4-4 1-7 0-9-4z')}
      <circle cx="15" cy="35" r="8" fill="#E2405B" stroke="#9E2338" stroke-width="1.6"/><circle cx="31" cy="36" r="8" fill="#E2405B" stroke="#9E2338" stroke-width="1.6"/>
      ${shine('M11 32a4 4 0 0 1 4-3M27 33a4 4 0 0 1 4-3')}`],
    ['naranja', 'Naranja', `
      <circle cx="24" cy="26" r="17" fill="#FFA94D" stroke="#C46A12" stroke-width="1.6"/>
      <circle cx="24" cy="26" r="13.5" fill="#FFD08A"/>
      <g stroke="#FFA94D" stroke-width="1.6">${[0, 45, 90, 135].map((r) => `<path d="M24 13v26" transform="rotate(${r} 24 26)"/>`).join('')}</g>
      <circle cx="24" cy="26" r="2" fill="#FFF3DC"/>
      ${leaf('M24 9c1-3 4-5 7-5-1 3-4 5-7 5z')}`],
    ['palta', 'Palta', `
      <path d="M24 5c-7 0-10 9-12 17-3 11 2 21 12 21s15-10 12-21C34 14 31 5 24 5z" fill="#6FA84A" stroke="#3E6B26" stroke-width="1.6"/>
      <path d="M24 10c-5 0-7 7-8.5 13-2 9 1.5 16 8.5 16s10.5-7 8.5-16C31 17 29 10 24 10z" fill="#D8EFA4"/>
      <circle cx="24" cy="29" r="6.5" fill="#A0683A" stroke="#6E431F" stroke-width="1.3"/>
      <path d="M21.5 26.5a3 3 0 0 1 3-1.5" stroke="#E0B48A" stroke-width="1.3" stroke-linecap="round" fill="none"/>`],
    ['limon', 'Limón', `
      <path d="M11 23l-7 4 7 4zM37 23l7 4-7 4z" fill="#FFE45C" stroke="#C9A400" stroke-width="1.3" stroke-linejoin="round"/>
      <ellipse cx="24" cy="27" rx="15" ry="12" fill="#FFE45C" stroke="#C9A400" stroke-width="1.6"/>
      ${leaf('M24 15c2-5 7-8 12-7-1 5-7 8-12 7z')}
      ${shine('M14 24a9 7 0 0 1 7-5')}`],
    ['manzana', 'Manzana', `
      <path d="M24 14c-4-3-14-3-15 8-1 10 6 20 11 20 2 0 3-1 4-1s2 1 4 1c5 0 12-10 11-20-1-11-11-11-15-8z" fill="#F25C5C" stroke="#A82D3A" stroke-width="1.6" stroke-linejoin="round"/>
      ${stem('M24 15c0-4 1-7 3-9')}
      ${leaf('M27 9c3-4 8-4 10-2-3 3-7 4-10 2z')}
      ${shine('M14 24c0-4 2-6 5-7')}`],
    ['pera', 'Pera', `
      <path d="M24 8c-4 0-5 5-5 9 0 4-7 7-7 15 0 7 6 11 12 11s12-4 12-11c0-8-7-11-7-15 0-4-1-9-5-9z" fill="#C8DE6A" stroke="#7E9A2A" stroke-width="1.6" stroke-linejoin="round"/>
      ${stem('M24 9c0-3 1-5 2-6')}
      ${leaf('M26 6c3-3 7-3 9-1-3 2-6 3-9 1z')}
      ${shine('M16 32c0-3 1-5 3-6')}`],
    ['banana', 'Banana', `
      <path d="M10 9c-3 1-4 4-3 8 2 13 13 22 28 21 3 0 5-2 4-4-1-1-3-1-5-1-11 0-19-7-21-18-1-4-1-6-3-6z" fill="#FFE066" stroke="#C99A00" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M10 16c3 10 11 17 22 18" fill="none" stroke="#F2C230" stroke-width="1.3"/>
      ${stem('M10 9l-1-3', '#7A4E2A', 2.6)}
      <circle cx="37" cy="36" r="1.3" fill="#7A4E2A"/>`],
    ['uvas', 'Uvas', `
      ${stem('M24 11c0-3 1-5 3-7')}
      ${leaf('M25 10c2-4 8-6 12-4-2 4-8 6-12 4z')}
      ${[[13.5, 17], [24, 16], [34.5, 17], [19, 26], [29, 26], [24, 35]].map(([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="5.5" fill="#A47CE8" stroke="#6A4FB0" stroke-width="1.4"/><circle cx="${n(x - 2)}" cy="${y - 2}" r="1.2" fill="#FFFFFF" opacity="0.7"/>`).join('')}`],
    ['durazno', 'Durazno', `
      <path d="M24 12c-9-4-18 2-18 13 0 10 8 17 18 17s18-7 18-17c0-11-9-17-18-13z" fill="#FFB38A" stroke="#C9693A" stroke-width="1.6"/>
      <path d="M24 13c-3 8-3 18 0 28" fill="none" stroke="#E8906A" stroke-width="1.4"/>
      <circle cx="15" cy="29" r="4" fill="#F28C7A" opacity="0.45"/>
      ${stem('M24 12c0-3 1-5 2-7')}
      ${leaf('M26 12c2-5 8-7 12-5-2 5-8 7-12 5z')}`],
    ['kiwi', 'Kiwi', `
      <circle cx="24" cy="24" r="18" fill="#8B6A3E" stroke="#5E4422" stroke-width="1.6"/>
      <circle cx="24" cy="24" r="15" fill="#9BCB4C"/>
      <circle cx="24" cy="24" r="6" fill="#EAF3C8"/>
      ${ring(10, (a) => `<ellipse cx="24" cy="14" rx="0.9" ry="1.8" fill="${INK}" transform="rotate(${a} 24 24)"/>`)}`],
    ['anana', 'Ananá', `
      <path d="M24 21c-2-5-6-8-10-9 3 4 5 7 6 9zM24 21c2-5 6-8 10-9-3 4-5 7-6 9zM24 21c-2-6-1-12 0-17 2 5 2 11 0 17z" fill="${G}" stroke="${GL}" stroke-width="1.3" stroke-linejoin="round"/>
      <ellipse cx="24" cy="32" rx="11" ry="12.5" fill="#FFC93C" stroke="#C98A00" stroke-width="1.6"/>
      <g fill="none" stroke="#C98A00" stroke-width="1.1" stroke-linecap="round">${[[18, 25], [24, 24], [30, 25], [15, 31], [21, 31], [27, 31], [33, 31], [18, 37], [24, 37], [30, 37]].map(([x, y]) => `<path d="M${x - 2} ${y}l2 2 2-2"/>`).join('')}</g>`],
    ['frambuesa', 'Frambuesa', `
      ${[[17, 17], [24, 17], [31, 17], [13.5, 23], [20.5, 23], [27.5, 23], [34.5, 23], [17, 29], [24, 29], [31, 29], [20.5, 35], [27.5, 35], [24, 40.5]].map(([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="3.8" fill="#E8457A" stroke="#A82050" stroke-width="1.1"/>`).join('')}
      ${stem('M24 14V7', GL, 1.8)}
      ${leaf('M24 14c-4-3-9-3-12-1 3 2 8 3 12 1zM24 14c4-3 9-3 12-1-3 2-8 3-12 1z')}`],
    ['arandanos', 'Arándanos', `
      ${leaf('M30 10c3-4 9-5 12-3-2 4-8 6-12 3z')}
      ${[[24, 18, 9], [15, 30, 9], [33, 31, 9]].map(([x, y, r]) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="#6C8EE0" stroke="#34519E" stroke-width="1.5"/><circle cx="${x}" cy="${y - 4}" r="2.4" fill="#2E3F7A"/>${shine(`M${x - 5} ${y + 1}a5 5 0 0 1 2-4`)}`).join('')}`],
    ['mango', 'Mango', `
      <path d="M14 36c-7-7-6-21 6-27 12-5 22 4 20 15-2 12-17 20-26 12z" fill="#FFC24D" stroke="#C9851A" stroke-width="1.6"/>
      <path d="M30 12c6 2 9 7 9 12-4-1-8-5-9-12z" fill="#F2705A" opacity="0.55"/>
      ${stem('M21 9c0-2 1-4 3-5')}
      ${leaf('M23 6c3-3 8-3 11 0-3 3-8 3-11 0z')}
      ${shine('M13 26c0-4 1-7 3-9')}`],
    ['coco', 'Coco', `
      <path d="M5 22a19 19 0 0 0 38 0z" fill="#8A5A2B" stroke="#5E3A17" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M12 30l2 1M20 37h2M31 34l1-1M36 28l1 1" stroke="#B8814F" stroke-width="1.2" stroke-linecap="round"/>
      <ellipse cx="24" cy="22" rx="19" ry="5" fill="#FFF8EE" stroke="#5E3A17" stroke-width="1.4"/>
      <ellipse cx="24" cy="22" rx="14" ry="3" fill="#DDF0FB"/>
      ${stem('M30 22l6-16 4-1', '#F57DA6', 2.6)}`],
    ['granada', 'Granada', `
      <path d="M19 11l1-6 3 3 1-4 1 4 3-3 1 6z" fill="#D9384E" stroke="#8E1F33" stroke-width="1.3" stroke-linejoin="round"/>
      <circle cx="24" cy="27" r="16" fill="#D9384E" stroke="#8E1F33" stroke-width="1.6"/>
      ${[[28, 30], [32, 25], [26, 36], [33, 33]].map(([x, y]) => dot(x, y, 1.2, '#FF9DAE')).join('')}
      ${shine('M13 25c0-5 3-8 7-10')}`],
    ['ciruela', 'Ciruela', `
      <circle cx="24" cy="27" r="15" fill="#8E5BC4" stroke="#5A3487" stroke-width="1.6"/>
      <path d="M24 13c-4 6-4 20 0 28" fill="none" stroke="#B48BE0" stroke-width="1.4"/>
      ${stem('M24 13c0-3 1-6 3-8')}
      ${leaf('M26 9c3-4 9-4 12-1-4 3-9 3-12 1z')}
      ${shine('M14 25c0-4 2-7 5-8')}`],
    ['mandarina', 'Mandarina', `
      <ellipse cx="24" cy="28" rx="17" ry="14" fill="#FF9D3B" stroke="#C46A12" stroke-width="1.6"/>
      <path d="M21 14.5q3 2 6 0" fill="none" stroke="#C46A12" stroke-width="1.3" stroke-linecap="round"/>
      ${leaf('M24 14c-3-5-8-6-12-4 3 4 8 5 12 4zM24 14c2-5 7-7 11-6-2 4-7 7-11 6z')}
      ${[[16, 28], [20, 34], [30, 24], [32, 32], [26, 38]].map(([x, y]) => dot(x, y, 0.8, '#E07A1F')).join('')}
      ${shine('M12 26c0-4 2-6 5-8')}`],
  ];

  const FLORES = [
    ['girasol', 'Girasol', `
      ${ring(12, (a) => `<ellipse cx="24" cy="10" rx="3.6" ry="7.5" fill="#FFD23F" stroke="#D49A1C" stroke-width="1.1" transform="rotate(${a} 24 24)"/>`)}
      <circle cx="24" cy="24" r="8" fill="#8A5A2B" stroke="#5E3A17" stroke-width="1.4"/>
      <g fill="#C08A55">${[[21, 21], [27, 21], [24, 24], [21, 27], [27, 27]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1"/>`).join('')}</g>`],
    ['tulipan', 'Tulipán violeta', tulip('#A47CE8', '#6A4FB0', '#8A63D6')],
    ['margarita', 'Margarita', `
      ${ring(10, (a) => `<ellipse cx="24" cy="11" rx="4" ry="8" fill="#FFFFFF" stroke="#B9AFC4" stroke-width="1.2" transform="rotate(${a} 24 24)"/>`)}
      <circle cx="24" cy="24" r="6.5" fill="#FFD23F" stroke="#D49A1C" stroke-width="1.4"/>
      <path d="M21.5 22.5a3 3 0 0 1 3-2" stroke="#FFF3B0" stroke-width="1.3" stroke-linecap="round" fill="none"/>`],
    ['rosa', 'Rosa', `
      ${leaf('M24 34c-6 6-14 6-18 3 4-5 11-6 18-3zM24 34c6 6 14 6 18 3-4-5-11-6-18-3z')}
      <circle cx="24" cy="22" r="14" fill="#F25C7A" stroke="#A82D4A" stroke-width="1.6"/>
      <path d="M24 21c2.5 0 3.5 2.5 2 4.5s-6.5 1.5-6.5-3 4-7.5 9-6 7.5 6.5 4.5 10.5" fill="none" stroke="#A82D4A" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M12 18c3 1 5 4 5 8M36 18c-3 1-5 4-5 8" fill="none" stroke="#C63A5C" stroke-width="1.2" stroke-linecap="round"/>`],
    ['tulipan-rosa', 'Tulipán rosa', tulip('#F78FB3', '#B83A6B', '#E86A9A')],
    ['tulipan-rojo', 'Tulipán rojo', tulip('#F2545B', '#A8283A', '#D93A45')],
    ['lavanda', 'Lavanda', `
      ${stem('M18 44c0-12 2-24 4-34M30 44c0-12-2-22-5-30', GL, 1.6)}
      ${[[21.5, 12, -1], [21, 17, 1], [20.5, 22, -1], [20, 27, 1], [25.5, 16, 1], [26.5, 21, -1], [27.3, 26, 1], [28, 31, -1]].map(([x, y, s]) =>
        `<ellipse cx="${n(x + s * 2)}" cy="${y}" rx="3" ry="3.8" fill="#A685E2" stroke="#6A4FB0" stroke-width="1"/>`).join('')}
      ${stem('M16 38h16', '#F57DA6', 2.6)}`],
    ['flor-rosa', 'Flor rosa', flower(5, 7, 9, 9, PINK[0], PINK[1], '#FFE066', '#D49A1C', 5.5)],
    ['flor-celeste', 'Flor celeste', flower(5, 7, 9, 9, SKY[0], SKY[1], '#FFF3B0', '#C9A400', 5.5)],
    ['flor-amarilla', 'Flor amarilla', flower(5, 7, 9, 9, YEL[0], YEL[1], '#F28C38', '#B85A12', 5.5)],
    ['flor-coral', 'Flor coral', flower(6, 6, 8.5, 10, '#FF8E7A', '#C24E3E', '#FFE7A3', '#C98A00', 5)],
    ['flor-lila', 'Flor lila', flower(8, 3.6, 9, 11, '#C9A7F2', '#7B55C2', '#FFD23F', '#D49A1C', 5.5)],
    ['hibisco', 'Hibisco', `
      ${petals(5, 9.5, 10, 9, '#FF5E7E', '#B8324C')}
      <circle cx="24" cy="24" r="5" fill="#B8243F"/>
      ${stem('M24 24c3-3 6-6 9-10', '#FFD23F', 2)}
      ${[[33, 14], [35.5, 12.5], [31.5, 11.5]].map(([x, y]) => dot(x, y, 1.4, '#FFD23F')).join('')}`],
    ['cerezo', 'Flor de cerezo', `
      ${petals(5, 7.5, 8.5, 9, '#FFD1E0', '#D97A9E')}
      ${ring(5, (a) => `<path d="M22.5 6.5l1.5 2 1.5-2" fill="none" stroke="#D97A9E" stroke-width="1.1" stroke-linecap="round" transform="rotate(${a} 24 24)"/>`)}
      <circle cx="24" cy="24" r="3.5" fill="#F7A0C0"/>
      ${ring(5, (a) => `<circle cx="24" cy="18.5" r="1" fill="#C2557F" transform="rotate(${n(a + 36)} 24 24)"/>`)}`],
    ['amapola', 'Amapola', `
      ${petals(4, 9.5, 10, 8, '#F0483E', '#A8261E')}
      <circle cx="24" cy="24" r="5" fill="${INK}"/>
      ${ring(8, (a) => `<circle cx="24" cy="16.5" r="0.9" fill="${INK}" transform="rotate(${a} 24 24)"/>`)}
      ${shine('M14 14c2-2 4-3 6-3')}`],
    ['campanita', 'Campanitas', `
      ${stem('M10 44C10 26 18 12 36 8', GL, 1.8)}
      ${stem('M14 24.7V28M22.5 14l.5 4M33 9l1 3', GL, 1.4)}
      ${[[14, 28], [23, 18], [34, 12]].map(([x, y]) =>
        `<path d="M${x} ${y}c-3 0-5 3-5 8 0 1-1 2-1 3h12c0-1-1-2-1-3 0-5-2-8-5-8z" fill="#8F9CF0" stroke="#4E5BB5" stroke-width="1.3" stroke-linejoin="round"/>`).join('')}
      ${leaf('M10 40c-3-3-4-7-2-10 3 2 3 6 2 10z')}`],
    ['clavel', 'Clavel', `
      ${stem('M24 35v9', GL, 2)}
      ${leaf('M24 40c-4-3-9-3-11-1 3 2 7 3 11 1z')}
      <path d="M20 30h8l-1.5 5h-5z" fill="${G}" stroke="${GL}" stroke-width="1.2" stroke-linejoin="round"/>
      <polygon points="${starPts(24, 18, 13, 10.5, 12)}" fill="#F57DA6" stroke="#B83A6B" stroke-width="1.3" stroke-linejoin="round"/>
      <polygon points="${starPts(24, 18, 8, 6, 9)}" fill="#F99BBF" stroke="#D0628E" stroke-width="1" stroke-linejoin="round"/>`],
    ['violeta', 'Violeta', `
      <ellipse cx="18" cy="15" rx="8" ry="8" fill="#7B4FC9" stroke="#4E2E8E" stroke-width="1.3"/>
      <ellipse cx="30" cy="15" rx="8" ry="8" fill="#7B4FC9" stroke="#4E2E8E" stroke-width="1.3"/>
      <ellipse cx="13" cy="25" rx="7.5" ry="7" fill="#B597F0" stroke="#6A4FB0" stroke-width="1.3"/>
      <ellipse cx="35" cy="25" rx="7.5" ry="7" fill="#B597F0" stroke="#6A4FB0" stroke-width="1.3"/>
      <ellipse cx="24" cy="32" rx="9" ry="8" fill="#B597F0" stroke="#6A4FB0" stroke-width="1.3"/>
      ${stem('M24 28v4M21 27l-2 3M27 27l2 3', '#4E2E8E', 1.2)}
      <circle cx="24" cy="24.5" r="3.5" fill="#FFD23F" stroke="#D49A1C" stroke-width="1"/>`],
    ['ramo', 'Ramo de flores', `
      ${stem('M18 26l6 8M24 22v12M30 26l-6 8', GL, 1.6)}
      ${at(16, 17, 0.38, flower(5, 7, 9, 9, PINK[0], PINK[1], '#FFE066', '#D49A1C', 5.5))}
      ${at(32, 17, 0.38, flower(5, 7, 9, 9, SKY[0], SKY[1], '#FFF3B0', '#C9A400', 5.5))}
      ${at(24, 11, 0.4, flower(5, 7, 9, 9, YEL[0], YEL[1], '#F28C38', '#B85A12', 5.5))}
      <path d="M12 26l12 20 12-20z" fill="#FFD3E2" stroke="#B83A6B" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M24 34c-4-3-8-2-8 1 0 3 4 3 8-1zM24 34c4-3 8-2 8 1 0 3-4 3-8-1z" fill="#F57DA6" stroke="#B83A6B" stroke-width="1.1"/>`],
    ['flor-maceta', 'Flor en maceta', `
      ${stem('M24 26v10', GL, 2)}
      ${leaf('M24 32c-4-3-8-3-10-1 3 3 7 3 10 1zM24 30c4-3 8-3 10-1-3 3-7 3-10 1z')}
      ${at(24, 15, 0.55, flower(6, 6, 8.5, 10, '#F99BBF', '#C2557F', '#FFE066', '#D49A1C', 5))}
      ${pot(34, '#E08A60', '#9A4E2C')}`],
  ];

  const PLANTAS = [
    ['cactus', 'Cactus', `
      <path d="M19 32V14a5 5 0 0 1 10 0v18z" fill="#7CC47F" stroke="${GL}" stroke-width="1.6"/>
      <path d="M19 24h-4a3 3 0 0 1-3-3v-4a2.5 2.5 0 0 1 5 0v3h2M29 21h4a3 3 0 0 0 3-3v-3a2.5 2.5 0 0 0-5 0v2h-2" fill="#7CC47F" stroke="${GL}" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="24" cy="8" r="2.6" fill="#F57DA6" stroke="#B83A6B" stroke-width="1.1"/>
      ${stem('M22 18l-1 1M26 22l1 1M22 27l-1 1', GL, 1)}
      <path d="M12 32h24l-3 13H15z" fill="#E08A60" stroke="#9A4E2C" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M14 36h20" stroke="#C46E48" stroke-width="1.4"/>`],
    ['suculenta', 'Suculenta', `
      ${ring(8, (a) => `<path d="M24 22c-3-5-3-11 0-15 3 4 3 10 0 15z" fill="#8CCFB0" stroke="#3E8A6A" stroke-width="1.2" stroke-linejoin="round" transform="rotate(${a} 24 22)"/>`)}
      ${ring(8, (a) => `<path d="M24 22c-2-3-2-7 0-9 2 2 2 6 0 9z" fill="#B5E5CD" stroke="#3E8A6A" stroke-width="1" transform="rotate(${n(a + 22.5)} 24 22)"/>`)}
      ${pot(31, '#F7A0C0', '#B83A6B')}`],
    ['monstera', 'Monstera', `
      ${stem('M24 44V32', '#2E6B40', 2.2)}
      <path d="M24 34C12 34 5 26 6 17 7 9 15 5 24 9c9-4 17 0 18 8 1 9-6 17-18 17z" fill="#4FA868" stroke="#2E6B40" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M24 10v24" stroke="#2E6B40" stroke-width="1.3"/>
      <path d="M8 16l8 3M7 24l9-1M10 30l8-4M40 16l-8 3M41 24l-9-1M38 30l-8-4" stroke="#DFF2E2" stroke-width="2.2" stroke-linecap="round"/>`],
    ['helecho', 'Helecho', `<g transform="rotate(25 24 26)">
      ${stem('M24 45V5', GL, 1.6)}
      ${[10, 15, 20, 25, 30, 35, 40].map((y) => {
        const w = n(4 + ((y - 6) / 38) * 6);
        return leaf(`M24 ${y}c-${w / 2} -2 -${w} -1 -${w} 1 ${w / 2} 2 ${w} 1 ${w} -1zM24 ${y}c${w / 2} -2 ${w} -1 ${w} 1 -${w / 2} 2 -${w} 1 -${w} -1z`, '#7CC47F');
      }).join('')}</g>`],
    ['brote', 'Brote en maceta', `
      ${stem('M24 33V21', GL, 2)}
      ${leaf('M24 22c-2-6-8-8-13-6 1 6 7 8 13 6zM24 20c2-6 8-8 13-6-1 6-7 8-13 6z')}
      ${pot(32, '#E08A60', '#9A4E2C')}`],
    ['arbolito', 'Arbolito', `
      <path d="M22 44V30h4v14z" fill="#A0703F" stroke="#6E431F" stroke-width="1.3" stroke-linejoin="round"/>
      ${blob([[16, 22, 9], [32, 22, 9], [24, 15, 11], [24, 26, 10]], '#7CC47F', GL)}
      ${[[18, 20], [29, 14], [30, 26], [21, 29]].map(([x, y]) => dot(x, y, 1.8, '#F25C5C')).join('')}`],
    ['trebol', 'Trébol', `
      ${stem('M24 23c2 8 6 14 10 20', GL, 1.8)}
      ${ring(4, (a) => `<path d="M24 23C20 19 14 13 18 9.5S24 11 24 14c0-3 2-7 6-4.5s-2 9.5-6 13.5z" fill="#5DBB63" stroke="#2E7A3A" stroke-width="1.3" stroke-linejoin="round" transform="rotate(${n(a + 45)} 24 23)"/>`)}`],
    ['hojita', 'Hojita', `
      <path d="M10 38C10 20 22 8 40 8c0 18-12 30-30 30z" fill="${G}" stroke="${GL}" stroke-width="1.6" stroke-linejoin="round"/>
      ${stem('M8 40L34 14M18 30l-1-6M18 30l6 1M25 23l-1-6M25 23l6 1', GL, 1.3)}`],
    ['hoja-otono', 'Hoja de otoño', `
      ${stem('M24 30v14', '#B85A12', 2)}
      <polygon points="${starPts(24, 22, 18, 9, 5)}" fill="#F2994A" stroke="#B85A12" stroke-width="1.8" stroke-linejoin="round"/>
      ${stem('M24 22V6M24 22l15-5M24 22l-15-5M24 22l9 12M24 22l-9 12', '#D9772A', 1.1)}`],
    ['hongo', 'Hongo', `
      <path d="M19 28h10l1 13c0 2-2 3-6 3s-6-1-6-3z" fill="#FFF3DC" stroke="#B89A78" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M6 28c0-12 8-20 18-20s18 8 18 20c0 2-2 3-4 3H10c-2 0-4-1-4-3z" fill="#F25C5C" stroke="#A82D3A" stroke-width="1.6"/>
      ${[[14, 20, 2.5], [24, 14, 3], [33, 21, 2.5], [22, 24, 1.8]].map(([x, y, r]) => dot(x, y, r, '#FFFFFF')).join('')}
      ${eyes(24, 35.5, 2.5, 1.2)}${smile(24, 38, 1.4)}`],
    ['bellota', 'Bellota', `
      <path d="M14 22h20c0 12-5 20-10 22-5-2-10-10-10-22z" fill="#D9A066" stroke="#8A5A2B" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M12 22c0-7 5-11 12-11s12 4 12 11z" fill="#8A5A2B" stroke="#5E3A17" stroke-width="1.6" stroke-linejoin="round"/>
      ${stem('M24 11c0-3 1-5 3-6', '#5E3A17', 2.2)}
      ${stem('M16 18l3-3M21 19l3-4M27 19l3-4M32 18l2-2', '#B8814F', 1.2)}
      ${shine('M18 27c0 4 1 7 3 9')}`],
    ['palmera', 'Palmera', `
      <path d="M8 44c4-4 28-4 32 0z" fill="#FFE7A3" stroke="#C9A47A" stroke-width="1.3"/>
      ${stem('M24 42c0-10-1-18 2-26', '#A0703F', 4)}
      ${stem('M22 36h4M22.5 30h4M23.5 24h4', '#6E431F', 1.2)}
      ${[-15, 40, 90, 140, 195].map((a) => `<path d="M26 16c-4-5-11-7-17-4 6 1 12 3 17 4z" fill="${G}" stroke="${GL}" stroke-width="1.3" stroke-linejoin="round" transform="rotate(${a} 26 16)"/>`).join('')}
      ${dot(23.5, 18.5, 2.4, '#8A5A2B')}${dot(28, 19, 2.4, '#8A5A2B')}`],
    ['aloe', 'Aloe vera', `
      ${[-50, -25, 0, 25, 50].map((a) => `<path d="M22 32c0-8 1-16 2-24 1 8 2 16 2 24z" fill="#7FC49A" stroke="#3E8A5A" stroke-width="1.3" stroke-linejoin="round" transform="rotate(${a} 24 32)"/>`).join('')}
      ${pot(31, SKY[0], SKY[1])}`],
    ['cactus-redondo', 'Cactus redondo', `
      <ellipse cx="24" cy="21" rx="12" ry="12" fill="#7CC47F" stroke="${GL}" stroke-width="1.6"/>
      ${stem('M24 10v22M18 10.5c-2 7-2 15 0 21M30 10.5c2 7 2 15 0 21', '#4E9A56', 1.2)}
      ${at(24, 9, 0.28, flower(5, 7, 9, 9, YEL[0], YEL[1], '#F28C38', '#B85A12', 5.5))}
      ${pot(31, '#FFE7A3', '#C98A00')}`],
    ['terrario', 'Terrario', `
      <circle cx="24" cy="27" r="16" fill="#E4F4FF" stroke="#6FA6CC" stroke-width="1.6"/>
      <rect x="16" y="8" width="16" height="4" rx="1.5" fill="#C8E3F5" stroke="#6FA6CC" stroke-width="1.4"/>
      <path d="M9.5 33.5c6-2 23-2 29 0-3 6-8 9-14.5 9s-11.5-3-14.5-9z" fill="#A0703F"/>
      <path d="M19 33V24a3 3 0 0 1 6 0v9z" fill="#7CC47F" stroke="${GL}" stroke-width="1.3"/>
      ${leaf('M30 33c-1-4 1-7 4-8 1 4-1 7-4 8z')}
      ${shine('M13 22c1-3 3-5 6-6')}`],
    ['maceta-colgante', 'Maceta colgante', `
      ${stem('M24 4L12 26M24 4l12 22M24 4v22', '#B89A78', 1.2)}
      ${leaf('M17 26c0-4 3-6 7-6s7 2 7 6z')}
      ${stem('M15 34c-2 4-2 8 0 11M33 34c2 4 2 8 0 11', GL, 1.4)}
      ${[[13.5, 38], [15, 43], [34.5, 38], [33, 43]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="1.3" fill="${G}" stroke="${GL}" stroke-width="1"/>`).join('')}
      <path d="M11 26h26l-3 10H14z" fill="#F7A0C0" stroke="#B83A6B" stroke-width="1.6" stroke-linejoin="round"/>`],
    ['semillas', 'Semillas', `
      <rect x="12" y="7" width="24" height="35" rx="3" fill="#FFF3DC" stroke="#B89A78" stroke-width="1.6"/>
      <rect x="15" y="11" width="18" height="17" rx="2" fill="#DFF2E2"/>
      ${at(24, 19.5, 0.32, flower(5, 7, 9, 9, PINK[0], PINK[1], '#FFE066', '#D49A1C', 5.5))}
      ${stem('M16 33h16M16 37h10', '#D9C3A0', 2)}
      ${[[38, 40], [41, 36], [41, 43]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.3" ry="1.8" fill="#A0703F"/>`).join('')}`],
    ['pino', 'Pino', `
      <rect x="21.5" y="36" width="5" height="8" fill="#A0703F" stroke="#6E431F" stroke-width="1.3"/>
      <path d="M24 4L12 18h6L10 29h7L8 39h32l-9-10h7l-8-11h6z" fill="#4FA868" stroke="#2E6B40" stroke-width="1.6" stroke-linejoin="round"/>
      ${shine('M20 14l-3 3M18 25l-3 3')}`],
    ['regadera', 'Regadera', `
      <path d="M30 20l12-8 2 3-11 9" fill="#7FB8E0" stroke="#3F76A6" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="43" cy="13.5" r="3" fill="#A9D1EE" stroke="#3F76A6" stroke-width="1.3"/>
      <path d="M14 16a6 6 0 0 1 12 0" fill="none" stroke="#3F76A6" stroke-width="2.2"/>
      <path d="M8 18h26l-2 22a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="#A9D1EE" stroke="#3F76A6" stroke-width="1.6" stroke-linejoin="round"/>
      ${shine('M14 26c2-2 4 0 6-2M14 32c2-2 4 0 6-2')}
      ${heart(21, 33, 1, '#F57DA6')}`],
    ['palita', 'Palita', `
      ${[[10, 44], [14, 45], [6, 43]].map(([x, y]) => dot(x, y, 1.3, '#A0703F')).join('')}
      <path d="M8 40c0-8 4-15 10-19l9 9c-4 6-11 10-19 10z" fill="#BFC8D6" stroke="#6B7A90" stroke-width="1.6" stroke-linejoin="round"/>
      ${stem('M23 25l7-7', '#6B7A90', 3)}
      <rect x="31.5" y="5" width="7" height="16" rx="3.5" fill="#E08A60" stroke="#9A4E2C" stroke-width="1.5" transform="rotate(45 35 13)"/>
      ${shine('M12 36c1-4 3-8 6-11')}`],
  ];

  const ANIMALITOS = [
    ['gatito', 'Gatito', `
      <path d="M10 14l3-10 8 7M38 14l-3-10-8 7" fill="#FFC48A" stroke="#B8743A" stroke-width="1.6" stroke-linejoin="round"/>
      <ellipse cx="24" cy="26" rx="16" ry="14" fill="#FFC48A" stroke="#B8743A" stroke-width="1.6"/>
      <path d="M13.5 9.5l1.5-3.5 3 3M34.5 9.5l-1.5-3.5-3 3" fill="#F7A0B5"/>
      ${eyes(24, 25, 6, 2)}
      <path d="M22.5 29.5h3l-1.5 1.8z" fill="#E0607E"/>
      <path d="M24 31.3q-2 2.5-4 .8M24 31.3q2 2.5 4 .8" stroke="${INK}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      ${blush(24, 30, 9.5, 2.4)}
      ${stem('M6 26h6M6 30l6-1M42 26h-6M42 30l-6-1', '#B8743A', 1)}`],
    ['conejito', 'Conejito', `
      <path d="M17 20c-4-8-4-17 0-17s5 9 4 17M31 20c4-8 4-17 0-17s-5 9-4 17" fill="#FFFFFF" stroke="#A89AB8" stroke-width="1.6" stroke-linejoin="round"/>
      ${stem('M17.5 17c-2-5-2-10 0-11M30.5 17c2-5 2-10 0-11', '#F7A0B5', 2.2)}
      <ellipse cx="24" cy="31" rx="14" ry="13" fill="#FFFFFF" stroke="#A89AB8" stroke-width="1.6"/>
      ${eyes(24, 29, 5)}
      <ellipse cx="24" cy="33" rx="1.6" ry="1.2" fill="#E0607E"/>
      <path d="M24 34.2q-1.8 2-3.6.6M24 34.2q1.8 2 3.6.6" stroke="${INK}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      ${blush(24, 34, 8.5, 2.3)}`],
    ['perrito', 'Perrito', `
      <ellipse cx="24" cy="26" rx="14" ry="13" fill="#E8C39E" stroke="#A0703F" stroke-width="1.6"/>
      <path d="M27 18c3-2 7-1 8 3-3 1-6 0-8-3z" fill="#C69466"/>
      <path d="M14 14c-6 0-9 8-7 15 4 0 7-5 8-11zM34 14c6 0 9 8 7 15-4 0-7-5-8-11z" fill="#A0703F" stroke="#6E431F" stroke-width="1.4" stroke-linejoin="round"/>
      <ellipse cx="24" cy="32" rx="6" ry="4.5" fill="#FFF3E4"/>
      ${eyes(24, 24, 5.5, 2)}
      <ellipse cx="24" cy="29.5" rx="2.4" ry="1.7" fill="${INK}"/>
      <path d="M24 31.2v1.5M24 32.7q-2 2-3.5.5M24 32.7q2 2 3.5.5" stroke="${INK}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      ${blush(24, 30, 10, 2)}`],
    ['osito', 'Osito', `
      ${[13, 35].map((x) => `<circle cx="${x}" cy="13" r="5.5" fill="#C48B5A" stroke="#8A5A2B" stroke-width="1.5"/><circle cx="${x}" cy="13" r="2.8" fill="#E8B48A"/>`).join('')}
      <circle cx="24" cy="26" r="15" fill="#C48B5A" stroke="#8A5A2B" stroke-width="1.6"/>
      <ellipse cx="24" cy="31" rx="6.5" ry="5" fill="#F0D2B0"/>
      ${eyes(24, 24, 6, 2)}
      <ellipse cx="24" cy="29" rx="2.6" ry="1.9" fill="${INK}"/>
      <path d="M24 30.7v1.5M24 32.2q-2 2-3.5.5M24 32.2q2 2 3.5.5" stroke="${INK}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      ${blush(24, 30, 10.5, 2.2)}`],
    ['pollito', 'Pollito', `
      ${stem('M19 41v3M29 41v3M17 44h4M27 44h4', '#F28C38', 1.6)}
      <circle cx="24" cy="27" r="15" fill="#FFE066" stroke="#C99A00" stroke-width="1.6"/>
      ${stem('M22 12c0-4 2-6 4-6M24 12c1-3 4-4 6-3', '#C99A00', 1.4)}
      <path d="M10 30c-3 2-3 6 0 8 2-1 3-4 2-7zM38 30c3 2 3 6 0 8-2-1-3-4-2-7z" fill="#FFD23F" stroke="#C99A00" stroke-width="1.2"/>
      ${eyes(24, 24, 5, 2)}
      <path d="M21.5 28h5l-2.5 3z" fill="#FF9D3B" stroke="#C46A12" stroke-width="1" stroke-linejoin="round"/>
      ${blush(24, 29, 9, 2.2)}`],
    ['abejita', 'Abejita', `
      <ellipse cx="19" cy="14" rx="6" ry="8" fill="#DFF0FF" stroke="#7FA8C9" stroke-width="1.3" transform="rotate(-25 19 14)"/>
      <ellipse cx="30" cy="14" rx="6" ry="8" fill="#DFF0FF" stroke="#7FA8C9" stroke-width="1.3" transform="rotate(25 30 14)"/>
      <path d="M38.8 26l4.5 2-4.5 2z" fill="${INK}"/>
      <ellipse cx="24" cy="28" rx="15" ry="12" fill="#FFD23F" stroke="${INK}" stroke-width="1.6"/>
      <path d="M27 16.5q2.5 11.5 0 23h4q2.5-11.5 0-23zM34 19.3q2 8.7 0 17.4h3q2-8.7 0-17.4z" fill="${INK}"/>
      ${stem('M14 18c-2-4-4-6-6-6M18 17c0-4 1-6 3-8', INK, 1.2)}
      ${dot(8, 12, 1.4, INK)}${dot(21, 9, 1.4, INK)}
      ${eyes(17, 26, 3, 1.7)}${smile(17, 29.5, 1.6)}${blush(17, 29.5, 6, 2)}`],
    ['vaquita', 'Vaquita', `
      <circle cx="24" cy="12" r="6" fill="${INK}"/>
      ${stem('M21 8c-2-3-4-4-6-4M27 8c2-3 4-4 6-4', INK, 1.2)}
      <circle cx="24" cy="27" r="15" fill="#F2484E" stroke="#8E1F28" stroke-width="1.6"/>
      <path d="M24 12.5v29.5" stroke="${INK}" stroke-width="1.4"/>
      ${[[17, 22, 3], [31, 22, 3], [16, 32, 2.6], [32, 32, 2.6], [19.5, 38, 2], [28.5, 38, 2]].map(([x, y, r]) => dot(x, y, r, INK)).join('')}
      ${dot(22, 11, 1.1, '#FFFFFF')}${dot(26, 11, 1.1, '#FFFFFF')}
      ${shine('M13 22c1-3 3-5 5-6')}`],
    ['caracol', 'Caracol', `
      ${stem('M41 27l-2-6M43 27l2-6', '#B89A78', 1.3)}
      ${dot(39, 20.5, 1.4, '#B89A78')}${dot(45, 20.5, 1.4, '#B89A78')}
      <path d="M6 41c0-3 3-5 7-5h24l4-10c1-2 4-2 4 0v12c0 2-1 3-3 3z" fill="#F5E0B8" stroke="#B89A78" stroke-width="1.5" stroke-linejoin="round"/>
      ${dot(41.5, 31, 1.2, INK)}
      <circle cx="24" cy="26" r="12" fill="#F7A0C0" stroke="#B83A6B" stroke-width="1.6"/>
      <path d="M24 26c2 0 3 2 2 3.5s-5 1.5-5.5-2 3-6 7-5 7 5 5 9-7 7-11 5" fill="none" stroke="#B83A6B" stroke-width="1.3" stroke-linecap="round"/>`],
    ['pececito', 'Pececito', `
      <path d="M34 24l9-8v16z" fill="#FF9D3B" stroke="#C46A12" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M18 15c2-4 7-5 10-3-3 1-6 2-7 4z" fill="#FF9D3B" stroke="#C46A12" stroke-width="1.2"/>
      <ellipse cx="22" cy="24" rx="14" ry="10" fill="#FFB347" stroke="#C46A12" stroke-width="1.6"/>
      ${stem('M24 20q2 4 0 8M29 20q2 4 0 8', '#E8892A', 1.2)}
      ${dot(14, 22, 2.2, INK)}${dot(13.3, 21.3, 0.7, '#FFFFFF')}
      <path d="M10 27q2 1.5 4 0" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="6" cy="12" r="2" fill="none" stroke="#7FB8E0" stroke-width="1.2"/><circle cx="9" cy="6" r="1.4" fill="none" stroke="#7FB8E0" stroke-width="1.2"/>`],
    ['patito', 'Patito', `
      <path d="M8 30l-3-5 6 2z" fill="#FFE066" stroke="#C99A00" stroke-width="1.2" stroke-linejoin="round"/>
      <ellipse cx="21" cy="32" rx="14" ry="8" fill="#FFE066" stroke="#C99A00" stroke-width="1.6"/>
      <path d="M37 18l6 1-6 3z" fill="#FF9D3B" stroke="#C46A12" stroke-width="1" stroke-linejoin="round"/>
      <circle cx="30" cy="19" r="8" fill="#FFE066" stroke="#C99A00" stroke-width="1.6"/>
      <path d="M13 30c4-3 10-3 14 0-4 4-10 4-14 0z" fill="#FFD23F" stroke="#C99A00" stroke-width="1.2"/>
      ${dot(32.5, 17, 1.7, INK)}
      <circle cx="29" cy="22" r="2" fill="#F7A0B5" opacity="0.75"/>
      <path d="M4 42c4-2 8-2 12 0s8 2 12 0 8-2 12 0 4 1 4 1" fill="none" stroke="#7FB8E0" stroke-width="2" stroke-linecap="round"/>`],
    ['ranita', 'Ranita', `
      <ellipse cx="24" cy="28" rx="18" ry="13" fill="#8BD18B" stroke="#3E8A4A" stroke-width="1.6"/>
      ${[15, 33].map((x) => `<circle cx="${x}" cy="15" r="7" fill="#8BD18B" stroke="#3E8A4A" stroke-width="1.6"/><circle cx="${x}" cy="15" r="4.2" fill="#FFFFFF"/>${dot(x, 15.5, 2.2, INK)}`).join('')}
      <path d="M16 30q8 6 16 0" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
      ${dot(22, 26, 0.8, '#3E8A4A')}${dot(26, 26, 0.8, '#3E8A4A')}
      ${blush(24, 30, 12, 2.6)}`],
    ['ovejita', 'Ovejita', `
      ${stem('M18 37v6M30 37v6', '#5A4A55', 3)}
      ${blob([...Array.from({ length: 10 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 10;
        return [n(24 + 12 * Math.cos(a)), n(23 + 11 * Math.sin(a)), 6];
      }), [24, 23, 12]], '#FFFFFF', '#B9AFC4')}
      <path d="M15.5 24c-4-1-6 1-6 3 3 1 5 0 6-3zM32.5 24c4-1 6 1 6 3-3 1-5 0-6-3z" fill="#5A4A55"/>
      <ellipse cx="24" cy="26" rx="7.5" ry="8.5" fill="#5A4A55"/>
      ${dot(21, 25, 1.4, '#FFFFFF')}${dot(27, 25, 1.4, '#FFFFFF')}
      ${dot(19.8, 29, 1.5, '#F7A0B5')}${dot(28.2, 29, 1.5, '#F7A0B5')}
      <path d="M22.5 30q1.5 1.5 3 0" fill="none" stroke="#FFFFFF" stroke-width="1.1" stroke-linecap="round"/>`],
    ['cerdito', 'Cerdito', `
      <path d="M11 14l2-9 9 6zM37 14l-2-9-9 6z" fill="#F7A0B5" stroke="#C2557F" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="24" cy="26" r="15" fill="#FFC2D1" stroke="#C2557F" stroke-width="1.6"/>
      ${eyes(24, 22, 6)}
      <ellipse cx="24" cy="30" rx="6" ry="4.3" fill="#F7A0B5" stroke="#C2557F" stroke-width="1.2"/>
      <ellipse cx="22" cy="30" rx="1" ry="1.5" fill="#B23A5F"/><ellipse cx="26" cy="30" rx="1" ry="1.5" fill="#B23A5F"/>
      ${smile(24, 36, 2)}
      ${blush(24, 28, 10.5, 2.3)}`],
    ['panda', 'Panda', `
      ${dot(12, 12, 6, INK)}${dot(36, 12, 6, INK)}
      <ellipse cx="24" cy="26" rx="16" ry="15" fill="#FFFFFF" stroke="#5A4A55" stroke-width="1.6"/>
      <ellipse cx="17" cy="24" rx="4.5" ry="5.5" fill="${INK}" transform="rotate(-25 17 24)"/>
      <ellipse cx="31" cy="24" rx="4.5" ry="5.5" fill="${INK}" transform="rotate(25 31 24)"/>
      ${dot(17.5, 23.5, 1.5, '#FFFFFF')}${dot(30.5, 23.5, 1.5, '#FFFFFF')}
      <ellipse cx="24" cy="30" rx="2.4" ry="1.7" fill="${INK}"/>
      <path d="M24 31.7q-2 2-3.5.5M24 31.7q2 2 3.5.5" stroke="${INK}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
      ${blush(24, 32, 11, 2.4)}`],
    ['koala', 'Koala', `
      ${[10, 38].map((x) => `<circle cx="${x}" cy="18" r="9" fill="#A9A4B5" stroke="#6B6578" stroke-width="1.5"/><circle cx="${x}" cy="18" r="5" fill="#F3D9E3"/>`).join('')}
      <ellipse cx="24" cy="27" rx="14" ry="13" fill="#BFBACB" stroke="#6B6578" stroke-width="1.6"/>
      ${eyes(24, 25, 7)}
      <ellipse cx="24" cy="29" rx="3.8" ry="5" fill="#4A4152"/>
      ${smile(24, 35.5, 2)}
      ${blush(24, 31, 10, 2.3)}`],
    ['ratoncito', 'Ratoncito', `
      ${[12, 36].map((x) => `<circle cx="${x}" cy="15" r="8" fill="#C9C3D3" stroke="#7E7590" stroke-width="1.5"/><circle cx="${x}" cy="15" r="4.8" fill="#F7B5C5"/>`).join('')}
      <ellipse cx="24" cy="28" rx="13" ry="12" fill="#DAD5E2" stroke="#7E7590" stroke-width="1.6"/>
      ${eyes(24, 26, 5, 1.8)}
      ${dot(24, 31, 1.6, '#E0607E')}
      ${stem('M14 31l-7-1M14 33l-7 2M34 31l7-1M34 33l7 2', '#7E7590', 1)}
      ${smile(24, 34, 2)}
      ${blush(24, 32, 8.5, 2)}`],
    ['tortuga', 'Tortuga', `
      <ellipse cx="12" cy="36" rx="4" ry="3" fill="#9BD39B" stroke="#3E8A4A" stroke-width="1.3"/>
      <ellipse cx="34" cy="36" rx="4" ry="3" fill="#9BD39B" stroke="#3E8A4A" stroke-width="1.3"/>
      <circle cx="42" cy="29" r="5" fill="#9BD39B" stroke="#3E8A4A" stroke-width="1.4"/>
      <path d="M7 34l-4 1 4 1z" fill="#9BD39B" stroke="#3E8A4A" stroke-width="1"/>
      <path d="M7 34c0-11 7-19 16-19s16 8 16 19z" fill="#6FB56F" stroke="${GL}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M19 22h8l3 5-3 5h-8l-3-5z" fill="#8FCB8F" stroke="${GL}" stroke-width="1.2" stroke-linejoin="round"/>
      ${stem('M16 27H9M30 27h8M19 22l-3-5M27 22l3-5', GL, 1.2)}
      ${stem('M6 34h34', GL, 2)}
      ${dot(43.5, 27.5, 1.3, INK)}
      <path d="M42 31.5q1.5 1 3 0" fill="none" stroke="${INK}" stroke-width="1" stroke-linecap="round"/>`],
    ['pajarito', 'Pajarito', `
      ${stem('M4 40c10-2 30-2 40 0', '#A0703F', 2.4)}
      ${leaf('M38 40c2-3 5-4 8-3-2 3-5 4-8 3z')}
      ${stem('M20 38v2.5M25 38v2.5', '#F28C38', 1.5)}
      <path d="M34 28l8-3-2 7z" fill="#6BAEE3" stroke="#3F76A6" stroke-width="1.2" stroke-linejoin="round"/>
      <circle cx="22" cy="26" r="13" fill="#8CC4F0" stroke="#3F76A6" stroke-width="1.6"/>
      <ellipse cx="21" cy="31" rx="8" ry="6" fill="#DFF0FF"/>
      <path d="M24 24c6-2 11 1 12 6-5 2-10 1-12-6z" fill="#6BAEE3" stroke="#3F76A6" stroke-width="1.2"/>
      <path d="M9.6 23l-5 2.2 5 2z" fill="#FFB347" stroke="#C46A12" stroke-width="1" stroke-linejoin="round"/>
      ${dot(15, 22, 1.9, INK)}
      <circle cx="15" cy="27" r="2" fill="#F7A0B5" opacity="0.75"/>
      ${stem('M22 13c0-3 2-5 4-5', '#3F76A6', 1.4)}`],
    ['buho', 'Búho', `
      <path d="M11 14l1-9 7 6zM37 14l-1-9-7 6z" fill="#A0703F" stroke="#6E431F" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M10 14c0-4 6-6 14-6s14 2 14 6v18c0 8-6 12-14 12s-14-4-14-12z" fill="#B8814F" stroke="#6E431F" stroke-width="1.6"/>
      <ellipse cx="24" cy="34" rx="8.5" ry="8" fill="#F0D2B0"/>
      ${stem('M20 31l2 2 2-2M24 31l2 2 2-2M22 36l2 2 2-2', '#C9A47A', 1.1)}
      ${[17.5, 30.5].map((x) => `<circle cx="${x}" cy="19" r="6" fill="#FFFFFF" stroke="#6E431F" stroke-width="1.2"/>${dot(x, 19, 2.6, INK)}${dot(n(x - 0.9), 18.1, 0.8, '#FFFFFF')}`).join('')}
      <path d="M22.5 24h3l-1.5 3z" fill="#FFB347" stroke="#C46A12" stroke-width="0.9" stroke-linejoin="round"/>
      ${stem('M10 22c-3 6-2 14 3 18M38 22c3 6 2 14-3 18', '#6E431F', 1.4)}`],
    ['zorrito', 'Zorrito', `
      <path d="M10 22L9 5l12 8zM38 22l1-17-12 8z" fill="#FF9D3B" stroke="#C46A12" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M11.5 15l-.5-6 5 3.5zM36.5 15l.5-6-5 3.5z" fill="#FFF3E4"/>
      <path d="M6 22c0-6 8-10 18-10s18 4 18 10c0 8-10 16-18 20C16 38 6 30 6 22z" fill="#FF9D3B" stroke="#C46A12" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M13 28c4 0 7 2 11 2s7-2 11-2c-2 6-6 10-11 12-5-2-9-6-11-12z" fill="#FFF3E4"/>
      ${eyes(24, 24, 7, 2)}
      ${dot(24, 35, 2.2, INK)}
      ${blush(24, 29, 11, 2)}`],
  ];

  const COSITAS = [
    ['tecito', 'Tacita de té', `
      ${stem('M17 6c-2 3 2 4 0 7M24 4c-2 3 2 4 0 7M31 6c-2 3 2 4 0 7', '#B9AFC4', 1.6)}
      <path d="M36 22h3a5 5 0 0 1 0 10h-4" fill="none" stroke="#B83A6B" stroke-width="2.4"/>
      <path d="M9 18h28v8c0 9-6 15-14 15S9 35 9 26z" fill="#FFD3E2" stroke="#B83A6B" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M10.5 22h25" stroke="#F57DA6" stroke-width="2"/>
      ${heart(23, 27, 1, '#F57DA6')}
      <ellipse cx="23" cy="44" rx="16" ry="2.5" fill="#E9DDF2" stroke="#A89AB8" stroke-width="1.2"/>`],
    ['corazon', 'Corazón', `
      <path d="M24 41C14 34 6 27 6 18c0-6 4-10 9-10 4 0 7 2 9 6 2-4 5-6 9-6 5 0 9 4 9 10 0 9-8 16-18 23z" fill="#F57DA6" stroke="#B83A6B" stroke-width="1.6" stroke-linejoin="round"/>
      ${face(24, 22, 5)}
      ${shine('M11 17c0-3 2-5 4-5')}`],
    ['estrella', 'Estrellita', `
      <polygon points="${starPts(24, 25, 19, 8.5)}" fill="#FFD23F" stroke="#D49A1C" stroke-width="2" stroke-linejoin="round"/>
      ${face(24, 25, 3.5, 1.6)}`],
    ['sol', 'Solcito', `
      ${ring(8, (a) => `<path d="M24 3v6" stroke="#F2A81D" stroke-width="2.6" stroke-linecap="round" transform="rotate(${a} 24 24)"/>`)}
      <circle cx="24" cy="24" r="12" fill="#FFD23F" stroke="#E0A21A" stroke-width="1.6"/>
      ${face(24, 23, 4.5)}`],
    ['luna', 'Lunita', `
      <path d="M28 6a18 18 0 1 0 14 29 16 16 0 0 1-14-29z" fill="#FFE680" stroke="#D4A81C" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M13 22q2 1.6 4 0" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>
      ${smile(16, 29, 2)}
      <circle cx="12.5" cy="26.5" r="2" fill="#F7A0B5" opacity="0.75"/>
      <polygon points="${starPts(38, 12, 4.5, 2)}" fill="#FFD23F" stroke="#D4A81C" stroke-width="1" stroke-linejoin="round"/>`],
    ['arcoiris', 'Arcoíris', `
      ${[[19, '#F47A8C'], [15.5, '#FFB347'], [12, '#FFE066'], [8.5, '#8CD18F'], [5, '#8CC4F0']].map(([r, c]) =>
        `<path d="M${n(24 - r)} 36a${r} ${r} 0 0 1 ${2 * r} 0" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>`).join('')}
      ${blob([[4, 38, 4], [10, 38, 4.5], [7, 34, 4]], '#FFFFFF', '#B9C8D9')}
      ${blob([[38, 38, 4.5], [44, 38, 4], [41, 34, 4]], '#FFFFFF', '#B9C8D9')}`],
    ['globo', 'Globito', `
      ${stem('M24 34c-2 4 2 6 0 10', '#B9AFC4', 1.4)}
      <path d="M22.5 34.5h3l-1.5-2z" fill="#F57DA6" stroke="#B83A6B" stroke-width="1" stroke-linejoin="round"/>
      <ellipse cx="24" cy="19" rx="12" ry="14" fill="#F57DA6" stroke="#B83A6B" stroke-width="1.6"/>
      ${shine('M16 15c1-3 3-5 6-6')}`],
    ['regalo', 'Regalo', `
      <rect x="9" y="22" width="30" height="20" rx="2" fill="#A9D1EE" stroke="#3F76A6" stroke-width="1.6"/>
      <rect x="7" y="16" width="34" height="7" rx="2" fill="#C6E1F5" stroke="#3F76A6" stroke-width="1.6"/>
      <rect x="21.5" y="16" width="5" height="26" fill="#F57DA6"/>
      <path d="M24 16c-3-6-10-8-11-4s5 5 11 4zM24 16c3-6 10-8 11-4s-5 5-11 4z" fill="#F57DA6" stroke="#B83A6B" stroke-width="1.3"/>`],
    ['torta', 'Torta', `
      <ellipse cx="24" cy="42" rx="18" ry="2.5" fill="#E9DDF2" stroke="#A89AB8" stroke-width="1.1"/>
      <rect x="9" y="24" width="30" height="17" rx="3" fill="#FFE7C7" stroke="#C98A55" stroke-width="1.6"/>
      <path d="M9 27c0-2 1-3 3-3h24c2 0 3 1 3 3v2c-2 0-2 3-4 3s-2-3-4-3-2 3-4 3-2-3-4-3-2 3-4 3-2-3-4-3-2 3-4 3-1-3-2-3z" fill="#F7A0C0" stroke="#C2557F" stroke-width="1.3" stroke-linejoin="round"/>
      ${stem('M14 36l2-1M21 37l2 1M28 35l2 1M34 37l1-2', '#8CC4F0', 1.5)}
      <rect x="22.5" y="13" width="3" height="11" rx="1" fill="#A9D1EE" stroke="#3F76A6" stroke-width="1.2"/>
      <path d="M24 5c2 3 3 5 0 7-3-2-2-4 0-7z" fill="#FFB347" stroke="#F28C38" stroke-width="1"/>
      ${dot(14, 25.5, 1.6, '#E2405B')}${dot(34, 25.5, 1.6, '#E2405B')}`],
    ['cupcake', 'Cupcake', `
      <path d="M12 26h24l-3 17H15z" fill="#A9D1EE" stroke="#3F76A6" stroke-width="1.6" stroke-linejoin="round"/>
      ${stem('M18 26l1 17M24 26v17M30 26l-1 17', '#3F76A6', 1)}
      <path d="M10 26c-2-5 2-9 6-8 0-5 4-8 8-8s8 3 8 8c4-1 8 3 6 8z" fill="#FFD3E2" stroke="#C2557F" stroke-width="1.6" stroke-linejoin="round"/>
      ${stem('M17 22l2-1M24 17l1 2M29 22l2 1M21 24h2', '#8CC4F0', 1.4)}
      ${stem('M24 5c1-2 3-3 4-3', '#5E8A3A', 1.4)}
      <circle cx="24" cy="8" r="3.5" fill="#E2405B" stroke="#9E2338" stroke-width="1.2"/>`],
    ['helado', 'Helado', `
      <path d="M14 24l10 21 10-21z" fill="#F2C27A" stroke="#B8814F" stroke-width="1.6" stroke-linejoin="round"/>
      ${stem('M18 28l8 8M23 26l7 7M30 28l-8 8M25 26l-7 7', '#D9A066', 1)}
      <circle cx="18.5" cy="20" r="7.5" fill="#F7A0C0" stroke="#C2557F" stroke-width="1.5"/>
      <circle cx="29.5" cy="20" r="7.5" fill="#A8E0C4" stroke="#3E8A6A" stroke-width="1.5"/>
      <circle cx="24" cy="12" r="7" fill="#FFF3DC" stroke="#C9A47A" stroke-width="1.5"/>
      <circle cx="24" cy="4.5" r="2.5" fill="#E2405B"/>`],
    ['carta', 'Cartita', `
      <rect x="6" y="12" width="36" height="26" rx="3" fill="#FFF3DC" stroke="#C98A55" stroke-width="1.6"/>
      <path d="M7 14l17 13 17-13" fill="none" stroke="#C98A55" stroke-width="1.6" stroke-linejoin="round"/>
      ${heart(24, 24, 1.6, '#F57DA6')}`],
    ['pastillas', 'Pastillas', `
      <g transform="rotate(-35 20 20)">
        <path d="M8 20a6 6 0 0 1 6-6h6v12h-6a6 6 0 0 1-6-6z" fill="#F57DA6" stroke="#B83A6B" stroke-width="1.5"/>
        <path d="M20 14h6a6 6 0 0 1 0 12h-6z" fill="#FFFFFF" stroke="#B83A6B" stroke-width="1.5"/>
        ${shine('M12 17h5')}
      </g>
      <circle cx="33" cy="34" r="8" fill="#A9D1EE" stroke="#3F76A6" stroke-width="1.5"/>
      <path d="M27.5 34h11" stroke="#3F76A6" stroke-width="1.4"/>`],
    ['telefono', 'Teléfono', `
      <rect x="13" y="4" width="22" height="40" rx="5" fill="#F7A0C0" stroke="#B83A6B" stroke-width="1.6"/>
      <rect x="16" y="9" width="16" height="27" rx="2" fill="#FFF5F8"/>
      ${heart(24, 17, 1.5, '#F57DA6')}
      ${stem('M19 30h10', '#F7C6D6', 2)}
      ${dot(24, 40, 1.6, '#FFFFFF')}`],
    ['carrito', 'Carrito', `
      <circle cx="22" cy="14" r="4" fill="#F25C5C" stroke="#A82D3A" stroke-width="1.2"/>
      ${stem('M28 17l7-9', '#E0A060', 4)}
      <path d="M14 17h27l-4 13H17z" fill="#C6E1F5" stroke="#3F76A6" stroke-width="1.6" stroke-linejoin="round"/>
      ${stem('M4 10h6l4 7M17 30l-1 4h21', '#3F76A6', 2)}
      <circle cx="19" cy="38" r="3" fill="#FFFFFF" stroke="#3F76A6" stroke-width="2"/>
      <circle cx="33" cy="38" r="3" fill="#FFFFFF" stroke="#3F76A6" stroke-width="2"/>`],
    ['casita', 'Casita', `
      <rect x="30" y="8" width="5" height="10" fill="#C98A55" stroke="#8A5A2B" stroke-width="1.2"/>
      ${stem('M32.5 6c-2-2 2-3 0-5', '#B9AFC4', 1.3)}
      <rect x="10" y="20" width="28" height="22" fill="#FFF3DC" stroke="#C98A55" stroke-width="1.6"/>
      <path d="M4 23L24 6l20 17z" fill="#F25C7A" stroke="#A82D4A" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M20 42V33a4 4 0 0 1 8 0v9z" fill="#A0703F" stroke="#6E431F" stroke-width="1.2"/>
      <rect x="30" y="27" width="6" height="6" rx="1" fill="#A9D1EE" stroke="#3F76A6" stroke-width="1.2"/>
      ${heart(15, 27, 1, '#F57DA6')}`],
    ['escoba', 'Escoba', `
      ${stem('M38 4L24 26', '#C48B5A', 3)}
      <path d="M18 26l10 6-3 12c-6 0-12-2-16-6z" fill="#FFD23F" stroke="#C99A00" stroke-width="1.5" stroke-linejoin="round"/>
      ${stem('M15 34l-3 4M19 35l-2 6M23 36l-1 6', '#C99A00', 1.2)}
      ${stem('M19 25l9 5.5', '#F57DA6', 4)}`],
    ['olla', 'Olla', `
      ${stem('M18 6c-2-2 2-3 0-5M30 6c-2-2 2-3 0-5', '#B9AFC4', 1.3)}
      ${stem('M7 25H3M41 25h4', '#A8483A', 3)}
      <path d="M9 20h30v14c0 5-4 9-9 9H18c-5 0-9-4-9-9z" fill="#F28C7A" stroke="#A8483A" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M10 18c0-5 6-8 14-8s14 3 14 8z" fill="#F7A99C" stroke="#A8483A" stroke-width="1.5"/>
      <rect x="7" y="17.5" width="34" height="4" rx="2" fill="#F7A99C" stroke="#A8483A" stroke-width="1.4"/>
      <circle cx="24" cy="9" r="2.4" fill="#F7A99C" stroke="#A8483A" stroke-width="1.3"/>
      ${heart(24, 28, 1.3, '#FFFFFF')}`],
    ['ropa', 'Ropa', `
      <path d="M17 8l-10 6 4 8 5-2v22h16V20l5 2 4-8-10-6c-1 3-4 5-7 5s-6-2-7-5z" fill="#8CC4F0" stroke="#3F76A6" stroke-width="1.6" stroke-linejoin="round"/>
      ${heart(24, 25, 1.4, '#F57DA6')}`],
    ['libro', 'Libro', `
      <path d="M3 14h42v27c-7-1-14-1-21 2-7-3-14-3-21-2z" fill="#C9A7F2" stroke="#6A4FB0" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M24 12C18 8 11 8 5 10v26c6-2 13-2 19 2z" fill="#FFF8EE" stroke="#8A6FB5" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M24 12c6-4 13-4 19-2v26c-6-2-13-2-19 2z" fill="#FFF8EE" stroke="#8A6FB5" stroke-width="1.4" stroke-linejoin="round"/>
      ${stem('M9 17c4-1 8-1 11 1M9 22c4-1 8-1 11 1M9 27c4-1 8-1 11 1', '#D9CDE8', 1.5)}
      ${heart(33.5, 20, 1.2, '#F57DA6')}`],
  ];

  const CATEGORIES = [
    { id: 'frutas', name: 'Frutas', list: FRUTAS },
    { id: 'flores', name: 'Flores', list: FLORES },
    { id: 'plantas', name: 'Plantas', list: PLANTAS },
    { id: 'animalitos', name: 'Animalitos', list: ANIMALITOS },
    { id: 'cositas', name: 'Cositas', list: COSITAS },
  ];
  const clean = (s) => s.replace(/\s*\n\s*/g, '');
  const TASK_ICONS = [];
  for (const c of CATEGORIES) for (const [id, name, inner] of c.list) TASK_ICONS.push({ id, name, cat: c.id, svg: S(id, clean(inner)) });
  const byId = new Map(TASK_ICONS.map((i) => [i.id, i]));

  /** El dibujo (svg) de un ícono, o null si no existe. */
  const iconSvg = (id) => (byId.has(id) ? byId.get(id).svg : null);
  const iconName = (id) => (byId.has(id) ? byId.get(id).name : '');
  /** Un ícono al azar (el que viene elegido en una tarea nueva). */
  const randomIconId = (rand = Math.random) => TASK_ICONS[Math.min(TASK_ICONS.length - 1, Math.floor(rand() * TASK_ICONS.length))].id;

  const api = { TASK_ICONS, CATEGORIES: CATEGORIES.map(({ id, name }) => ({ id, name })), iconSvg, iconName, randomIconId };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.TaskIcons = api;
}());
