/**
 * App — top-level state machine.
 * Stages: 'start' → 'room-settings' → 'waiting' → 'playing' → 'finished'
 *
 * The whole flow:
 *   1. StartScreen lets the user create a room or join one by code.
 *   2. Creator sees RoomSettings (corner, starting money) before the room is made.
 *   3. Once the room exists and both players are in, we mount GameScreen.
 *   4. GameScreen owns the live engine via useGame and renders the board.
 */

import { useCallback, useEffect, useState } from 'react';
import { GameEngine, PHASE } from './game/GameEngine.js';
import { PLAYER_COLORS, DEFAULT_PIECES, pieceForName } from './game/Player.js';
import { BOARD_MODE } from './game/Board.js';
import { useLanguage } from './i18n/index.js';
import { supabase, isSupabaseConfigured } from './sync/supabase.js';
import { useTelegram } from './hooks/useTelegram.js';
import { useGame } from './hooks/useGame.js';
import { createRoom, fetchRoom, pushState, subscribeToRoom } from './sync/room.js';
import StartScreen from './components/StartScreen.jsx';
import WaitingScreen from './components/WaitingScreen.jsx';
import RoomSettings from './components/RoomSettings.jsx';
import GameScreen from './components/GameScreen.jsx';
import WinnerScreen from './components/WinnerScreen.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import { useSettings } from './hooks/useSettings.js';

const GO_BONUS = Number(import.meta.env.VITE_GO_BONUS) || 200;

export default function App() {
  // Subscribing here means a language switch re-renders the entire tree.
  useLanguage();

  // Floating settings gear is mounted at the App level so it's reachable
  // from every screen (StartScreen / RoomSettings / Waiting / GameScreen).
  // Inside a game we still need the engine's boardMode to gate the
  // green-skin selector — see PlayingShell for that wiring; here we
  // pass `null` boardMode so it just hides the green-skin row.
  const settings = useSettings();
  const [showSettings, setShowSettings] = useState(false);

  // Task 8 — silently nuke rooms older than 24 hours, once per session.
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    supabase.from('rooms').delete().lt('updated_at', cutoff).then(
      () => { /* silent */ },
      () => { /* silent */ }
    );
  }, []);

  const { user, ready, isInsideTelegram } = useTelegram();

  // 'start' | 'room-settings' | 'waiting' | 'playing' | 'finished'
  const [stage, setStage]       = useState('start');
  const [roomCode, setRoomCode] = useState(null);
  const [myPlayerId, setMyId]   = useState(null);
  const [initialState, setInit] = useState(null);
  const [errorKey, setErrorKey] = useState(null);
  // Pending creator info — held until RoomSettings confirms.
  const [pendingName,      setPendingName]      = useState(null);
  const [pendingBoardMode, setPendingBoardMode] = useState(BOARD_MODE.CLASSIC);

  const localId = useTelegramOrBrowserId(user);

  // ── Create flow (2 steps) ──────────────────────────────────────────────────

  /** Step 1: store the player name + chosen board mode, then show room settings. */
  const handleWantCreate = useCallback((displayName, boardMode = BOARD_MODE.CLASSIC) => {
    setErrorKey(null);
    setPendingName(displayName || 'P1');
    setPendingBoardMode(boardMode);
    setStage('room-settings');
  }, []);

  /** Step 2: user confirmed room settings → actually create the room. */
  const handleCreateConfirm = useCallback(async ({ startMoney, parkingMode }) => {
    setErrorKey(null);
    try {
      const meId = localId || cryptoLikeId();
      // Piece is derived from the player's name (see Player.pieceForName).
      // DEFAULT_PIECES are the fallback when no name pattern matches.
      const engine = GameEngine.newGame({
        p1: { id: meId, name: pendingName, color: PLAYER_COLORS[0], piece: DEFAULT_PIECES[0] },
        p2: { id: 0,    name: '…',        color: PLAYER_COLORS[1], piece: DEFAULT_PIECES[1] },
        startMoney,
        goBonus: GO_BONUS,
        // startCorner defaults to GO (0) in the engine — selector removed in cleanup
        boardMode: pendingBoardMode,
        parkingMode,
      });
      engine.phase = PHASE.WAITING;
      const code = await createRoom(engine.toJSON());
      setRoomCode(code);
      setMyId(meId);
      setInit(engine.toJSON());
      setStage('waiting');
    } catch (err) {
      // Capture the actual message so production can diagnose Supabase errors.
      console.error('handleCreateConfirm failed:', err);
      const msg = err?.message || err?.error_description || err?.toString?.() || 'unknown';
      setErrorKey('start.errorCreate');
      // Expose raw error to window for production debugging.
      if (typeof window !== 'undefined') window.__lastCreateError = { msg, err };
      setStage('start');
    }
  }, [localId, pendingName, pendingBoardMode]);

  // ── Join flow ──────────────────────────────────────────────────────────────

  const handleJoin = useCallback(async (code, displayName) => {
    setErrorKey(null);
    try {
      const room = await fetchRoom(code.trim().toUpperCase());
      const state = room.state;
      const meId = localId || cryptoLikeId();
      const joinName = displayName || 'P2';
      // Piece is derived from name regardless of board mode (v1.1 cleanup).
      const piece = pieceForName(
        joinName,
        state.players[1]?.piece || DEFAULT_PIECES[1],
      );
      state.players[1] = {
        ...state.players[1],
        id:    meId,
        name:  joinName,
        piece,
      };
      state.phase = PHASE.ROLL;
      await pushState(room.code, state);
      setRoomCode(room.code);
      setMyId(meId);
      setInit(state);
      setStage('playing');
    } catch (err) {
      console.error(err);
      setErrorKey('start.errorJoin');
    }
  }, [localId]);

  // ── Waiting → playing when second player joins ─────────────────────────────

  useEffect(() => {
    if (stage !== 'waiting' || !roomCode) return;
    const unsub = subscribeToRoom(roomCode, (remote) => {
      if (remote?.players?.[1]?.id && remote.players[1].id !== 0) {
        setInit(remote);
        setStage('playing');
      }
    });
    return unsub;
  }, [stage, roomCode]);

  // ── Render ─────────────────────────────────────────────────────────────────

  if (!ready && isInsideTelegram) {
    return <div className="loading">…</div>;
  }

  const screen = (!isSupabaseConfigured)
    ? <StartScreen onCreate={() => {}} onJoin={() => {}} errorKey="start.noSupabase" />
    : stage === 'start'
      ? <StartScreen
          onCreate={handleWantCreate}
          onJoin={handleJoin}
          errorKey={errorKey}
          defaultName={user?.first_name || ''}
        />
    : stage === 'room-settings'
      ? <RoomSettings onConfirm={handleCreateConfirm} />
    : stage === 'waiting'
      ? <WaitingScreen code={roomCode} />
    : <PlayingShell
        roomCode={roomCode}
        myPlayerId={myPlayerId}
        initialState={initialState}
        onFinished={() => setStage('finished')}
        onNewGame={() => {
          setStage('start');
          setRoomCode(null);
          setMyId(null);
          setInit(null);
          setPendingName(null);
        }}
      />;

  return (
    <>
      {screen}

      {/* Floating settings gear — always reachable, every screen.
          Sits at z-index below modal-backdrop (100) so blocking modals
          intentionally hide it during forced decisions. */}
      <button
        className="settings-fab"
        aria-label="Налаштування"
        onClick={() => setShowSettings(true)}
      >
        ⚙️
      </button>

      {showSettings && (
        <SettingsPanel
          settings={settings}
          boardMode={null}
          onClose={() => setShowSettings(false)}
        />
      )}
    </>
  );
}

function PlayingShell({ roomCode, myPlayerId, initialState, onFinished, onNewGame }) {
  const engine = useGameFromState(initialState);
  const {
    engine: liveEngine,
    isMyTurn, rolling, animating, animPositions, actions,
    cinematicLines, cinematicActive,
    rentToast, dismissRentToast,
  } = useGame({ engine, roomCode, myPlayerId });

  if (!liveEngine) return null;

  // GAME_OVER + cinematic finished → show the win screen.
  // GAME_OVER + cinematic still playing → keep the board mounted so the
  // drip-fed log lines remain visible.
  if (liveEngine.phase === PHASE.GAME_OVER && !cinematicActive) {
    return (
      <WinnerScreen
        engine={liveEngine}
        myPlayerId={myPlayerId}
        onNewGame={onNewGame}
      />
    );
  }

  return (
    <GameScreen
      engine={liveEngine}
      myPlayerId={myPlayerId}
      isMyTurn={isMyTurn}
      rolling={rolling}
      animating={animating}
      animPositions={animPositions}
      cinematicLines={cinematicLines}
      rentToast={rentToast}
      onDismissRentToast={dismissRentToast}
      actions={actions}
    />
  );
}

// ── helpers ────────────────────────────────────────────────────────────────

function useGameFromState(state) {
  const [engine, setEngine] = useState(() => state ? GameEngine.fromJSON(state) : null);
  useEffect(() => {
    if (state) setEngine(GameEngine.fromJSON(state));
  }, [state]);
  return engine;
}

function useTelegramOrBrowserId(user) {
  return user?.id ?? readOrCreateBrowserId();
}

function readOrCreateBrowserId() {
  if (typeof window === 'undefined') return null;
  const KEY = 'webmonopoly:browserId';
  let id = window.localStorage.getItem(KEY);
  if (!id) {
    id = cryptoLikeId();
    window.localStorage.setItem(KEY, id);
  }
  return Number(id);
}

function cryptoLikeId() {
  return Math.floor(100_000_000 + Math.random() * 900_000_000);
}
