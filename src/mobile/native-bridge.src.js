/* Plugins nativos de Capacitor para la app de Android, en window.TFNative (lo usa
   src/renderer/platform-mobile.js). Lo empaqueta scripts/build-mobile.js con esbuild.
   Si ya hay un TFNative (pruebas automáticas con plugins de mentira), no se pisa. */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { LocalNotifications } from '@capacitor/local-notifications';
import { App } from '@capacitor/app';
import { Haptics } from '@capacitor/haptics';
import { SplashScreen } from '@capacitor/splash-screen';

// Plugin propio (android/app/src/main/java/com/agenditadulce/app/SystemBarsPlugin.java):
// pinta la barra de estado y la de navegación del color del tema (claro u oscuro).
const SystemBars = registerPlugin('SystemBars');
// Plugin propio (UpdaterPlugin.java): baja el APK de una release y abre el instalador.
const Updater = registerPlugin('Updater');

if (!window.TFNative) {
  const native = Capacitor.isNativePlatform();
  window.TFNative = {
    Capacitor,
    Preferences,
    // En el navegador (sin Android) no hay avisos, barras del sistema ni vibración nativos.
    LocalNotifications: native ? LocalNotifications : null,
    App: native ? App : null,
    SystemBars: native ? SystemBars : null,
    Updater: native ? Updater : null,
    Haptics: native ? Haptics : null,
    SplashScreen: native ? SplashScreen : null,
  };
}
