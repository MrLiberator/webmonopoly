/**
 * RoomSettings — shown to the creator after "Створити гру".
 * Lets them pick the starting corner and starting money before the room code is generated.
 */

import { useState } from 'react';
import { t } from '../i18n/index.js';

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

        <button
          className="primary block"
          onClick={() => onConfirm({ startCorner: corner, startMoney: money })}
        >
          {t('roomSettings.continueBtn')}
        </button>
      </div>
    </div>
  );
}
