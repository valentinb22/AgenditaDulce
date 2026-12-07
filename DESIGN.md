# Agendita Dulce — Design System

Inherits TareaFácil's system (Fredoka/Nunito, sticker-book cards, breath-based motion, delegated
sound map). What changed: the world, the 10 themes, the drawings and the surprises.

## World
"El cuaderno de huerta de mami": a sticker-book planner set in a sunny garden. Blush-paper
background, white rounded cards, chunky rounded type. Small SVG stickers of watermelon slices,
flowers, petals, leaves and a bee. Tender and cheerful, cute but not childish. Decoration sits
on edges and empty states, never behind text. No butterflies.

## Themes (src/shared/themes.js → scripts/make-themes-css.js → src/renderer/themes.css)
Ten themes. Each one is 16 base colours: bg, card, ink, soft, primary, onPrimary, today,
onToday, accentInk, border, track, doneBg, doneBorder, doneInk, flower and leaf.

- `npm run themes` expands each theme into the full token set as fixed hex/rgba values, with no
  `color-mix`, so old WebViews render them the same.
- The tokens live in `:root[data-theme="<id>"]`. `sandia` is also the bare `:root`.
- `applyTheme()` always sets `data-theme`.
- Invalid or old values (`auto`, `light`, `dark`) are reset to `sandia` by `Tasks.cleanSettings`.
- `noche` is the only dark theme (`color-scheme: dark`). There is no `prefers-color-scheme`
  following.

| id | name | bg | primary | today |
|---|---|---|---|---|
| sandia (default) | Sandía clásica | #FFF1F3 | #C5485F | #CDEFD4 |
| menta | Menta fresca | #ECF9F2 | #BF4F64 | #FFD9E0 |
| durazno | Durazno | #FFF4EC | #B45B3B | #FFDCC7 |
| lavanda | Lavanda en flor | #F6F1FF | #8262C8 | #E3D8FF |
| cielo | Cielo de verano | #EEF6FF | #4176B5 | #D3E6FF |
| limonada | Limonada | #FFFBEA | #F2B632 (dark text on it) | #FFEFB8 |
| rosas | Jardín de rosas | #FFF0F6 | #C34780 | #FFD3E6 |
| huerta | Huerta | #F2F7EC | #578039 | #D9EBC6 |
| coral | Coral | #FFF2EF | #BC5349 | #FFD6CF |
| noche | Noche de sandía | #1E1A22 | #FF8FA3 | #3E6B4C |

Contrast floor is 4.5:1 for these pairs, and `tests/themes.test.js` enforces it with
`Themes.contrast`:

- ink and soft on bg and card;
- onPrimary on primary;
- onToday on today;
- accentInk on card;
- doneInk on doneBg.

Several primaries were darkened from the mockup to pass.

**Settings sheet (⚙️, `#settings`):** the header has the bell and the gear (no palette or speaker
button). The gear opens "Ajustes", a bottom sheet with four `.set-section`s:

- **Tema:** the 10 themes (see below).
- **Sonidos:** a `role="switch"` (`#set-sound`) for `settings.soundsOn`, which also mutes haptics.
- **Secretitos:** "Descubriste N de 6" plus one `.secret` row per surprise, in `Tasks.SECRETS` order.
  - A found row shows its drawing, name and how to trigger it.
  - A locked row (`.is-locked`, dashed, on `--lane`) shows blurred filler text ("Secretito
    escondido"). The real text is never in the DOM, and screen readers hear "Secretito sin
    descubrir".
  - A surprise is recorded in `settings.found` the first time it plays (`markFound` in
    eggs.js). That list only grows.
- **Actualizaciones:** `#upd-check` ("Comprobar actualizaciones" / "Buscando…" / "Reintentar"),
  a `role=status` line, a progress `.bar` while downloading, a butter-coloured permission box with
  "Permitir" when Android blocks installs, and "Versión X.Y.Z".
  - The flow is `api.checkUpdate` (GitHub Releases, `src/shared/update.js`) → `api.canInstall` →
    `api.downloadUpdate` (native `Updater` plugin, progress events) → `api.installUpdate`, which
    opens the system installer.

**Theme list:** each row has a swatch (bg, card, primary and today dots, as generated `.sw-<id>` classes, because the
CSP forbids inline styles), the name, a one-line description and a check on the current theme.
Tapping a row applies the theme at once and plays the `theme` sound.

**Status/navigation bars:** `SystemBars.set({ color: theme.bg, dark: theme.dark })`.

## Type, shape, space
Unchanged from TareaFácil:

- Fredoka 600/700 for headings and Nunito for body, both bundled.
- Body 16 px, never below 13 px, with tabular numbers for times.
- Radius 20 for cards, 14 for inputs and buttons, 999 for chips.
- Targets ≥ 48 px on the phone.

## Iconography (src/renderer/icons.js)
Inline SVG only.

**Drawings:**

- `logoFor(themeId)` is the header logo: one drawing per theme, swapped by `applyTheme()`. The
  drawings are: watermelon slice, mint sprig, peach, lavender sprig, cloud with sun, glass of
  lemonade, rose, pot with sprout, coral flower, and moon with a little slice. Their colours are
  fixed, and the logo surprises work with any of them.
- `melonSlice()` is the completion flyer.
- `flower()` is the sheet heads and the 11:11 perch.
- `petal()` and `leaf()` are flyers and stickers.
- `bee()` is the drifter in the header sky and the 11:11 visitor.
- `sleepy()` is the sleeping watermelon of empty days. It is a real button with
  `aria-label="Despertar a la sandía"`.

**Card stickers (`stickerFor(color)`):**

- menta gets a leaf;
- lavanda, cielo and manteca get a flower in their colour;
- the others get a watermelon slice.

Each sticker sits in `.stk-wrap`, which replaced the washi tape. Colours come from the theme
tokens `--flower`, `--leaf` and `--accent-ink` (through `--bf-a`, `--bf-b` and `--bf-line`).

## Motion (fx.css + fx.js)
Same engine and rules as TareaFácil:

- Ambient breaths happen every 10 s, with no infinite loops. Every decoration is
  `pointer-events: none` on its own layer. Animation is transform/opacity only. Everything pauses
  when hidden or idle, and reduced motion turns it off.

What flies:

- `flyer()` picks at random among a bee (20%), petal (30%), flower (25%) and leaf (25%).
- A completed task releases a melon slice and hearts.
- "¡Día completo!" releases flowers and melon slices.

## Hidden surprises (eggs.js + eggs.css, src/shared/special.js)
For mami, from her son. Layers and rules are unchanged:

- `#fx-egg` and `#egg-say` (`role=status`);
- any tap or key ends a surprise;
- reduced motion keeps only the message and the sound;
- nothing fires while the app is hidden.

The surprises:

- **Corazón de flores**: 7 logo taps, gaps ≤ 3 s. `.egg-piece` flowers and melon slices alternate
  on the heart curve, then «Te amo, mami 💕».
- **mami**: long-press the logo 1.5 s, or type `mami` with a keyboard. Hearts rain, then «Tu hijo
  te ama muchísimo, mami 💕».
- **Birthday, 13/05**: ribbon «¡Feliz cumple, mami! 🎂», balloons, and a celebration once a year
  (`settings.eggs.birthdayCelebrated`). Her age is never shown.
- **Mother's Day**: `Special.mothersDay(year)` is the third Sunday of October (Argentina). It has
  a ribbon «¡Feliz Día de la Madre, mami! 🌷» and `fallFlowers()` ambient, and celebrates once a
  year (`mothersDayCelebrated`).
- **11:11**: a bee lands on a flower with «Pedí un deseo ✨».
- **Sleeping watermelon**: the z's pop, it yawns, a melon slice flies off and it comes back later.
  With reduced motion, a toast «¡Buen día, sandía! 🍉».

## Sound
Unchanged: Web Audio synth with music box, kalimba, glass and bubble voices, in pentatonic C. The
`mixi` sound is renamed `mami`. The theme rows play `theme`.

## Phone layout
Same as TareaFácil's phone layout:

- a 3-row header with the day strip;
- one day per screen with scroll-snap, swiping between days and weeks;
- an extended FAB that shrinks on scroll;
- a bottom-sheet drawer that closes with X, drag or Android back;
- haptics on ticks.

There is no account button, because the app has no account.

## App icon & splash (scripts/make-android-assets.js)
- Watermelon slice (dark-green rind, light rind, pink flesh, five seeds) on a blush gradient
  (#FFF1F3 → #FAD3DB with a mint touch).
- Adaptive icon: the slice at 50 % on a #FFF1F3-based background. Monochrome is the slice
  silhouette.
- Splash: the slice on #FFF1F3.
- The notification icon stays a white heart, with accent `#C5485F`.
