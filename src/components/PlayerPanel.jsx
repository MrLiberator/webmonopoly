import { t } from '../i18n/index.js';

export default function PlayerPanel({
  player,
  isCurrent,
  isMe,
  ownedCount,
  canTrade = false,
  onTrade,
}) {
  return (
    <div className={`player-panel${isCurrent ? ' current' : ''}`}>
      <div className="player-row">
        <span className="player-piece" style={{ background: player.color }}>
          {player.piece}
        </span>
        <span className="player-name">
          {player.name}
          {isMe && <span className="player-me">·{t('hud.turnYou')}</span>}
        </span>
      </div>
      <div className="player-row">
        <span className="player-balance">${player.money}</span>
        <span className="player-props">🏠 {ownedCount}</span>
        {player.jailTurns > 0 && <span className="player-jail">🚓</span>}
        {player.jailFreeCard && (
          <span className="player-jailcard" title={t('jailCard.useBtn')}>
            {t('jailCard.indicator')}
          </span>
        )}
        {canTrade && (
          <button className="trade-btn" onClick={onTrade}>
            {t('trade.btn')}
          </button>
        )}
      </div>
      {isCurrent && <div className="turn-indicator" />}
    </div>
  );
}
