# Agendita Dulce

La agenda del celular de mami. Es pastel, tierna y alegre, con sandías, flores y
plantitas. Cada día tiene sus tareas, cada tarea su lista de pasos, y el celular avisa a la hora.
Sin cuenta y sin internet: todo queda guardado en el teléfono.

Es una copia de TareaFácil con otro estilo y su propio id de app (`com.agenditadulce.app`), así
que las dos pueden estar instaladas a la vez sin pisarse. Está hecha con HTML, CSS y JavaScript
sin frameworks y empaquetada con Capacitor. Las fuentes (Fredoka y Nunito) y los íconos vienen
dentro de la app.

## Qué hace

- **Un día a la vez**: al abrir se ve hoy. Arriba está la **tira de días** (Lu Ma Mi Ju Vi Sá Do).
  Deslizando el dedo a los costados se pasa de día, y desde el domingo (o el lunes) se pasa a la
  semana siguiente (o a la anterior). Las flechas y *Hoy* también cambian de semana.
- **Tareas**: cada una tiene día, hora (opcional), título, nota, color (rosa, lavanda, menta, manteca,
  cielo o durazno), aviso (a la hora, 5/10/15/30/60 minutos antes o sin aviso) y "repetir cada
  semana". Una tarea **sin hora** va arriba de todo en su día, dice "Sin hora" y no tiene aviso.
  Cada tarea lleva un **ícono** que se elige entre 100 dibujitos (frutas, flores, plantas,
  animalitos y cositas) con *Elegir* o *Al azar*. Una tarea nueva ya viene con uno elegido al azar;
  las tareas de antes siguen con el stickercito de su color hasta que se les elija uno.
- **Pasos**: se tildan desde el panel que sube desde abajo. Al completarlos todos, la tarea queda
  hecha y sale volando una tajada de sandía.
- **Nueva tarea** es el botón flotante de abajo a la derecha.
- **El panel** se cierra con la X, arrastrándolo hacia abajo o con el botón *atrás* de Android.
- **Ajustes** (la tuerquita ⚙️ del encabezado): ahí están los temas, los sonidos, los Secretitos y
  las actualizaciones.
- **10 temas** pastel, cada uno con su propio dibujito arriba a la izquierda:

  | Tema | Cómo es | Dibujito |
  |---|---|---|
  | Sandía clásica | Rosa sandía y verde cáscara (el de siempre) | tajada de sandía |
  | Menta fresca | Verde agua con toques de sandía | ramita de menta |
  | Durazno | Cálido y suave, como una tarde de verano | durazno |
  | Lavanda en flor | Violeta clarito con florcitas | ramito de lavanda |
  | Cielo de verano | Celeste tranquilo, se lee muy claro | nube con sol |
  | Limonada | Amarillo manteca, alegre y luminoso | vaso de limonada |
  | Jardín de rosas | Rosa intenso con rosas y hojas | rosa |
  | Huerta | Verde salvia, como sus plantas | maceta con brote |
  | Coral | Entre rosa y naranja, con mucha energía | flor coral |
  | Noche de sandía | Modo oscuro para la noche, sin encandilar | luna con tajadita |

  Todos tienen letra bien contrastada: mínimo 4,5:1, verificado por las pruebas.
- **Sonidos** de cajita musical y kalimba en todo lo que se toca. El teléfono vibra cortito al
  tildar algo. Todo se silencia con el interruptor de *Sonidos* en Ajustes.
- **Animaciones** suaves: abejitas, pétalos, florcitas y hojitas que cada tanto cruzan la
  pantalla, y festejo al terminar todo lo del día. Cuando un día está vacío aparece una sandía
  dormida; si se la toca, se despierta. Con "reducir movimiento" de Android no hay animaciones,
  pero los sonidos siguen.
- **Avisos**: llegan aunque la app esté cerrada, con su melodía. Tocar el aviso abre esa tarea.
  La primera vez Android pregunta si puede mandar notificaciones: hay que decir que sí. Si el
  teléfono no deja usar "alarmas exactas", la app lo explica y ofrece abrir el ajuste.

## Sorpresas escondidas

Son para mami, de parte de su hijo. En Ajustes, **Secretitos** lista las 6 ("Descubriste N de 6"):
las que todavía no descubrió se ven borrosas e ilegibles, y cada una se puede leer desde la primera
vez que aparece.

| Sorpresa | Cómo se activa | Qué pasa |
|---|---|---|
| **Corazón de flores** | 7 toques seguidos al dibujito de arriba. | Flores y tajadas de sandía forman un corazón grande, con «Te amo, mami 💕» y una melodía. |
| **Mami** | Mantener apretado el dibujito de arriba 1,5 segundos (o escribir `mami` si hay teclado). | Lluvia de corazones y el mensaje «Tu hijo te ama muchísimo, mami 💕». |
| **Cumpleaños** (13 de mayo) | Solo, ese día. | Cinta «¡Feliz cumple, mami! 🎂», globos y un festejo con fanfarria (una vez por año). |
| **Día de la Madre** (tercer domingo de octubre) | Solo, ese día. | Cinta «¡Feliz Día de la Madre, mami! 🌷», flores que caen y un festejo (una vez por año). |
| **11:11** | A las 11:11 y a las 23:11, con la app abierta. | Una abejita se posa sobre una flor con «Pedí un deseo ✨». |
| **Sandía dormida** | Tocar la sandía de "Nada por hoy". | Se despierta, bosteza, sale volando y al rato vuelve a dormirse. |

## Instalar el APK en el teléfono

1. Pasá el archivo **`dist\AgenditaDulce-1.0.0.apk`** al teléfono (por cable, Google Drive,
   WhatsApp, etc.).
2. En el teléfono, abrilo desde *Archivos* o *Descargas*. Android va a avisar que viene de un
   "origen desconocido": tocá **Configuración**, activá **Permitir de esta fuente**, volvé atrás
   y tocá **Instalar**.
3. Si aparece *Play Protect* diciendo que no conoce la app, elegí **Instalar de todas formas**.
   Es normal, porque la app no está en Play Store.
4. Abrí **Agendita Dulce** y aceptá las notificaciones.

Para actualizarla más adelante, instalá el APK nuevo **encima** (no hace falta desinstalar). Para
que eso funcione, tiene que estar firmado con la misma llave.

## Actualizaciones

En Ajustes, **Comprobar actualizaciones** busca la última versión publicada en
[github.com/valentinb22/AgenditaDulce/releases](https://github.com/valentinb22/AgenditaDulce/releases).
Si hay una nueva, la baja (con una barrita de avance) y abre el instalador de Android: mami toca
**Actualizar** y listo, sin perder las tareas. La primera vez Android pide permitir "Instalar apps"
para Agendita Dulce (la app lo explica y abre ese ajuste). Android solo acepta la actualización si
está firmada con la misma llave (`C:\Dev\keys`).

### Publicar una actualización

Hace falta [GitHub CLI](https://cli.github.com) con sesión (`gh auth login`, una sola vez).

```powershell
npm.cmd run publicar            # 1.0.0 -> 1.0.1
npm.cmd run publicar -- minor   # 1.0.1 -> 1.1.0
```

Sube la versión (`package.json` y `android/app/build.gradle`), arma el APK firmado, hace el commit
y el tag `vX.Y.Z`, los sube a GitHub y crea la release con el APK adjunto. Si el APK no se puede
armar, no publica nada y deja la versión como estaba.

## Armar el APK

Hace falta Java 21 y el SDK de Android, en `C:\Dev\jdk21` y `C:\Dev\android-sdk`; los scripts los
encuentran solos.

```powershell
npm run android      # arma mobile/www, sincroniza con Capacitor, compila y firma
                     # -> dist\AgenditaDulce-1.0.0.apk
```

La **llave de firma** está fuera del proyecto, en `C:\Dev\keys\agenditadulce-release.jks`. Su
contraseña está en `C:\Dev\keys\keystore-info.txt`, y Gradle la lee de
`C:\Dev\keys\keystore.properties`. Para usar otra ubicación, poné la ruta en la variable
`AGENDITA_KEYSTORE_PROPS`.

**Guardá una copia de la carpeta `C:\Dev\keys`**: sin esa llave no se puede actualizar la app
instalada.

Antes de armar una versión nueva, subí `versionCode` y `versionName` en
`android/app/build.gradle` y `version` en `package.json`.

## Pruebas

```powershell
npm run probar       # abre la app del celu en una ventana de la PC (las tareas se guardan;
                     # los avisos solo suenan en el teléfono). El mouse hace de dedo.
npm test             # reglas de tareas, temas, contraste, días especiales, restos de la versión vieja
npm run shots:mobile # la app del celu en Electron con pantalla de teléfono: recorre todo,
                     # los 10 temas y las sorpresas, y deja capturas en shots/ (termina en "MOBILE OK")
npm run themes       # regenera src/renderer/themes.css después de tocar src/shared/themes.js
npm run icons:android # regenera el ícono (tajada de sandía), la pantalla de inicio y el sonido
```

## Dónde se guardan los datos

Las tareas se guardan dentro de la app, en el almacenamiento privado de Agendita Dulce. **Se
borran si se desinstala la app**; actualizar encima no las borra.

La primera vez se crean tres tareas de ejemplo para hoy, cada una con cuatro pasos:

- «Regar las plantas 🌱» (10:00, menta)
- «Llamar a mi hijo 💕» (15:00, rosa)
- «Comprar una sandía 🍉» (18:30, durazno)

## Estructura

```
src/
  shared/      reglas: fechas y repeticiones (occ.js), tareas/pasos/ajustes (tasks.js),
               almacén (store-core.js), avisos (reminders.js), días especiales (special.js),
               los 10 temas (themes.js)
  mobile/      plugins nativos de Capacitor
  renderer/    interfaz: index.html, styles.css, themes.css (generado), app.js, icons.js
               (sandías, flores, hojas, abejita), task-icons.js (los 100 íconos de las tareas),
               platform-mobile.js (window.api en Android),
               sounds.js + sound-map.js, fx.js + fx.css, eggs.js + eggs.css (sorpresas)
scripts/       temas, íconos, armado de la web del celu y del APK, pruebas
tests/         pruebas de node:test
android/       proyecto Android de Capacitor (com.agenditadulce.app)
```

La parte de Windows (`src/main`, Electron) viene de TareaFácil y no se usa en Agendita Dulce:
Electron solo sirve para las pruebas y las capturas.
