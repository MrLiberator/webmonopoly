/**
 * useGame — single source of truth for a live game in the React tree.
 *
 * Responsibilities:
 *   1. Owns a GameEngine instance, exposes its actions as memoised callbacks.
 *   2. Re-renders the tree whenever the engine mutates (via a tick counter).
 *   3. If `roomCode` is set, every local action pushes the new state to Supabase
 *      and incoming remote states overwrite the local engine.
 *   4. Knows which side I am via `myPlayerId` so the UI can show "your turn"
 *      and refuse actions when it's not my turn.
 *   5. Manages the dice rolling animation (rolling) and the cell-by-cell
 *      token movement animation (animating + animPositions).
 *
 * Animation timing:
 *   - Local roller: dice animation (1.5 s) → engine.rollDice() → token hops
 *     cell-by-cell at 150 ms per cell.
 *   - Remote player: receives the new state, useEffect detects position
 *     changes and runs the same cell-by-cell animation locally.
 *
 *   Teleports (chance "Go to GO" / jail send) skip the animation — they're
 *   distinguished by a forward distance > MAX_ANIMATED_STEPS.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameEngine, PHASE } from '../game/GameEngine.js';
import { BOARD_SIZE } from '../game/Board.js';
import { pushState, subscribeToRoom } from '../sync/room.js';
import { t, useLanguage } from '../i18n/index.js';

const DICE_ANIMATION_MS  = 1500;  // dice spin window (Task 6 / earlier)
const STEP_MS            = 150;   // ms per cell during token hop
const FINAL_PAUSE_MS     = 120;   // tiny dwell on the landing cell
const MAX_ANIMATED_STEPS = 15;    // longer moves = teleport, no animation

export function useGame({ engine: initialEngine, roomCode, myPlayerId } = {}) {
  // Keep the language version reactive — when the user switches language,
  // cinematic strings re-translate too on the next re-build below.
  useLanguage();

  const engineRef = useRef(initialEngine || null);
  const [tick, setTick] = useState(0);
  const remoteWriteInFlight = useRef(false);

  // ── Dice rolling animation ─────────────────────────────────────────────────
  const [rolling, setRolling] = useState(false);
  const rollingRef = useRef(false);

  // ── Token movement animation ───────────────────────────────────────────────
  // animPositions maps playerId → visual position (overrides engine position).
  const [animPositions, setAnimPositions] = useState({});
  const animChain      = useRef(Promise.resolve());
  const animBusyRef    = useRef(false);
  const prevPositions  = useRef(new Map());

  const bump = useCallback(() => setTick(t => t + 1), []);

  // ── Initialisation helpers ────────────────────────────────────────────────

  const seedPrevPositions = useCallback((engine) => {
    if (!engine) return;
    for (const p of engine.players) prevPositions.current.set(p.id, p.position);
  }, []);

  /** Replace the engine wholesale (new game / remote state / first mount). */
  const setEngine = useCallback((engine) => {
    engineRef.current = engine;
    prevPositions.current = new Map();
    seedPrevPositions(engine);
    setAnimPositions({});
    animBusyRef.current = false;
    animChain.current = Promise.resolve();
    bump();
  }, [bump, seedPrevPositions]);

  // After a local mutation, sync to Supabase with exponential backoff.
  // 3 attempts at 0/500ms/1500ms — survives transient network blips without
  // letting the local engine drift from the remote state.
  const syncOut = useCallback(async () => {
    if (!roomCode || !engineRef.current) return;
    const snapshot = engineRef.current.toJSON();
    remoteWriteInFlight.current = true;
    try {
      let lastErr = null;
      for (const delay of [0, 500, 1500]) {
        if (delay) await new Promise(r => setTimeout(r, delay));
        try {
          await pushState(roomCode, snapshot);
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
        }
      }
      if (lastErr) console.error('Supabase push failed after 3 attempts:', lastErr);
    } finally {
      remoteWriteInFlight.current = false;
    }
  }, [roomCode]);

  // Listen for remote state updates.
  useEffect(() => {
    if (!roomCode) return;
    const unsubscribe = subscribeToRoom(roomCode, (remoteState) => {
      if (remoteWriteInFlight.current) return;
      try {
        engineRef.current = GameEngine.fromJSON(remoteState);
        bump();
      } catch (err) {
        console.error('Failed to apply remote state:', err);
      }
    });
    return unsubscribe;
  }, [roomCode, bump]);

  // Seed prev positions on the very first engine arrival.
  useEffect(() => {
    if (engineRef.current && prevPositions.current.size === 0) {
      seedPrevPositions(engineRef.current);
    }
    // intentionally no deps — runs once at mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Animation primitive ────────────────────────────────────────────────────

  const animatePlayer = useCallback(async (playerId, fromPos, toPos) => {
    animBusyRef.current = true;
    let pos = fromPos;
    setAnimPositions(prev => ({ ...prev, [playerId]: pos }));
    while (pos !== toPos) {
      await new Promise(r => setTimeout(r, STEP_MS));
      pos = (pos + 1) % BOARD_SIZE;
      setAnimPositions(prev => ({ ...prev, [playerId]: pos }));
    }
    await new Promise(r => setTimeout(r, FINAL_PAUSE_MS));
    setAnimPositions(prev => {
      const next = { ...prev };
      delete next[playerId];
      if (Object.keys(next).length === 0) animBusyRef.current = false;
      return next;
    });
  }, []);

  // Detect engine position changes and queue cell-by-cell animations.
  useEffect(() => {
    if (!engineRef.current) return;
    const engine = engineRef.current;
    for (const player of engine.players) {
      const prev = prevPositions.current.get(player.id);
      const curr = player.position;
      if (prev === undefined) {
        prevPositions.current.set(player.id, curr);
        continue;
      }
      if (prev === curr) continue;
      const dist = ((curr - prev) % BOARD_SIZE + BOARD_SIZE) % BOARD_SIZE;
      prevPositions.current.set(player.id, curr);
      if (dist === 0 || dist > MAX_ANIMATED_STEPS) continue;  // teleport / no-op
      animChain.current = animChain.current.then(() =>
        animatePlayer(player.id, prev, curr)
      );
    }
    // setTick is the only thing that should trigger this; using it as dep
    // makes the linter happy and signals the re-eval intent.
  });

  // ── Helpers ────────────────────────────────────────────────────────────────

  const isMyTurn = useCallback(() => {
    const e = engineRef.current;
    return e && myPlayerId != null && e.current().id === myPlayerId;
  }, [myPlayerId]);

  const guard = () => isMyTurn() && !animBusyRef.current && !rollingRef.current;

  const runAction = useCallback(async (fn) => {
    if (!engineRef.current) return [];
    const events = fn(engineRef.current);
    bump();
    await syncOut();
    return events;
  }, [bump, syncOut]);

  // ── Actions ────────────────────────────────────────────────────────────────

  const rollDice = useCallback(async () => {
    if (!isMyTurn()) return [];
    if (rollingRef.current || animBusyRef.current) return [];
    if (engineRef.current.phase !== PHASE.ROLL) return [];

    rollingRef.current = true;
    setRolling(true);

    // Show dice spinning for the cosmetic window …
    await new Promise(r => setTimeout(r, DICE_ANIMATION_MS));

    // … then advance the engine. The position-change useEffect picks this up
    // and queues the cell-by-cell token hop.
    const events = await runAction(e => e.rollDice());

    rollingRef.current = false;
    setRolling(false);
    return events;
  }, [isMyTurn, runAction]);

  const buyProperty = useCallback(() => {
    if (!guard()) return Promise.resolve([]);
    return runAction(e => e.buyProperty());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, runAction]);

  const skipPurchase = useCallback(() => {
    if (!guard()) return Promise.resolve([]);
    return runAction(e => e.skipPurchase());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, runAction]);

  const endTurn = useCallback(() => {
    if (!guard()) return Promise.resolve([]);
    return runAction(e => e.endTurn());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, runAction]);

  const buyHouse = useCallback((cellIndex) => {
    if (!guard()) return Promise.resolve([]);
    return runAction(e => e.buyHouse(cellIndex));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, runAction]);

  const sellHouse = useCallback((cellIndex) => {
    if (!guard()) return Promise.resolve([]);
    return runAction(e => e.sellHouse(cellIndex));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, runAction]);

  const mortgageProperty = useCallback((cellIndex) => {
    if (!guard()) return Promise.resolve([]);
    return runAction(e => e.mortgageProperty(cellIndex));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, runAction]);

  const unmortgageProperty = useCallback((cellIndex) => {
    if (!guard()) return Promise.resolve([]);
    return runAction(e => e.unmortgageProperty(cellIndex));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, runAction]);

  const payToLeaveJail = useCallback(() => {
    if (!guard()) return Promise.resolve([]);
    return runAction(e => e.payToLeaveJail());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, runAction]);

  const useJailCard = useCallback(() => {
    if (!guard()) return Promise.resolve([]);
    return runAction(e => e.useJailCard());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, runAction]);

  // ── MUST_PAY (v1.1 Task 1) ─────────────────────────────────────────────────

  const tryPayDebt = useCallback(() => {
    if (animBusyRef.current) return Promise.resolve([]);
    return runAction(e => e.tryPayDebt());
  }, [runAction]);

  const concedeBankruptcy = useCallback(() => {
    if (animBusyRef.current) return Promise.resolve([]);
    return runAction(e => e.concedeBankruptcy());
  }, [runAction]);

  // ── Parking (v1.1 Task 9) ──────────────────────────────────────────────────

  const submitRouletteBet = useCallback((bet, picks) => {
    if (animBusyRef.current || myPlayerId == null) return Promise.resolve([]);
    return runAction(e => e.submitRouletteBet(myPlayerId, bet, picks));
  }, [myPlayerId, runAction]);

  const passRoulette = useCallback(() => {
    if (animBusyRef.current || myPlayerId == null) return Promise.resolve([]);
    return runAction(e => e.passRoulette(myPlayerId));
  }, [myPlayerId, runAction]);

  const submitTeleport = useCallback((targetIndex) => {
    if (animBusyRef.current || myPlayerId == null) return Promise.resolve([]);
    return runAction(e => e.submitTeleport(myPlayerId, targetIndex));
  }, [myPlayerId, runAction]);

  const passTeleport = useCallback(() => {
    if (animBusyRef.current || myPlayerId == null) return Promise.resolve([]);
    return runAction(e => e.passTeleport(myPlayerId));
  }, [myPlayerId, runAction]);

  // ── Auction (Task 5) ──────────────────────────────────────────────────────
  // Both players bid during their opponent's turn — so `isMyTurn` is NOT a
  // prerequisite here. The engine validates that the bidder is one of the
  // players who hasn't bid yet.

  const submitAuctionBid = useCallback((amount) => {
    if (animBusyRef.current) return Promise.resolve([]);
    if (myPlayerId == null) return Promise.resolve([]);
    return runAction(e => e.submitAuctionBid(myPlayerId, amount));
  }, [myPlayerId, runAction]);

  // ── Trade (Task 4) ────────────────────────────────────────────────────────

  const proposeTrade = useCallback((offer) => {
    if (!guard()) return Promise.resolve([]);
    return runAction(e => e.proposeTrade(offer));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, runAction]);

  const acceptTrade = useCallback(() => {
    if (animBusyRef.current) return Promise.resolve([]);
    if (myPlayerId == null) return Promise.resolve([]);
    return runAction(e => e.acceptTrade(myPlayerId));
  }, [myPlayerId, runAction]);

  const rejectTrade = useCallback(() => {
    if (animBusyRef.current) return Promise.resolve([]);
    if (myPlayerId == null) return Promise.resolve([]);
    return runAction(e => e.rejectTrade(myPlayerId));
  }, [myPlayerId, runAction]);

  const cancelTrade = useCallback(() => {
    if (animBusyRef.current) return Promise.resolve([]);
    if (myPlayerId == null) return Promise.resolve([]);
    return runAction(e => e.cancelTrade(myPlayerId));
  }, [myPlayerId, runAction]);

  const actions = useMemo(() => ({
    rollDice, buyProperty, skipPurchase, endTurn, buyHouse,
    sellHouse, mortgageProperty, unmortgageProperty, payToLeaveJail,
    useJailCard,
    submitAuctionBid, proposeTrade, acceptTrade, rejectTrade, cancelTrade,
    tryPayDebt, concedeBankruptcy,
    submitRouletteBet, passRoulette, submitTeleport, passTeleport,
  }), [
    rollDice, buyProperty, skipPurchase, endTurn, buyHouse,
    sellHouse, mortgageProperty, unmortgageProperty, payToLeaveJail,
    useJailCard,
    submitAuctionBid, proposeTrade, acceptTrade, rejectTrade, cancelTrade,
    tryPayDebt, concedeBankruptcy,
    submitRouletteBet, passRoulette, submitTeleport, passTeleport,
  ]);

  const animating = Object.keys(animPositions).length > 0;

  // ── RentToast detection (v1.1 Task 4) ──────────────────────────────────────
  // Watch new log entries for `log.paidRent` and surface a local toast.
  const [rentToast, setRentToast] = useState(null);
  const lastSeenLogTs = useRef(0);
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !engine.log?.length) return;
    // Scan only entries newer than the last one we processed.
    const fresh = [];
    for (const entry of engine.log) {
      if (entry.ts <= lastSeenLogTs.current) break;
      fresh.unshift(entry);
    }
    if (fresh.length === 0) return;
    lastSeenLogTs.current = engine.log[0].ts;
    for (const entry of fresh) {
      if (entry.key !== 'log.paidRent') continue;
      const { player: payerName, owner: ownerName, amount } = entry.vars;
      const lastCell = engine.lastLandingCell;
      // Derive perspective from current names. (Both sides see ALL rent
      // events; each tints the toast based on whether they are payer or owner.)
      const me = engine.players.find(p => p.id === myPlayerId);
      const perspective = me && me.name === payerName ? 'payer'
                        : me && me.name === ownerName ? 'owner'
                        : 'spectator';
      const cell = lastCell != null
        ? engine.players.find(p => p.position === lastCell)?.position != null
          ? engine.properties.get(lastCell)?.cell
          : null
        : null;
      setRentToast({
        payerName,
        ownerName,
        cellName: cell?.name ?? '',
        amount,
        houses: engine.properties.get(lastCell)?.houses ?? 0,
        perspective,
      });
    }
  }, [tick, myPlayerId]);
  const dismissRentToast = useCallback(() => setRentToast(null), []);

  // ── Bankruptcy cinematic (Task 3) ─────────────────────────────────────────
  // When the game first enters GAME_OVER, drip-feed five lines into the log
  // before the WinnerScreen takes over.

  const [cinematicLines,  setCinematicLines]  = useState([]);
  const [cinematicActive, setCinematicActive] = useState(false);
  const prevPhaseRef = useRef(null);
  const cinematicTimers = useRef([]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = engine.phase;

    // Reset whenever we're not in game-over.
    if (engine.phase !== PHASE.GAME_OVER) {
      if (cinematicLines.length > 0 || cinematicActive) {
        setCinematicLines([]);
        setCinematicActive(false);
      }
      return;
    }

    // Just entered game-over → kick off the cinematic once.
    if (engine.phase === PHASE.GAME_OVER && prev !== PHASE.GAME_OVER) {
      const winner = engine.players.find(p => p.id === engine.winnerId)
                 || engine.players.find(p => !p.bankrupt);
      const loser  = engine.players.find(p => p.id === engine.bankruptId)
                 || engine.players.find(p => p.bankrupt);
      if (!winner || !loser) return;

      const winnerNetWorth = winner.netWorth(engine.ownedBy(winner.id));
      const totalTurns = engine.totalTurns;
      const lines = [
        t('cinematic.line1', { loser:  loser.name }),
        t('cinematic.line2'),
        t('cinematic.line3', { totalTurns }),
        t('cinematic.line4', { winner: winner.name, winnerNetWorth }),
        t('cinematic.line5'),
      ];

      cinematicTimers.current.forEach(clearTimeout);
      cinematicTimers.current = [];
      setCinematicLines([]);
      setCinematicActive(true);

      lines.forEach((line, idx) => {
        cinematicTimers.current.push(setTimeout(() => {
          setCinematicLines(prevLines => [...prevLines, line]);
        }, idx * 800));
      });
      // Hold the last line for a beat, then hand off to WinnerScreen.
      cinematicTimers.current.push(setTimeout(() => {
        setCinematicActive(false);
      }, lines.length * 800 + 600));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  // Clean up any pending timers on unmount.
  useEffect(() => () => cinematicTimers.current.forEach(clearTimeout), []);

  return {
    engine: engineRef.current,
    setEngine,
    isMyTurn: isMyTurn(),
    rolling,
    animating,
    animPositions,
    actions,
    cinematicLines,
    cinematicActive,
    rentToast,
    dismissRentToast,
  };
}
