/**
 * TradeModal — proposer's side. Lets the current player pick:
 *   - which of their own properties to offer  (left)
 *   - how much cash they're willing to give
 *   - which of the opponent's properties they want
 *   - how much cash they're asking for
 *
 * Restrictions (engine-enforced too):
 *   - Mortgaged properties are excluded.
 *   - Properties with houses/hotels are excluded.
 *
 * Submit fires `onPropose({ fromCash, toCash, fromProps, toProps })` and the
 * caller is expected to close this modal on success.
 */

import { useMemo, useState } from 'react';
import { t } from '../i18n/index.js';
import {
  COLOR_HEX,
  BOARD_MODE,
  cellDisplayName,
} from '../game/Board.js';

export default function TradeModal({
  engine,
  myPlayerId,
  greenSkin = 'cities',
  onPropose,
  onCancel,
}) {
  const me = engine.playerById(myPlayerId);
  // 3–4 players: choose who to trade with (defaults to the next player).
  const partners = engine.players.filter(p => !p.bankrupt && p.id !== myPlayerId);
  const [partnerId, setPartnerId] = useState(partners[0]?.id ?? null);
  const opponent = partners.find(p => p.id === partnerId) || partners[0];
  const boardMode = engine.boardMode ?? BOARD_MODE.CLASSIC;

  const ownedByMe       = useMemo(() => tradeableProps(engine, me?.id),       [engine, me?.id]);
  const ownedByOpponent = useMemo(() => tradeableProps(engine, opponent?.id), [engine, opponent?.id]);

  const [fromCash, setFromCash] = useState(0);
  const [toCash,   setToCash]   = useState(0);
  const [fromIds, setFromIds]   = useState(new Set());
  const [toIds,   setToIds]     = useState(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  const toggle = (set, setSet, id) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSet(next);
  };

  const empty =
    fromIds.size === 0 && toIds.size === 0 &&
    Number(fromCash) === 0 && Number(toCash) === 0;

  const canSubmit =
    !empty &&
    Number(fromCash) >= 0 &&
    Number(toCash)   >= 0 &&
    Number(fromCash) <= (me?.money ?? 0);

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal trade-modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">{t('trade.heading')} 🤝</h2>

        {partners.length > 1 && (
          <div className="setting-options trade-partners">
            {partners.map(p => (
              <button
                key={p.id}
                className={`option-btn${p.id === opponent?.id ? ' selected' : ''}`}
                onClick={() => { setPartnerId(p.id); setToIds(new Set()); setToCash(0); }}
              >
                {p.piece} {p.name}
              </button>
            ))}
          </div>
        )}

        <div className="trade-grid">
          {/* MINE */}
          <section>
            <div className="trade-side-label" style={{ color: me?.color }}>
              {me?.piece} {me?.name} — {t('trade.mineLabel')}
            </div>

            <label className="trade-cash-label">{t('trade.cashLabel')}</label>
            <input
              type="number" min={0} max={me?.money ?? 0}
              value={fromCash}
              onChange={(e) => setFromCash(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
            />

            <div className="trade-props-label">{t('trade.propsLabel')}</div>
            <PropertyChecklist
              list={ownedByMe} boardMode={boardMode} greenSkin={greenSkin}
              selected={fromIds} onToggle={(id) => toggle(fromIds, setFromIds, id)}
            />
          </section>

          {/* THEIRS */}
          <section>
            <div className="trade-side-label" style={{ color: opponent?.color }}>
              {opponent?.piece} {opponent?.name} — {t('trade.theirsLabel')}
            </div>

            <label className="trade-cash-label">{t('trade.cashLabel')}</label>
            <input
              type="number" min={0} max={opponent?.money ?? 0}
              value={toCash}
              onChange={(e) => setToCash(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
            />

            <div className="trade-props-label">{t('trade.propsLabel')}</div>
            <PropertyChecklist
              list={ownedByOpponent} boardMode={boardMode} greenSkin={greenSkin}
              selected={toIds} onToggle={(id) => toggle(toIds, setToIds, id)}
            />
          </section>
        </div>

        <p className="hint small">{t('trade.mortgagedExcluded')} · {t('trade.builtExcluded')}</p>
        {submitError && (
          <p className="error small">{t('errors.cantBuy')}</p>
        )}

        <div className="modal-actions">
          <button onClick={onCancel} disabled={submitting}>{t('trade.cancelBtn')}</button>
          <button
            className="primary"
            disabled={!canSubmit || submitting}
            onClick={async () => {
              setSubmitError(false);
              setSubmitting(true);
              const ok = await onPropose({
                toId: opponent?.id,
                fromCash: Number(fromCash) || 0,
                toCash:   Number(toCash)   || 0,
                fromProps: [...fromIds],
                toProps:   [...toIds],
              });
              setSubmitting(false);
              if (!ok) setSubmitError(true);
              // If success, the parent unmounts this modal via pendingTrade state.
            }}
          >
            {submitting ? '…' : t('trade.proposeBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}

function tradeableProps(engine, ownerId) {
  if (ownerId == null) return [];
  return [...engine.properties.values()]
    .filter(p => p.ownerId === ownerId && !p.mortgaged && (p.houses ?? 0) === 0)
    .map(p => ({ cellIndex: p.cellIndex, cell: p.cell }));
}

function PropertyChecklist({ list, boardMode, greenSkin, selected, onToggle }) {
  if (!list.length) {
    return <p className="hint small">{t('trade.noProperties')}</p>;
  }
  return (
    <ul className="trade-checklist">
      {list.map(({ cellIndex, cell }) => {
        const color = cell.color ? COLOR_HEX[cell.color] : null;
        const label = cellDisplayName(cell, { greenSkin, boardMode });
        const checked = selected.has(cellIndex);
        return (
          <li key={cellIndex}>
            <label className={`trade-row${checked ? ' selected' : ''}`}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(cellIndex)}
              />
              {color && <span className="trade-swatch" style={{ background: color }} />}
              <span className="trade-name">{label}</span>
              {cell.price != null && <span className="trade-price">${cell.price}</span>}
            </label>
          </li>
        );
      })}
    </ul>
  );
}
