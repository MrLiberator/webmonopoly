/**
 * useTelegram — convenience hook around window.Telegram.WebApp.
 * Returns { tg, user, ready } where:
 *   tg     — the raw SDK object (or null when running outside Telegram)
 *   user   — the Telegram user object, or null
 *   ready  — boolean, true once WebApp.ready() has run
 *
 * Also exposes haptic + viewport helpers that no-op when running in a browser.
 */

import { useEffect, useState, useCallback } from 'react';

function getTg() {
  if (typeof window === 'undefined') return null;
  const tg = window.Telegram?.WebApp ?? null;
  // The SDK object exists even in a plain browser if the script was loaded;
  // only treat it as Telegram when it actually carries launch data.
  return tg && tg.initData ? tg : null;
}

export function useTelegram() {
  const [ready, setReady] = useState(false);
  const tg = getTg();

  useEffect(() => {
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      // Telegram sets data-color-scheme on <html> — match it.
      document.documentElement.dataset.tgScheme = tg.colorScheme || 'dark';
    } catch (e) {
      console.warn('Telegram SDK ready() failed:', e);
    }
    setReady(true);
  }, [tg]);

  const haptic = useCallback((style = 'light') => {
    try {
      tg?.HapticFeedback?.impactOccurred(style);
    } catch {
      /* outside Telegram or unsupported */
    }
  }, [tg]);

  const notify = useCallback((kind = 'success') => {
    try {
      tg?.HapticFeedback?.notificationOccurred(kind);
    } catch {
      /* noop */
    }
  }, [tg]);

  return {
    tg,
    user: tg?.initDataUnsafe?.user ?? null,
    ready,
    haptic,
    notify,
    isInsideTelegram: Boolean(tg),
  };
}
