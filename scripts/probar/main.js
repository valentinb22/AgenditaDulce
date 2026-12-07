'use strict';
/* Ventana de Electron con la app del celular (mobile/www) en tamaño de teléfono, para probarla en
   la PC. Usa los plugins de mentira de scripts/sync-test/mobile-mock-preload.js: las tareas se
   guardan (en .cache/probar), pero los avisos NO suenan ni aparecen (eso solo pasa en el
   celular). El mouse hace de dedo: arrastrar para deslizar, mantener apretado para el "mami". */
const path = require('path');
const { app, BrowserWindow, session } = require('electron');

const root = path.join(__dirname, '..', '..');
app.setPath('userData', path.join(root, '.cache', 'probar'));
const W = 390;
const H = 844;

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: W, height: H, useContentSize: true, resizable: false, autoHideMenuBar: true,
    title: 'Agendita Dulce (prueba en la PC)', backgroundColor: '#FFF1F3',
    webPreferences: {
      session: session.fromPartition('persist:probar'),
      preload: path.join(root, 'scripts', 'sync-test', 'mobile-mock-preload.js'),
      contextIsolation: false, sandbox: false, additionalArguments: ['--tf-exact=granted'],
    },
  });
  win.on('page-title-updated', (e) => e.preventDefault());
  await win.loadFile(path.join(root, 'mobile', 'www', 'index.html'));
  const dbg = win.webContents.debugger;
  dbg.attach('1.3');
  await dbg.sendCommand('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true });
  await dbg.sendCommand('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await dbg.sendCommand('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' });
  await win.webContents.executeJavaScript('window.dispatchEvent(new Event("resize")); true');
});
app.on('window-all-closed', () => app.quit());
