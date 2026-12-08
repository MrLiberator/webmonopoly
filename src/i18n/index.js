/**
 * i18n entry point — reactive language switching.
 *
 * `t(key, vars)`     — synchronous lookup against the currently active language.
 *                       Falls back to the key if missing so the UI never shows
 *                       `undefined`. Supports {placeholder} interpolation.
 *
 * `setLanguage(lang)` — swap the active language. Persists to localStorage
 *                       under the `appLanguage` key and notifies subscribers.
 *
 * `useLanguage()`    — React hook (via useSyncExternalStore) that re-renders
 *                       any component that calls it whenever the language
 *                       changes. Put it near the top of the tree (App.jsx)
 *                       so a switch instantly updates everything.
 */

import { useSyncExternalStore } from 'react';
import { uk } from './uk.js';
import { en } from './en.js';
import { rm } from './rm.js';

export const LANGUAGES = { uk, en, rm };
const FALLBACK = 'uk';
const LS_KEY = 'appLanguage';

/** Languages that should trigger the in-modal vocabulary underlines (Study mode). */
export const STUDY_LANGUAGES = new Set(['en', 'rm']);
export function isStudyMode(lang = getLanguage()) {
  return STUDY_LANGUAGES.has(lang);
}

function readInitial() {
  try {
    const stored = typeof localStorage !== 'undefined'
      ? localStorage.getItem(LS_KEY)
      : null;
    if (stored && LANGUAGES[stored]) return stored;
  } catch { /* ignore */ }
  return FALLBACK;
}

let activeLang = readInitial();

// Subscribers for useSyncExternalStore — every call to setLanguage notifies them.
let version = 0;
const listeners = new Set();

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function getVersion() {
  return version;
}

/** Currently active language code ('uk' | 'en'). */
export function getLanguage() {
  return activeLang;
}

/** Persist + swap + notify. Idempotent. */
export function setLanguage(lang) {
  if (!LANGUAGES[lang]) return;
  if (lang === activeLang) return;
  activeLang = lang;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LS_KEY, lang);
  } catch { /* ignore */ }
  version += 1;
  for (const fn of listeners) fn();
}

/**
 * React hook — re-renders the caller whenever the language changes.
 * Returns the active language code.
 */
export function useLanguage() {
  useSyncExternalStore(subscribe, getVersion, getVersion);
  return activeLang;
}

/**
 * Lookup a dotted key (e.g. 'actions.roll') in the active language, with
 * optional {placeholder} interpolation. Falls back to `key` if missing.
 */
function lookup(strings, key) {
  return key.split('.').reduce((acc, k) => (acc == null ? acc : acc[k]), strings);
}

export function t(key, vars) {
  // Missing keys fall back to English (closest for Romansh study mode), then Ukrainian.
  let value = lookup(LANGUAGES[activeLang] || LANGUAGES[FALLBACK], key);
  if (typeof value !== 'string') value = lookup(LANGUAGES.en, key);
  if (typeof value !== 'string') value = lookup(LANGUAGES[FALLBACK], key);
  if (typeof value !== 'string') return key;
  if (!vars) return value;
  return value.replace(/\{(\w+)\}/g, (_, name) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : `{${name}}`
  );
}
