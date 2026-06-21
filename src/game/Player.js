/**
 * Player — pure state holder for one participant.
 * GameEngine owns two of these and mutates them via Bank, Dice, Jail, etc.
 */

import { BOARD_SIZE, JAIL_POSITION } from './Board.js';

export const PLAYER_COLORS = ['#4fc3f7', '#ef5350'];

// Default pieces used in classic mode (and as fallback in custom mode).
export const DEFAULT_PIECES = ['🦊', '🐧'];

// ── Easter-egg name → piece map (Task 8) ───────────────────────────────────
// Case-insensitive SUBSTRING match against the player's display name.
// Order matters — first rule that matches wins.
// Substrings work across languages (Ukrainian / English / Romansh / mixed).
const PIECE_RULES = [
  // Cats — hidden Easter egg, never advertised in the UI
  { piece: '🐱',  words: ['кіт', 'кішка', 'киця', 'кошеня', 'котик', 'cat', 'kitty', 'мяу', 'мур'] },
  { piece: '🥤',  words: ['denys', 'денис', 'ден', 'den', 'діня'] },
  { piece: '👑',  words: ['tanya', 'таня', 'тетяна', 'татяна', 'tannya', 'tvvorcha', 'tvorcha'] },
  { piece: '🐶',  words: ['dog', 'пес', 'песик', 'барбос', 'puppy'] },
  { piece: '🐉',  words: ['dragon', 'дракон', 'змій', 'drago'] },
  { piece: '🏴‍☠️', words: ['pirate', 'пірат', 'корсар', 'pirat'] },
  { piece: '🥷',  words: ['ninja', 'ніндзя', 'шиноbi', 'shinobi', 'нінжа'] },
  { piece: '🧙',  words: ['wizard', 'маг', 'чарівник', 'mage'] },
  { piece: '👸',  words: ['princess', 'принцеса', 'королева', 'queen'] },
  { piece: '🤴',  words: ['king', 'король', 'rei'] },
  { piece: '👻',  words: ['ghost', 'привид', 'фантом'] },
  { piece: '🤖',  words: ['robot', 'робот', 'bot'] },
];

/**
 * Pick a player piece based on display name.
 *
 * Only the custom ("🥤 Наша Монополія") mode triggers name-based assignment;
 * pass { enabled: false } for the classic mode to keep the fallback piece.
 *
 * Match rule: case-insensitive substring against any rule's `words` list.
 * First match wins. Cats trump everything (kept first in PIECE_RULES).
 */
export function pieceForName(name, fallback = '🙂', { enabled = true } = {}) {
  if (!enabled || !name) return fallback;
  const lower = String(name).toLowerCase().trim();
  for (const { piece, words } of PIECE_RULES) {
    if (words.some(w => lower.includes(w))) return piece;
  }
  return fallback;
}

// Manual avatar palette for the StartScreen picker (Task 8, second half).
// Always shown — name-based piece is the default; tapping one of these
// overrides it for the next created/joined game.
export const PIECE_PALETTE = ['🦊', '🐧', '🐱', '🥤', '👑', '🐶', '🐉', '🥷'];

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
    // Holds a single get-out-of-jail-free card from the Chance deck (Task 5).
    this.jailFreeCard = false;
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
      jailFreeCard: this.jailFreeCard,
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
    p.jailFreeCard = data.jailFreeCard ?? false;
    return p;
  }
}
