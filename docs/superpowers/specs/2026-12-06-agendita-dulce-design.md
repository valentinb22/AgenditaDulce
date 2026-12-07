# Agendita Dulce — diseño

Fecha: 6 de diciembre de 2026
Base: copia del proyecto TareaFácil (https://github.com/valentinb22/TareaFacil, commit `abe8af3`).

## Para qué y por qué

TareaFácil es un planificador semanal que el usuario hizo para su novia. Ahora quiere
la misma app **para su mamá**, con otro estilo visual y con las sorpresas
dedicadas a ella. Ella la va a usar **solo en el celular Android**. Usa anteojos pero lee bien.

Personalidad: **tierna y alegre**. Temática: **sandías** (la fruta favorita de ella), con
**flores y plantas**. Colores **pastel**, con **10 temas** para que ella elija.

## Metas

1. Una app Android nueva, **Agendita Dulce**, que puede instalarse al lado de TareaFácil sin pisarla.
2. Diez temas pastel elegibles desde la app (ver "Temas").
3. Las mariposas desaparecen de toda la app; en su lugar, sandías, flores, hojitas (y una abejita).
4. Las sorpresas pasan a ser para "mami", con su cumpleaños (13 de mayo) y el Día de la Madre.
5. Sin cuenta ni sincronización: nada de inicio de sesión a la vista.
6. Se mantienen: tareas con pasos, avisos, repetición semanal, vista de un día en el celular,
   sonidos (le gustan aunque todavía no los escuchó), animaciones suaves, "reducir movimiento".

## No-metas

- La versión de Windows: el código de Electron queda en la copia **sin tocar ni mantener**;
  no se arreglan ni prueban sus pantallas. (Los módulos compartidos sí cambian; si Windows se
  rompe por eso, no importa.)
- Publicar en Play Store.
- Funciones nuevas de tareas.

## Anti-metas (sería un fracaso aunque ande)

- Que quede alguna referencia a la novia, "Mixi", San Valentín o mariposas en algo que ella vea
  (textos, íconos, notificaciones, nombre de la app, tareas de ejemplo).
- Que algún tema tenga texto difícil de leer (contraste bajo) o letras más chicas que hoy.
- Que instalarla en un celular con TareaFácil reemplace o borre TareaFácil.
- Que la decoración tape botones o texto.

## Enfoques considerados

| | Enfoque | A favor | En contra |
|---|---|---|---|
| **A (elegido)** | Copia separada del proyecto, con identificador propio | TareaFácil queda intacta; las dos apps conviven en un teléfono; llave de firma nueva de todos modos | Los arreglos futuros no se comparten entre las dos |
| B | Transformar TareaFácil | Lo más simple | Se pierde la versión de la novia; con la misma llave, reemplaza a TareaFácil |
| C | Una app con modo "novia" / "mami" | Un solo código | Mezcla todo y complica sin beneficio |

El usuario eligió **A**.

Cuenta: se evaluó mantener la cuenta opcional (copia de seguridad en un proyecto Firebase nuevo)
contra no tener cuenta. El usuario eligió **sin cuenta**. La copia de seguridad de Google de
Android (ya configurada en `backup_rules.xml` / `data_extraction_rules.xml`) cubre el cambio de
celular; desinstalar a mano sí pierde los datos, y eso se acepta.

## Decidido por el usuario

- Nombre: **Agendita Dulce**.
- 10 temas, los diez del boceto (abajo), todos aprobados ("me gustan todos").
- Sorpresas de la novia → para su mamá, con el texto "mami".
- San Valentín → **Día de la Madre**.
- Cumpleaños de ella: **13 de mayo** (no se muestra la edad).
- Proyecto aparte (A). Solo Android. Sin cuenta.

## Diseño

### Proyecto

- Carpeta nueva: `C:\app para mi mama\AgenditaDulce`, copia del repo TareaFácil **sin** su
  historial de git (`git init` nuevo, primer commit con todo). Sin `node_modules`, `shots`,
  `.superpowers`, `mobile/www`.
- Identificador Android: `com.agenditadulce.app` (namespace, applicationId, paquete Java
  movido a `com/agenditadulce/app`, `strings.xml`, `capacitor.config.json`, `package.json`
  `name`/`appId`/`productName`). Nombre visible: "Agendita Dulce".
- Clave de guardado (`Preferences`): `agenditadulce` (no comparte datos con TareaFácil).
- Firebase: `src/shared/firebase-config.js` vale `null` (así la app no muestra nada de cuentas,
  comportamiento que ya existe). El botón de cuenta no aparece.
- Llave de firma nueva fuera del proyecto (ver "Armado del APK").
- README, PRODUCT.md y DESIGN.md reescritos para Agendita Dulce.

### Temas

Los 10 temas reemplazan al selector actual (automático / claro / oscuro). Se elige desde un
botón del encabezado (ícono de paleta o de florcita) que abre una hoja con los 10 temas como
muestras tocables (nombre + mini vista de colores); tocar uno lo aplica al instante y queda
guardado. Tema por defecto: **Sandía clásica**. El ajuste `theme` acepta los 10 ids; un valor
viejo o desconocido cae en `sandia`.

Colores base de cada tema (del boceto aprobado; el constructor deriva el resto de tokens de
`styles.css` — bordes de campo, hover, toasts, sombras, colores de peligro — manteniendo
contraste AA: texto ≥ 4,5:1 sobre su fondo, texto de botón ≥ 4,5:1 sobre `primary`):

| id | Nombre | bg | card | ink | ink-soft | primary | on-primary | hoy (fondo / texto) |
|---|---|---|---|---|---|---|---|---|
| sandia | Sandía clásica | #FFF1F3 | #FFFFFF | #7A1F33 | #9C4A5C | #E2536D | #FFFFFF | #CDEFD4 / #1E5A2E |
| menta | Menta fresca | #ECF9F2 | #FFFFFF | #1F4D35 | #4B7A61 | #E8607A | #FFFFFF | #FFD9E0 / #7A1F33 |
| durazno | Durazno | #FFF4EC | #FFFFFF | #6E2E14 | #94543A | #E2724A | #FFFFFF | #FFDCC7 / #6E2E14 |
| lavanda | Lavanda en flor | #F6F1FF | #FFFFFF | #43256B | #6C5390 | #8C6AD8 | #FFFFFF | #E3D8FF / #36195E |
| cielo | Cielo de verano | #EEF6FF | #FFFFFF | #1D3B66 | #4A6590 | #4D8BD6 | #FFFFFF | #D3E6FF / #1D3B66 |
| limonada | Limonada | #FFFBEA | #FFFFFF | #5B3E05 | #806120 | #F2B632 | #4A3000 | #FFEFB8 / #5B3E05 |
| rosas | Jardín de rosas | #FFF0F6 | #FFFFFF | #6B1D44 | #93486F | #D24D8A | #FFFFFF | #FFD3E6 / #6B1D44 |
| huerta | Huerta | #F2F7EC | #FFFFFF | #2E4320 | #58704A | #5E8A3E | #FFFFFF | #D9EBC6 / #2E4320 |
| coral | Coral | #FFF2EF | #FFFFFF | #6A2219 | #924B40 | #E8665A | #FFFFFF | #FFD6CF / #6A2219 |
| noche | Noche de sandía (oscuro) | #1E1A22 | #2A2430 | #FCE9EE | #D8B9C3 | #FF8FA3 | #2A0E16 | #3E6B4C / #E6FFEE |

El boceto aprobado (`TareaFacil\.superpowers\brainstorm\353-1796595625\content\temas.html`,
que se copia a `docs/temas-boceto.html` del proyecto nuevo) define además, por tema: `border`,
`track` (fondo de barra), `accentInk` (título del día), `doneBg` / `doneBorder` / `doneInk`
(tarea hecha) y los colores de flor y hoja. **Se usan esos valores** (decisión de Claude: es lo
que el usuario vio y aprobó). Las tareas hechas son verdes en todos los temas, con el verde de
cada tema según el boceto (Huerta, Menta y Noche tienen el suyo).

Donde un par del boceto no llegue a 4,5:1 (por ejemplo blanco sobre algunos `primary`), el
constructor oscurece `primary` lo justo; mantiene el tono.

Compatibilidad (decisión de Claude): el celular de ella puede tener un WebView viejo, así que
**cada token de cada tema se escribe como color fijo** (hex o rgba); los temas no usan
`color-mix()` ni CSS moderno nuevo. Los `color-mix()` que ya existen en `styles.css`/`fx.css` se
reemplazan por valores fijos. "Noche" es el único con `color-scheme: dark`. La barra de estado y
la de navegación de Android siguen el tema (ya existe `SystemBarsPlugin`).

Las 6 etiquetas de color de las tareas (rosa, lavanda, menta, manteca, cielo, durazno) quedan
iguales en todos los temas.

### Motivos: de mariposas a sandías y flores

Reemplazar **todas** las mariposas (`icons.js` `butterfly`, `sleepy`, y sus usos en `app.js`,
`fx.js`, `eggs.js`, `account.js`, `platform-mobile.js`, ícono de la app y pantalla de inicio):

| Antes | Ahora |
|---|---|
| Logo: mariposa | Tajada de sandía (medialuna: cáscara verde, franja clara, pulpa rosa-roja, semillitas) |
| Mariposa en los encabezados de las hojas (`d-bfly`) | Florcita (5 pétalos, centro amarillo) |
| Mariposas que cruzan la pantalla cada tanto | Pétalos y hojitas que flotan cruzando, y de vez en cuando una abejita |
| Mariposa que se posa en el panel | Florcita que se abre al abrir la hoja |
| Mariposita que sale volando al completar una tarea | Corazones + una mini sandía que salta |
| Festejo "¡Día completo!" con mariposas | Lluvia de florcitas, corazones y tajaditas |
| Mariposa dormida en "Nada por hoy" | Sandía entera dormida (con carita y "zzz"); al tocarla se despierta, rueda un poquito y vuelve a dormirse |
| Cinta adhesiva arriba de cada tarjeta | Un stickercito arriba a la izquierda, como en el boceto: tajadita, florcita u hojita (decisión de Claude: se elige por el color de la tarea, p. ej. rosa/durazno → tajadita, lavanda/cielo/manteca → florcita del color de la tarea, menta → hojita) |
| Ícono de la app / splash | Tajada de sandía sobre fondo rosa claro |
| Ícono de la notificación (corazón) | Se mantiene el corazón |

Los colores de estos dibujos usan variables CSS para verse bien en todos los temas (la sandía
mantiene sus colores reales en todos).

### Sorpresas (para "mami")

| Antes | Ahora |
|---|---|
| 7 toques al logo → corazón de ~36 mariposas, «Te amo, mami 💕» | 7 toques al logo → corazón de tajaditas de sandía y florcitas, «Te amo, mami 💕» |
| Mantener apretado el logo 1,5 s (o escribir `mixi`) → «Tu Mixi te ama muchísimo 💕» | Mantener apretado el logo 1,5 s (o escribir `mami`) → lluvia de corazones, «Tu hijo te ama muchísimo, mami 💕» |
| Cumple de la novia : cinta «¡Feliz cumple, mami! 🎂», globos, mariposas doradas, festejo 1 vez por año | Cumple de mami (**13/05**): cinta «¡Feliz cumple, mami! 🎂», saludo «¡Feliz cumpleaños, mami! 🎂», globos, florcitas y tajaditas, festejo 1 vez por año |
| San Valentín (14/02) | **Día de la Madre** (Argentina: **tercer domingo de octubre**, cambia cada año): cinta «¡Feliz Día de la Madre, mami! 🌷», flores que caen, festejo 1 vez por año |
| 11:11 → mariposa dorada, «Pedí un deseo ✨» | 11:11 → abejita dorada que se posa en una florcita, mismo mensaje |
| Mariposa dormida | Sandía dormida (arriba) |

`special.js` hoy busca días fijos por `MM-DD`; el Día de la Madre necesita una regla
(tercer domingo de octubre del año de la fecha). El ajuste que se guarda pasa de
`valentineCelebrated` a `mothersDayCelebrated`. Melodías: se reutilizan las existentes
(la de San Valentín pasa al Día de la Madre); renombrar `mixi` → `mami` en el código.

Además hay que actualizar la búsqueda de la tarea de ejemplo en `app.js` (~línea 1068, busca
el título viejo) y `EGG_KEYS` en `tasks.js`.

### Tareas de ejemplo (primera vez)

Tres tareas para hoy, aviso a la hora, cuatro pasos cada una (textos propuestos por Claude):

1. 10:00, menta — «Regar las plantas 🌱»: Regar las de adentro · Regar las del balcón ·
   Sacar las hojitas secas · Darles un poquito de amor
2. 15:00, rosa — «Llamar a mi hijo 💕»: Prepararme un mate · Llamarlo · Contarle cómo estoy ·
   Mandarle un beso grande
3. 18:30, durazno — «Comprar una sandía 🍉»: Ir a la verdulería · Elegir la más pesada ·
   Ponerla en la heladera · Comerla fresquita

### Lo que no cambia

Toda la lógica de tareas, pasos, repeticiones, avisos de Android (canal "Recordatorios",
sonido `recordatorio.wav`), la vista de un día con la tira de días, gestos, el botón atrás,
vibración, sonidos (todos se mantienen) y "reducir movimiento". Tamaños de letra: iguales o
más grandes que hoy, nunca más chicos.

### Armado del APK

- Esta PC **no tiene** Java 21 ni el SDK de Android, ni el disco D: que usan los scripts.
  Hay que instalar JDK 21 y Android SDK (command-line tools, platform 35, build-tools) en
  `C:\Dev\` (o donde el usuario prefiera). Son descargas grandes: **pedir permiso al usuario
  antes de bajarlas**. Los scripts (`scripts/env.js`, `android/app/build.gradle`) pasan a
  buscar `C:\Dev\...` y siguen aceptando variables de entorno.
- Llave de firma nueva: `C:\Dev\keys\agenditadulce-release.jks` con su `keystore.properties`
  (fuera del proyecto, en `.gitignore`). Avisar al usuario que guarde una copia.
- Salida: `dist\AgenditaDulce-1.0.0.apk`.

### Pruebas

- `npm run shots:mobile` adaptado: capturas de los 10 temas, las hojas, cada sorpresa
  (cumple con fecha 2027-05-13, Día de la Madre 2027-10-17, 11:11) y la sandía dormida.
  Sin emuladores de Firebase (ya no hay cuenta). Debe terminar en `MOBILE OK`.
- Las dos pruebas de deslizar entre semanas que hoy fallan (cuando "hoy" es domingo) se
  revisan y se arreglan.
- Búsqueda final: ningún el nombre de la novia, `Mixi`, `mixi`, `Valent`, `mariposa`, `butterfly`,
  `TareaFácil` visible en lo que se empaqueta en la app de Android.

## Lo que queda a criterio del constructor

- Dibujo exacto de la sandía, la florcita, la abejita y la sandía dormida (SVG a mano, estilo
  redondeado como el actual).
- Diseño de la hoja de selección de temas.
- Ajuste fino de los tokens derivados de cada tema para cumplir contraste.
- Si la tipografía (Fredoka + Nunito) se mantiene: sí, salvo que algo se lea peor.
