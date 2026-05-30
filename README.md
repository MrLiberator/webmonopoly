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

## MVP scope

Implemented:
- Room create/join via 6-char codes (Supabase Realtime sync)
- Dice + doubles (3 doubles → jail)
- Movement, passing GO bonus
- Property purchase, rent collection
- Houses and hotels with full rent ladder
- Chance card deck (shuffle + cycle)
- Jail (pay $50 or roll doubles to escape)
- Bankruptcy detection + winner screen

Added in v0.2 (custom theme release):
- Switchable board theme («🎩 Класична» ↔ «🥤 Наша») locked behind unlock code
- 16-card custom chance deck with `{currentPlayer}`/`{otherPlayer}` placeholders
- Fan-comments on property cards (italics at the bottom)
- Green-group skin selector (Міста / Телефони / Ноутбуки)
- Mortgage system (50% in / 55% out, forfeits after 10 rounds)
- Even-build / even-sell rule enforcement
- Dice rolling animation
- Settings panel (theme, font size, language, green skin)
- Room settings (starting corner, starting money)

Not yet:
- Auctions
- Trading between players
- Statistics / profiles
- Multiple languages (architecture is ready, only `uk.js` populated)
