# WebMonopoly

Монополія для **2–4 гравців на одному пристрої** (hot-seat): ходите по черзі,
передаючи телефон чи ноутбук. Без реєстрації, без сервера, без змінних
середовища. Гра автоматично зберігається в `localStorage` браузера, тож після
перезавантаження сторінки чи закритої вкладки вона продовжується з того ж
місця.

Спершу це був Telegram Web App для двох гравців з онлайн-синхронізацією через
Supabase (v1.0–v1.1). У v1.2 гра працює повністю в браузері і хоститься
безкоштовно як статичний сайт на Vercel. Telegram підтримується й далі, але
вже необов'язково.

**Стек:** React 18 + Vite 5, чистий JavaScript. Ігрова логіка (`src/game/`)
не залежить від React і повністю серіалізується в JSON.

## Як грати

1. Обери дошку («Класика» або «🥤 Наша», яка відкривається кодом).
2. Впиши імена 2–4 гравців → **Далі** → стартовий капітал і варіант
   «Безкоштовного паркування» → **Почати гру**.
3. Ходи по черзі. Коли рішення має ухвалити інший гравець (пропозиція
   обміну, ставка на аукціоні), над дошкою з'являється підказка
   «Передай пристрій: …».
4. **↺** у правому верхньому куті починає нову гру (після підтвердження
   поточну буде видалено). **⚙️** відкриває тему, розмір шрифту й мову.

## Запуск локально

```powershell
npm install
npm run dev
```

Vite покаже Local- і Network-адресу. Network-адресу можна відкрити на
телефоні в тій самій Wi-Fi-мережі. `.env`-файли не потрібні.

Продакшн-збірка й локальний перегляд:

```powershell
npm run build
npm run preview
```

Необов'язкова змінна: `VITE_GO_BONUS` (бонус за проходження СТАРТу, за
замовчуванням 200).

## Деплой на Vercel (безкоштовно)

Проєкт — статичний сайт Vite: Vercel запускає `npm run build` і віддає `dist/`.
Налаштування лежать у `vercel.json`.

**Через GitHub (рекомендовано):** запуш репозиторій на GitHub → на
vercel.com натисни **Add New → Project** → імпортуй репозиторій. Framework
Vercel визначить сам (Vite), змінні середовища не потрібні. Кожен push у
`main` автоматично деплоїться.

**Через CLI:**

```powershell
npx vercel login
npx vercel deploy --prod
```

Папка вже прив'язана до Vercel-проєкту `webmonopoly` (`.vercel/`, не йде в git).

## Telegram (необов'язково)

`index.html` вантажить Telegram Web App SDK **тільки тоді**, коли сторінку
відкрив Telegram (у URL є параметри `tgWebApp…`). У звичайному браузері
зовнішніх скриптів немає. Усередині Telegram гра бере ім'я користувача як ім'я
першого гравця та використовує вібровідгук.

Щоб відкривати гру з бота, додай кнопку Web App з URL сайту на Vercel:

```python
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo

WEB_APP_URL = "https://your-project.vercel.app"

kb = InlineKeyboardMarkup(inline_keyboard=[[
    InlineKeyboardButton(text="🎩 Грати в Монополію", web_app=WebAppInfo(url=WEB_APP_URL))
]])
```

## Структура проєкту

```
src/
  game/             чиста ігрова логіка, без React, серіалізується в JSON
    Board.js        40 клітинок + класична й «наша» дошки
    Player.js       стан гравця, кольори, фішки за іменем
    Property.js     власність, будинки, оренда
    Dice.js, Jail.js, Chance.js, Bank.js
    GameEngine.js   менеджер ходів для 2–4 гравців
  storage/
    savedGame.js    збереження / відновлення / очищення гри в localStorage
  hooks/
    useGame.js      місток GameEngine ↔ React; визначає, хто зараз має діяти
    useSettings.js  тема, шрифт, мова, історія ігор (localStorage)
    useTelegram.js  обгортка над Telegram SDK, no-op у браузері
  i18n/             uk (основна), en, rm; відсутні ключі → en → uk
  components/       екрани, дошка, HUD, модальні вікна, статистика
  styles/           theme / layout / board / modal CSS
```

### Що зберігається в localStorage

| ключ                          | що там                                     |
| ----------------------------- | ------------------------------------------ |
| `webmonopoly:savedGame:v1`    | поточна гра (`GameEngine.toJSON()`)        |
| `webmonopoly:gameHistory`     | останні 10 завершених ігор                 |
| `webmonopoly:unlocked`        | чи відкрита тема «Наша»                    |
| `appLanguage`, налаштування   | мова, тема, шрифт, скін зеленої групи      |

## Як додати механіку

1. Клас (або розширення наявного) з однією відповідальністю в `src/game/`.
2. Метод у `GameEngine`, який повертає події для логу.
3. Нові рядки в `src/i18n/uk.js` (і `en.js`).
4. Кнопка в `components/ActionBar.jsx` залежно від `engine.phase`.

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

## Можливості

### Core game
- Hot-seat for 2–4 players on one device, autosave to localStorage, resume after reload
- "Pass the device to …" hint whenever another player has to decide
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
- Two-sided modal: pick the partner (3–4 players), then cash + properties on each side
- Recipient sees offer modal with Accept / Reject
- Mortgaged & built-up properties are excluded from trades

### Auction
- Skipping a buyable property triggers an auction (engine sets `pendingAuction`)
- Every player still in the game bids in turn via the AuctionModal; pass = 0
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

### Robustness
- ErrorBoundary at the app root with friendly Ukrainian fallback + reload button
- Corrupt or missing save → falls back to the setup screen
- Build: ~270 KB JS / ~86 KB gzip / 18 KB CSS, no runtime dependencies besides React

## Versions

- **v1.0** (May 2026) — "Наша Монополія" base release. Bot launcher + 2-player web app + Supabase sync + 16-card custom deck.
- **v1.1** (June 2026) — Halved economy, MUST_PAY phase, jail-free card, parking variants, statistics + capital chart + heatmap + PNG export, expanded easter-egg avatars, monopoly highlight, rent toast, auto theme, app-level settings gear, ErrorBoundary, production hardening.
- **v1.2** (December 2026) — Hot-seat for 2–4 players on one device, localStorage autosave, Supabase removed, Telegram SDK optional, static deploy on Vercel.
