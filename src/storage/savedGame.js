/**
 * savedGame — persists the live game in the browser's localStorage.
 *
 * Hot-seat mode has no server: the whole engine state (GameEngine.toJSON())
 * is written after every action and read back on page load, so a reload or
 * a closed tab continues exactly where the players stopped.
 */

const KEY = 'webmonopoly:savedGame:v1';

export function loadSavedGame() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.players) || data.players.length < 2) return null;
    return data;
  } catch {
    return null;
  }
}

export function saveGame(state) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch (err) {
    // Quota exceeded / private mode — the game still works, just not resumable.
    console.warn('Could not save game:', err);
  }
}

export function clearSavedGame() {
  try { window.localStorage.removeItem(KEY); } catch { /* ignore */ }
}
