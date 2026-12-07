package com.agenditadulce.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugin propio: colores de las barras del sistema según el tema de la app.
        registerPlugin(SystemBarsPlugin.class);
        // Plugin propio: bajar e instalar actualizaciones desde GitHub Releases.
        registerPlugin(UpdaterPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
