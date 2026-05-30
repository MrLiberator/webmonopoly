import { t } from '../i18n/index.js';

export default function WinnerScreen({ engine, myPlayerId, onNewGame }) {
  const winner = engine.playerById(engine.winnerId);
  const loser  = engine.players.find(p => p.id !== winner?.id);
  const youWon = winner?.id === myPlayerId;

  const winnerWorth = winner ? winner.netWorth(engine.ownedBy(winner.id)) : 0;
  const loserWorth  = loser  ? loser.netWorth(engine.ownedBy(loser.id))  : 0;

  return (
    <div className="overlay">
      <div className="card winner-card">
        <h1 className="title">{t('winner.heading')}</h1>
        <div className="winner-trophy">🏆</div>
        <p className="winner-name" style={{ color: winner?.color }}>
          {winner?.piece} {winner?.name}
        </p>
        <p className="hint">
          {youWon ? t('winner.youWon') : t('winner.youLost')}
        </p>

        {/* Stats */}
        <div className="winner-stats">
          <h3 className="stats-heading">{t('winner.statsHeading')}</h3>
          <div className="modal-row">
            <span>{t('winner.rounds')}</span>
            <strong>{engine.round}</strong>
          </div>
          {winner && (
            <div className="modal-row" style={{ color: winner.color }}>
              <span>{winner.piece} {winner.name}</span>
              <strong>${winnerWorth}</strong>
            </div>
          )}
          {loser && (
            <div className="modal-row" style={{ color: loser.color }}>
              <span>{loser.piece} {loser.name}</span>
              <strong>${loserWorth}</strong>
            </div>
          )}
          {engine.bankruptId && loser && (
            <p className="small hint">{t('winner.bankrupt', { player: loser.name })}</p>
          )}
        </div>

        <button className="primary block" onClick={onNewGame}>
          {t('winner.newGameBtn')}
        </button>
      </div>
    </div>
  );
}
