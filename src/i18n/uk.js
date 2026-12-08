/**
 * Ukrainian strings for the WebMonopoly UI.
 * Rule: every visible string in the React components must come from here.
 * Use t('key') in components — never a raw literal.
 *
 * Add a sibling file (en.js, rm.js…) and change i18n/index.js when adding a language.
 */

export const uk = {
  app: {
    title: 'Монополія',
  },

  // ── Custom "🥤 Наша Монополія" UI labels ─────────────────────────────────
  board: {
    custom: {
      toggleHeading:    'Стиль дошки',
      toggleClassic:    '🎩 Класична',
      toggleCustom:     '🥤 Наша',
      lockedHint:       'Введи код, щоб розблокувати',
      codePlaceholder:  'Код розблокування',
      unlockBtn:        'Розблокувати',
      unlockSuccess:    'Розблоковано! 🥤',
      unlockError:      'Невірний код',
      greenSkinLabel:   'Зелена група',
      greenSkin: {
        cities:  'Міста',
        phones:  'Телефони',
        laptops: 'Ноутбуки',
      },
    },
  },

  // ── Start screen ──────────────────────────────────────────────────────────
  start: {
    heading: 'Монополія',
    subheading: 'Гра для 2–4 гравців на одному пристрої',
    playersLabel: 'Гравці',
    playerDefault: 'Гравець {n}',
    addPlayer: '+ Додати гравця',
    removePlayer: 'Прибрати гравця',
    hotseatHint: 'Ходіть по черзі, передаючи телефон. Гра зберігається автоматично.',
    continueBtn: 'Далі',
    createBtn: 'Створити гру',
    codePlaceholder: 'Код гри',
    joinBtn: 'Приєднатись',
    yourNamePlaceholder: 'Твоє імʼя',
    connecting: 'Зʼєднання…',
    errorJoin: 'Не вдалося приєднатися. Перевір код.',
    errorCreate: 'Не вдалося створити гру.',
    settingsHint: 'Можна змінити в налаштуваннях ⚙️ у правому верхньому кутку.',
  },

  // ── Room settings (shown after «Створити гру», before waiting) ────────────
  roomSettings: {
    heading: 'Налаштування гри',
    startCornerLabel: 'Початкова клітинка',
    corner0: 'СТАРТ',
    corner10: "В'язниця / відвідування",
    corner20: 'Безкоштовне паркування',
    corner30: "Іди до в'язниці",
    startMoneyLabel: 'Початковий капітал',
    goBonus: 'Бонус за СТАРТ',
    continueBtn: 'Далі',
    startBtn: 'Почати гру',
    backBtn: 'Назад',
  },

  // ── Hot-seat game chrome ──────────────────────────────────────────────────
  game: {
    newGameBtn: 'Нова гра',
    newGameConfirm: 'Почати нову гру? Поточну гру буде видалено.',
    passDevice: 'Передай пристрій: {player}',
  },

  // ── Waiting room ──────────────────────────────────────────────────────────
  waiting: {
    heading: 'Чекаємо на суперника',
    shareCodeHint: 'Поділись цим кодом із другим гравцем:',
    copyBtn: 'Скопіювати',
    copied: 'Скопійовано',
  },

  // ── HUD (top strip during game) ───────────────────────────────────────────
  hud: {
    turnYou: 'Твій хід',
    turnOpponent: 'Хід суперника',
    balance: 'Баланс',
    properties: 'Власність',
    inJail: "У в'язниці",
  },

  // ── Action bar buttons ────────────────────────────────────────────────────
  actions: {
    roll: 'Кинути кубики',
    rolling: 'Кидаємо…',
    buy: 'Купити',
    skipBuy: 'Пропустити',
    endTurn: 'Завершити хід',
    rollAgain: 'Кинути ще раз',
    payJail: 'Сплатити $50',
    rollForDoubles: 'Кинути на дубль',
    waiting: 'Очікуй свого ходу',
  },

  // ── Dice display ──────────────────────────────────────────────────────────
  dice: {
    label: 'Кубики',
    rolling: 'Кидаємо кубики…',
    doubles: 'Дубль! Ще один хід',
    threeDoubles: "Три дублі поспіль — у в'язницю",
  },

  // ── Game-event log ────────────────────────────────────────────────────────
  log: {
    heading: 'Події',
    empty: 'Поки нічого не сталося.',
    rolled: '{player} кинув {d1}+{d2} = {total}',
    passedGo: '{player} пройшов СТАРТ: +${amount}',
    landedGo: '{player} став на СТАРТ: +${amount}',
    landedTax: '{player} сплатив податок: -${amount}',
    landedOwned: '{player} зайшов на {cell} — власна.',
    landedFree: '{player} зайшов на {cell} — без подій.',
    landedBuyable: 'Вільна клітинка {cell}. Ціна: ${price}',
    landedMortgaged: "{player} зайшов на {cell} — в іпотеці, оренду не стягнуто.",
    cantAfford: 'Бракує грошей на {cell} (${price}).',
    paidRent: '{player} сплатив оренду {owner}: -${amount}',
    bought: '{player} купив {cell} за ${price}',
    skipped: '{player} не купив {cell}',
    chance: '{player} відкрив картку: «{text}»',
    builtHouse: '{player} побудував будинок на {cell}',
    builtHotel: '{player} побудував готель на {cell}',
    soldHouse: '{player} продав будинок на {cell}: +${refund}',
    soldHotel: '{player} продав готель на {cell}: +${refund}',
    mortgaged: '{player} заклав {cell}: +${amount}',
    unmortgaged: '{player} викупив {cell} з застави: -${amount}',
    mortgageExpired: 'Застава {cell} прострочена — повернено банку.',
    mortgageForfeit: '{player} не викупив {cell} вчасно — банк забирає.',
    debtBankrupt: '{player} здається — банкрут.',
    debtPaid:     '{player} зміг розрахуватись.',
    jailCardEarned: '{player} отримав картку звільнення з в\'язниці 🎫.',
    jailCardUsed:   '{player} використав картку звільнення.',
    parkingPotPaid: '{player} зайшов на 🅿️ — забирає джекпот ${amount}.',
    parkingPotEmpty: '{player} зайшов на 🅿️ — у банку джекпоту порожньо.',
    rouletteWon:  '{player} поставив ${bet} на {nums} → випало {roll} → +${payout}.',
    rouletteLost: '{player} поставив ${bet} на {nums} → випало {roll} → програв.',
    teleportTo:   '{player} телепортувався на {cell} (заплатив ${fee}).',
    tradeProposed: '{player} пропонує торгівлю.',
    tradeAccepted: '{player} прийняв торгівлю.',
    tradeRejected: '{player} відхилив торгівлю.',
    auctionStarted: 'Аукціон на {cell}!',
    auctionWon: '{player} виграв аукціон на {cell} за ${amount}.',
    auctionPassed: 'Ніхто не запропонував — {cell} залишається вільною.',
    bankHouseEmpty: 'Немає будинків у банку.',
    bankHotelEmpty: 'Немає готелів у банку.',
    rentToOwner:    '{cell} → {owner}: ${amount}',
    rentFromOther:  '{cell} ← {payer}: +${amount}',
    // Jail
    thrownInJail: "{player} потрапляє за грати!",
    justVisitingJail: "{player} просто проходить повз в'язницю.",
    leftJail: "{player} вийшов із в'язниці",
    skipTurn: '{player} пропускає хід.',
    // Misc
    bankrupt: '{player} — банкрут',
    winner: '🏆 {player} переміг!',
  },

  // ── Special-square descriptions (non-buyable cells) ───────────────────────
  cell: {
    desc: {
      pos0:  'Проходиш через Старт — отримуєш $200. Починай новий круг!',
      pos4:  'Стільки кави — треба платити. Штраф $200.',
      pos10: "Ти просто турист. Замок виглядає моторошно, але тебе не затримали.",
      pos20: 'Місце для відпочинку. Нічого не відбувається — просто насолоджуйся моментом.',
      pos30: "Звідси не виходять просто так. Гравець що потрапляє сюди — іде за грати.",
      pos38: 'Краса поза законом. Штраф $100.',
    },
  },

  // ── Vocabulary tooltip ────────────────────────────────────────────────────
  vocab: {
    romanshLabel: 'романш.',
  },

  // ── Property detail modal ─────────────────────────────────────────────────
  property: {
    price: 'Ціна',
    rent: 'Оренда',
    rentBase: 'без будинків',
    rentMonopoly: 'з монополією',
    house: '{n}× будинок',
    hotel: 'Готель',
    houseCost: 'Будинок коштує',
    payback: 'Окупність',
    paybackTurns: '{n} оренд',
    paybackNa: '—',
    owner: 'Власник',
    ownerNone: 'нікого',
    closeBtn: 'Закрити',
    buyBtn: 'Купити за ${price}',
    buildHouseBtn: 'Будинок (−${cost})',
    buildHotelBtn: 'Готель (−${cost})',
    sellHouseBtn: 'Продати будинок (+${amount})',
    sellHotelBtn: 'Продати готель (+${amount})',
    mortgageBtn: 'Закласти (+${amount})',
    unmortgageBtn: 'Викупити (−${cost})',
    mortgagedLabel: 'ЗАСТАВА',
    mortgagedCountdown: 'ЗАСТАВА {n}',
    cantBuildNoHouses: 'Немає будинків у банку',
    cantBuildNoHotels: 'Немає готелів у банку',
    cantBuildEven: 'Спочатку добудуй інші ділянки групи',
    cantSellEven: 'Спочатку продай з інших ділянок групи',
    railroadRent: 'Залізниці у власника: {owned} → оренда ${rent}',
    utilityRent: 'Комунальні: {owned} → ×{multiplier} до кубиків',
  },

  // ── 16 Chance-card full texts ─────────────────────────────────────────────
  chance: {
    // Old generic keys kept for backward compat
    moveTo: 'Перейди на {cell}',
    collect: 'Отримай ${amount}',
    pay: 'Сплати ${amount}',
    goToJail: "Іди до в'язниці",
    advanceToGo: 'Перейди на СТАРТ',
    goBack: 'Назад на {n} клітинок',

    // ── Custom "🥤 Наша Монополія" deck ─────────────────────────────────
    custom: {
      card01: "{otherPlayer} дивиться ГП вшосте. {currentPlayer} платить $50 за компанію.",
      card02: "Прийшла податкова! $75 за будинок, $120 за готель.",
      card03: "{currentPlayer} знайшов Monster Ultra у кущах — отримай $100.",
      card04: "Котик {currentPlayer} щось розбив. Ремонт: $40 за будинок, $115 за готель.",
      card05: "Банк нарахував стипендію — {currentPlayer} отримує $50.",
      card06: "{currentPlayer} перевищив швидкість на Porsche (911). Штраф $100.",
      card07: "{otherPlayer} оцінив проект {currentPlayer} на відмінно! $150 від банку.",
      card08: "{currentPlayer} переміг у суші-чемпіонаті! Отримай $250 від {otherPlayer}.",
      card09: "Позачерговий іспит з алгоритмів для {currentPlayer}. Заплати $100.",
      card10: "{currentPlayer} повертається на СТАРТ і отримує $200.",
      card11: "Клан Учіха телепортував {currentPlayer} до Люблінського Замку. Без СТАРТУ.",
      card12: "Університет вимагає оплату за семестр від {currentPlayer} — $150.",
      card13: "Monster спонсорує {currentPlayer} як геймера — отримай $100.",
      card14: "{currentPlayer} продав колекцію манги вчасно — отримай $200.",
      card15: "Сьогодні день народження {otherPlayer}! {currentPlayer} дарує $100.",
      card16: "GTR {currentPlayer} не завівся. Пропусти наступний хід.",
    },

    // Full card sentences (used as log event text)
    card01: "В іншого гравця сьогодні день народження — подаруй йому $50.",
    card02: "Прийшла податкова! Штраф: $75 за кожен будинок і $120 за кожен готель.",
    card03: "Знайшов гроші на вулиці. Отримуй $100!",
    card04: "Ремонт доріг: $40 за кожен будинок, $115 за кожен готель.",
    card05: "Дивіденди від акцій. Отримуй $50!",
    card06: "Штраф за порушення ПДД: −$100.",
    card07: "Ти виграв конкурс краси! +$150.",
    card08: "Ти переміг у картковій грі — суперник платить $250.",
    card09: "Медичні витрати: −$100.",
    card10: "Переходь на СТАРТ і отримай $200.",
    card11: "Іди прямо до в'язниці. Не проходь СТАРТ.",
    card12: "Університетський фонд: сплати $150.",
    card13: "Страхова виплата: отримуй $100!",
    card14: "Продаж акцій: +$200.",
    card15: "Сусіди скинулися — отримай $100 від суперника.",
    card16: "Відрядження! Пропусти наступний хід.",
  },

  // ── Win / game-over screen ────────────────────────────────────────────────
  winner: {
    heading: 'Гра завершена',
    youWon: 'Ти переміг! 🏆',
    youLost: 'Цього разу не пощастило.',
    hotseatWon: '{player} перемагає! 🏆',
    newGameBtn: 'Нова гра',
    netWorth: 'Чистий капітал',
    rounds: 'Зіграно раундів',
    bankrupt: '{player} збанкрутував.',
    statsHeading: 'Підсумки',
  },

  // ── Settings panel (gear icon overlay) ───────────────────────────────────
  settings: {
    heading: 'Налаштування',
    closeBtn: 'Закрити',
    theme: {
      label: 'Тема',
      auto: 'Авто',
      telegram: 'Telegram',
      light: 'Світла',
      dark: 'Темна',
    },
    fontSize: {
      label: 'Розмір тексту',
      small: 'Маленький',
      normal: 'Звичайний',
      large: 'Великий',
    },
    language: {
      label: 'Мова',
      uk:    'Українська',
      en:    'English',
      rm:    'Rumantsch',
      study: 'STUDY',
    },
  },

  // ── «Не можу заплатити» модалка (Task 1) ─────────────────────────────────
  mustPay: {
    heading: 'Бракує грошей',
    owesTo:  'Заборгував {creditor}',
    owesBank: 'Заборгував банку',
    debtLabel: 'Сума:',
    cashLabel: 'Готівка:',
    netLabel:  'Капітал:',
    hint:    'Закладай або продай маєтки, запропонуй обмін, або здайся.',
    sellMortgageBtn: 'Закласти / продати',
    tradeBtn:    'Обмін',
    concedeBtn:  'Здатися 💀',
    closeBtn:    'Закрити',
    concedeConfirm: 'Точно здатися? Гру не повернути.',
  },

  // ── Картка звільнення з в'язниці (Task 5) ────────────────────────────────
  jailCard: {
    indicator: '🎫',           // на PlayerPanel
    useBtn: '🎫 Використати картку',
    chance: {
      classic: 'Звільнення з в\'язниці. Збережи для майбутнього.',
      custom:  'Дядько-юрист передає привіт. Картка звільнення — на чорний день.',
    },
  },

  // ── Парковка (Task 9) ────────────────────────────────────────────────────
  parking: {
    headingPicker: 'Безкоштовне паркування',
    mode: {
      garden:   '🌸 Японський Сад',
      jackpot:  '🎰 Джекпот',
      roulette: '🎲 Рулетка',
      teleport: '🌀 Телепорт',
    },
    modeDesc: {
      garden:   'Без подій — лише пауза.',
      jackpot:  'Податки і штрафи накопичуються тут. Хто став — забирає все.',
      roulette: 'Поставив ставку → кубик → +100% за 1 число, +50% за 2.',
      teleport: 'За $100 переходиш на іншу сторону дошки.',
    },
    jackpotLabel: '🎰 Джекпот: ${amount}',
  },

  // ── Рулетка модалка ──────────────────────────────────────────────────────
  roulette: {
    heading: 'Рулетка',
    intro: 'Постав на числа (1–6). Якщо кубик випаде серед обраних — виграш.',
    betLabel: 'Ставка ($)',
    pickLabel: 'Числа',
    payoutsHint: '1 число → ×2 · 2 → ×1.5 · 3 → ×1 · 4+ заборонено',
    spinBtn: '🎲 Крутити',
    passBtn: 'Пропустити',
    tooManyPicks: 'Не більше 3 чисел',
    needBet: 'Введи ставку',
    needPick: 'Вибери число',
  },

  // ── Телепорт модалка ────────────────────────────────────────────────────
  teleport: {
    heading: 'Телепорт',
    intro: 'Заплати ${fee} і обери куди перейти. На СТАРТ не можна.',
    bottomSide: '⬇ Низ дошки',
    leftSide:   '⬅ Ліво дошки',
    topSide:    '⬆ Верх дошки',
    rightSide:  '➡ Право дошки',
    passBtn: 'Пропустити',
  },

  // ── Аватарка ручного вибору ──────────────────────────────────────────────
  avatar: {
    label: 'Фішка',
    autoOption: '🎲',  // підписувати «авто»
    autoLabel: 'Авто',
  },

  // ── Кінець гри: статистика + історія ─────────────────────────────────────
  stats: {
    heading: 'Статистика партії',
    dice:    'Кубиків кинуто: {rolls} (дублі: {doubles})',
    avgRoll: 'Середній кидок: {avg}',
    biggestRent:   'Найбільша оренда: ${amount} ({cell})',
    propsBought:   'Куплено маєтків: {n}',
    housesBuilt:   'Будинків побудовано: {n}',
    hotelsBuilt:   'Готелів побудовано: {n}',
    capitalChart:  'Капітал по ходах',
    heatmapTitle:  'Найвідвідуваніші клітинки',
    exportBtn:     '📸 Зберегти підсумок',
  },
  history: {
    heading: 'Останні ігри',
    empty:   'Поки що жодної завершеної партії.',
    entry:   '{winner} переміг {loser} · {turns} ходів · {date}',
  },

  // ── Тема: додаємо «Авто» (Task 6) ────────────────────────────────────────
  themeAuto: 'Авто',

  // ── Trade modal ───────────────────────────────────────────────────────────
  trade: {
    btn: 'Торгівля 🤝',
    heading: 'Торгівля',
    mineLabel: 'Я даю',
    theirsLabel: 'Я хочу',
    cashLabel: 'Готівка',
    propsLabel: 'Власність',
    proposeBtn: 'Запропонувати',
    cancelBtn: 'Скасувати',
    incomingHeading: 'Тобі пропонують торгівлю',
    acceptBtn: 'Прийняти ✅',
    rejectBtn: 'Відхилити ❌',
    selfGives: 'Гравець {player} дає:',
    selfWants: 'Гравець {player} хоче:',
    emptyOffer: 'Нічого',
    noProperties: 'У тебе ще немає вільної власності.',
    pendingHint: 'Очікуємо рішення суперника…',
    mortgagedExcluded: 'Властивості в заставі не торгуються.',
    builtExcluded: 'Властивості з будинками не торгуються.',
  },

  // ── Auction modal ─────────────────────────────────────────────────────────
  auction: {
    heading: 'Аукціон',
    onCell: 'Клітинка: {cell}',
    yourBidLabel: 'Твоя ставка ($)',
    placeBidBtn: 'Поставити',
    passBtn: 'Пас',
    minBid: 'Мінімум: $10',
    waitingForOther: 'Чекаємо ставку суперника…',
    resultWon: '{player} виграв за ${amount}!',
    resultPassed: 'Обидва відмовились — клітинка залишилась вільною.',
    closeBtn: 'Закрити',
  },

  // ── Bankruptcy cinematic (5 lines, drip-fed over 5 s) ─────────────────────
  cinematic: {
    line1: '💸 {loser} офіційно банкрут…',
    line2: '🏠 Всі маєтки повертаються до банку',
    line3: '📊 Зіграно ходів: {totalTurns}',
    line4: '🏆 {winner} виграє з капіталом ${winnerNetWorth}',
    line5: '👑 Слава переможцю!',
  },

  // ── Generic words highlighted in Study mode ───────────────────────────────
  vocabHint: {
    showInStudyOnly: true,  // marker (no display string)
  },

  // ── Error boundary ────────────────────────────────────────────────────────
  fatal: {
    heading: 'Щось пішло не так 😅',
    body: 'Спробуй оновити сторінку.',
    reloadBtn: 'Оновити',
  },

  // ── Generic errors ────────────────────────────────────────────────────────
  errors: {
    notYourTurn: 'Зараз не твій хід',
    cantBuy: 'Не можна купити',
    cantBuild: 'Не можна побудувати',
  },
};
