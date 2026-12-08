/**
 * English ("Study mode") strings.
 * MUST mirror every key in src/i18n/uk.js — missing keys cause runtime fallbacks
 * to the literal key text in the UI.
 *
 * Translation rules:
 *   - Custom board cell names ("Наша Монополія") stay in Ukrainian — they're
 *     proper nouns (e.g. "Львівська Політехніка", "Клан Учіха").
 *   - Classic board cell names are the standard Atlantic-City Monopoly names
 *     (Mediterranean Avenue, Boardwalk, …).
 *   - Chance card narrative texts ARE translated — they're sentences, not names.
 */

export const en = {
  app: {
    title: 'Monopoly',
  },

  // ── Custom "🥤 Our Monopoly" UI labels ───────────────────────────────────
  board: {
    custom: {
      toggleHeading:    'Board style',
      toggleClassic:    '🎩 Classic',
      toggleCustom:     '🥤 Ours',
      lockedHint:       'Enter the code to unlock',
      codePlaceholder:  'Unlock code',
      unlockBtn:        'Unlock',
      unlockSuccess:    'Unlocked! 🥤',
      unlockError:      'Wrong code',
      greenSkinLabel:   'Green group',
      greenSkin: {
        cities:  'Cities',
        phones:  'Phones',
        laptops: 'Laptops',
      },
    },

    // Classic-board cell names (indexed by `cell.i`) — used by cellDisplayName.
    classic: {
      cell: {
        0:  'GO',
        1:  'Mediterranean Avenue',
        2:  'Community Chest',
        3:  'Baltic Avenue',
        4:  'Income Tax',
        5:  'Reading Railroad',
        6:  'Oriental Avenue',
        7:  'Chance',
        8:  'Vermont Avenue',
        9:  'Connecticut Avenue',
        10: 'Jail / Just Visiting',
        11: 'St. Charles Place',
        12: 'Electric Company',
        13: 'States Avenue',
        14: 'Virginia Avenue',
        15: 'Pennsylvania Railroad',
        16: 'St. James Place',
        17: 'Community Chest',
        18: 'Tennessee Avenue',
        19: 'New York Avenue',
        20: 'Free Parking',
        21: 'Kentucky Avenue',
        22: 'Chance',
        23: 'Indiana Avenue',
        24: 'Illinois Avenue',
        25: 'B. & O. Railroad',
        26: 'Atlantic Avenue',
        27: 'Ventnor Avenue',
        28: 'Water Works',
        29: 'Marvin Gardens',
        30: 'Go to Jail',
        31: 'Pacific Avenue',
        32: 'North Carolina Avenue',
        33: 'Community Chest',
        34: 'Pennsylvania Avenue',
        35: 'Short Line',
        36: 'Chance',
        37: 'Park Place',
        38: 'Luxury Tax',
        39: 'Boardwalk',
      },
    },
  },

  // ── Start screen ──────────────────────────────────────────────────────────
  start: {
    heading: 'Monopoly',
    subheading: 'A game for 2–4 players on one device',
    playersLabel: 'Players',
    playerDefault: 'Player {n}',
    addPlayer: '+ Add player',
    removePlayer: 'Remove player',
    hotseatHint: 'Take turns passing the phone around. The game saves automatically.',
    continueBtn: 'Continue',
    createBtn: 'Create game',
    codePlaceholder: 'Game code',
    joinBtn: 'Join',
    yourNamePlaceholder: 'Your name',
    connecting: 'Connecting…',
    errorJoin: "Couldn't join. Check the code.",
    errorCreate: "Couldn't create the game.",
    settingsHint: 'You can change this in settings ⚙️ at the top-right.',
  },

  // ── Room settings ─────────────────────────────────────────────────────────
  roomSettings: {
    heading: 'Game settings',
    startCornerLabel: 'Starting square',
    corner0:  'GO',
    corner10: 'Jail / Visiting',
    corner20: 'Free Parking',
    corner30: 'Go to Jail',
    startMoneyLabel: 'Starting cash',
    goBonus: 'GO bonus',
    continueBtn: 'Continue',
    startBtn: 'Start game',
    backBtn: 'Back',
  },

  // ── Hot-seat game chrome ──────────────────────────────────────────────────
  game: {
    newGameBtn: 'New game',
    newGameConfirm: 'Start a new game? The current game will be deleted.',
    passDevice: 'Pass the device to {player}',
  },

  // ── Waiting room ──────────────────────────────────────────────────────────
  waiting: {
    heading: 'Waiting for opponent',
    shareCodeHint: 'Share this code with the other player:',
    copyBtn: 'Copy',
    copied: 'Copied',
  },

  // ── HUD ───────────────────────────────────────────────────────────────────
  hud: {
    turnYou: 'Your turn',
    turnOpponent: "Opponent's turn",
    balance: 'Cash',
    properties: 'Properties',
    inJail: 'In jail',
  },

  // ── Action bar buttons ────────────────────────────────────────────────────
  actions: {
    roll: 'Roll dice',
    rolling: 'Rolling…',
    buy: 'Buy',
    skipBuy: 'Skip',
    endTurn: 'End turn',
    rollAgain: 'Roll again',
    payJail: 'Pay $50',
    rollForDoubles: 'Roll for doubles',
    waiting: 'Waiting for your turn',
  },

  // ── Dice display ──────────────────────────────────────────────────────────
  dice: {
    label: 'Dice',
    rolling: 'Rolling dice…',
    doubles: 'Doubles! Roll again',
    threeDoubles: 'Three doubles in a row — to jail',
  },

  // ── Game-event log ────────────────────────────────────────────────────────
  log: {
    heading: 'Events',
    empty: 'Nothing has happened yet.',
    rolled: '{player} rolled {d1}+{d2} = {total}',
    passedGo: '{player} passed GO: +${amount}',
    landedGo: '{player} landed on GO: +${amount}',
    landedTax: '{player} paid tax: -${amount}',
    landedOwned: '{player} stopped on {cell} — their own.',
    landedFree: '{player} stopped on {cell} — nothing happens.',
    landedBuyable: 'Available square {cell}. Price: ${price}',
    landedMortgaged: '{player} stopped on {cell} — mortgaged, no rent.',
    cantAfford: 'Not enough money for {cell} (${price}).',
    paidRent: '{player} paid rent to {owner}: -${amount}',
    bought: '{player} bought {cell} for ${price}',
    skipped: '{player} skipped {cell}',
    chance: '{player} drew a card: "{text}"',
    builtHouse: '{player} built a house on {cell}',
    builtHotel: '{player} built a hotel on {cell}',
    soldHouse: '{player} sold a house on {cell}: +${refund}',
    soldHotel: '{player} sold a hotel on {cell}: +${refund}',
    mortgaged: '{player} mortgaged {cell}: +${amount}',
    unmortgaged: '{player} redeemed {cell}: -${amount}',
    mortgageExpired: '{cell} mortgage expired — returned to the bank.',
    mortgageForfeit: "{player} didn't redeem {cell} in time — the bank takes it.",
    debtBankrupt:   '{player} concedes — bankrupt.',
    debtPaid:       '{player} settled the debt.',
    jailCardEarned: '{player} got a get-out-of-jail card 🎫.',
    jailCardUsed:   '{player} used the get-out-of-jail card.',
    parkingPotPaid: '{player} landed on 🅿️ — collects the ${amount} jackpot.',
    parkingPotEmpty: '{player} landed on 🅿️ — jackpot is empty.',
    rouletteWon:    '{player} bet ${bet} on {nums} → rolled {roll} → +${payout}.',
    rouletteLost:   '{player} bet ${bet} on {nums} → rolled {roll} → lost.',
    teleportTo:     '{player} teleported to {cell} (paid ${fee}).',
    tradeProposed: '{player} proposes a trade.',
    tradeAccepted: '{player} accepted the trade.',
    tradeRejected: '{player} rejected the trade.',
    auctionStarted: 'Auction for {cell}!',
    auctionWon: '{player} won the auction for {cell} at ${amount}.',
    auctionPassed: 'Nobody bid — {cell} stays vacant.',
    bankHouseEmpty: 'No houses left in the bank.',
    bankHotelEmpty: 'No hotels left in the bank.',
    rentToOwner:    '{cell} → {owner}: ${amount}',
    rentFromOther:  '{cell} ← {payer}: +${amount}',
    thrownInJail: '{player} is thrown in jail!',
    justVisitingJail: '{player} is just visiting jail.',
    leftJail: '{player} left jail',
    skipTurn: '{player} skips a turn.',
    bankrupt: '{player} is bankrupt',
    winner: '🏆 {player} wins!',
  },

  // ── Property detail modal ─────────────────────────────────────────────────
  property: {
    price: 'Price',
    rent: 'Rent',
    rentBase: 'no houses',
    rentMonopoly: 'with monopoly',
    house: '{n}× house',
    hotel: 'Hotel',
    houseCost: 'House cost',
    payback: 'Payback',
    paybackTurns: '{n} rents',
    paybackNa: '—',
    owner: 'Owner',
    ownerNone: 'no one',
    closeBtn: 'Close',
    buyBtn: 'Buy for ${price}',
    buildHouseBtn: 'House (−${cost})',
    buildHotelBtn: 'Hotel (−${cost})',
    sellHouseBtn: 'Sell house (+${amount})',
    sellHotelBtn: 'Sell hotel (+${amount})',
    mortgageBtn: 'Mortgage (+${amount})',
    unmortgageBtn: 'Redeem (−${cost})',
    mortgagedLabel: 'MORTGAGED',
    mortgagedCountdown: 'MORTGAGED {n}',
    cantBuildNoHouses: 'No houses in the bank',
    cantBuildNoHotels: 'No hotels in the bank',
    cantBuildEven: 'Build evenly across the group first',
    cantSellEven: 'Sell evenly across the group first',
    railroadRent: '{owned} owned → rent ${rent}',
    utilityRent: '{owned} utilities → ×{multiplier} dice',
  },

  // ── Special-square descriptions ───────────────────────────────────────────
  cell: {
    desc: {
      pos0:  'Passing GO earns you $200. Start a new lap!',
      pos4:  'Too much coffee — time to pay. Fine $200.',
      pos10: "You're just a tourist. The place looks creepy but you weren't held.",
      pos20: 'A spot to rest. Nothing happens — just enjoy the moment.',
      pos30: "You don't simply walk out of here. Whoever lands here goes to jail.",
      pos38: 'Beauty is against the law. Fine $100.',
    },
  },

  // ── Vocabulary tooltip ────────────────────────────────────────────────────
  vocab: {
    romanshLabel: 'Romansh',
  },

  // ── Chance ────────────────────────────────────────────────────────────────
  chance: {
    moveTo: 'Move to {cell}',
    collect: 'Collect ${amount}',
    pay: 'Pay ${amount}',
    goToJail: 'Go to jail',
    advanceToGo: 'Advance to GO',
    goBack: 'Go back {n} squares',

    custom: {
      card01: "{otherPlayer} is watching HP for the sixth time. {currentPlayer} pays $50 for company.",
      card02: 'Tax audit! $75 per house, $120 per hotel.',
      card03: '{currentPlayer} found a Monster Ultra in the bushes — get $100.',
      card04: "{currentPlayer}'s cat broke something. Repairs: $40 per house, $115 per hotel.",
      card05: 'A stipend hit the bank — {currentPlayer} gets $50.',
      card06: '{currentPlayer} sped on a Porsche (911). Fine $100.',
      card07: "{otherPlayer} graded {currentPlayer}'s project A+! $150 from the bank.",
      card08: '{currentPlayer} won the sushi championship! Get $250 from {otherPlayer}.',
      card09: 'An extra algorithms exam for {currentPlayer}. Pay $100.',
      card10: '{currentPlayer} returns to GO and collects $200.',
      card11: 'The Uchiha clan teleported {currentPlayer} to the Castle. Do not pass GO.',
      card12: 'The university wants tuition from {currentPlayer} — $150.',
      card13: 'Monster sponsors {currentPlayer} as a gamer — get $100.',
      card14: '{currentPlayer} sold the manga collection on time — get $200.',
      card15: "It's {otherPlayer}'s birthday today! {currentPlayer} gives $100.",
      card16: "{currentPlayer}'s GTR won't start. Skip the next turn.",
    },

    card01: "Another player has a birthday today — give them $50.",
    card02: "Tax audit! Fine: $75 per house, $120 per hotel.",
    card03: 'Found cash on the street. Collect $100!',
    card04: 'Street repairs: $40 per house, $115 per hotel.',
    card05: 'Stock dividends. Collect $50!',
    card06: 'Traffic fine: −$100.',
    card07: 'You won a beauty contest! +$150.',
    card08: 'You won at cards — your opponent pays $250.',
    card09: 'Medical expenses: −$100.',
    card10: 'Advance to GO and collect $200.',
    card11: 'Go directly to jail. Do not pass GO.',
    card12: 'University fund: pay $150.',
    card13: 'Insurance payout: collect $100!',
    card14: 'Stock sale: +$200.',
    card15: 'The neighbours pooled together — collect $100 from your opponent.',
    card16: 'Business trip! Skip the next turn.',
  },

  // ── Win / game-over screen ────────────────────────────────────────────────
  winner: {
    heading: 'Game over',
    youWon: 'You won! 🏆',
    youLost: 'Not this time.',
    hotseatWon: '{player} wins! 🏆',
    newGameBtn: 'New game',
    netWorth: 'Net worth',
    rounds: 'Rounds played',
    bankrupt: '{player} went bankrupt.',
    statsHeading: 'Summary',
  },

  // ── Settings panel ────────────────────────────────────────────────────────
  settings: {
    heading: 'Settings',
    closeBtn: 'Close',
    theme: {
      label: 'Theme',
      auto: 'Auto',
      telegram: 'Telegram',
      light: 'Light',
      dark: 'Dark',
    },
    fontSize: {
      label: 'Text size',
      small: 'Small',
      normal: 'Normal',
      large: 'Large',
    },
    language: {
      label: 'Language',
      uk: 'Українська',
      en: 'English',
      rm: 'Rumantsch',
      study: 'STUDY',
    },
  },

  mustPay: {
    heading: 'Not enough money',
    owesTo:  'Owes {creditor}',
    owesBank: 'Owes the bank',
    debtLabel: 'Debt:',
    cashLabel: 'Cash:',
    netLabel:  'Net worth:',
    hint:    'Mortgage or sell, trade, or concede.',
    sellMortgageBtn: 'Mortgage / sell',
    tradeBtn:    'Trade',
    concedeBtn:  'Concede 💀',
    closeBtn:    'Close',
    concedeConfirm: 'Really concede? Game ends.',
  },

  jailCard: {
    indicator: '🎫',
    useBtn: '🎫 Use card',
    chance: {
      classic: 'Get-out-of-jail card. Keep for later.',
      custom:  'Lawyer-uncle says hi. Keep this card for a rainy day.',
    },
  },

  parking: {
    headingPicker: 'Free parking',
    mode: {
      garden:   '🌸 Japanese Garden',
      jackpot:  '🎰 Jackpot',
      roulette: '🎲 Roulette',
      teleport: '🌀 Teleport',
    },
    modeDesc: {
      garden:   'No event — just a break.',
      jackpot:  'Taxes and fines pile up here. Landing collects them all.',
      roulette: 'Place a bet → roll a die → +100% for 1 number, +50% for 2.',
      teleport: 'Pay $100 to move to another side of the board.',
    },
    jackpotLabel: '🎰 Jackpot: ${amount}',
  },

  roulette: {
    heading: 'Roulette',
    intro: 'Bet on numbers (1–6). If the die lands on one of yours — you win.',
    betLabel: 'Bet ($)',
    pickLabel: 'Numbers',
    payoutsHint: '1 num → ×2 · 2 → ×1.5 · 3 → ×1 · 4+ disallowed',
    spinBtn: '🎲 Spin',
    passBtn: 'Pass',
    tooManyPicks: 'No more than 3 numbers',
    needBet: 'Enter a bet',
    needPick: 'Pick at least one number',
  },

  teleport: {
    heading: 'Teleport',
    intro: 'Pay ${fee} and pick a destination side. GO is not allowed.',
    bottomSide: '⬇ Bottom row',
    leftSide:   '⬅ Left side',
    topSide:    '⬆ Top row',
    rightSide:  '➡ Right side',
    passBtn: 'Pass',
  },

  avatar: {
    label: 'Piece',
    autoOption: '🎲',
    autoLabel: 'Auto',
  },

  stats: {
    heading: 'Match statistics',
    dice:    'Dice rolled: {rolls} (doubles: {doubles})',
    avgRoll: 'Average roll: {avg}',
    biggestRent:   'Biggest rent: ${amount} ({cell})',
    propsBought:   'Properties bought: {n}',
    housesBuilt:   'Houses built: {n}',
    hotelsBuilt:   'Hotels built: {n}',
    capitalChart:  'Capital over turns',
    heatmapTitle:  'Most visited cells',
    exportBtn:     '📸 Save summary',
  },
  history: {
    heading: 'Recent games',
    empty:   'No finished games yet.',
    entry:   '{winner} beat {loser} · {turns} turns · {date}',
  },

  themeAuto: 'Auto',

  trade: {
    btn: 'Trade 🤝',
    heading: 'Trade',
    mineLabel: 'I give',
    theirsLabel: 'I want',
    cashLabel: 'Cash',
    propsLabel: 'Properties',
    proposeBtn: 'Propose',
    cancelBtn: 'Cancel',
    incomingHeading: 'Trade proposal',
    acceptBtn: 'Accept ✅',
    rejectBtn: 'Reject ❌',
    selfGives: '{player} gives:',
    selfWants: '{player} wants:',
    emptyOffer: 'Nothing',
    noProperties: "You don't have any free property yet.",
    pendingHint: 'Waiting for the other player…',
    mortgagedExcluded: 'Mortgaged properties cannot be traded.',
    builtExcluded: 'Built-up properties cannot be traded.',
  },

  auction: {
    heading: 'Auction',
    onCell: 'Cell: {cell}',
    yourBidLabel: 'Your bid ($)',
    placeBidBtn: 'Place bid',
    passBtn: 'Pass',
    minBid: 'Minimum: $10',
    waitingForOther: "Waiting for opponent's bid…",
    resultWon: '{player} won for ${amount}!',
    resultPassed: 'Both passed — the cell stays vacant.',
    closeBtn: 'Close',
  },

  cinematic: {
    line1: '💸 {loser} is officially bankrupt…',
    line2: '🏠 All properties return to the bank',
    line3: '📊 Turns played: {totalTurns}',
    line4: '🏆 {winner} wins with ${winnerNetWorth}',
    line5: '👑 Long live the champion!',
  },

  vocabHint: { showInStudyOnly: true },

  fatal: {
    heading: 'Something went wrong 😅',
    body: 'Please refresh the page.',
    reloadBtn: 'Reload',
  },

  // ── Errors ────────────────────────────────────────────────────────────────
  errors: {
    notYourTurn: 'Not your turn',
    cantBuy: 'Cannot buy',
    cantBuild: 'Cannot build',
  },
};
