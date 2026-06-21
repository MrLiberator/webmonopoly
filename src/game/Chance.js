/**
 * Chance — shuffled deck of 16 fully-Ukrainian cards.
 * Two decks ship: CLASSIC and CUSTOM (selected by the room's boardMode).
 *
 * Each card carries a full sentence (textKey) and an effect to apply.
 *
 * Effect shapes (handled in GameEngine._applyChanceCard):
 *   { type: 'money',         amount: <int> }       — +/- from bank
 *   { type: 'moneyFromOther',amount: <int> }       — current player gains from opponent
 *   { type: 'moneyToOther',  amount: <int> }       — current player pays opponent
 *   { type: 'houseTax',      perHouse: <int>, perHotel: <int> } — pay bank based on builds
 *   { type: 'move',          to: <cellIndex> }     — jump (GO bonus if forward across 0)
 *   { type: 'jail' }                               — go directly to jail, no bonus
 *   { type: 'skipNextTurn' }                       — player skips next own turn
 *
 * Text placeholders supported: {player}, {currentPlayer}, {otherPlayer},
 * plus card-specific {amount}/{total} added by the engine.
 */

import { BOARD_MODE } from './Board.js';

const CLASSIC_DECK = [
  // 1. Other's birthday → pay opponent $50
  { id: 'birthday_other', textKey: 'chance.card01', effect: { type: 'moneyToOther', amount: 50 } },
  // 2. Tax audit → $75 per house + $120 per hotel
  { id: 'tax_audit',      textKey: 'chance.card02', effect: { type: 'houseTax', perHouse: 75, perHotel: 120 } },
  // 3. Found cash → +$100
  { id: 'found_cash',     textKey: 'chance.card03', effect: { type: 'money', amount: 100 } },
  // 4. Street repairs → $40 per house + $115 per hotel
  { id: 'street_repairs', textKey: 'chance.card04', effect: { type: 'houseTax', perHouse: 40, perHotel: 115 } },
  // 5. Dividends → +$50
  { id: 'dividends',      textKey: 'chance.card05', effect: { type: 'money', amount: 50 } },
  // 6. Traffic fine → -$100
  { id: 'traffic_fine',   textKey: 'chance.card06', effect: { type: 'money', amount: -100 } },
  // 7. Beauty contest → +$150
  { id: 'beauty_prize',   textKey: 'chance.card07', effect: { type: 'money', amount: 150 } },
  // 8. Won card game → +$250 from opponent
  { id: 'cards_win',      textKey: 'chance.card08', effect: { type: 'moneyFromOther', amount: 250 } },
  // 9. Medical bill → -$100
  { id: 'medical',        textKey: 'chance.card09', effect: { type: 'money', amount: -100 } },
  // 10. Advance to GO and collect $200
  { id: 'advance_go',     textKey: 'chance.card10', effect: { type: 'move', to: 0 } },
  // 11. Straight to jail
  { id: 'go_to_jail',     textKey: 'chance.card11', effect: { type: 'jail' } },
  // 12. University fund → -$150
  { id: 'university',     textKey: 'chance.card12', effect: { type: 'money', amount: -150 } },
  // 13. Insurance payout → +$100
  { id: 'insurance',      textKey: 'chance.card13', effect: { type: 'money', amount: 100 } },
  // 14. Stock sale → +$200
  { id: 'stocks',         textKey: 'chance.card14', effect: { type: 'money', amount: 200 } },
  // 15. Neighbours pooled → +$100 from opponent
  { id: 'neighbours',     textKey: 'chance.card15', effect: { type: 'moneyFromOther', amount: 100 } },
  // 16. Business trip → skip next turn
  { id: 'business_trip',  textKey: 'chance.card16', effect: { type: 'skipNextTurn' } },
  // 17. Get-out-of-jail-free — stored on the player, used later
  { id: 'jail_free',      textKey: 'jailCard.chance.classic', effect: { type: 'keepJailCard' } },
];

const CUSTOM_DECK = [
  // 1. HP marathon: pay other $50 for company
  { id: 'cust_hp_marathon', textKey: 'chance.custom.card01', effect: { type: 'moneyToOther',   amount: 50  } },
  // 2. Tax audit
  { id: 'cust_tax_audit',   textKey: 'chance.custom.card02', effect: { type: 'houseTax',       perHouse: 75, perHotel: 120 } },
  // 3. Found a Monster in the bushes
  { id: 'cust_found_can',   textKey: 'chance.custom.card03', effect: { type: 'money',          amount: 100 } },
  // 4. Cat repairs
  { id: 'cust_cat_damage',  textKey: 'chance.custom.card04', effect: { type: 'houseTax',       perHouse: 40, perHotel: 115 } },
  // 5. Bank stipend
  { id: 'cust_stipend',     textKey: 'chance.custom.card05', effect: { type: 'money',          amount: 50  } },
  // 6. Speeding on a Porsche
  { id: 'cust_speeding',    textKey: 'chance.custom.card06', effect: { type: 'money',          amount: -100 } },
  // 7. Project graded A+
  { id: 'cust_project_a',   textKey: 'chance.custom.card07', effect: { type: 'money',          amount: 150 } },
  // 8. Sushi championship
  { id: 'cust_sushi_champ', textKey: 'chance.custom.card08', effect: { type: 'moneyFromOther', amount: 250 } },
  // 9. Extra algorithms exam
  { id: 'cust_extra_exam',  textKey: 'chance.custom.card09', effect: { type: 'money',          amount: -100 } },
  // 10. Back to START
  { id: 'cust_back_to_go',  textKey: 'chance.custom.card10', effect: { type: 'move',           to: 0 } },
  // 11. Uchiha teleport to the Castle
  { id: 'cust_uchiha',      textKey: 'chance.custom.card11', effect: { type: 'jail' } },
  // 12. Semester tuition
  { id: 'cust_tuition',     textKey: 'chance.custom.card12', effect: { type: 'money',          amount: -150 } },
  // 13. Monster sponsorship
  { id: 'cust_monster_pkg', textKey: 'chance.custom.card13', effect: { type: 'money',          amount: 100 } },
  // 14. Sold manga collection
  { id: 'cust_manga_sold',  textKey: 'chance.custom.card14', effect: { type: 'money',          amount: 200 } },
  // 15. Other's birthday gift
  { id: 'cust_bday_other',  textKey: 'chance.custom.card15', effect: { type: 'moneyToOther',   amount: 100 } },
  // 16. GTR won't start — skip next turn
  { id: 'cust_gtr_dead',    textKey: 'chance.custom.card16', effect: { type: 'skipNextTurn' } },
  // 17. Get-out-of-jail-free — stored on the player, used later
  { id: 'cust_jail_free',   textKey: 'jailCard.chance.custom',  effect: { type: 'keepJailCard' } },
];

export const CHANCE_DECKS = {
  [BOARD_MODE.CLASSIC]: CLASSIC_DECK,
  [BOARD_MODE.CUSTOM]:  CUSTOM_DECK,
};

function defaultDeckFor(mode) {
  return CHANCE_DECKS[mode] || CLASSIC_DECK;
}

export class Chance {
  /**
   * `mode`: which deck to seed from when no explicit `deck` is given.
   * `deck`: pass a serialized deck (from fromJSON) to preserve shuffle order.
   */
  constructor({ mode = BOARD_MODE.CLASSIC, deck = null } = {}) {
    this.mode  = mode;
    this.deck  = [...(deck || defaultDeckFor(mode))];
    this.index = 0;
    if (!deck) this.shuffle(); // only shuffle a fresh deck; preserve restored order
  }

  shuffle(rng = Math.random) {
    for (let i = this.deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
    }
    this.index = 0;
  }

  draw() {
    if (this.deck.length === 0) return null;
    const card = this.deck[this.index];
    this.index = (this.index + 1) % this.deck.length;
    return card;
  }

  toJSON() {
    return { mode: this.mode, deck: this.deck, index: this.index };
  }

  static fromJSON(data) {
    const mode = data?.mode ?? BOARD_MODE.CLASSIC;
    const c = new Chance({ mode, deck: data?.deck });
    c.index = data?.index ?? 0;
    return c;
  }
}
