import { useState } from 'react';
import { t } from '../i18n/index.js';
import { useSettings } from '../hooks/useSettings.js';
import { BOARD_MODE } from '../game/Board.js';
import { PIECE_PALETTE } from '../game/Player.js';

export default function StartScreen({ onCreate, onJoin, errorKey, defaultName = '' }) {
  const settings = useSettings();
  const { boardMode, setBoardMode, unlocked, tryUnlock, piece, setPiece } = settings;

  const [name, setName] = useState(defaultName);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  // Inline unlock-code field — visible only while the user is trying to switch
  // to "Наша" but the browser isn't unlocked yet.
  const [unlockOpen, setUnlockOpen]   = useState(false);
  const [unlockCode, setUnlockCode]   = useState('');
  const [unlockError, setUnlockError] = useState(false);

  const create = async () => {
    setBusy(true);
    try { await onCreate(name, boardMode, piece); } finally { setBusy(false); }
  };

  const join = async () => {
    if (!code.trim()) return;
    setBusy(true);
    try { await onJoin(code, name, piece); } finally { setBusy(false); }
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

        <input
          type="text"
          className="input-block"
          placeholder={t('start.yourNamePlaceholder')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
        />

        {/* Avatar picker (Task 8) — 'auto' = name-based via Player.pieceForName */}
        <div className="avatar-picker">
          <span className="setting-label">{t('avatar.label')}</span>
          <div className="avatar-row">
            <button
              className={`avatar-btn${piece === 'auto' ? ' selected' : ''}`}
              onClick={() => setPiece('auto')}
              title={t('avatar.autoLabel')}
            >
              {t('avatar.autoOption')}
            </button>
            {PIECE_PALETTE.map(emoji => (
              <button
                key={emoji}
                className={`avatar-btn${piece === emoji ? ' selected' : ''}`}
                onClick={() => setPiece(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        <button className="primary block" onClick={create} disabled={busy}>
          {busy ? t('start.connecting') : t('start.createBtn')}
        </button>

        <div className="row">
          <input
            type="text"
            placeholder={t('start.codePlaceholder')}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={8}
          />
          <button onClick={join} disabled={busy || !code.trim()}>
            {t('start.joinBtn')}
          </button>
        </div>

        {errorKey && <p className="error">{t(errorKey)}</p>}
      </div>
    </div>
  );
}
