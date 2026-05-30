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
  WAITING: 'waiting',    // room created, opponent has not joined yet
  ROLL: 'roll',          // current player needs to roll
  BUY: 'buy',            // landed on an unowned buyable property
  END_TURN: 'end_turn',  // landing resolved, player taps End Turn (or got a double)
  GAME_OVER: 'game_over',
};

// Sentinel value for "house sold to break a hotel back down".
const HOTEL_LEVEL = 5;

// Task 6 — global bank caps (standard Monopoly).
export const HOUSE_BANK_CAP = 32;
export const HOTEL_BANK_CAP = 12;

// Task 5 — auction starting minimum.
export const AUCTION_MIN_BID = 10;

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
    startMoney = 1500,
    goBonus = 200,
    startCorner = GO_POSITION,
    boardMode = BOARD_MODE.CLASSIC,
  }) {
    setActiveBoard(boardMode); // swap CELLS before anything else reads them

    // In custom mode pieces are derived from display name (cat easter egg, Denys, Tanya);
    // in classic mode pieces are whatever the caller supplied (🦊 / 🐧).
    const useNameBased = boardMode === BOARD_MODE.CUSTOM;
    const p1Piece = pieceForName(p1.name, p1.piece, { enabled: useNameBased });
    const p2Piece = pieceForName(p2.name, p2.piece, { enabled: useNameBased });

    const players = [
      new Player({
        id: p1.id, name: p1.name, color: p1.color, piece: p1Piece,
        money: startMoney, startPosition: startCorner,
      }),
      new Player({
        id: p2.id, name: p2.name, color: p2.color, piece: p2Piece,
        money: startMoney, startPosition: startCorner,
      }),
    ];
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
    });
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  current() {
    return this.players[this.currentPlayerIndex];
  }

  opponent() {
    return this.players[1 - this.currentPlayerIndex];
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

    if (cell.type === CELL_TYPE.GO_TO_JAIL) {
      this.jail.imprison(player);
      events.push({ key: 'log.thrownInJail', vars: { player: player.name } });
      this.phase = PHASE.END_TURN;
      return events;
    }

    if (cell.type === CELL_TYPE.TAX) {
      this.bank.charge(player, cell.tax);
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

    if (cell.type === CELL_TYPE.PARKING || cell.type === CELL_TYPE.GO) {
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
        events.push({
          key: 'log.paidRent',
          vars: { player: player.name, owner: owner?.name ?? '?', amount: rent },
        });
        this._checkBankruptcy(player, events);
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
    if (this.phase === PHASE.BUY) return; // wait for buy/skip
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
    if (this.players.every(p => auction.bids[p.id] != null)) {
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

  // ── Trade ──────────────────────────────────────────────────────────────────

  /**
   * Propose a trade. `from` must be the current player; `to` the opponent.
   * `cellIdsFrom` / `cellIdsTo` are arrays of property indices being offered.
   * Validates ownership, mortgages, and built-up properties before recording.
   */
  proposeTrade({ fromCash = 0, toCash = 0, fromProps = [], toProps = [] }) {
    if (this.pendingTrade) return [];
    if (this.pendingAuction) return [];
    if (this.phase !== PHASE.ROLL && this.phase !== PHASE.BUY && this.phase !== PHASE.END_TURN) return [];
    const from = this.current();
    const to   = this.opponent();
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

    // Swap.
    for (const idx of t.fromProps) this.properties.get(idx).ownerId = to.id;
    for (const idx of t.toProps)   this.properties.get(idx).ownerId = from.id;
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
    if (this.pendingAuction) return [];      // resolve auction first
    if (this.pendingTrade) return [];        // resolve trade first
    if (this.phase === PHASE.ROLL && this.dice.isDouble()) return []; // extra roll pending

    this.dice.resetStreak();
    this.dice.last = null;
    this.totalTurns += 1;
    this.currentPlayerIndex = 1 - this.currentPlayerIndex;
    if (this.currentPlayerIndex === 0) this.round += 1;

    // If the new current player owes a skip, consume it and pass back immediately.
    const events = [];
    if (this.current().skipNextTurn) {
      const skipper = this.current();
      skipper.skipNextTurn = false;
      events.push({ key: 'log.skipTurn', vars: { player: skipper.name } });
      this._log(events[0]);
      this.totalTurns += 1;
      this.currentPlayerIndex = 1 - this.currentPlayerIndex;
      if (this.currentPlayerIndex === 0) this.round += 1;
    }

    // Tick mortgages on the player who's about to play (Task 1).
    events.push(...this._tickMortgagesFor(this.current()));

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
      if (eff.amount >= 0) this.bank.pay(player, amount);
      else this.bank.charge(player, amount);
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
      if (total > 0) this.bank.charge(player, total);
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
    }

    // Card narrative comes first.
    events.unshift({ key: card.textKey, vars: cardVars });

    if (eff.type === 'move') {
      // Resolve whatever cell we landed on (could be another property/tax/etc).
      events.push(...this._resolveLanding(player));
    } else if (eff.type === 'jail') {
      this.phase = PHASE.END_TURN;
    }

    this._checkBankruptcy(player, events);
    return events;
  }

  // ── Bankruptcy / win ───────────────────────────────────────────────────────

  _checkBankruptcy(player, events) {
    if (player.money > 0) return;
    player.bankrupt = true;
    this.bankruptId = player.id;
    events.push({ key: 'log.bankrupt', vars: { player: player.name } });
    const winner = this.players.find(p => !p.bankrupt);
    if (winner) {
      this.winnerId = winner.id;
      this.phase = PHASE.GAME_OVER;
      events.push({ key: 'log.winner', vars: { player: winner.name } });
    }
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
    for (const p of data.properties) {
      engine.properties.set(p.cellIndex, Property.fromJSON(p));
    }
    engine.currentPlayerIndex = data.currentPlayerIndex;
    engine.winnerId = data.winnerId ?? null;
    engine.bankruptId = data.bankruptId ?? null;
    engine.lastLandingCell = data.lastLandingCell ?? null;
    engine.houseBank      = data.houseBank      ?? HOUSE_BANK_CAP;
    engine.hotelBank      = data.hotelBank      ?? HOTEL_BANK_CAP;
    engine.pendingTrade   = data.pendingTrade   ?? null;
    engine.pendingAuction = data.pendingAuction ?? null;
    engine.totalTurns     = data.totalTurns     ?? 0;
    return engine;
  }
}
