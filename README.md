# WebMonopoly

2-player Monopoly Telegram Web App for Denys & Tanya.
React + Vite frontend, Supabase Realtime for state sync, Telegram Web App SDK.

The existing Python Telegram bot (`../For_Tanya/monopoly-bot/`) stays as-is — it
serves only as the launcher that opens this Web App. All game logic lives here.

## Quick start

```powershell
npm install
copy .env.example .env.local
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local
npm run dev
```

The dev server prints a Local + Network URL. Open the Network URL on your
phone (or use the desktop URL for layout work).

## Supabase setup

1. Create a free project at https://supabase.com.
2. **Settings → API** — copy the *Project URL* and the *anon / public key*
   into `.env.local`.
3. Open the **SQL editor** and paste:

   ```sql
   create table rooms (
     code        text primary key,
     state       jsonb not null,
     updated_at  timestamptz not null default now()
   );

   alter table rooms enable row level security;

   create policy "rooms readable"  on rooms for select using (true);
   create policy "rooms writable"  on rooms for insert with check (true);
   create policy "rooms updatable" on rooms for update using (true) with check (true);

   alter publication supabase_realtime add table rooms;
   ```

   The room code itself is the only secret. Anyone with the code can read
   and write that room's state; that's intentional for a 2-player private
   game.

## Project layout

```
src/
  game/             pure game logic, no React, fully serialisable
    Board.js        40-cell board data + helpers
    Player.js       per-player state
    Property.js     ownership, houses, rent calculation
    Dice.js         two-d6 + doubles tracking
    Jail.js         jail rules (toggleable via `enabled: false`)
    Chance.js       shuffled card deck
    Bank.js         every money transfer goes through here
    GameEngine.js   turn manager — orchestrates everything

  sync/
    supabase.js     client singleton (null if not configured)
    room.js         createRoom / fetchRoom / pushState / subscribeToRoom

  hooks/
    useTelegram.js  thin wrapper around window.Telegram.WebApp
    useGame.js      bridges GameEngine ↔ React ↔ Supabase

  i18n/
    uk.js           every UI string in Ukrainian (single source of truth)
    index.js        active language + t('key', vars) helper

  components/       React UI (every string comes from i18n)

  styles/
    theme.css       colour vars (Telegram-aware) + base element styles
    layout.css      app shell, HUD, action bar, overlays
    board.css       11×11 perimeter grid + cells + centre panel
    modal.css       PropertyModal
```

## Adding a feature

Every game mechanic is its own module under `src/game/`. The pattern:

1. Add a class (or extend an existing one) with a single responsibility.
2. Wire it into `GameEngine` — usually a new method that returns events.
3. Add any new i18n keys to `src/i18n/uk.js`.
4. Surface the action in `components/ActionBar.jsx` based on `engine.phase`.

To **toggle** a mechanic off without ripping it out, gate the engine's call
behind a flag (Jail already has `enabled: false`, follow the same pattern).

## Adding a language

1. Copy `src/i18n/uk.js` → `src/i18n/en.js` and translate.
2. In `src/i18n/index.js`, add `en` to `LANGUAGES` and change `ACTIVE`.
   No component changes required — all UI strings already go through `t()`.

## Deploying to Vercel

```bash
npm run build           # outputs dist/
# Deploy with the Vercel CLI:
npx vercel deploy --prod
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the Vercel project's
environment variables before deploying. Vite bakes them into the bundle at
build time, so you must re-deploy after changing them.

## Wiring the Telegram bot launcher

Once the app has a public HTTPS URL (Vercel gives you one automatically),
add a Web App button to the existing bot:

```python
# in For_Tanya/monopoly-bot/bot/handlers.py
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo

WEB_APP_URL = "https://your-vercel-url.vercel.app"

@router.message(Command("play"))
async def cmd_play(message: Message):
    kb = InlineKeyboardMarkup(inline_keyboard=[[
        InlineKeyboardButton(text="🎩 Грати в Монополію", web_app=WebAppInfo(url=WEB_APP_URL))
    ]])
    await message.answer("Натисни, щоб відкрити гру:", reply_markup=kb)
```

Don't touch `main.py` or the rest of the bot — it stays as-is.

## Як змінити поля вручну

Уся дошка живе в **`src/game/Board.js`** — це просто масив об'єктів. Експортовано
два набори:

- **`CLASSIC_BOARD`** — стандартна Атлантик-Сіті дошка. Не чіпай, якщо хочеш
  залишити «класику» доступною.
- **`CUSTOM_BOARD`** — тема «🥤 Наша Монополія». Безпечно міняти.

Кожна клітинка має фіксований `i` (0…39) і `type`, які напряму прив'язані до
ігрової механіки. Решта полів — вільні:

```js
{ i: 6,  name: 'Nissan (GTR)', type: 'property',
  color: 'light_blue', price: 100, rent: 6, houseCost: 50,
  fanComment: 'Toyota GR GT' }
```

| поле          | можна змінювати?           | примітка                                            |
| ------------- | -------------------------- | --------------------------------------------------- |
| `i`           | ❌ ні                      | індекс клітинки, прив'язує її до позиції на дошці   |
| `type`        | ⚠️ обережно                | визначає поведінку — лиши той самий                 |
| `name`        | ✅ так                     | назва, яку бачить гравець у картці                  |
| `icon`        | ✅ так                     | будь-який емодзі                                    |
| `color`       | ⚠️ зберігай склад групи    | змінюй разом усі поля однієї кольорової групи       |
| `price`       | ✅ так                     | в доларах                                           |
| `rent`        | ✅ так                     | базова оренда; з будинками рахується автоматично    |
| `houseCost`   | ✅ так                     | ціна одного будинку                                 |
| `tax`         | ✅ так                     | для клітинок з `type: 'tax'`                        |
| `fanComment`  | ✅ так (необов'язкове)     | внизу картки курсивом                               |

### Зелена група — три скіни

Поля `i: 31, 32, 34` (зелена група) мають інтерактивний перемикач у
налаштуваннях ⚙️. Імена для нього лежать у тому ж файлі в `GREEN_SKINS`:

```js
export const GREEN_SKINS = {
  cities:  { 31: 'Ополє',   32: 'Львів',  34: 'Катовіце' },
  phones:  { 31: 'Samsung', 32: 'Xiaomi', 34: 'Motorola' },
  laptops: { 31: 'Lenovo',  32: 'ASUS',   34: 'Razer'    },
};
```

Можеш додати ще скінів — назви, які закоментовано як ідеї всередині
`Board.js`:

- **Телефони**: Motorola Edge 60 Fusion, Samsung A52, Xiaomi Redmi Note 10 Pro
- **Ноутбуки**: Lenovo Legion 5, ASUS TUF A16, Razer
- **Ігри**: Limbo, Inside, Portal, Hollow Knight, Cult of the Lamb, Frostpunk, Silksong

Після додання нового ключа (наприклад `games`) додай локалізаційну назву в
`src/i18n/uk.js` під `board.custom.greenSkin.games`. Селектор підхопиться
автоматично.

### Картки «Шанс»

Карти живуть у **`src/game/Chance.js`** як два масиви: `CLASSIC_DECK` і
`CUSTOM_DECK`. Тексти карток — у `src/i18n/uk.js` під `chance.card01-16` та
`chance.custom.card01-16`. Підтримуються плейсхолдери `{currentPlayer}`,
`{otherPlayer}` і `{amount}`.

### Розблокування теми

«🥤 Наша Монополія» захищена кодом **22837**. Перший раз вводиться на
стартовому екрані — далі тема доступна постійно (зберігається в localStorage
браузера).

## Features (v1.1)

### Core game
- 2-player real-time sync via Supabase Realtime + 6-char room codes
- Dice + doubles (3 in a row → jail), token hops cell-by-cell at 150 ms each
- Property purchase, rent, GO bonus, jail mechanics
- Houses + hotels with even-build / even-sell rule
- House/hotel bank caps (32 / 12 in circulation)
- Bankruptcy detection with cinematic credits before WinnerScreen

### Mortgage (Task 1, reworked)
- Mortgage = 50% of price in cash
- Redemption = 75% (raised from earlier 55%)
- 5-turn countdown — decrements at the start of every owner's turn
- Counter visible on the board cell + in the property modal as "ЗАСТАВА 4/3/…"
- On expiry: property returns to the bank automatically

### "Can't pay" instead of insta-bankruptcy (v1.1 Task 1)
- When a forced charge can't be covered, game enters `PHASE.MUST_PAY`
- Modal lets the player: mortgage/sell, propose a trade, or concede
- Standard rules on concede: unmortgaged properties → creditor; mortgaged → bank; cash → creditor

### Trade
- "Торгівля 🤝" button on your own panel during your turn
- Two-sided modal: pick cash + properties on each side
- Recipient sees offer modal with Accept / Reject
- Mortgaged & built-up properties are excluded from trades

### Auction
- Skipping a buyable property triggers an auction (engine sets `pendingAuction`)
- Both players bid via the AuctionModal; pass = 0
- Minimum bid: $10. Highest valid bid wins.

### Get-out-of-jail-free card
- One card seeded in each Chance deck (classic + custom)
- Shown as 🎫 next to the player's name when held
- In jail → ActionBar offers "🎫 Використати картку" instead of $50

### Free-parking variants (Task 9 — pick in RoomSettings)
- 🌸 **Японський Сад** — default, no effect
- 🎰 **Джекпот** — taxes + fines accumulate, whoever lands collects all
- 🎲 **Рулетка** — bet on 1–3 of 6 numbers (×2 / ×1.5 / ×1); roll one die
- 🌀 **Телепорт** — pay $100 to jump to the first cell of another side

### Statistics + replay value (Task 10)
- WinnerScreen shows: dice rolled / doubles / avg, biggest rent, builds, capital chart, cell heatmap
- Capital chart = inline SVG line per player over turns
- Heatmap = mini 11×11 board with orange-intensity by visit count
- Export PNG via canvas + SVG `foreignObject` (no html2canvas dep)
- Last 10 games saved to localStorage (`webmonopoly:gameHistory`)

### Custom theme
- 🥤 «Наша Монополія» — locked behind code **22837**
- Unlock persists in `localStorage:webmonopoly:unlocked`
- Custom deck with `{currentPlayer}`/`{otherPlayer}` placeholders
- Fan-comments on property cards (italic, bottom)
- Green-group skin selector — Міста / Телефони / Ноутбуки (live switch in ⚙️)

### Easter-egg avatars
- Piece is derived from the player's name (case-insensitive substring):
  - Денис / den → 🥤   Таня / tannya → 👑
  - кіт / cat / мяу → 🐱  (hidden, never advertised in UI)
  - dragon / маг / wizard / ninja / pirate / robot / ghost / king / princess / dog — full table in `src/game/Player.js`
- Multi-language matching (Ukrainian / English / Romansh / Latin)

### Settings (gear ⚙️ top-right, every screen)
- Theme: Auto (follows `prefers-color-scheme` live) / Telegram / Light / Dark
- Font size: Small / Normal / Large — propagates via `rem` everywhere
- Language: 🇺🇦 Українська / 🇬🇧 English (Study mode with vocabulary tooltips) / Rumantsch
- Green-skin selector (only when in custom mode)

### Production hardening
- ErrorBoundary at the app root with friendly Ukrainian fallback + reload button
- Supabase write retries with exponential backoff (3 attempts: 0/500/1500 ms)
- Realtime subscription guards malformed payloads
- Stale rooms (> 24 h) auto-cleaned on app load
- Build: ~478 KB JS / 140 KB gzip / 17 KB CSS

## Бекапи

Free-tier Supabase ставить проєкт на паузу після ~7 днів неактивності і
видаляє його через ~90 днів повної неактивності. Щоб дані не пропали:

```bash
npm run backup
```

Скрипт читає `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` з `.env.local`,
тягне всю таблицю `rooms` і пише `backups/rooms-YYYY-MM-DD_HH-mm-ss.json`.
Якщо проєкт спить — спочатку «Resume project» у Supabase Dashboard
(потім ~1-2 хв до підняття), тоді знов запусти бекап.

`backups/` додано в `.gitignore` — файли локальні, не йдуть у git.

## Production deploy

```bash
npm run build         # zero errors expected
npx vercel deploy --prod
```

Env vars required on Vercel (and in local `.env.local`):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_GO_BONUS` (optional, defaults to 200)

Vite bakes env values at build time, so re-deploy after changing them.

## Repo layout (v1.1)

```
src/
  game/
    Board.js, Player.js, Property.js, Chance.js, Dice.js, Jail.js, Bank.js, GameEngine.js
  hooks/
    useGame.js, useSettings.js, useTelegram.js
  i18n/
    index.js, uk.js, en.js, rm.js, vocabulary.js
  sync/
    supabase.js, room.js
  components/
    App-screens: StartScreen, RoomSettings, WaitingScreen, GameScreen, WinnerScreen
    Board: Board, Cell
    HUD: PlayerPanel, EventLog, DiceDisplay, ActionBar
    Modals: PropertyModal, TradeModal, TradeOfferModal, AuctionModal, MustPayModal,
            RouletteModal, TeleportModal, SettingsPanel
    Stats: CapitalChart, HeatmapBoard
    Misc: RentToast, TextWithVocab, ErrorBoundary
  styles/
    theme.css, layout.css, board.css, modal.css
```

## Versions

- **v1.0** (May 2026) — "Наша Монополія" base release. Bot launcher + 2-player web app + Supabase sync + 16-card custom deck.
- **v1.1** (June 2026) — Halved economy, MUST_PAY phase, jail-free card, parking variants, statistics + capital chart + heatmap + PNG export, expanded easter-egg avatars, monopoly highlight, rent toast, auto theme, app-level settings gear, ErrorBoundary, production hardening.
