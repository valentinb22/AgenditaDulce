/* Actualizaciones de Agendita Dulce desde GitHub Releases (repo público valentinb22/AgenditaDulce).
   Cada versión es una release con tag vX.Y.Z y el APK firmado AgenditaDulce-X.Y.Z.apk adjunto.
   Acá solo están las reglas (sin red): comparar versiones y leer la respuesta de GitHub.
   UMD mínimo: en Node module.exports, en el navegador window.Update. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Update = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const REPO = 'valentinb22/AgenditaDulce';
  const RELEASES_URL = `https://api.github.com/repos/${REPO}/releases/latest`;

  /** 'v1.2.3' o '1.2.3' -> [1, 2, 3]; cualquier otra cosa -> null. */
  function parse(v) {
    const m = /^v?(\d{1,6})\.(\d{1,6})\.(\d{1,6})$/.exec(String(v == null ? '' : v).trim());
    return m ? m.slice(1).map(Number) : null;
  }

  /** -1, 0 o 1. Una versión inválida cuenta como la más vieja. */
  function compareVersions(a, b) {
    const x = parse(a);
    const y = parse(b);
    if (!x || !y) return x ? 1 : y ? -1 : 0;
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1;
    return 0;
  }

  /** ¿La versión publicada es más nueva que la instalada? (basura publicada = no). */
  const isNewer = (remote, local) => !!parse(remote) && compareVersions(remote, local) > 0;

  /**
   * Respuesta de /releases/latest -> { version, url, size } o null si no sirve: borrador,
   * prerelease, tag inválido, o sin el APK de esa misma versión descargable por HTTPS.
   */
  function parseRelease(json) {
    if (!json || typeof json !== 'object' || json.draft || json.prerelease) return null;
    const v = parse(json.tag_name);
    if (!v) return null;
    const version = v.join('.');
    const name = `AgenditaDulce-${version}.apk`;
    const asset = (Array.isArray(json.assets) ? json.assets : []).find((a) => a && a.name === name);
    if (!asset || !/^https:\/\//.test(String(asset.browser_download_url || ''))) return null;
    return { version, url: asset.browser_download_url, size: Number(asset.size) || 0 };
  }

  return { REPO, RELEASES_URL, compareVersions, isNewer, parseRelease };
});
