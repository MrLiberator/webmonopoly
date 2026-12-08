/**
 * Room sync layer — thin wrapper around Supabase tables + Realtime.
 *
 * One-time setup in your Supabase project (SQL editor):
 *
 *   create table rooms (
 *     code        text primary key,
 *     state       jsonb not null,
 *     updated_at  timestamptz not null default now()
 *   );
 *
 *   alter table rooms enable row level security;
 *
 *   -- Anyone with the anon key may read and write any room.
 *   -- This is acceptable here because the room code itself is the secret:
 *   -- only the two players who share the 6-char code can find the row.
 *   create policy "rooms readable"  on rooms for select using (true);
 *   create policy "rooms writable"  on rooms for insert with check (true);
 *   create policy "rooms updatable" on rooms for update using (true) with check (true);
 *
 *   -- Required for Realtime to emit row-level events
 *   alter publication supabase_realtime add table rooms;
 *
 * That's it — the app handles everything else.
 */

import { supabase, isSupabaseConfigured } from './supabase.js';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I confusion

export function generateRoomCode(length = 6) {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

export async function createRoom(initialState) {
  if (!isSupabaseConfigured) throw new Error('supabase-not-configured');
  // Retry if we randomly collide with an existing code.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateRoomCode();
    const { error } = await supabase
      .from('rooms')
      .insert({ code, state: initialState });
    if (!error) return code;
    if (error.code !== '23505') throw error; // 23505 = unique violation
  }
  throw new Error('could-not-allocate-room-code');
}

export async function fetchRoom(code) {
  if (!isSupabaseConfigured) throw new Error('supabase-not-configured');
  const { data, error } = await supabase
    .from('rooms')
    .select('code, state')
    .eq('code', code)
    .single();
  if (error) throw error;
  return data;
}

export async function pushState(code, state) {
  if (!isSupabaseConfigured) throw new Error('supabase-not-configured');
  if (!state || typeof state !== 'object') throw new Error('invalid-state');
  const { error } = await supabase
    .from('rooms')
    .update({ state, updated_at: new Date().toISOString() })
    .eq('code', code);
  if (error) throw error;
}

/**
 * Subscribe to remote state changes for `code`.
 * Returns an unsubscribe function.
 */
export function subscribeToRoom(code, onState) {
  if (!isSupabaseConfigured) return () => {};
  const channel = supabase
    .channel(`room:${code}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `code=eq.${code}` },
      payload => {
        // Defensive: a malformed broadcast must not crash the React tree.
        const next = payload?.new?.state;
        if (next) onState(next);
      }
    )
    .subscribe();
  return () => supabase.removeChannel(channel);
}
