import { useState } from 'react';
import { t } from '../i18n/index.js';
import { useSettings } from '../hooks/useSettings.js';
import { BOARD_MODE } from '../game/Board.js';

// Quick-pick themes on the start screen (the full set lives in SettingsPanel).
const QUICK_THEMES = ['auto', 'light', 'dark'];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

/**
 * StartScreen — hot-seat setup: everybody plays on this one device.
 * Pick the board, how many players (2–4) and their names, then continue
 * to RoomSettings (starting cash + parking variant).
 */
export default function StartScreen({ onContinue, defaultName = '' }) {
  const settings = useSettings();
  const { boardMode, setBoardMode, unlocked, tryUnlock, theme, setTheme } = settings;

  const [names, setNames] = useState([defaultName, '']);

  // Inline unlock-code field — visible only while the user is trying to switch
  // to "Наша" but the browser isn't unlocked yet.
  const [unlockOpen, setUnlockOpen]   = useState(false);
  const [unlockCode, setUnlockCode]   = useState('');
  const [unlockError, setUnlockError] = useState(false);

  const setNameAt = (idx, value) =>
    setNames(prev => prev.map((n, i) => (i === idx ? value : n)));
  const addPlayer = () =>
    setNames(prev => (prev.length < MAX_PLAYERS ? [...prev, ''] : prev));
  const removePlayer = (idx) =>
    setNames(prev => (prev.length > MIN_PLAYERS ? prev.filter((_, i) => i !== idx) : prev));

  const proceed = () => {
    const finalNames = names.map((n, i) =>
      n.trim() || t('start.playerDefault', { n: i + 1 }));
    onContinue(finalNames, boardMode);
  };

  const pickCustom = () => {
    if (unlocked) {
      setBoardMode(BOARD_MODE.CUSTOM);
      setUnlockOpen(false);
    } else {
      // Toggle the unlock input.
      setUnlockOpen(true);
      setUnlockError(false);
    }
  };

  const submitUnlock = () => {
    if (tryUnlock(unlockCode)) {
      setBoardMode(BOARD_MODE.CUSTOM);
      setUnlockOpen(false);
      setUnlockCode('');
      setUnlockError(false);
    } else {
      setUnlockError(true);
    }
  };

  return (
    <div className="overlay">
      <div className="card">
        <h1 className="title">{t('start.heading')}</h1>
        <p className="hint">{t('start.subheading')}</p>

        {/* Board mode toggle */}
        <div className="setting-group">
          <div className="setting-label">{t('board.custom.toggleHeading')}</div>
          <div className="setting-options">
            <button
              className={`option-btn${boardMode === BOARD_MODE.CLASSIC ? ' selected' : ''}`}
              onClick={() => setBoardMode(BOARD_MODE.CLASSIC)}
            >
              {t('board.custom.toggleClassic')}
            </button>
            <button
              className={`option-btn${boardMode === BOARD_MODE.CUSTOM ? ' selected' : ''}${!unlocked ? ' locked' : ''}`}
              onClick={pickCustom}
            >
              {unlocked ? t('board.custom.toggleCustom') : `🔒 ${t('board.custom.toggleCustom')}`}
            </button>
          </div>

          {/* Inline unlock field */}
          {unlockOpen && !unlocked && (
            <div className="unlock-row">
              <input
                type="text"
                inputMode="numeric"
                placeholder={t('board.custom.codePlaceholder')}
                value={unlockCode}
                onChange={(e) => { setUnlockCode(e.target.value); setUnlockError(false); }}
                onKeyDown={(e) => { if (e.key === 'Enter') submitUnlock(); }}
                maxLength={10}
                autoFocus
              />
              <button onClick={submitUnlock}>{t('board.custom.unlockBtn')}</button>
            </div>
          )}
          {unlockError && (
            <p className="error small">{t('board.custom.unlockError')}</p>
          )}
        </div>

        <div className="setting-group">
          <div className="setting-label">{t('start.playersLabel')}</div>
          {names.map((n, idx) => (
            <div className="row player-name-row" key={idx}>
              <input
                type="text"
                placeholder={t('start.playerDefault', { n: idx + 1 })}
                value={n}
                onChange={(e) => setNameAt(idx, e.target.value)}
                maxLength={20}
              />
              {names.length > MIN_PLAYERS && (
                <button
                  aria-label={t('start.removePlayer')}
                  title={t('start.removePlayer')}
                  onClick={() => removePlayer(idx)}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          {names.length < MAX_PLAYERS && (
            <button className="secondary block" onClick={addPlayer}>
              {t('start.addPlayer')}
            </button>
          )}
          <p className="hint small">{t('start.hotseatHint')}</p>
        </div>

        {/* Quick theme picker — full set + greenSkin etc. lives behind the gear */}
        <div className="setting-group">
          <div className="setting-label">{t('settings.theme.label')}</div>
          <div className="setting-options">
            {QUICK_THEMES.map(v => (
              <button
                key={v}
                className={`option-btn${theme === v ? ' selected' : ''}`}
                onClick={() => setTheme(v)}
              >
                {t(`settings.theme.${v}`)}
              </button>
            ))}
          </div>
          <p className="hint small">{t('start.settingsHint')}</p>
        </div>

        <button className="primary block" onClick={proceed}>
          {t('start.continueBtn')}
        </button>

      </div>
    </div>
  );
}
