/**
 * GameEngine — turn manager. The only class that's allowed to mutate the
 * whole game state. Everything else (Player, Property, Dice, Jail, Chance, Bank)
 * is a smaller, single-responsibility piece that the engine wires together.
 *
 * Public actions (each returns an array of log events):
 *   rollDice()              — current player rolls; resolves the landing
 *   buyProperty()           — confirm purchase of the cell they just landed on
 *   skipPurchase()          — refuse purchase, advance to end-of-turn
 *   buyHouse(cellIdx)       — build a house/hotel on an owned property (even-build)
 *   sellHouse(cellIdx)      — sell a house/hotel back to the bank (even-sell)
 *   mortgageProperty(idx)   — flag property as mortgaged, gain 50% of price
 *   unmortgageProperty(idx) — clear mortgage flag, pay 55% of price
 *   endTurn()               — pass control to the other player
 *   payToLeaveJail()        — pay $50 to exit jail then continue rolling
 *
 * State is fully serialisable: toJSON / fromJSON round-trip through Supabase.
 */

import {
  BOARD_SIZE,
  CELL_TYPE,
  GO_POSITION,
  BOARD_MODE,
  setActiveBoard,
  cellAt,
  isBuyable,
} from './Board.js';
import { Player, pieceForName } from './Player.js';
import {
  Property,
  computeRent,
  ownsFullGroup,
  canBuildEvenly,
  canSellEvenly,
  MORTGAGE_TURN_LIMIT,
} from './Property.js';
import { Dice } from './Dice.js';
import { Jail } from './Jail.js';
import { Chance } from './Chance.js';
import { Bank } from './Bank.js';

// Game phase machine — the UI uses this to know which buttons to show.
export const PHASE = {
  WAITING:   'waiting',    // room created, opponent has not joined yet
  ROLL:      'roll',       // current player needs to roll
  BUY:       'buy',        // landed on an unowned buyable property
  MUST_PAY:  'must_pay',   // player owes money they don't have — must liquidate or concede (Task 1)
  END_TURN:  'end_turn',   // landing resolved, player taps End Turn (or got a double)
  GAME_OVER: 'game_over',
};

// ── Parking mode (Task 9 — what cell 20 does) ─────────────────────────────
export const PARKING_MODE = {
  GARDEN:   'garden',   // default — nothing happens
  JACKPOT:  'jackpot',  // taxes & fines accumulate; landing collects them
  ROULETTE: 'roulette', // open a betting modal
  TELEPORT: 'teleport', // pay a fee, jump to first cell of another side
};
export const PARKING_MODES_LIST = Object.values(PARKING_MODE);
export const TELEPORT_FEE = 100;

// Sides for the teleport variant — first non-corner cell of each edge.
export const TELEPORT_SIDES = {
  bottom: 1,
  left:   11,
  top:    21,
  right:  31,
};

// Sentinel value for "house sold to break a hotel back down".
const HOTEL_LEVEL = 5;

// Task 6 — global bank caps (standard Monopoly).
export const HOUSE_BANK_CAP = 32;
export const HOTEL_BANK_CAP = 12;

// Task 5 — auction starting minimum.
export const AUCTION_MIN_BID = 10;

/**
 * Build a fresh stats object keyed by playerId. Read by WinnerScreen.
 * Each value is a small, JSON-serialisable record.
 */
function freshStats(players) {
  const perPlayer = {};
  for (const p of (players || [])) {
    perPlayer[p.id] = {
      rolls: 0,
      doubles: 0,
      sum: 0,                 // running total of all dice sums (for avg)
      rentsPaid:      { count: 0, total: 0 },
      rentsCollected: { count: 0, total: 0 },
      biggestRent: { amount: 0, cell: null },  // largest rent the player PAID
      propsBought:  0,
      housesBuilt:  0,
      hotelsBuilt:  0,
      netHistory:   [{ turn: 0, value: p.money }],  // capital chart points
    };
  }
  return {
    perPlayer,
    cellVisits: {},   // cellIndex -> visit count (used for heatmap)
  };
}

export class GameEngine {
  constructor({
    players,
    bank,
    dice,
    jail,
    chance,
    log = [],
    phase = PHASE.ROLL,
    startCorner = GO_POSITION,
    round = 1,
    boardMode = BOARD_MODE.CLASSIC,
    parkingMode = PARKING_MODE.GARDEN,
  } = {}) {
    // Make sure the module-level CELLS / COLOR_GROUPS / etc. match this engine
    // before anything else reads them.
    setActiveBoard(boardMode);
    this.boardMode = boardMode;

    this.players = players; // [Player, Player]
    this.bank = bank;
    this.dice = dice;
    this.jail = jail;
    this.chance = chance;
    this.properties = new Map(); // cellIndex -> Property
    this.currentPlayerIndex = 0;
    this.phase = phase;
    this.log = log;          // newest-first
    this.winnerId = null;
    this.bankruptId = null;  // explicit so the win screen knows who lost
    this.lastLandingCell = null;

    // House / hotel bank caps (Task 6).
    this.houseBank = HOUSE_BANK_CAP;
    this.hotelBank = HOTEL_BANK_CAP;

    // Pending trade (Task 4) — set by proposeTrade, cleared on accept/reject.
    this.pendingTrade = null;
    // Pending auction (Task 5) — set when a player skips a buyable cell.
    this.pendingAuction = null;
    // Pending roulette (v1.1 Task 9) — set when a player lands on cell 20
    // with PARKING_MODE.ROULETTE active.
    this.pendingRoulette = null;
    // Pending teleport (v1.1 Task 9) — set on cell 20 with TELEPORT mode.
    this.pendingTeleport = null;
    // Debt context (v1.1 Task 1) — set when a player cannot pay a forced
    // charge; the UI shows MustPayModal and lets them liquidate or concede.
    this.debt = null;
    // Free-parking mode + jackpot pool (v1.1 Task 9).
    this.parkingMode = parkingMode;
    this.parkingPot  = 0;
    // Stats snapshot (v1.1 Task 10) — bumped throughout play, read by WinnerScreen.
    this.stats = freshStats(players);
    // Total turns played — bumped each endTurn for the cinematic stats screen.
    this.totalTurns = 0;
    // Starting corner the room was configured with (0/10/20/30). Both players
    // begin here. The GO bonus stays tied to passing position 0.
    this.startCorner = startCorner;
    // 1-indexed full-cycle counter. Increments when control returns to player 0.
    this.round = round;
  }

  // ── Factory ─────────────────────────────────────────────────────────────────

  /**
   * Important: this method MUST NOT trigger the GO bonus, even though the
   * default starting position is GO (cell 0). The bonus is reserved for
   * passing/landing on GO during play (via _move or chance card effects).
   */
  static newGame({
    p1,
    p2,
    players: playerSpecs,
    startMoney = 1500,
    goBonus = 200,
    startCorner = GO_POSITION,
    boardMode = BOARD_MODE.CLASSIC,
    parkingMode = PARKING_MODE.GARDEN,
  }) {
    setActiveBoard(boardMode); // swap CELLS before anything else reads them

    // Piece is always derived from display name (v1.1 cleanup — no manual override).
    // Names that don't match any pattern fall back to whatever the caller passed
    // in (the DEFAULT_PIECES from App.jsx — 🦊 for P1, 🐧 for P2).
    // Hot-seat mode passes `players` (2–4 specs); the legacy p1/p2 pair is
    // still accepted so old callers keep working.
    const specs = playerSpecs && playerSpecs.length ? playerSpecs : [p1, p2];
    const players = specs.map(spec => new Player({
      id: spec.id, name: spec.name, color: spec.color,
      piece: pieceForName(spec.name, spec.piece),
      money: startMoney, startPosition: startCorner,
    }));
    return new GameEngine({
      players,
      bank: new Bank({ goBonus }),
      dice: new Dice(),
      jail: new Jail(),
      chance: new Chance({ mode: boardMode }),
      phase: PHASE.ROLL,
      startCorner,
      round: 1,
      boardMode,
      parkingMode,
    });
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  current() {
    return this.players[this.currentPlayerIndex];
  }

  /** Next non-bankrupt player after the current one (the "other" player in 2p). */
  opponent() {
    return this.players[this._nextActiveIndex(this.currentPlayerIndex)];
  }

  activePlayers() {
    return this.players.filter(p => !p.bankrupt);
  }

  /** Index of the next non-bankrupt player after `from` (wraps around). */
  _nextActiveIndex(from) {
    const n = this.players.length;
    for (let step = 1; step <= n; step++) {
      const idx = (from + step) % n;
      if (!this.players[idx].bankrupt) return idx;
    }
    return from;
  }

  /** Pass control to the next active player; a wrap-around starts a new round. */
  _advanceTurn() {
    const prev = this.currentPlayerIndex;
    this.currentPlayerIndex = this._nextActiveIndex(prev);
    if (this.currentPlayerIndex <= prev) this.round += 1;
  }

  playerById(id) {
    return this.players.find(p => p.id === id) || null;
  }

  isPlayersTurn(playerId) {
    return this.current().id === playerId;
  }

  ownedBy(playerId) {
    return [...this.properties.values()].filter(p => p.ownerId === playerId);
  }

  // ── Logging ────────────────────────────────────────────────────────────────

  _log(entry) {
    this.log.unshift({ ...entry, ts: Date.now() });
    if (this.log.length > 20) this.log.length = 20;
  }

  // ── Stats trackers (v1.1 Task 10) ──────────────────────────────────────────
  // All silently no-op if stats[player.id] isn't initialised (defensive).

  _statsFor(playerId) {
    const s = this.stats?.perPlayer?.[playerId];
    return s ?? null;
  }

  _trackRoll(player, total) {
    const s = this._statsFor(player.id); if (!s) return;
    s.rolls += 1;
    s.sum   += total;
    if (this.dice.isDouble()) s.doubles += 1;
  }

  _trackVisit(cellIndex) {
    if (!this.stats) return;
    this.stats.cellVisits[cellIndex] = (this.stats.cellVisits[cellIndex] || 0) + 1;
  }

  _trackRent(payer, owner, amount, cell) {
    const paid = this._statsFor(payer.id);
    if (paid) {
      paid.rentsPaid.count += 1;
      paid.rentsPaid.total += amount;
      if (amount > paid.biggestRent.amount) {
        paid.biggestRent = { amount, cell: cell.name };
      }
    }
    const recv = this._statsFor(owner?.id);
    if (recv) {
      recv.rentsCollected.count += 1;
      recv.rentsCollected.total += amount;
    }
  }

  _trackBuy(player) {
    const s = this._statsFor(player.id); if (!s) return;
    s.propsBought += 1;
  }

  _trackBuild(player, becameHotel) {
    const s = this._statsFor(player.id); if (!s) return;
    if (becameHotel) s.hotelsBuilt += 1;
    else             s.housesBuilt += 1;
  }

  _snapshotNetWorth() {
    if (!this.stats) return;
    for (const p of this.players) {
      const s = this._statsFor(p.id); if (!s) continue;
      s.netHistory.push({
        turn: this.totalTurns,
        value: p.netWorth(this.ownedBy(p.id)),
      });
      if (s.netHistory.length > 200) s.netHistory.shift();
    }
  }

  // ── Actions ────────────────────────────────────────────────────────────────

  rollDice(rng) {
    if (this.phase !== PHASE.ROLL) return [];
    const player = this.current();
    const events = [];

    if (player.isInJail()) {
      this.dice.roll(rng);
      events.push({ key: 'dice.label', vars: { a: this.dice.last[0], b: this.dice.last[1] } });
      if (this.dice.isDouble()) {
        this.jail.releaseOnDoubles(player);
        events.push({ key: 'log.leftJail', vars: { player: player.name } });
        events.push(...this._move(player, this.dice.total()));
      } else {
        this.jail.tickDown(player);
        if (!player.isInJail()) {
          events.push({ key: 'log.leftJail', vars: { player: player.name } });
          events.push(...this._move(player, this.dice.total()));
        } else {
          this.phase = PHASE.END_TURN;
        }
      }
      events.forEach(e => this._log(e));
      return events;
    }

    this.dice.roll(rng);
    this._trackRoll(player, this.dice.total());
    events.push({ key: 'dice.label', vars: { a: this.dice.last[0], b: this.dice.last[1] } });

    if (this.dice.reachedJailThreshold()) {
      events.push({ key: 'dice.threeDoubles' });
      this.jail.imprison(player);
      events.push({ key: 'log.thrownInJail', vars: { player: player.name } });
      this.dice.resetStreak();
      this.phase = PHASE.END_TURN;
      events.forEach(e => this._log(e));
      return events;
    }

    events.push(...this._move(player, this.dice.total()));
    events.forEach(e => this._log(e));
    return events;
  }

  /** Internal: advance the player and resolve whatever they landed on. */
  _move(player, steps) {
    const events = [];
    const passedGo = player.advance(steps);
    if (passedGo) {
      const bonus = this.bank.payGoBonus(player);
      events.push({
        key: player.position === 0 ? 'log.landedGo' : 'log.passedGo',
        vars: { player: player.name, amount: bonus },
      });
    }
    events.push(...this._resolveLanding(player));
    return events;
  }

  /** Internal: apply the effect of standing on player.position. */
  _resolveLanding(player) {
    const events = [];
    const cell = cellAt(player.position);
    this._trackVisit(cell.i);

    if (cell.type === CELL_TYPE.GO_TO_JAIL) {
      this.jail.imprison(player);
      events.push({ key: 'log.thrownInJail', vars: { player: player.name } });
      this.phase = PHASE.END_TURN;
      return events;
    }

    if (cell.type === CELL_TYPE.TAX) {
      this.bank.charge(player, cell.tax);
      if (this.parkingMode === PARKING_MODE.JACKPOT) this.parkingPot += cell.tax;
      events.push({ key: 'log.landedTax', vars: { player: player.name, amount: cell.tax } });
      this._checkBankruptcy(player, events);
      this._afterLanding();
      return events;
    }

    if (cell.type === CELL_TYPE.CHANCE || cell.type === CELL_TYPE.COMMUNITY) {
      const card = this.chance.draw();
      if (card) {
        events.push(...this._applyChanceCard(player, card));
      }
      // Chance cards that change phase (jail, move) set it themselves; the
      // safety here is for cards that just shuffle cash.
      if (this.phase !== PHASE.GAME_OVER && this.phase !== PHASE.BUY) {
        this._afterLanding();
      }
      return events;
    }

    if (cell.type === CELL_TYPE.JAIL) {
      // Just visiting (you only get sent here via GO_TO_JAIL / 3 doubles / card).
      events.push({ key: 'log.justVisitingJail', vars: { player: player.name } });
      this._afterLanding();
      return events;
    }

    if (cell.type === CELL_TYPE.PARKING) {
      events.push(...this._resolveParking(player, cell));
      return events;
    }
    if (cell.type === CELL_TYPE.GO) {
      events.push({ key: 'log.landedFree', vars: { player: player.name, cell: cell.name } });
      this._afterLanding();
      return events;
    }

    if (isBuyable(cell)) {
      const property = this.properties.get(cell.i);
      if (!property) {
        if (this.bank.canAfford(player, cell.price)) {
          this.phase = PHASE.BUY;
          this.lastLandingCell = cell.i;
          events.push({ key: 'log.landedBuyable', vars: { cell: cell.name, price: cell.price } });
        } else {
          events.push({ key: 'log.cantAfford', vars: { cell: cell.name, price: cell.price } });
          this._afterLanding();
        }
      } else if (property.ownerId === player.id) {
        events.push({ key: 'log.landedOwned', vars: { player: player.name, cell: cell.name } });
        this._afterLanding();
      } else if (property.mortgaged) {
        // Landlord can't collect on mortgaged lots — just a passive event.
        events.push({ key: 'log.landedMortgaged', vars: { player: player.name, cell: cell.name } });
        this._afterLanding();
      } else {
        const owner = this.playerById(property.ownerId);
        const rent = computeRent(cell.i, this.properties, player.id, this.dice.total());
        this.bank.transfer(player, owner, rent);
        // Track for stats + RentToast (v1.1 Tasks 4 + 10).
        this._trackRent(player, owner, rent, cell);
        events.push({
          key: 'log.paidRent',
          vars: { player: player.name, owner: owner?.name ?? '?', amount: rent },
        });
        this._checkBankruptcy(player, events, owner);
        this._afterLanding();
      }
      return events;
    }

    this._afterLanding();
    return events;
  }

  /** Decide whether the turn continues (double) or moves to END_TURN. */
  _afterLanding() {
    if (this.phase === PHASE.GAME_OVER) return;
    if (this.phase === PHASE.BUY) return;     // wait for buy/skip
    if (this.phase === PHASE.MUST_PAY) return; // wait for debt resolution
    if (this.dice.isDouble() && !this.current().isInJail()) {
      this.phase = PHASE.ROLL; // extra roll
    } else {
      this.phase = PHASE.END_TURN;
    }
  }

  /**
   * Buy the cell the current player is standing on.
   *
   * Allowed in BUY (the "you just landed" pause) AND in END_TURN
   * (so the player can mortgage another lot mid-turn, then come back and
   * still grab the cell they're standing on — see Task 1 in CHANGES).
   */
  buyProperty() {
    if (this.phase !== PHASE.BUY && this.phase !== PHASE.END_TURN) return [];
    const player = this.current();
    const cell = cellAt(player.position);
    if (!isBuyable(cell)) return [];
    // Defensive: never re-charge for a cell that already has an owner.
    if (this.properties.has(cell.i)) return [];
    if (!this.bank.canAfford(player, cell.price)) return [];

    this.bank.charge(player, cell.price);
    this.properties.set(cell.i, new Property(cell.i, player.id));
    this._trackBuy(player);
    const events = [{ key: 'log.bought', vars: { player: player.name, cell: cell.name, price: cell.price } }];
    this._log(events[0]);
    this.lastLandingCell = null;

    // Buying can bankrupt a player (e.g., spending their last $1).
    this._checkBankruptcy(player, events);

    // Buy from BUY phase → re-run the post-landing logic (doubles / end-turn).
    // Buy from END_TURN phase → keep that phase; player will tap End Turn.
    if (this.phase === PHASE.BUY) {
      this.phase = PHASE.ROLL;
      this._afterLanding();
    }
    return events;
  }

  skipPurchase() {
    if (this.phase !== PHASE.BUY) return [];
    const player = this.current();
    const cell = cellAt(player.position);
    const events = [{ key: 'log.skipped', vars: { player: player.name, cell: cell.name } }];
    this._log(events[0]);
    this.lastLandingCell = null;

    // Task 5 — instead of leaving the cell unowned, kick off an auction.
    if (isBuyable(cell) && !this.properties.has(cell.i)) {
      this._startAuction(cell.i);
      events.push({ key: 'log.auctionStarted', vars: { cell: cell.name } });
      this._log(events[events.length - 1]);
      return events;
    }

    this.phase = PHASE.ROLL;
    this._afterLanding();
    return events;
  }

  // ── Auction ────────────────────────────────────────────────────────────────

  /** Internal: spin up an auction for `cellIndex` with both players bidding. */
  _startAuction(cellIndex) {
    this.pendingAuction = {
      cellIndex,
      bids: {}, // playerId → integer bid (0 = pass)
    };
  }

  /**
   * Submit a bid (or pass with amount=0) for the auction.
   * When both players have submitted, the auction auto-resolves.
   * Returns an array of log events.
   */
  submitAuctionBid(playerId, amount) {
    const auction = this.pendingAuction;
    if (!auction) return [];
    if (auction.bids[playerId] != null) return []; // already bid
    const bid = Math.max(0, Math.floor(Number(amount) || 0));
    auction.bids[playerId] = bid;

    // Resolve once both players have submitted.
    if (this.activePlayers().every(p => auction.bids[p.id] != null)) {
      return this._resolveAuction();
    }
    return [];
  }

  /** Internal: assign property to highest bidder, charge them, clear auction. */
  _resolveAuction() {
    const auction = this.pendingAuction;
    if (!auction) return [];
    const events = [];
    const cell = cellAt(auction.cellIndex);

    // Highest valid bid (≥ AUCTION_MIN_BID) wins.
    let winnerId = null;
    let winningBid = 0;
    for (const p of this.players) {
      const bid = auction.bids[p.id] || 0;
      if (bid >= AUCTION_MIN_BID && bid > winningBid) {
        winningBid = bid;
        winnerId = p.id;
      }
    }

    if (winnerId != null) {
      const winner = this.playerById(winnerId);
      // Clamp to what the winner can afford (defensive).
      const charge = Math.min(winningBid, winner.money);
      this.bank.charge(winner, charge);
      this.properties.set(auction.cellIndex, new Property(auction.cellIndex, winnerId));
      events.push({
        key: 'log.auctionWon',
        vars: { player: winner.name, cell: cell.name, amount: charge },
      });
      this._log(events[events.length - 1]);
      this._checkBankruptcy(winner, events);
    } else {
      events.push({ key: 'log.auctionPassed', vars: { cell: cell.name } });
      this._log(events[events.length - 1]);
    }

    this.pendingAuction = null;
    // Auction ran during the skipper's BUY phase — push through to end of turn.
    if (this.phase === PHASE.BUY) {
      this.phase = PHASE.ROLL;
      this._afterLanding();
    }
    return events;
  }

  // ── Free-parking variants (v1.1 Task 9) ───────────────────────────────────

  _resolveParking(player, cell) {
    const events = [];
    switch (this.parkingMode) {
      case PARKING_MODE.JACKPOT: {
        if (this.parkingPot > 0) {
          const amount = this.parkingPot;
          this.bank.pay(player, amount);
          this.parkingPot = 0;
          events.push({
            key: 'log.parkingPotPaid',
            vars: { player: player.name, amount },
          });
        } else {
          events.push({
            key: 'log.parkingPotEmpty',
            vars: { player: player.name },
          });
        }
        this._log(events[events.length - 1]);
        this._afterLanding();
        return events;
      }
      case PARKING_MODE.ROULETTE: {
        // Open the bet modal — both clients see it via state sync; only
        // the current player can interact.
        this.pendingRoulette = { playerId: player.id };
        // Stay in BUY-like wait state so endTurn is gated.
        this.phase = PHASE.BUY;   // reuse the "waiting on a modal" semantic
        return events;
      }
      case PARKING_MODE.TELEPORT: {
        this.pendingTeleport = { playerId: player.id, fee: TELEPORT_FEE };
        this.phase = PHASE.BUY;
        return events;
      }
      case PARKING_MODE.GARDEN:
      default: {
        events.push({ key: 'log.landedFree', vars: { player: player.name, cell: cell.name } });
        this._afterLanding();
        return events;
      }
    }
  }

  /**
   * Submit a roulette spin (v1.1 Task 9). `picks` is an array of 1..3
   * numbers in [1..6]. `bet` is integer in [1..player.money].
   */
  submitRouletteBet(playerId, bet, picks, rng = Math.random) {
    const pending = this.pendingRoulette;
    if (!pending || pending.playerId !== playerId) return [];
    const player = this.playerById(playerId);
    if (!player) return [];
    const cleanPicks = Array.from(new Set(
      (picks || []).map(n => Math.floor(Number(n))).filter(n => n >= 1 && n <= 6)
    ));
    const cleanBet = Math.max(0, Math.min(player.money, Math.floor(Number(bet) || 0)));
    if (cleanBet <= 0 || cleanPicks.length === 0 || cleanPicks.length > 3) return [];
    // Charge the bet first.
    this.bank.charge(player, cleanBet);
    // Payout multipliers (gross, including stake): 1 num=2x, 2 nums=1.5x, 3 nums=1x.
    const grossMult = cleanPicks.length === 1 ? 2 : cleanPicks.length === 2 ? 1.5 : 1;
    const roll = Math.floor(rng() * 6) + 1;
    const win = cleanPicks.includes(roll);
    const events = [];
    if (win) {
      const grossPayout = Math.floor(cleanBet * grossMult);
      this.bank.pay(player, grossPayout);
      events.push({
        key: 'log.rouletteWon',
        vars: { player: player.name, bet: cleanBet, nums: cleanPicks.join(','), roll, payout: grossPayout },
      });
    } else {
      events.push({
        key: 'log.rouletteLost',
        vars: { player: player.name, bet: cleanBet, nums: cleanPicks.join(','), roll },
      });
    }
    for (const ev of events) this._log(ev);
    this.pendingRoulette = null;
    this._afterLanding();
    return events;
  }

  /** Pass the roulette without betting. */
  passRoulette(playerId) {
    const pending = this.pendingRoulette;
    if (!pending || pending.playerId !== playerId) return [];
    this.pendingRoulette = null;
    this._afterLanding();
    return [];
  }

  /**
   * Submit a teleport choice (v1.1 Task 9). `targetIndex` must be one of
   * TELEPORT_SIDES values AND not on the side the player currently stands.
   */
  submitTeleport(playerId, targetIndex) {
    const pending = this.pendingTeleport;
    if (!pending || pending.playerId !== playerId) return [];
    const player = this.playerById(playerId);
    if (!player) return [];
    const allowed = Object.values(TELEPORT_SIDES);
    if (!allowed.includes(Number(targetIndex))) return [];
    // Prevent teleporting to the side the player is already on (cell 20 = top edge).
    if (Number(targetIndex) === TELEPORT_SIDES.top) return [];
    if (!this.bank.canAfford(player, pending.fee)) return [];
    this.bank.charge(player, pending.fee);
    // Jump WITHOUT GO bonus — even if technically crossing GO.
    player.position = Number(targetIndex);
    this.pendingTeleport = null;
    const cell = cellAt(player.position);
    const events = [{
      key: 'log.teleportTo',
      vars: { player: player.name, cell: cell.name, fee: pending.fee },
    }];
    this._log(events[0]);
    // Resolve the landing on the new cell.
    events.push(...this._resolveLanding(player));
    return events;
  }

  /** Pass the teleport without paying. */
  passTeleport(playerId) {
    const pending = this.pendingTeleport;
    if (!pending || pending.playerId !== playerId) return [];
    this.pendingTeleport = null;
    this._afterLanding();
    return [];
  }

  // ── Trade ──────────────────────────────────────────────────────────────────

  /**
   * Propose a trade. `from` must be the current player; `to` the opponent.
   * `cellIdsFrom` / `cellIdsTo` are arrays of property indices being offered.
   * Validates ownership, mortgages, and built-up properties before recording.
   */
  proposeTrade({ toId = null, fromCash = 0, toCash = 0, fromProps = [], toProps = [] }) {
    if (this.pendingTrade) return [];
    if (this.pendingAuction) return [];
    if (this.phase !== PHASE.ROLL && this.phase !== PHASE.BUY && this.phase !== PHASE.END_TURN) return [];
    const from = this.current();
    const to   = toId != null ? this.playerById(toId) : this.opponent();
    if (!to || to.bankrupt || to.id === from.id) return [];
    const fromCashNum = Math.max(0, Math.floor(Number(fromCash) || 0));
    const toCashNum   = Math.max(0, Math.floor(Number(toCash)   || 0));
    if (from.money < fromCashNum) return [];

    // Validate ownership and trade restrictions.
    const validateBundle = (ownerId, list) => {
      for (const idx of list) {
        const p = this.properties.get(idx);
        if (!p || p.ownerId !== ownerId) return false;
        if (p.houses > 0)  return false; // can't trade built-up
        if (p.mortgaged)   return false; // can't trade mortgaged
      }
      return true;
    };
    if (!validateBundle(from.id, fromProps)) return [];
    if (!validateBundle(to.id,   toProps))   return [];
    if (fromProps.length === 0 && toProps.length === 0 &&
        fromCashNum === 0 && toCashNum === 0) return [];

    this.pendingTrade = {
      fromId: from.id,
      toId:   to.id,
      fromCash: fromCashNum,
      toCash:   toCashNum,
      fromProps: [...fromProps],
      toProps:   [...toProps],
    };
    const events = [{ key: 'log.tradeProposed', vars: { player: from.name } }];
    this._log(events[0]);
    return events;
  }

  /** Accept the pending trade (must be called by the recipient side). */
  acceptTrade(byPlayerId) {
    const t = this.pendingTrade;
    if (!t) return [];
    if (byPlayerId !== t.toId) return [];
    const from = this.playerById(t.fromId);
    const to   = this.playerById(t.toId);
    if (!from || !to) { this.pendingTrade = null; return []; }

    // Re-validate (cash + properties could have changed since proposal).
    if (from.money < t.fromCash || to.money < t.toCash) {
      this.pendingTrade = null;
      return [{ key: 'log.tradeRejected', vars: { player: to.name } }];
    }
    for (const idx of t.fromProps) {
      const p = this.properties.get(idx);
      if (!p || p.ownerId !== from.id || p.houses > 0 || p.mortgaged) {
        this.pendingTrade = null;
        return [];
      }
    }
    for (const idx of t.toProps) {
      const p = this.properties.get(idx);
      if (!p || p.ownerId !== to.id || p.houses > 0 || p.mortgaged) {
        this.pendingTrade = null;
        return [];
      }
    }

    // Swap (defensive: re-validation above is the gate; null guards here
    // protect against any race where a property changed between checks).
    for (const idx of t.fromProps) {
      const p = this.properties.get(idx);
      if (p) p.ownerId = to.id;
    }
    for (const idx of t.toProps) {
      const p = this.properties.get(idx);
      if (p) p.ownerId = from.id;
    }
    // Net cash transfer.
    if (t.fromCash > 0) this.bank.transfer(from, to, t.fromCash);
    if (t.toCash   > 0) this.bank.transfer(to, from, t.toCash);

    this.pendingTrade = null;
    const events = [{ key: 'log.tradeAccepted', vars: { player: to.name } }];
    this._log(events[0]);
    return events;
  }

  /** Reject the pending trade (must be called by the recipient side). */
  rejectTrade(byPlayerId) {
    const t = this.pendingTrade;
    if (!t) return [];
    if (byPlayerId !== t.toId) return [];
    const by = this.playerById(byPlayerId);
    this.pendingTrade = null;
    const events = [{ key: 'log.tradeRejected', vars: { player: by?.name ?? '?' } }];
    this._log(events[0]);
    return events;
  }

  /** Cancel a proposed trade — only the proposer can do this. */
  cancelTrade(byPlayerId) {
    const t = this.pendingTrade;
    if (!t) return [];
    if (byPlayerId !== t.fromId) return [];
    this.pendingTrade = null;
    return [];
  }

  buyHouse(cellIndex) {
    const player = this.current();
    const property = this.properties.get(cellIndex);
    if (!property || property.ownerId !== player.id) return [];
    const cell = property.cell;
    // Even-build rule + own-full-group + no-mortgage + under-hotel-cap.
    if (!canBuildEvenly(cellIndex, this.properties, player.id)) return [];
    if (!this.bank.canAfford(player, cell.houseCost)) return [];

    const becomingHotel = property.houses === 4;
    if (becomingHotel) {
      if (this.hotelBank <= 0) return []; // no hotels in the bank
      // Take 1 hotel, return 4 houses to the house bank.
      this.hotelBank -= 1;
      this.houseBank += 4;
    } else {
      if (this.houseBank <= 0) return []; // no houses in the bank
      this.houseBank -= 1;
    }

    this.bank.charge(player, cell.houseCost);
    property.houses += 1;
    this._trackBuild(player, property.hasHotel());
    const events = [{
      key: property.hasHotel() ? 'log.builtHotel' : 'log.builtHouse',
      vars: { player: player.name, cell: cell.name },
    }];
    this._log(events[0]);
    return events;
  }

  sellHouse(cellIndex) {
    const player = this.current();
    const property = this.properties.get(cellIndex);
    if (!property || property.ownerId !== player.id) return [];
    if (!canSellEvenly(cellIndex, this.properties, player.id)) return [];
    const cell = property.cell;
    const refund = Math.floor(cell.houseCost / 2);
    const wasHotel = property.hasHotel();

    // House/hotel bank bookkeeping (Task 6).
    if (wasHotel) {
      // Selling a hotel pulls 4 houses back from the bank in exchange
      // (standard rule). If the bank can't supply 4, the sale fails.
      if (this.houseBank < 4) return [];
      this.hotelBank += 1;
      this.houseBank -= 4;
    } else {
      this.houseBank += 1;
    }

    property.houses -= 1;
    this.bank.pay(player, refund);
    const events = [{
      key: wasHotel ? 'log.soldHotel' : 'log.soldHouse',
      vars: { player: player.name, cell: cell.name, refund },
    }];
    this._log(events[0]);
    return events;
  }

  mortgageProperty(cellIndex) {
    const player = this.current();
    const property = this.properties.get(cellIndex);
    if (!property || property.ownerId !== player.id) return [];
    if (property.mortgaged) return [];
    if (property.houses > 0) return []; // sell houses first
    property.mortgaged = true;
    property.mortgageTurnsLeft = MORTGAGE_TURN_LIMIT;
    const cash = property.mortgageValue();
    this.bank.pay(player, cash);
    const events = [{
      key: 'log.mortgaged',
      vars: { player: player.name, cell: property.cell.name, amount: cash },
    }];
    this._log(events[0]);
    return events;
  }

  unmortgageProperty(cellIndex) {
    const player = this.current();
    const property = this.properties.get(cellIndex);
    if (!property || property.ownerId !== player.id) return [];
    if (!property.mortgaged) return [];
    const cost = property.unmortgageCost();
    if (!this.bank.canAfford(player, cost)) return [];
    this.bank.charge(player, cost);
    property.mortgaged = false;
    property.mortgageTurnsLeft = 0;
    const events = [{
      key: 'log.unmortgaged',
      vars: { player: player.name, cell: property.cell.name, amount: cost },
    }];
    this._log(events[0]);
    return events;
  }

  endTurn() {
    if (this.phase === PHASE.GAME_OVER) return [];
    if (this.phase === PHASE.BUY) return []; // must decide first
    if (this.phase === PHASE.MUST_PAY) return []; // resolve debt first
    if (this.pendingAuction)  return [];      // resolve auction first
    if (this.pendingTrade)    return [];        // resolve trade first
    if (this.pendingRoulette) return [];     // resolve roulette first
    if (this.pendingTeleport) return [];     // resolve teleport first
    if (this.phase === PHASE.ROLL && this.dice.isDouble()) return []; // extra roll pending

    this.dice.resetStreak();
    this.dice.last = null;
    this.totalTurns += 1;
    this._advanceTurn();

    // If the new current player owes a skip, consume it and pass back immediately.
    const events = [];
    if (this.current().skipNextTurn) {
      const skipper = this.current();
      skipper.skipNextTurn = false;
      events.push({ key: 'log.skipTurn', vars: { player: skipper.name } });
      this._log(events[0]);
      this.totalTurns += 1;
      this._advanceTurn();
    }

    // Tick mortgages on the player who's about to play (Task 1).
    events.push(...this._tickMortgagesFor(this.current()));

    // Snapshot net worth for the capital chart (v1.1 Task 10).
    this._snapshotNetWorth();

    this.phase = PHASE.ROLL;
    return events;
  }

  payToLeaveJail() {
    const player = this.current();
    if (!player.isInJail()) return [];
    if (!this.jail.payToLeave(player, this.bank)) return [];
    const events = [{ key: 'log.leftJail', vars: { player: player.name } }];
    this._log(events[0]);
    return events;
  }

  /**
   * Use the get-out-of-jail-free card (v1.1 Task 5).
   * Only valid while in jail and holding the card.
   */
  useJailCard() {
    const player = this.current();
    if (!player.isInJail() || !player.jailFreeCard) return [];
    player.jailFreeCard = false;
    player.releaseFromJail();
    const events = [
      { key: 'log.jailCardUsed', vars: { player: player.name } },
      { key: 'log.leftJail',     vars: { player: player.name } },
    ];
    for (const ev of events) this._log(ev);
    return events;
  }

  /**
   * Tick down mortgage countdowns on every property owned by `player`,
   * called at the START of that player's turn. Properties whose counter
   * reaches 0 are forfeited back to the bank.
   * Returns an array of log events for the forfeitures.
   */
  _tickMortgagesFor(player) {
    const events = [];
    for (const [idx, property] of [...this.properties]) {
      if (!property.mortgaged) continue;
      if (property.ownerId !== player.id) continue;
      property.mortgageTurnsLeft -= 1;
      if (property.mortgageTurnsLeft <= 0) {
        this.properties.delete(idx);
        const ev = {
          key: 'log.mortgageForfeit',
          vars: { player: player.name, cell: property.cell.name },
        };
        events.push(ev);
        this._log(ev);
      }
    }
    return events;
  }

  // ── Chance card application ────────────────────────────────────────────────

  /**
   * Apply the card's effect, then prepend the card's narrative event so the
   * log reads naturally (sentence first, then "+$X / -$X" effect-specific
   * follow-ups for moves that resolve into another landing).
   */
  _applyChanceCard(player, card) {
    const events = [];
    const eff = card.effect;
    const opponent = this.opponent();
    const cardVars = {
      player: player.name,
      currentPlayer: player.name,
      otherPlayer:   opponent.name,
      ...(card.vars || {}),
    };

    if (eff.type === 'money') {
      const amount = Math.abs(eff.amount);
      if (eff.amount >= 0) {
        this.bank.pay(player, amount);
      } else {
        this.bank.charge(player, amount);
        if (this.parkingMode === PARKING_MODE.JACKPOT) this.parkingPot += amount;
      }
      cardVars.amount = amount;
    } else if (eff.type === 'moneyFromOther') {
      const other = this.opponent();
      this.bank.transfer(other, player, eff.amount);
      cardVars.amount = eff.amount;
    } else if (eff.type === 'moneyToOther') {
      const other = this.opponent();
      this.bank.transfer(player, other, eff.amount);
      cardVars.amount = eff.amount;
    } else if (eff.type === 'houseTax') {
      let total = 0;
      for (const p of this.properties.values()) {
        if (p.ownerId !== player.id) continue;
        if (p.hasHotel()) total += eff.perHotel;
        else total += p.houses * eff.perHouse;
      }
      if (total > 0) {
        this.bank.charge(player, total);
        if (this.parkingMode === PARKING_MODE.JACKPOT) this.parkingPot += total;
      }
      cardVars.total = total;
    } else if (eff.type === 'move') {
      // Card 10 is "Back to GO, collect $200". jumpTo with target=0 from a
      // non-zero position counts as a forward jump that crosses GO.
      const passedGo = player.jumpTo(eff.to);
      if (eff.to === 0) {
        const bonus = this.bank.payGoBonus(player);
        cardVars.amount = bonus;
      } else if (passedGo) {
        const bonus = this.bank.payGoBonus(player);
        events.push({ key: 'log.passedGo', vars: { player: player.name, amount: bonus } });
      }
    } else if (eff.type === 'jail') {
      this.jail.imprison(player);
    } else if (eff.type === 'skipNextTurn') {
      player.skipNextTurn = true;
    } else if (eff.type === 'keepJailCard') {
      // The player keeps a get-out-of-jail-free card. Stays until used.
      player.jailFreeCard = true;
      events.push({ key: 'log.jailCardEarned', vars: { player: player.name } });
    }

    // Card narrative comes first.
    events.unshift({ key: card.textKey, vars: cardVars });

    if (eff.type === 'move') {
      // Resolve whatever cell we landed on (could be another property/tax/etc).
      events.push(...this._resolveLanding(player));
    } else if (eff.type === 'jail') {
      this.phase = PHASE.END_TURN;
    }

    // Attribute the debt to the right creditor so concedeBankruptcy can
    // hand the loser's estate to the right player (or bank).
    const creditor = (eff.type === 'moneyToOther') ? this.opponent() : null;
    this._checkBankruptcy(player, events, creditor);
    return events;
  }

  // ── Bankruptcy / win ───────────────────────────────────────────────────────

  /**
   * Called after any forced charge. Instead of insta-bankrupting, sets
   * `debt` and switches to MUST_PAY phase so the UI can show a modal where
   * the player can mortgage / sell / trade to recover, or concede explicitly.
   *
   * Optional `creditor` is the opponent player to whom the missing balance
   * is owed (null = bank). After paying back, the creditor receives it.
   */
  _checkBankruptcy(player, events, creditor = null) {
    if (player.money >= 0) return;  // solvent (incl. exactly $0) — no debt
    // Already in MUST_PAY → leave the existing debt context as-is.
    if (this.phase === PHASE.MUST_PAY && this.debt && this.debt.playerId === player.id) return;
    this.debt = {
      playerId: player.id,
      amount: -player.money,                // positive = how much they need to break even
      creditorId: creditor?.id ?? null,
    };
    this.phase = PHASE.GAME_OVER === this.phase ? this.phase : PHASE.MUST_PAY;
    events.push({ key: 'log.debtBankrupt', vars: { player: player.name } });
  }

  /**
   * Called from the UI after the indebted player mortgaged / sold / traded
   * enough to bring their money positive. Settles the debt with the creditor
   * (or bank), clears `debt`, returns to ROLL/END_TURN.
   */
  tryPayDebt() {
    if (this.phase !== PHASE.MUST_PAY || !this.debt) return [];
    const player = this.playerById(this.debt.playerId);
    if (!player || player.money < 0) return [];   // still short, keep modal up
    const events = [];
    // If creditor exists, the cash they were "owed" never actually left the
    // player's account on under-payment — it was capped at what they had at
    // the moment of charge. So no further transfer is needed here; we just
    // confirm the debt is settled and continue.
    this.debt = null;
    this.phase = PHASE.END_TURN;
    events.push({ key: 'log.debtPaid', vars: { player: player.name } });
    this._log(events[0]);
    return events;
  }

  /**
   * Explicit "I give up" — current debtor concedes. Their properties
   * (minus mortgaged ones, which go back to the bank) transfer to the
   * creditor; bankrupt is set, winner declared, GAME_OVER kicks in.
   */
  concedeBankruptcy() {
    if (this.phase !== PHASE.MUST_PAY || !this.debt) return [];
    const player = this.playerById(this.debt.playerId);
    const creditor = this.debt.creditorId != null
      ? this.playerById(this.debt.creditorId)
      : null;
    if (!player) return [];

    const events = [];
    // Transfer assets per standard Monopoly rules.
    for (const [idx, prop] of [...this.properties]) {
      if (prop.ownerId !== player.id) continue;
      if (prop.mortgaged) {
        // Mortgaged → returned to the bank (deleted from properties).
        this.properties.delete(idx);
      } else if (creditor) {
        // Unmortgaged → handed to the creditor as-is, including buildings.
        prop.ownerId = creditor.id;
      } else {
        // No creditor (debt to bank) → all properties return to the bank.
        this.properties.delete(idx);
      }
    }
    // Any remaining cash (could be 0 or negative) goes to creditor / bank.
    if (creditor && player.money > 0) this.bank.transfer(player, creditor, player.money);
    player.money = 0;
    player.bankrupt = true;
    player.jailFreeCard = false;   // returns to deck-of-fate, effectively
    this.bankruptId = player.id;
    this.debt = null;

    events.push({ key: 'log.bankrupt', vars: { player: player.name } });

    const remaining = this.activePlayers();
    if (remaining.length === 1) {
      const winner = remaining[0];
      this.winnerId = winner.id;
      this.phase = PHASE.GAME_OVER;
      events.push({ key: 'log.winner', vars: { player: winner.name } });
    } else if (this.current().id === player.id) {
      // 3+ players: the game goes on — hand the turn to the next player.
      this.pendingAuction = null;
      this.pendingTrade = null;
      this.pendingRoulette = null;
      this.pendingTeleport = null;
      this.dice.resetStreak();
      this.dice.last = null;
      this.totalTurns += 1;
      this._advanceTurn();
      this.phase = PHASE.ROLL;
      events.push(...this._tickMortgagesFor(this.current()));
      this._snapshotNetWorth();
    } else {
      this.phase = PHASE.END_TURN;
    }
    for (const ev of events) this._log(ev);
    return events;
  }

  // ── Serialisation ──────────────────────────────────────────────────────────

  toJSON() {
    return {
      players: this.players.map(p => p.toJSON()),
      bank: this.bank.toJSON(),
      dice: this.dice.toJSON(),
      jail: this.jail.toJSON(),
      chance: this.chance.toJSON(),
      properties: [...this.properties.values()].map(p => p.toJSON()),
      currentPlayerIndex: this.currentPlayerIndex,
      phase: this.phase,
      log: this.log,
      winnerId: this.winnerId,
      bankruptId: this.bankruptId,
      lastLandingCell: this.lastLandingCell,
      startCorner: this.startCorner,
      round: this.round,
      boardMode: this.boardMode,
      houseBank: this.houseBank,
      hotelBank: this.hotelBank,
      pendingTrade: this.pendingTrade,
      pendingAuction: this.pendingAuction,
      pendingRoulette: this.pendingRoulette,
      pendingTeleport: this.pendingTeleport,
      debt: this.debt,
      parkingMode: this.parkingMode,
      parkingPot: this.parkingPot,
      stats: this.stats,
      totalTurns: this.totalTurns,
    };
  }

  static fromJSON(data) {
    const boardMode = data.boardMode ?? BOARD_MODE.CLASSIC;
    // Swap the active board BEFORE we deserialize anything that reads CELLS
    // (Property.cell, computeRent's color-group lookups, etc.).
    setActiveBoard(boardMode);

    const engine = new GameEngine({
      players: data.players.map(Player.fromJSON),
      bank: Bank.fromJSON(data.bank),
      dice: Dice.fromJSON(data.dice),
      jail: Jail.fromJSON(data.jail),
      chance: Chance.fromJSON(data.chance),
      log: data.log || [],
      phase: data.phase,
      startCorner: data.startCorner ?? GO_POSITION,
      round: data.round ?? 1,
      boardMode,
    });
    for (const p of (data.properties || [])) {
      engine.properties.set(p.cellIndex, Property.fromJSON(p));
    }
    engine.currentPlayerIndex = data.currentPlayerIndex;
    engine.winnerId = data.winnerId ?? null;
    engine.bankruptId = data.bankruptId ?? null;
    engine.lastLandingCell = data.lastLandingCell ?? null;
    engine.houseBank        = data.houseBank        ?? HOUSE_BANK_CAP;
    engine.hotelBank        = data.hotelBank        ?? HOTEL_BANK_CAP;
    engine.pendingTrade     = data.pendingTrade     ?? null;
    engine.pendingAuction   = data.pendingAuction   ?? null;
    engine.pendingRoulette  = data.pendingRoulette  ?? null;
    engine.pendingTeleport  = data.pendingTeleport  ?? null;
    engine.debt             = data.debt             ?? null;
    engine.parkingMode      = data.parkingMode      ?? PARKING_MODE.GARDEN;
    engine.parkingPot       = data.parkingPot       ?? 0;
    engine.stats            = data.stats            ?? freshStats(engine.players);
    engine.totalTurns       = data.totalTurns       ?? 0;
    return engine;
  }
}
