package com.agenditadulce.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Actualizaciones de la app (botón "Comprobar actualizaciones" de Ajustes).
 * Desde JS (window.TFNative.Updater):
 *   download({ url, name }) -> { path }   baja el APK de la release a cache/updates/ (solo HTTPS,
 *                                         solo desde las releases de valentinb22/AgenditaDulce),
 *                                         avisando el avance con el evento "progress" { done, total }.
 *   canInstall() -> { value }             ¿Android deja que esta app instale actualizaciones?
 *   openInstallSettings()                 abre el ajuste "Instalar apps desconocidas" de esta app.
 *   install({ path })                     abre el instalador del sistema (mami toca "Actualizar").
 * Android solo acepta la actualización si el APK está firmado con la misma llave.
 */
@CapacitorPlugin(name = "Updater")
public class UpdaterPlugin extends Plugin {

    private static final String ALLOWED_PREFIX = "https://github.com/valentinb22/AgenditaDulce/releases/download/";
    private static final long MAX_BYTES = 150L * 1024 * 1024;

    private File updatesDir() {
        return new File(getContext().getCacheDir(), "updates");
    }

    @PluginMethod
    public void download(PluginCall call) {
        final String url = call.getString("url", "");
        final String name = call.getString("name", "");
        if (!url.startsWith(ALLOWED_PREFIX) || !name.matches("AgenditaDulce-\\d+\\.\\d+\\.\\d+\\.apk")) {
            call.reject("Dirección de actualización no válida");
            return;
        }
        new Thread(() -> {
            File dir = updatesDir();
            File part = new File(dir, name + ".part");
            File out = new File(dir, name);
            HttpURLConnection conn = null;
            try {
                if (!dir.exists() && !dir.mkdirs()) throw new Exception("No se pudo crear la carpeta");
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) if (!f.getName().equals(name)) f.delete();
                // GitHub redirige a otro servidor: se siguen las redirecciones a mano, siempre HTTPS.
                String current = url;
                for (int hops = 0; ; hops++) {
                    if (hops > 6) throw new Exception("Demasiadas redirecciones");
                    conn = (HttpURLConnection) new URL(current).openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "AgenditaDulce-Updater");
                    int code = conn.getResponseCode();
                    if (code >= 300 && code < 400) {
                        String next = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (next == null) throw new Exception("Redirección sin destino");
                        current = new URL(new URL(current), next).toString();
                        if (!current.startsWith("https://")) throw new Exception("Redirección insegura");
                        continue;
                    }
                    if (code != 200) throw new Exception("Respuesta " + code);
                    break;
                }
                // getContentLengthLong() no existe en Android 6 (API 23): se lee el encabezado.
                long total = -1;
                try { total = Long.parseLong(conn.getHeaderField("Content-Length")); } catch (NumberFormatException e) { /* sin largo */ }
                if (total > MAX_BYTES) throw new Exception("Archivo demasiado grande");
                long done = 0;
                long lastSent = -1;
                byte[] buf = new byte[64 * 1024];
                try (InputStream in = conn.getInputStream(); OutputStream os = new FileOutputStream(part)) {
                    int n;
                    while ((n = in.read(buf)) != -1) {
                        done += n;
                        if (done > MAX_BYTES) throw new Exception("Archivo demasiado grande");
                        os.write(buf, 0, n);
                        long pct = total > 0 ? (done * 100 / total) : -1;
                        if (pct != lastSent) {
                            lastSent = pct;
                            JSObject p = new JSObject();
                            p.put("done", done);
                            p.put("total", total);
                            notifyListeners("progress", p);
                        }
                    }
                }
                if (out.exists()) out.delete();
                if (!part.renameTo(out)) throw new Exception("No se pudo guardar el archivo");
                JSObject res = new JSObject();
                res.put("path", out.getAbsolutePath());
                call.resolve(res);
            } catch (Throwable e) { // Throwable: un Error en este hilo cerraría la app
                part.delete();
                call.reject(e.getMessage() == null ? "Error al bajar la actualización" : e.getMessage());
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }

    @PluginMethod
    public void canInstall(PluginCall call) {
        boolean ok = Build.VERSION.SDK_INT < Build.VERSION_CODES.O
            || getContext().getPackageManager().canRequestPackageInstalls();
        JSObject res = new JSObject();
        res.put("value", ok);
        call.resolve(res);
    }

    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
            }
            call.resolve();
        } catch (Exception e) { // teléfonos sin esa pantalla: se rechaza en vez de cerrar la app
            call.reject("No se pudo abrir el ajuste");
        }
    }

    @PluginMethod
    public void install(PluginCall call) {
        String path = call.getString("path", "");
        File f = new File(path);
        File dir = updatesDir();
        if (!f.exists() || f.getParentFile() == null || !f.getParentFile().equals(dir)) {
            call.reject("No se encontró la actualización");
            return;
        }
        try {
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) { // sin instalador o archivo no compartible: se rechaza en vez de cerrar la app
            call.reject("No se pudo abrir el instalador");
        }
    }
}
