/**
 * RouletteModal — shown when engine.pendingRoulette is set (player landed
 * on cell 20 with PARKING_MODE.ROULETTE active).
 *
 * Rules:
 *   - Pick 1..3 numbers from 1–6
 *   - Enter a bet (≥1, ≤ player.money)
 *   - Spin → engine rolls 1 die, payout per multiplier
 *
 * The non-active player sees the modal too but with a waiting state.
 */

import { useState } from 'react';
import { t } from '../i18n/index.js';

export default function RouletteModal({ engine, myPlayerId, onSpin, onPass }) {
  const pending = engine.pendingRoulette;
  if (!pending) return null;
  const me = engine.playerById(myPlayerId);
  const amBettor = pending.playerId === myPlayerId;

  const [bet, setBet]     = useState(10);
  const [picks, setPicks] = useState(new Set());

  if (!amBettor) {
    const bettor = engine.playerById(pending.playerId);
    return (
      <div className="modal-backdrop">
        <div className="modal roulette-modal">
          <h2 className="modal-title">🎲 {t('roulette.heading')}</h2>
          <p className="hint">{bettor?.piece} {bettor?.name}…</p>
          <p className="hint small">{t('trade.pendingHint')}</p>
        </div>
      </div>
    );
  }

  const togglePick = (n) => {
    const next = new Set(picks);
    if (next.has(n)) next.delete(n);
    else if (next.size < 3) next.add(n);
    setPicks(next);
  };

  const validBet = bet >= 1 && bet <= (me?.money ?? 0);
  const validPick = picks.size >= 1 && picks.size <= 3;
  const canSpin = validBet && validPick;
  const multiplier = picks.size === 1 ? 2 : picks.size === 2 ? 1.5 : picks.size === 3 ? 1 : 0;

  return (
    <div className="modal-backdrop">
      <div className="modal roulette-modal">
        <h2 className="modal-title">🎲 {t('roulette.heading')}</h2>
        <p className="hint small">{t('roulette.intro')}</p>

        <label className="trade-cash-label">{t('roulette.betLabel')}</label>
        <input
          type="number" min={1} max={me?.money ?? 0}
          value={bet}
          onChange={(e) => setBet(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
        />

        <label className="trade-cash-label">{t('roulette.pickLabel')}</label>
        <div className="roulette-picks">
          {[1, 2, 3, 4, 5, 6].map(n => (
            <button
              key={n}
              className={`pick-btn${picks.has(n) ? ' selected' : ''}`}
              onClick={() => togglePick(n)}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="hint small">{t('roulette.payoutsHint')}</p>
        {picks.size > 0 && validBet && (
          <p className="hint">
            → ×{multiplier} = ${Math.floor(bet * multiplier)}
          </p>
        )}
        {picks.size > 3 && (
          <p className="error small">{t('roulette.tooManyPicks')}</p>
        )}

        <div className="modal-actions">
          <button onClick={onPass}>{t('roulette.passBtn')}</button>
          <button
            className="primary"
            disabled={!canSpin}
            onClick={() => onSpin(bet, [...picks])}
          >
            {t('roulette.spinBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
