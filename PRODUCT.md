# Agendita Dulce — Product

**What it is:** a daily planner for an Android phone (Capacitor). It is a restyled copy of
TareaFácil with its own app id (`com.agenditadulce.app`). The user plans each day as a list of
tasks; each task has a checklist of steps, and native notifications remind her at the right time.
First run seeds three tasks for today: «Regar las plantas 🌱», «Llamar a mi hijo 💕» and «Comprar
una sandía 🍉».

**User:** "Mami", the developer's mother. She speaks Spanish (Argentina), uses the
app for her own planning and is not technical. She wears glasses but reads fine. She loves pastel
colours, watermelons, flowers and plants. The app should feel tender and cheerful, like a gift
from her son.

**Platform:** Android phones (8+), portrait, sideloaded APK. There is no account and no cloud:
everything stays on the phone and works offline. The Windows (Electron) shell is kept only for
tests and screenshots. All UI copy is in Spanish (es-AR). Weeks start on Monday. Times display
like "4:00 p. m.".

**Mode (impeccable):** Operate. The user completes tasks, so legibility comes first: every theme
keeps text contrast at 4.5:1 or better, taps are at least 48 px and text at least 13 px. The
watermelon-and-garden world lives in colour, stickers and small delights.

## Core jobs
1. See today at a glance, and move between days and weeks.
2. Add, edit and delete a task: day, time, title, optional note, colour, checklist steps,
   reminder (at the time, or 5/10/15/30/60 min before) and an optional "repetir cada semana".
3. Tick steps. A task becomes "completada" when all its steps are done.
4. Get a notification at reminder time, even with the app closed. Tapping it opens the task.
5. Choose one of 10 pastel themes.
6. Find the hidden surprises: her birthday (13/05, age never shown), Mother's Day (the third
   Sunday of October, Argentina) and the «mami» messages.

## Constraints
- No account, no network, no analytics.
- Signing key and APK never go into git.
