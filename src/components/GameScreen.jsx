import { useState } from 'react';
import { useTelegram } from '../hooks/useTelegram.js';
import { useSettings } from '../hooks/useSettings.js';
import { PHASE, PARKING_MODE } from '../game/GameEngine.js';
import { t } from '../i18n/index.js';
import Board from './Board.jsx';
import PlayerPanel from './PlayerPanel.jsx';
import EventLog from './EventLog.jsx';
import DiceDisplay from './DiceDisplay.jsx';
import ActionBar from './ActionBar.jsx';
import PropertyModal from './PropertyModal.jsx';
import TradeModal from './TradeModal.jsx';
import TradeOfferModal from './TradeOfferModal.jsx';
import AuctionModal from './AuctionModal.jsx';
import MustPayModal from './MustPayModal.jsx';
import RouletteModal from './RouletteModal.jsx';
import TeleportModal from './TeleportModal.jsx';
import RentToast from './RentToast.jsx';

export default function GameScreen({
  engine,
  myPlayerId,
  isMyTurn,
  rolling,
  animating,
  animPositions,
  cinematicLines = [],
  rentToast,
  onDismissRentToast,
  actions,
}) {
  const { haptic, notify } = useTelegram();
  const settings = useSettings();
  const [modalCell,     setModalCell]     = useState(null);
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
      {/* Hot-seat: when someone other than the current player must decide
          (trade offer, auction bid), tell the table who takes the device. */}
      {engine.phase !== PHASE.GAME_OVER && myPlayerId != null &&
        myPlayerId !== engine.current().id && (() => {
          const actor = engine.playerById(myPlayerId);
          return actor ? (
            <div className="handoff-pill" style={{ borderColor: actor.color }}>
              {t('game.passDevice', { player: `${actor.piece} ${actor.name}` })}
            </div>
          ) : null;
        })()}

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
      </header>

      <div className="board-wrap">
        <Board
          engine={engine}
          myPlayerId={myPlayerId}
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
          useJailCard:    wrapAction(actions.useJailCard, 'success'),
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
          key={myPlayerId}
          engine={engine}
          myPlayerId={myPlayerId}
          greenSkin={settings.greenSkin}
          onBid={(amount) => {
            haptic('medium');
            actions.submitAuctionBid(amount);
          }}
        />
      )}

      {/* MUST_PAY — current player must liquidate or concede (v1.1 Task 1) */}
      {engine.phase === PHASE.MUST_PAY && engine.debt && (
        <MustPayModal
          engine={engine}
          myPlayerId={myPlayerId}
          onOpenSellMortgage={() => {
            // Open the modal on a property the indebted player owns — pick first.
            const owned = engine.ownedBy(myPlayerId);
            if (owned[0]) setModalCell(owned[0].cellIndex);
          }}
          onOpenTrade={() => setShowTradeForm(true)}
          onTryPay={() => { haptic('success'); actions.tryPayDebt(); }}
          onConcede={() => { haptic('warning'); actions.concedeBankruptcy(); }}
        />
      )}

      {/* Roulette (v1.1 Task 9c) */}
      {engine.pendingRoulette && (
        <RouletteModal
          engine={engine}
          myPlayerId={myPlayerId}
          onSpin={(bet, picks) => { haptic('medium'); actions.submitRouletteBet(bet, picks); }}
          onPass={() => { haptic('light'); actions.passRoulette(); }}
        />
      )}

      {/* Teleport (v1.1 Task 9d) */}
      {engine.pendingTeleport && (
        <TeleportModal
          engine={engine}
          myPlayerId={myPlayerId}
          greenSkin={settings.greenSkin}
          onPick={(targetIndex) => { haptic('medium'); actions.submitTeleport(targetIndex); }}
          onPass={() => { haptic('light'); actions.passTeleport(); }}
        />
      )}

      {/* Jackpot pool indicator (v1.1 Task 9b) — bottom of board */}
      {engine.parkingMode === PARKING_MODE.JACKPOT && engine.parkingPot > 0 && (
        <div className="jackpot-pill">
          {t('parking.jackpotLabel', { amount: engine.parkingPot })}
        </div>
      )}

      {/* Rent toast (v1.1 Task 4) — auto-dismissing slide-in */}
      <RentToast toast={rentToast} onDismiss={onDismissRentToast} />
    </div>
  );
}
