import { useState } from 'react';
import { useTelegram } from '../hooks/useTelegram.js';
import { useSettings } from '../hooks/useSettings.js';
import { PHASE } from '../game/GameEngine.js';
import Board from './Board.jsx';
import PlayerPanel from './PlayerPanel.jsx';
import EventLog from './EventLog.jsx';
import DiceDisplay from './DiceDisplay.jsx';
import ActionBar from './ActionBar.jsx';
import PropertyModal from './PropertyModal.jsx';
import SettingsPanel from './SettingsPanel.jsx';
import TradeModal from './TradeModal.jsx';
import TradeOfferModal from './TradeOfferModal.jsx';
import AuctionModal from './AuctionModal.jsx';

export default function GameScreen({
  engine,
  myPlayerId,
  isMyTurn,
  rolling,
  animating,
  animPositions,
  cinematicLines = [],
  actions,
}) {
  const { haptic, notify } = useTelegram();
  const settings = useSettings();
  const [modalCell,     setModalCell]     = useState(null);
  const [showSettings,  setShowSettings]  = useState(false);
  const [showTradeForm, setShowTradeForm] = useState(false);

  const wrapAction = (fn, hapticStyle = 'light') => async (...args) => {
    haptic(hapticStyle);
    const events = await fn(...args);
    if (events?.some(e => e.key === 'log.winner'))   notify('success');
    if (events?.some(e => e.key === 'log.bankrupt'))  notify('warning');
    return events;
  };

  // ── Pending trade gating ──────────────────────────────────────────────────
  // If a trade is pending and I'm the recipient, show the offer modal.
  // If I'm the proposer, show the "waiting" version of the same modal.
  const pendingTrade = engine.pendingTrade;
  const pendingAuction = engine.pendingAuction;
  const iHaveBid = pendingAuction
    ? pendingAuction.bids[myPlayerId] != null
    : false;

  // Trade button is shown on my own panel during my turn, IF there's no
  // pending trade or auction already in play.
  const canStartTrade =
    isMyTurn &&
    engine.phase !== PHASE.GAME_OVER &&
    engine.phase !== PHASE.WAITING &&
    !pendingTrade && !pendingAuction;

  return (
    <div className="app">
      <header className="hud">
        {engine.players.map((p) => (
          <PlayerPanel
            key={p.id}
            player={p}
            isCurrent={engine.current().id === p.id}
            isMe={p.id === myPlayerId}
            ownedCount={engine.ownedBy(p.id).length}
            canTrade={canStartTrade && p.id === myPlayerId}
            onTrade={() => setShowTradeForm(true)}
          />
        ))}
        <button
          className="settings-btn"
          aria-label="Налаштування"
          onClick={() => setShowSettings(true)}
        >
          ⚙️
        </button>
      </header>

      <div className="board-wrap">
        <Board
          engine={engine}
          animPositions={animPositions}
          onCellTap={(cellIndex) => setModalCell(cellIndex)}
        >
          <div className="board-center">
            <DiceDisplay dice={engine.dice} rolling={rolling} />
            <EventLog log={engine.log} extraEntries={cinematicLines} />
          </div>
        </Board>
      </div>

      <ActionBar
        engine={engine}
        isMyTurn={isMyTurn}
        rolling={rolling}
        animating={animating}
        actions={{
          rollDice:       wrapAction(actions.rollDice, 'medium'),
          buyProperty:    wrapAction(actions.buyProperty, 'rigid'),
          skipPurchase:   wrapAction(actions.skipPurchase, 'light'),
          endTurn:        wrapAction(actions.endTurn, 'light'),
          payToLeaveJail: wrapAction(actions.payToLeaveJail, 'medium'),
        }}
      />

      {modalCell != null && (
        <PropertyModal
          cellIndex={modalCell}
          engine={engine}
          myPlayerId={myPlayerId}
          isMyTurn={isMyTurn}
          greenSkin={settings.greenSkin}
          onClose={() => setModalCell(null)}
          onBuyHouse={(idx)    => { haptic('medium'); actions.buyHouse(idx); }}
          onSellHouse={(idx)   => { haptic('medium'); actions.sellHouse(idx); }}
          onMortgage={(idx)    => { haptic('light');  actions.mortgageProperty(idx); }}
          onUnmortgage={(idx)  => { haptic('medium'); actions.unmortgageProperty(idx); }}
        />
      )}

      {showSettings && (
        <SettingsPanel
          settings={settings}
          boardMode={engine.boardMode}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Trade compose (my own initiation) */}
      {showTradeForm && !pendingTrade && (
        <TradeModal
          engine={engine}
          myPlayerId={myPlayerId}
          greenSkin={settings.greenSkin}
          onCancel={() => setShowTradeForm(false)}
          onPropose={async (offer) => {
            haptic('medium');
            const events = await actions.proposeTrade(offer);
            // Engine returns events on success, [] on silent validation reject.
            // Only close compose modal on success — otherwise let the user fix it.
            const ok = Array.isArray(events) && events.length > 0;
            if (ok) setShowTradeForm(false);
            return ok;
          }}
        />
      )}

      {/* Pending trade: recipient sees decision modal; proposer sees waiting */}
      {pendingTrade && (
        <TradeOfferModal
          engine={engine}
          myPlayerId={myPlayerId}
          greenSkin={settings.greenSkin}
          onAccept={() => { haptic('success'); actions.acceptTrade(); }}
          onReject={() => { haptic('warning'); actions.rejectTrade(); }}
          onCancel={() => { haptic('light');   actions.cancelTrade(); }}
        />
      )}

      {/* Auction — both players bid */}
      {pendingAuction && (
        <AuctionModal
          engine={engine}
          myPlayerId={myPlayerId}
          greenSkin={settings.greenSkin}
          onBid={(amount) => {
            haptic('medium');
            actions.submitAuctionBid(amount);
          }}
        />
      )}
    </div>
  );
}
