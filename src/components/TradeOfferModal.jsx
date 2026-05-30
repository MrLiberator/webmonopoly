/**
 * TradeOfferModal — recipient's side. Shows the incoming pending trade
 * and offers Accept / Reject. The proposer sees a smaller status modal
 * with just a Cancel button (handled by the same component via `mode`).
 */

import { t } from '../i18n/index.js';
import {
  COLOR_HEX,
  BOARD_MODE,
  cellDisplayName,
} from '../game/Board.js';

export default function TradeOfferModal({
  engine,
  myPlayerId,
  greenSkin = 'cities',
  onAccept,
  onReject,
  onCancel,
}) {
  const trade = engine.pendingTrade;
  if (!trade) return null;

  const proposer = engine.playerById(trade.fromId);
  const recipient = engine.playerById(trade.toId);
  const boardMode = engine.boardMode ?? BOARD_MODE.CLASSIC;
  const amProposer  = myPlayerId === trade.fromId;
  const amRecipient = myPlayerId === trade.toId;

  return (
    <div className="modal-backdrop">
      <div className="modal trade-offer-modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">
          {amRecipient ? t('trade.incomingHeading') : t('trade.heading')}
        </h2>

        <p className="trade-side-label" style={{ color: proposer?.color }}>
          {t('trade.selfGives', { player: proposer?.name ?? '?' })}
        </p>
        <Bundle
          cash={trade.fromCash}
          propIds={trade.fromProps}
          engine={engine} greenSkin={greenSkin} boardMode={boardMode}
        />

        <p className="trade-side-label" style={{ color: recipient?.color, marginTop: 12 }}>
          {t('trade.selfWants', { player: proposer?.name ?? '?' })}
        </p>
        <Bundle
          cash={trade.toCash}
          propIds={trade.toProps}
          engine={engine} greenSkin={greenSkin} boardMode={boardMode}
        />

        <div className="modal-actions">
          {amRecipient && (
            <>
              <button onClick={onReject}>{t('trade.rejectBtn')}</button>
              <button className="primary" onClick={onAccept}>{t('trade.acceptBtn')}</button>
            </>
          )}
          {amProposer && (
            <>
              <p className="hint small" style={{ flex: 1, margin: 0 }}>
                {t('trade.pendingHint')}
              </p>
              <button onClick={onCancel}>{t('trade.cancelBtn')}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Bundle({ cash, propIds, engine, greenSkin, boardMode }) {
  const propEntries = (propIds || []).map(id => engine.properties.get(id)).filter(Boolean);
  if (!cash && propEntries.length === 0) {
    return <p className="hint small">{t('trade.emptyOffer')}</p>;
  }
  return (
    <div className="trade-bundle">
      {cash > 0 && <div className="trade-bundle-cash">💵 ${cash}</div>}
      {propEntries.length > 0 && (
        <ul className="trade-bundle-list">
          {propEntries.map(prop => {
            const color = prop.cell.color ? COLOR_HEX[prop.cell.color] : null;
            return (
              <li key={prop.cellIndex}>
                {color && <span className="trade-swatch" style={{ background: color }} />}
                {cellDisplayName(prop.cell, { greenSkin, boardMode })}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
