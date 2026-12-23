# Reversi

Two-player pass-and-play Reversi in the browser. Client-only, no account,
plays offline as an installable PWA.

- Standard 8×8 board, Black first, animated disc flips
- Legal-move dots (toggleable), automatic passes, draw handling
- Editable player names, score HUD, move history, undo, rematch
- Save/resume and win stats in localStorage
- Dark / felt / light themes, Web Audio sounds with mute

## Run locally

Serve the folder with any static server, e.g. `python3 -m http.server`,
then open `http://localhost:8000/`.

## Tests

`npm test` and `npm run check`.

## Deployment

GitHub Pages from `main`/root: https://718labs.github.io/reversi/
Asset version bump rule: see SPEC.md.
