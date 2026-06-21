/**
 * RoomSettings — shown to the creator after "Створити гру".
 * Lets them pick starting corner, starting money, AND the cell-20 variant
 * (v1.1 Task 9: garden / jackpot / roulette / teleport) before the room
 * code is generated.
 */

import { useState } from 'react';
import { t } from '../i18n/index.js';
import { PARKING_MODE, PARKING_MODES_LIST } from '../game/GameEngine.js';

const CORNERS = [
  { value: 0,  key: 'roomSettings.corner0'  },
  { value: 10, key: 'roomSettings.corner10' },
  { value: 20, key: 'roomSettings.corner20' },
  { value: 30, key: 'roomSettings.corner30' },
];

const MONEY_OPTIONS = [1000, 1500, 2000, 3000];

export default function RoomSettings({ onConfirm }) {
  const [corner, setCorner] = useState(0);
  const [money,  setMoney]  = useState(1500);
  const [parking, setParking] = useState(PARKING_MODE.GARDEN);

  return (
    <div className="overlay">
      <div className="card">
        <h2 className="title">{t('roomSettings.heading')}</h2>

        {/* Starting corner */}
        <div className="setting-group">
          <label className="setting-label">{t('roomSettings.startCornerLabel')}</label>
          <div className="corner-grid">
            {CORNERS.map(c => (
              <button
                key={c.value}
                className={`corner-btn${corner === c.value ? ' selected' : ''}`}
                onClick={() => setCorner(c.value)}
              >
                {t(c.key)}
              </button>
            ))}
          </div>
        </div>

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

        <button
          className="primary block"
          onClick={() => onConfirm({
            startCorner: corner,
            startMoney: money,
            parkingMode: parking,
          })}
        >
          {t('roomSettings.continueBtn')}
        </button>
      </div>
    </div>
  );
}
