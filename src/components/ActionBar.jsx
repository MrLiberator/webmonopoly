/**
 * ActionBar — context-aware buttons. Shows exactly the actions that are
 * valid for the current phase + whose turn it is. When it's not my turn,
 * shows a passive "wait" label.
 *
 * The "Купити" button stays available for the entire turn:
 *   - in BUY phase           (the initial landing decision)
 *   - in END_TURN phase too  (so the player can mortgage a different lot
 *                              to afford this one and come back to buy)
 *
 * `rolling`  — true while the dice are animating; freezes all buttons.
 * `animating` — true while the token is hopping cell-by-cell; same effect.
 */

import { t } from '../i18n/index.js';
import { PHASE } from '../game/GameEngine.js';
import { cellAt, isBuyable } from '../game/Board.js';

export default function ActionBar({ engine, isMyTurn, rolling, animating, actions }) {
  const player = engine.current();

  // During any animation OR while a blocking modal is up — freeze.
  const blocking =
    rolling || animating ||
    engine.pendingTrade || engine.pendingAuction ||
    engine.pendingRoulette || engine.pendingTeleport ||
    engine.phase === PHASE.MUST_PAY;
  if (blocking) {
    return (
      <footer className="actionbar">
        <button className="primary" disabled>{t('actions.rolling')}</button>
      </footer>
    );
  }

  if (!isMyTurn) {
    return (
      <footer className="actionbar">
        <div className="action-hint">{t('actions.waiting')}</div>
      </footer>
    );
  }

  if (engine.phase === PHASE.ROLL) {
    if (player.isInJail()) {
      const canPay = player.money >= engine.jail.fee;
      const hasCard = !!player.jailFreeCard;
      return (
        <footer className="actionbar">
          <button className="primary" onClick={actions.rollDice}>
            {t('actions.rollForDoubles')}
          </button>
          {canPay && (
            <button onClick={actions.payToLeaveJail}>
              {t('actions.payJail')}
            </button>
          )}
          {hasCard && (
            <button onClick={actions.useJailCard}>
              {t('jailCard.useBtn')}
            </button>
          )}
        </footer>
      );
    }
    return (
      <footer className="actionbar">
        <button className="primary" onClick={actions.rollDice}>
          {t('actions.roll')}
        </button>
      </footer>
    );
  }

  // The cell the player is standing on — used in both BUY and END_TURN
  // to decide whether to show the "Купити за $X" button.
  const cell = cellAt(player.position);
  const propOnCell = engine.properties.get(cell.i);
  const isUnownedBuyable = isBuyable(cell) && !propOnCell;
  const canBuyHere = isUnownedBuyable && player.money >= cell.price;

  if (engine.phase === PHASE.BUY) {
    if (!isBuyable(cell)) return null;
    return (
      <footer className="actionbar">
        {canBuyHere && (
          <button className="primary" onClick={actions.buyProperty}>
            {t('property.buyBtn', { price: cell.price })}
          </button>
        )}
        <button
          className={canBuyHere ? '' : 'primary'}
          onClick={actions.skipPurchase}
        >
          {t('actions.skipBuy')}
        </button>
      </footer>
    );
  }

  if (engine.phase === PHASE.END_TURN) {
    return (
      <footer className="actionbar">
        {canBuyHere && (
          <button className="primary" onClick={actions.buyProperty}>
            {t('property.buyBtn', { price: cell.price })}
          </button>
        )}
        <button
          className={canBuyHere ? '' : 'primary'}
          onClick={actions.endTurn}
        >
          {t('actions.endTurn')}
        </button>
      </footer>
    );
  }

  return null;
}
