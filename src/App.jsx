/**
 * App — top-level state machine for the hot-seat (one shared device) game.
 * Stages: 'start' → 'room-settings' → 'playing' (→ WinnerScreen inside PlayingShell)
 *
 *   1. StartScreen: board mode + 2–4 player names.
 *   2. RoomSettings: starting cash + free-parking variant.
 *   3. PlayingShell: owns the live engine via useGame. Every action is saved to
 *      localStorage, so a reload continues the same game.
 *
 * No server, no login, no environment variables. Inside Telegram the app
 * still picks up the user's first name and haptics (see useTelegram).
 */

import { useCallback, useState } from 'react';
import { GameEngine, PHASE } from './game/GameEngine.js';
import { PLAYER_COLORS, DEFAULT_PIECES } from './game/Player.js';
import { BOARD_MODE } from './game/Board.js';
import { t, useLanguage } from './i18n/index.js';
import { useTelegram } from './hooks/useTelegram.js';
import { useGame } from './hooks/useGame.js';
import { loadSavedGame, saveGame, clearSavedGame } from './storage/savedGame.js';
import StartScreen from './components/StartScreen.jsx';
import RoomSettings from './components/RoomSettings.jsx';
import GameScreen from './components/GameScreen.jsx';
import WinnerScreen from './components/WinnerScreen.jsx';
import SettingsPanel from './components/SettingsPanel.jsx';
import { useSettings } from './hooks/useSettings.js';

const GO_BONUS = Number(import.meta.env.VITE_GO_BONUS) || 200;

export default function App() {
  // Subscribing here means a language switch re-renders the entire tree.
  useLanguage();

  const settings = useSettings();
  const [showSettings, setShowSettings] = useState(false);

  const { user, ready, isInsideTelegram } = useTelegram();

  // Resume a saved game straight away if there is one.
  const [savedState] = useState(() => loadSavedGame());
  const [stage, setStage]       = useState(savedState ? 'playing' : 'start');
  const [gameState, setGame]    = useState(savedState);
  // Bumped on every new game so PlayingShell remounts with a fresh engine.
  const [gameKey, setGameKey]   = useState(0);
  const [pendingNames, setPendingNames]         = useState([]);
  const [pendingBoardMode, setPendingBoardMode] = useState(BOARD_MODE.CLASSIC);

  const handleSetup = useCallback((names, boardMode = BOARD_MODE.CLASSIC) => {
    setPendingNames(names);
    setPendingBoardMode(boardMode);
    setStage('room-settings');
  }, []);

  const handleStart = useCallback(({ startMoney, parkingMode }) => {
    const engine = GameEngine.newGame({
      players: pendingNames.map((name, i) => ({
        id: i + 1,
        name,
        color: PLAYER_COLORS[i % PLAYER_COLORS.length],
        piece: DEFAULT_PIECES[i % DEFAULT_PIECES.length],
      })),
      startMoney,
      goBonus: GO_BONUS,
      boardMode: pendingBoardMode,
      parkingMode,
    });
    const state = engine.toJSON();
    saveGame(state);
    setGame(state);
    setGameKey(k => k + 1);
    setStage('playing');
  }, [pendingNames, pendingBoardMode]);

  const handleNewGame = useCallback(() => {
    clearSavedGame();
    setGame(null);
    setStage('start');
  }, []);

  const confirmNewGame = useCallback(() => {
    if (window.confirm(t('game.newGameConfirm'))) handleNewGame();
  }, [handleNewGame]);

  if (!ready && isInsideTelegram) {
    return <div className="loading">…</div>;
  }

  const screen =
    stage === 'start'
      ? <StartScreen onContinue={handleSetup} defaultName={user?.first_name || ''} />
    : stage === 'room-settings'
      ? <RoomSettings onConfirm={handleStart} onBack={() => setStage('start')} />
    : <PlayingShell key={gameKey} initialState={gameState} onNewGame={handleNewGame} />;

  return (
    <>
      {screen}

      {/* Floating buttons — always reachable. They sit below modal-backdrop
          (z-index 100) so blocking modals intentionally hide them. */}
      {stage === 'playing' && (
        <button
          className="settings-fab newgame-fab"
          aria-label={t('game.newGameBtn')}
          title={t('game.newGameBtn')}
          onClick={confirmNewGame}
        >
          ↺
        </button>
      )}
      <button
        className="settings-fab"
        aria-label={t('settings.heading')}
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

function PlayingShell({ initialState, onNewGame }) {
  const [engine] = useState(() => (initialState ? GameEngine.fromJSON(initialState) : null));
  const {
    engine: liveEngine,
    actorId,
    isMyTurn, rolling, animating, animPositions, actions,
    cinematicLines, cinematicActive,
    rentToast, dismissRentToast,
  } = useGame({ engine, onChange: saveGame });

  if (!liveEngine) return null;

  // GAME_OVER + cinematic finished → show the win screen.
  if (liveEngine.phase === PHASE.GAME_OVER && !cinematicActive) {
    return <WinnerScreen engine={liveEngine} onNewGame={onNewGame} />;
  }

  return (
    <GameScreen
      engine={liveEngine}
      myPlayerId={actorId}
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
