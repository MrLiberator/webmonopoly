# WebMonopoly

A Monopoly-style board game for **2–4 players on one device** (hot-seat), built with React. The game runs fully in the browser: no sign-up, no backend. It autosaves to `localStorage`, so a reload or a closed tab picks the game up where it stopped.

**▶ Play:** https://webmonopoly-ten.vercel.app

<!-- TODO: screenshot or GIF of a game in progress -->

## Highlights

- **Game engine separate from the UI.** All rules live in plain JavaScript classes in `src/game/` (`Board`, `Player`, `Property`, `Dice`, `Jail`, `Chance`, `Bank`, `GameEngine`). The engine has no React imports and serializes to JSON, which is how save/restore works.
- **Full rule set:**
  - houses and hotels with even-build rules, and bank caps on how many exist;
  - mortgages with a countdown;
  - auctions, two-sided trades and a get-out-of-jail card;
  - a "can't pay" phase that lets you mortgage, sell or trade before going bankrupt.
- **Game modes.** Four "Free Parking" variants: none, jackpot, roulette or teleport.
- **End-of-game statistics:**
  - capital-over-time chart (inline SVG);
  - heatmap of the most visited cells;
  - PNG export through canvas and SVG `foreignObject`, with no extra dependency.
- **Settings:**
  - three languages (Ukrainian, English, Romansh); missing translations fall back to English;
  - light, dark, auto and Telegram themes;
  - three font sizes;
  - an English "study mode" that shows vocabulary tooltips.
- **Telegram Mini App support.** The Telegram SDK loads only when the page is opened inside Telegram. Outside Telegram, no external scripts load.
- **Small build:** ~86 KB of gzipped JS, and React is the only runtime dependency.

## Tech stack

React 18 · Vite 5 · JavaScript (ES modules) · CSS · localStorage · Vercel (static hosting)

About 8,400 lines across 23 React components and the engine.

## How it evolved

| Version | Date | What changed |
|---|---|---|
| v1.0 | May 2026 | Telegram Web App for 2 players. A Python (aiogram) launcher bot, with real-time sync through Supabase Realtime (PostgreSQL + RLS). |
| v1.1 | June 2026 | Economy rebalance, the "must pay" phase, parking variants, statistics, auto theme, error boundary. |
| v1.2 | Dec 2026 | Hot-seat for 2–4 players on one device. Supabase was replaced with `localStorage`, so the game now hosts for free as a static site. |

The move from v1.1 to v1.2 was a deliberate trade-off. Online sync needed a database project and a running bot, while the game is really played around one phone. Dropping the backend made it free to host and instant to start.

## Run locally

```bash
npm install
npm run dev      # dev server; open the Network URL on a phone in the same Wi-Fi
npm run build    # production build into dist/
npm run preview
```

You don't need environment variables. `VITE_GO_BONUS` optionally changes the GO bonus (default 200).

## Project structure

```
src/
  game/         rules engine: no React, serializable to JSON
  storage/      save / restore / clear the game in localStorage
  hooks/        useGame (engine ↔ React), useSettings, useTelegram
  i18n/         uk, en, rm
  components/   screens, board, modals, statistics
  styles/       theme, layout, board, modal CSS
```

Detailed developer notes (board editing, decks, themes) are in Ukrainian in [docs/README.uk.md](docs/README.uk.md).

## Author

Denys Sydoruk, Computer Science student at the University of Opole. GitHub: [MrLiberator](https://github.com/MrLiberator)
