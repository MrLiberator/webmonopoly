/**
 * Supabase client singleton.
 * Returns null if credentials are not configured or invalid — the app falls
 * back to a "no-sync" local mode so you can develop on a phone before the
 * project is provisioned. Importantly, we never let a bad env var crash the
 * bundle at module load time (which would blank-screen the whole app).
 */

import { createClient } from '@supabase/supabase-js';

const RAW_URL = import.meta.env.VITE_SUPABASE_URL;
const RAW_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

function looksLikeHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^https?:\/\/[^\s/]+/.test(trimmed)) return false;
  try {
    // eslint-disable-next-line no-new
    new URL(trimmed);
    return true;
  } catch {
    return false;
  }
}

const URL_OK =
  looksLikeHttpsUrl(RAW_URL) && !String(RAW_URL).includes('YOUR-PROJECT');
const KEY_OK =
  typeof RAW_KEY === 'string' &&
  RAW_KEY.length > 20 &&
  !RAW_KEY.includes('YOUR-ANON-KEY');

export const isSupabaseConfigured = URL_OK && KEY_OK;

function buildClient() {
  if (!isSupabaseConfigured) return null;
  try {
    return createClient(RAW_URL.trim(), RAW_KEY.trim(), {
      realtime: { params: { eventsPerSecond: 5 } },
    });
  } catch (err) {
    // Don't take the whole app down because of a bad env var; log and degrade.
    // eslint-disable-next-line no-console
    console.error('Supabase createClient failed; running in unconfigured mode.', err);
    return null;
  }
}

export const supabase = buildClient();
