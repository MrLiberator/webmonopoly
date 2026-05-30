/**
 * AuctionModal — appears for both players when an auction is in progress
 * (engine.pendingAuction is non-null). Each player submits one bid (or pass).
 *
 * The engine auto-resolves once both have submitted; once resolved the
 * pendingAuction goes null and this modal unmounts.
 */

import { useState } from 'react';
import { t } from '../i18n/index.js';
import { AUCTION_MIN_BID } from '../game/GameEngine.js';
import {
  BOARD_MODE,
  cellAt,
  cellDisplayName,
} from '../game/Board.js';

export default function AuctionModal({
  engine,
  myPlayerId,
  greenSkin = 'cities',
  onBid,        // (amount: number) => void   — amount 0 = pass
}) {
  const auction = engine.pendingAuction;
  if (!auction) return null;

  const cell = cellAt(auction.cellIndex);
  const name = cellDisplayName(cell, {
    greenSkin,
    boardMode: engine.boardMode ?? BOARD_MODE.CLASSIC,
  });
  const me = engine.playerById(myPlayerId);
  const hasBid = auction.bids[myPlayerId] != null;
  const opponent = engine.players.find(p => p.id !== myPlayerId);
  const opponentBid = opponent ? auction.bids[opponent.id] != null : false;

  const [bid, setBid] = useState(AUCTION_MIN_BID);

  return (
    <div className="modal-backdrop">
      <div className="modal auction-modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">🪙 {t('auction.heading')}</h2>
        <div className="modal-row">
          <span>{t('auction.onCell', { cell: name })}</span>
        </div>
        <p className="hint small">{t('auction.minBid')}</p>

        {hasBid ? (
          <p className="hint">{t('auction.waitingForOther')}</p>
        ) : (
          <>
            <label className="trade-cash-label">{t('auction.yourBidLabel')}</label>
            <input
              type="number"
              min={AUCTION_MIN_BID}
              max={me?.money ?? 0}
              value={bid}
              onChange={(e) => setBid(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
            />
            <div className="modal-actions">
              <button onClick={() => onBid(0)}>{t('auction.passBtn')}</button>
              <button
                className="primary"
                disabled={bid < AUCTION_MIN_BID || bid > (me?.money ?? 0)}
                onClick={() => onBid(bid)}
              >
                {t('auction.placeBidBtn')} (${bid})
              </button>
            </div>
          </>
        )}

        {hasBid && (
          <p className="hint small">
            {opponentBid ? '…' : t('auction.waitingForOther')}
          </p>
        )}
      </div>
    </div>
  );
}
