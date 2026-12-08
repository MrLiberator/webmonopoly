/**
 * scripts/backup-supabase.js — dump the `rooms` table to a timestamped JSON.
 *
 * Run with: `npm run backup`  (or `node scripts/backup-supabase.js`)
 *
 * Reads credentials from .env.local (the same file Vite uses):
 *   VITE_SUPABASE_URL
 *   VITE_SUPABASE_ANON_KEY
 *
 * Writes to `backups/rooms-YYYY-MM-DD_HH-mm-ss.json`.
 *
 * The anon key is "publicly safe" — the rooms table has open RLS by design
 * (game-code is the only secret) — so this script doesn't need any extra
 * service-role credentials.
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const ENV_PATH = join(ROOT, '.env.local');
const BACKUP_DIR = join(ROOT, 'backups');

// ── 1. Parse .env.local ──────────────────────────────────────────────────────

function parseDotenv(path) {
  if (!existsSync(path)) {
    fail(`.env.local not found at ${path}`);
  }
  const raw = readFileSync(path, 'utf-8');
  const out = {};
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    // Strip surrounding quotes (single or double).
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

const env = parseDotenv(ENV_PATH);
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_ANON_KEY;

if (!url || !/^https?:\/\//.test(url)) {
  fail('VITE_SUPABASE_URL is missing or invalid in .env.local');
}
if (!key || key.length < 20) {
  fail('VITE_SUPABASE_ANON_KEY is missing or invalid in .env.local');
}

// ── 2. Fetch every row in `rooms` ────────────────────────────────────────────

const client = createClient(url, key);

console.log(`📡  Connecting to ${url}…`);
const { data, error } = await client
  .from('rooms')
  .select('code, state, updated_at')
  .order('updated_at', { ascending: false });

if (error) {
  fail(`Supabase error: ${error.message}\n` +
       `If the project is paused, resume it in the dashboard and retry.`);
}

console.log(`📋  Fetched ${data.length} room${data.length === 1 ? '' : 's'}.`);

// ── 3. Write to backups/ ─────────────────────────────────────────────────────

if (!existsSync(BACKUP_DIR)) mkdirSync(BACKUP_DIR, { recursive: true });

const stamp = new Date().toISOString().replace(/[:T]/g, '-').replace(/\..*$/, '');
const outFile = join(BACKUP_DIR, `rooms-${stamp}.json`);

const payload = {
  exportedAt: new Date().toISOString(),
  supabaseUrl: url,
  rowCount: data.length,
  rooms: data,
};

writeFileSync(outFile, JSON.stringify(payload, null, 2), 'utf-8');
const sizeKB = (Buffer.byteLength(JSON.stringify(payload)) / 1024).toFixed(1);

console.log(`✅  Wrote ${outFile.replace(ROOT + '\\', '').replace(ROOT + '/', '')} (${sizeKB} KB)`);

// ── helpers ──────────────────────────────────────────────────────────────────

function fail(msg) {
  console.error(`❌  ${msg}`);
  process.exit(1);
}
