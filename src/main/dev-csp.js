'use strict';
/* SOLO desarrollo y pruebas: deja que la página hable con los emuladores locales de Firebase.
   La política de seguridad (CSP) de index.html permite únicamente los servidores reales de
   Firebase; acá se sirve el HTML con los emuladores agregados a connect-src. La app empaquetada
   nunca llama a esto. */
const { net } = require('electron');
const { fileURLToPath } = require('url');
const fs = require('fs');

const EMU = 'http://127.0.0.1:9099 http://127.0.0.1:8080 http://localhost:9099 http://localhost:8080';

function withEmulatorCsp(html) {
  return html.replace(/(connect-src)([^;"]*)/, (_m, k, v) => `${k}${v.replace(/'none'/, '').trimEnd()} ${EMU}`);
}

/** Intercepta file:// en esa sesión: los .html se sirven con la CSP de emuladores. */
function allowEmulators(ses) {
  ses.protocol.handle('file', async (req) => {
    const url = new URL(req.url);
    if (/\.html?$/i.test(url.pathname)) {
      const html = fs.readFileSync(fileURLToPath(url), 'utf8');
      return new Response(withEmulatorCsp(html), { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
    return net.fetch(req, { bypassCustomProtocolHandlers: true });
  });
}

module.exports = { allowEmulators, withEmulatorCsp, EMU };
