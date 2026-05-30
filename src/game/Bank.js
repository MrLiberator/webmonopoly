/**
 * Bank — every money transaction goes through here.
 * Keeping it centralised makes it trivial to add audit logs, animations,
 * or rule tweaks (e.g. free-parking jackpot) without touching the engine.
 */

export class Bank {
  constructor({ goBonus = 200 } = {}) {
    this.goBonus = goBonus;
  }

  payGoBonus(player) {
    player.money += this.goBonus;
    return this.goBonus;
  }

  /** Move money from `from` to `to`. Both can be `null` (the bank itself). */
  transfer(from, to, amount) {
    if (amount <= 0) return 0;
    if (from) from.money -= amount;
    if (to) to.money += amount;
    return amount;
  }

  charge(player, amount) {
    return this.transfer(player, null, amount);
  }

  pay(player, amount) {
    return this.transfer(null, player, amount);
  }

  /** Can the player afford `amount`? Used before risky purchases. */
  canAfford(player, amount) {
    return player.money >= amount;
  }

  toJSON() {
    return { goBonus: this.goBonus };
  }

  static fromJSON(data) {
    return new Bank({ goBonus: data?.goBonus ?? 200 });
  }
}
