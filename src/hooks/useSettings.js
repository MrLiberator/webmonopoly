/**
 * useSettings — persistent user preferences stored in localStorage.
 *
 * Keys (all prefixed with "webmonopoly:"):
 *   theme            — 'telegram' | 'light' | 'dark'
 *   fontSize         — 'small' | 'normal' | 'large'
 *   language         — 'uk'
 *   boardMode        — 'classic' | 'custom'      (the mode picked for the next NEW game)
 *   unlocked         — '1' once the user has entered the unlock code
 *   greenGroupSkin   — 'cities' | 'phones' | 'laptops' (custom board only)
 *
 * Effects:
 *   - theme:  sets data-theme attribute on <html> (CSS vars respond)
 *   - fontSize: sets data-font-size on <html>
 *   - language: stored only; i18n/index.js currently has 'uk' hardcoded.
 */

import { useCallback, useEffect, useState } from 'react';
import { BOARD_MODE, GREEN_SKIN_KEYS } from '../game/Board.js';
import {
  getLanguage,
  setLanguage as setLanguageGlobal,
  useLanguage,
  LANGUAGES,
} from '../i18n/index.js';

const LS_PREFIX = 'webmonopoly:';

// Unlock code for the 🥤 Наша Монополія theme.
export const UNLOCK_CODE = '22837';

function load(key, defaultValue) {
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    return raw !== null ? raw : defaultValue;
  } catch {
    return defaultValue;
  }
}

function save(key, value) {
  try { localStorage.setItem(LS_PREFIX + key, value); } catch { /* ignore */ }
}

// Allowed values — used for validation on load.
const THEMES        = ['telegram', 'light', 'dark'];
const FONTSIZES     = ['small', 'normal', 'large'];
const LANGUAGE_KEYS = Object.keys(LANGUAGES);  // ['uk', 'en']
const BOARD_MODES   = [BOARD_MODE.CLASSIC, BOARD_MODE.CUSTOM];

function validated(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}

export function useSettings() {
  const [theme,     _setTheme]    = useState(() => validated(load('theme',    'telegram'), THEMES,    'telegram'));
  const [fontSize,  _setFontSize] = useState(() => validated(load('fontSize', 'normal'),   FONTSIZES, 'normal'));

  // Language is owned by the i18n module (so `t()` stays reactive).
  // useLanguage subscribes us to its mutations and re-renders this hook.
  const language = useLanguage();

  // Board mode (for the NEXT new game). Active game's mode lives on the engine.
  const [unlocked,  _setUnlocked] = useState(() => load('unlocked', '') === '1');
  const initialMode = validated(load('boardMode', BOARD_MODE.CLASSIC), BOARD_MODES, BOARD_MODE.CLASSIC);
  // If the user has the mode set to custom but is not unlocked (cleared storage etc.),
  // fall back to classic until they unlock again.
  const [boardMode, _setBoardMode] = useState(() =>
    (initialMode === BOARD_MODE.CUSTOM && !load('unlocked', '')) ? BOARD_MODE.CLASSIC : initialMode
  );
  const [greenSkin, _setGreenSkin] = useState(() =>
    validated(load('greenGroupSkin', GREEN_SKIN_KEYS[0]), GREEN_SKIN_KEYS, GREEN_SKIN_KEYS[0])
  );

  // Apply theme to <html data-theme="…">.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Apply font-size to <html data-font-size="…">.
  useEffect(() => {
    document.documentElement.setAttribute('data-font-size', fontSize);
  }, [fontSize]);

  const setTheme = useCallback((v) => {
    const safe = validated(v, THEMES, 'telegram');
    save('theme', safe);
    _setTheme(safe);
  }, []);

  const setFontSize = useCallback((v) => {
    const safe = validated(v, FONTSIZES, 'normal');
    save('fontSize', safe);
    _setFontSize(safe);
  }, []);

  const setLanguage = useCallback((v) => {
    const safe = validated(v, LANGUAGE_KEYS, 'uk');
    // The i18n module owns the value + the localStorage 'appLanguage' key
    // and broadcasts to every useLanguage subscriber.
    setLanguageGlobal(safe);
  }, []);

  const setBoardMode = useCallback((v) => {
    const safe = validated(v, BOARD_MODES, BOARD_MODE.CLASSIC);
    // Can't pick custom unless the player is unlocked. Silently clamp.
    if (safe === BOARD_MODE.CUSTOM && load('unlocked', '') !== '1') {
      save('boardMode', BOARD_MODE.CLASSIC);
      _setBoardMode(BOARD_MODE.CLASSIC);
      return;
    }
    save('boardMode', safe);
    _setBoardMode(safe);
  }, []);

  const setGreenSkin = useCallback((v) => {
    const safe = validated(v, GREEN_SKIN_KEYS, GREEN_SKIN_KEYS[0]);
    save('greenGroupSkin', safe);
    _setGreenSkin(safe);
  }, []);

  /** Returns true on success, false on bad code. */
  const tryUnlock = useCallback((code) => {
    if (String(code).trim() !== UNLOCK_CODE) return false;
    save('unlocked', '1');
    _setUnlocked(true);
    return true;
  }, []);

  return {
    theme, setTheme,
    fontSize, setFontSize,
    language, setLanguage,
    boardMode, setBoardMode,
    greenSkin, setGreenSkin,
    unlocked, tryUnlock,
  };
}
