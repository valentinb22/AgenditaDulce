package com.agenditadulce.app;

import android.graphics.Color;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Pinta la barra de estado y la de navegación del color de fondo de la app
 * (rosa pastel en el tema claro, ciruela en el oscuro) con íconos legibles.
 * Desde JS: SystemBars.set({ color: '#FDF2F8', dark: false }).
 */
@CapacitorPlugin(name = "SystemBars")
public class SystemBarsPlugin extends Plugin {

    @PluginMethod
    public void set(PluginCall call) {
        final String color = call.getString("color", "#FDF2F8");
        final boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", false));
        final int c;
        try {
            c = Color.parseColor(color);
        } catch (IllegalArgumentException e) {
            call.reject("Color inválido: " + color);
            return;
        }
        getActivity().runOnUiThread(() -> {
            Window w = getActivity().getWindow();
            w.setStatusBarColor(c);
            w.setNavigationBarColor(c);
            w.getDecorView().setBackgroundColor(c);
            WindowInsetsControllerCompat ctl = WindowCompat.getInsetsController(w, w.getDecorView());
            ctl.setAppearanceLightStatusBars(!dark);
            ctl.setAppearanceLightNavigationBars(!dark);
            call.resolve();
        });
    }
}
