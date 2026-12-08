/**
 * RoomSettings — shown to the creator after "Створити гру".
 * Lets them pick the starting cash and the free-parking variant before
 * the room code is generated. The starting cell is fixed at GO (start
 * corner picker removed in v1.1 cleanup — was experimental, never used).
 */

import { useState } from 'react';
import { t } from '../i18n/index.js';
import { PARKING_MODE, PARKING_MODES_LIST } from '../game/GameEngine.js';

const MONEY_OPTIONS = [1000, 1500, 2000, 3000];

export default function RoomSettings({ onConfirm, onBack }) {
  const [money,  setMoney]  = useState(1500);
  const [parking, setParking] = useState(PARKING_MODE.GARDEN);

  return (
    <div className="overlay">
      <div className="card">
        <h2 className="title">{t('roomSettings.heading')}</h2>

        {/* Starting money */}
        <div className="setting-group">
          <label className="setting-label">{t('roomSettings.startMoneyLabel')}</label>
          <div className="corner-grid">
            {MONEY_OPTIONS.map(m => (
              <button
                key={m}
                className={`corner-btn${money === m ? ' selected' : ''}`}
                onClick={() => setMoney(m)}
              >
                ${m}
              </button>
            ))}
          </div>
        </div>

        {/* Free-parking variant */}
        <div className="setting-group">
          <label className="setting-label">{t('parking.headingPicker')}</label>
          <div className="corner-grid">
            {PARKING_MODES_LIST.map(mode => (
              <button
                key={mode}
                className={`corner-btn${parking === mode ? ' selected' : ''}`}
                onClick={() => setParking(mode)}
              >
                {t(`parking.mode.${mode}`)}
              </button>
            ))}
          </div>
          <p className="hint small">{t(`parking.modeDesc.${parking}`)}</p>
        </div>

        {onBack && (
          <button className="secondary block" onClick={onBack}>
            {t('roomSettings.backBtn')}
          </button>
        )}
        <button
          className="primary block"
          onClick={() => onConfirm({
            startMoney: money,
            parkingMode: parking,
          })}
        >
          {t('roomSettings.startBtn')}
        </button>
      </div>
    </div>
  );
}
