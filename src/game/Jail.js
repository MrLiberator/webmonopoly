/**
 * Jail — encapsulates the jail rules.
 * Toggle the whole mechanic off by passing `enabled: false` to the engine.
 *
 * On entering jail: player.jailTurns = 3.
 * On their turn while jailed:
 *   - rolling a double → free, then move by the doubles
 *   - paying the fee → free, then roll normally
 *   - jailTurns counts down; on 0 they roll for free
 */

export const JAIL_FEE = 50;

export class Jail {
  constructor({ fee = JAIL_FEE, enabled = true } = {}) {
    this.fee = fee;
    this.enabled = enabled;
  }

  /** Called when player lands on GO_TO_JAIL or rolls 3 doubles. */
  imprison(player) {
    if (!this.enabled) return;
    player.sendToJail();
  }

  /** Player pays cash to leave. Returns true if release succeeded. */
  payToLeave(player, bank) {
    if (!player.isInJail()) return false;
    if (player.money < this.fee) return false;
    bank.charge(player, this.fee);
    player.releaseFromJail();
    return true;
  }

  /** Player rolled doubles while in jail. */
  releaseOnDoubles(player) {
    if (!player.isInJail()) return false;
    player.releaseFromJail();
    return true;
  }

  /** Called at end of a jailed player's turn when they did NOT escape. */
  tickDown(player) {
    if (!player.isInJail()) return;
    player.jailTurns = Math.max(0, player.jailTurns - 1);
  }

  toJSON() {
    return { fee: this.fee, enabled: this.enabled };
  }

  static fromJSON(data) {
    return new Jail({ fee: data?.fee ?? JAIL_FEE, enabled: data?.enabled ?? true });
  }
}
