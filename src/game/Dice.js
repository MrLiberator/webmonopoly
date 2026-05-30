/**
 * Dice — two d6, doubles tracking, 3-doubles-to-jail rule.
 * The engine consults `consecutiveDoubles` after each roll to decide
 * whether to grant another turn or send the player to jail.
 */

export class Dice {
  constructor() {
    this.last = null; // [a, b] | null
    this.consecutiveDoubles = 0;
  }

  roll(rng = Math.random) {
    const a = 1 + Math.floor(rng() * 6);
    const b = 1 + Math.floor(rng() * 6);
    this.last = [a, b];
    if (a === b) this.consecutiveDoubles += 1;
    else this.consecutiveDoubles = 0;
    return this.last;
  }

  total() {
    return this.last ? this.last[0] + this.last[1] : 0;
  }

  isDouble() {
    return this.last && this.last[0] === this.last[1];
  }

  /** Hit the threshold that triggers go-to-jail. Default: 3. */
  reachedJailThreshold(threshold = 3) {
    return this.consecutiveDoubles >= threshold;
  }

  resetStreak() {
    this.consecutiveDoubles = 0;
  }

  toJSON() {
    return { last: this.last, consecutiveDoubles: this.consecutiveDoubles };
  }

  static fromJSON(data) {
    const d = new Dice();
    d.last = data.last;
    d.consecutiveDoubles = data.consecutiveDoubles;
    return d;
  }
}
