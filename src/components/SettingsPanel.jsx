/**
 * SettingsPanel — gear-icon overlay with theme / font-size / language / green-skin.
 * The green-group skin selector is only shown when the active board is custom.
 *
 * Uses useSettings for persistence (passed in as the `settings` prop).
 */

import { t } from '../i18n/index.js';
import { BOARD_MODE, GREEN_SKIN_KEYS } from '../game/Board.js';

const THEMES    = ['auto', 'telegram', 'light', 'dark'];
const FONTSIZES = ['small', 'normal', 'large'];

export default function SettingsPanel({ settings, boardMode, onClose }) {
  const { theme, setTheme, fontSize, setFontSize, greenSkin, setGreenSkin } = settings;
  // boardMode prop reflects the engine's active mode (when inside a game);
  // outside a game we fall back to the local preference so the user can
  // pre-configure their green skin before creating the next custom room.
  const effectiveMode = boardMode ?? settings.boardMode;
  const showGreenSkin = effectiveMode === BOARD_MODE.CUSTOM;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal settings-modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">{t('settings.heading')}</h2>

        {/* Theme */}
        <div className="setting-group">
          <div className="setting-label">{t('settings.theme.label')}</div>
          <div className="setting-options">
            {THEMES.map(v => (
              <button
                key={v}
                className={`option-btn${theme === v ? ' selected' : ''}`}
                onClick={() => setTheme(v)}
              >
                {t(`settings.theme.${v}`)}
              </button>
            ))}
          </div>
        </div>

        {/* Font size */}
        <div className="setting-group">
          <div className="setting-label">{t('settings.fontSize.label')}</div>
          <div className="setting-options">
            {FONTSIZES.map(v => (
              <button
                key={v}
                className={`option-btn${fontSize === v ? ' selected' : ''}`}
                onClick={() => setFontSize(v)}
              >
                {t(`settings.fontSize.${v}`)}
              </button>
            ))}
          </div>
        </div>

        {/* Language switcher — English carries a STUDY badge; Rumantsch is plain. */}
        <div className="setting-group">
          <div className="setting-label">{t('settings.language.label')}</div>
          <div className="setting-options">
            <button
              className={`option-btn${settings.language === 'uk' ? ' selected' : ''}`}
              onClick={() => settings.setLanguage('uk')}
            >
              {t('settings.language.uk')}
            </button>
            <button
              className={`option-btn${settings.language === 'en' ? ' selected' : ''}`}
              onClick={() => settings.setLanguage('en')}
            >
              {t('settings.language.en')}
              <span className="study-badge">{t('settings.language.study')}</span>
            </button>
            <button
              className={`option-btn${settings.language === 'rm' ? ' selected' : ''}`}
              onClick={() => settings.setLanguage('rm')}
            >
              {t('settings.language.rm')}
            </button>
          </div>
        </div>

        {/* Green-group skin — only visible in custom board mode */}
        {showGreenSkin && (
          <div className="setting-group">
            <div className="setting-label">{t('board.custom.greenSkinLabel')}</div>
            <div className="setting-options">
              {GREEN_SKIN_KEYS.map(v => (
                <button
                  key={v}
                  className={`option-btn${greenSkin === v ? ' selected' : ''}`}
                  onClick={() => setGreenSkin(v)}
                >
                  {t(`board.custom.greenSkin.${v}`)}
                </button>
              ))}
            </div>
          </div>
        )}

        <button className="block" onClick={onClose}>{t('settings.closeBtn')}</button>
      </div>
    </div>
  );
}
