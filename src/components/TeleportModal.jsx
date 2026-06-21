/**
 * TeleportModal — shown when engine.pendingTeleport is set (player landed
 * on cell 20 with PARKING_MODE.TELEPORT active).
 *
 * Pay a fixed fee to jump to the first cell of one of three sides
 * (the side you're currently on — the top, since you're on cell 20 —
 * is excluded). GO is never reachable.
 */

import { t } from '../i18n/index.js';
import {
  TELEPORT_SIDES,
} from '../game/GameEngine.js';
import {
  BOARD_MODE,
  cellAt,
  cellDisplayName,
} from '../game/Board.js';

// Cell 20 sits on the top edge; from there the player can only go to
// the bottom, left or right side. (The top side is the side they're on.)
const SIDE_OPTIONS = [
  { key: 'bottomSide', target: TELEPORT_SIDES.bottom },
  { key: 'leftSide',   target: TELEPORT_SIDES.left   },
  { key: 'rightSide',  target: TELEPORT_SIDES.right  },
];

export default function TeleportModal({
  engine, myPlayerId, greenSkin = 'cities', onPick, onPass,
}) {
  const pending = engine.pendingTeleport;
  if (!pending) return null;
  const amTraveler = pending.playerId === myPlayerId;
  const me = engine.playerById(myPlayerId);
  const boardMode = engine.boardMode ?? BOARD_MODE.CLASSIC;

  if (!amTraveler) {
    const traveler = engine.playerById(pending.playerId);
    return (
      <div className="modal-backdrop">
        <div className="modal teleport-modal">
          <h2 className="modal-title">🌀 {t('teleport.heading')}</h2>
          <p className="hint">{traveler?.piece} {traveler?.name}…</p>
        </div>
      </div>
    );
  }

  const canAfford = (me?.money ?? 0) >= pending.fee;

  return (
    <div className="modal-backdrop">
      <div className="modal teleport-modal">
        <h2 className="modal-title">🌀 {t('teleport.heading')}</h2>
        <p className="hint small">{t('teleport.intro', { fee: pending.fee })}</p>

        <div className="teleport-options">
          {SIDE_OPTIONS.map(opt => {
            const cell = cellAt(opt.target);
            const name = cellDisplayName(cell, { greenSkin, boardMode });
            return (
              <button
                key={opt.key}
                className="primary teleport-side"
                disabled={!canAfford}
                onClick={() => onPick(opt.target)}
              >
                <div className="teleport-side-label">{t(`teleport.${opt.key}`)}</div>
                <div className="teleport-side-cell">→ {name}</div>
              </button>
            );
          })}
        </div>

        <div className="modal-actions">
          <button onClick={onPass}>{t('teleport.passBtn')}</button>
        </div>
      </div>
    </div>
  );
}
