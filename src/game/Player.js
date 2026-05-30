/**
 * Player — pure state holder for one participant.
 * GameEngine owns two of these and mutates them via Bank, Dice, Jail, etc.
 */

import { BOARD_SIZE, JAIL_POSITION } from './Board.js';

export const PLAYER_COLORS = ['#4fc3f7', '#ef5350'];

// Default pieces used in classic mode (and as fallback in custom mode).
export const DEFAULT_PIECES = ['🦊', '🐧'];

// Hidden easter-egg: any name containing one of these gets the cat token.
const CAT_WORDS   = ['кіт', 'кішка', 'киця', 'кошеня', 'котик', 'cat', 'kitty'];
const DENYS_WORDS = ['denys', 'денис'];
const TANYA_WORDS = ['tanya', 'таня', 'тетяна', 'татяна'];

/**
 * Pick a player piece based on display name.
 *
 * Only the custom ("🥤 Наша Монополія") mode triggers name-based assignment;
 * pass { enabled: false } for the classic mode to keep the fallback piece.
 *
 * Rules (custom mode):
 *   - Cat easter egg wins over anything: кіт/кішка/cat/etc → 🐱  (never exposed in UI)
 *   - Otherwise: Denys → 🥤, Tanya → 👑
 *   - Anything else → `fallback`
 */
export function pieceForName(name, fallback = '🙂', { enabled = true } = {}) {
  if (!enabled || !name) return fallback;
  const lower = String(name).toLowerCase().trim();
  if (CAT_WORDS.some(w => lower.includes(w)))   return '🐱';
  if (DENYS_WORDS.some(w => lower.includes(w))) return '🥤';
  if (TANYA_WORDS.some(w => lower.includes(w))) return '👑';
  return fallback;
}

export class Player {
  constructor({ id, name, color, piece, money, startPosition = 0 }) {
    this.id = id;
    this.name = name;
    this.color = color;
    this.piece = piece || '🙂';
    this.money = money;
    this.position = startPosition;
    this.jailTurns = 0;
    this.bankrupt = false;
    // Chance card "business trip" sets this to skip the player's next roll.
    this.skipNextTurn = false;
  }

  isInJail() {
    return this.jailTurns > 0;
  }

  sendToJail() {
    this.position = JAIL_POSITION;
    this.jailTurns = 3;
  }

  releaseFromJail() {
    this.jailTurns = 0;
  }

  /** Advance forward N squares; return true iff the move crossed GO (position 0). */
  advance(steps) {
    const old = this.position;
    const raw = old + steps;
    this.position = ((raw % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;
    return steps > 0 && raw >= BOARD_SIZE;
  }

  /** Jump to an absolute square. Returns true if the jump crossed GO (forward). */
  jumpTo(index) {
    const passed = index < this.position && index !== this.position;
    this.position = ((index % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;
    return passed;
  }

  /** Liquid + asset wealth, used by the win screen. Computed from a property list. */
  netWorth(ownedProperties) {
    const propertyTotal = ownedProperties.reduce((sum, p) => sum + p.netValue(), 0);
    return this.money + propertyTotal;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      color: this.color,
      piece: this.piece,
      money: this.money,
      position: this.position,
      jailTurns: this.jailTurns,
      bankrupt: this.bankrupt,
      skipNextTurn: this.skipNextTurn,
    };
  }

  static fromJSON(data) {
    const p = new Player({
      id: data.id,
      name: data.name,
      color: data.color,
      piece: data.piece,
      money: data.money,
      startPosition: data.position ?? 0,
    });
    p.jailTurns = data.jailTurns ?? 0;
    p.bankrupt = data.bankrupt ?? false;
    p.skipNextTurn = data.skipNextTurn ?? false;
    return p;
  }
}
