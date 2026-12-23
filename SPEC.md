# Reversi — Spec

718labs game. Client-only, zero-build vanilla HTML/CSS/ES modules.
Live target: https://718labs.github.io/reversi/ (GitHub Pages, `main`/root).

## Product

- Two-player pass-and-play Reversi on one device (Akito, Dec 23, 2026:
  two-player only at first; AI opponent is a later upgrade).
- Name is Reversi only. No third-party branding.
- Style: Five Dice collection tokens (deep slate/emerald/amber, Space
  Grotesk/Inter/JetBrains Mono), mobile-first responsive, modern clean,
  a bit gamey.

## Gameplay

- Standard 8×8 board, center four discs, Black first.
- Legal move must sandwich and flip at least one disc; flips in all
  eight directions, animated.
- Legal-move dots toggleable (Moves button), default on.
- Automatic pass when a player has no legal move, with toast; pass
  recorded in move history.
- Game ends when neither player can move; most discs wins, draw handled.
- Editable player names, score HUD with active-turn highlight, move
  history in algebraic notation, undo (replay-based, removes trailing
  pass too), restart/rematch, review board after game over.
- Save/resume in-progress game, names, prefs, and win stats per color
  (games, Black wins, White wins, draws, biggest margin) in localStorage.
  Undoing a finished game un-counts its stats.
- Sounds via Web Audio with mute toggle. Themes: dark, felt, light.

## Engine (AI-ready)

`src/engine.js` is pure, DOM-free, immutable:

- `initialBoard`, `flipsFor`, `legalMoves`, `applyMove` (returns board,
  flipped, next turn, passed, over, winner, scores), `score`,
  `isGameOver`, `winner`, `createGame`, `playMove`, `undo`.
- A future AI opponent (minimax/alpha-beta + positional weights) slots
  in using only `legalMoves` + `applyMove`; no engine rewrite needed.

## PWA

- `manifest.webmanifest`: standalone, start_url/scope ".", theme
  `#0F172A`, icons 192/512 any + 512 maskable.
- `sw.js`: precaches app shell, cache-first static, network-first
  navigation with cache fallback, skipWaiting/clients.claim, old-cache
  cleanup. Offline play after first load.
- `src/pwa.js`: SW registration + install affordance
  (beforeinstallprompt button; iOS Share → Add to Home Screen hint;
  dismissible, remembered, hidden when standalone).
- Rules dialog includes permanent "Install on your phone" section.

## Asset versioning

CSS/JS entry assets carry shared `?v=YYYYMMDD-<short-sha>`. Bump the
version in `index.html`, the `pwa.js` import in `src/app.js`, and the
`sw.js` CACHE name + SHELL URLs together on any CSS/JS change.

## Tests

`npm test` — engine (openings, flips all directions, pass, game end,
draw, undo/history, immutability, full-game termination) + PWA wiring.
`npm run check` — syntax.
