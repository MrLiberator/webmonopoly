/**
 * Tappable vocabulary entries — shown only in Study mode (English / Romansh).
 *
 * Each key is the dictionary form of a Ukrainian word. Components that render
 * Ukrainian text (cell names, log lines, button labels, etc.) scan their
 * strings and wrap any matching word in a `<VocabularyWord>` token that
 * pops the English + Romansh translations.
 *
 * Matching is stem-based (case-insensitive prefix of `STEM_LEN` chars) so
 * grammatical case variations still trigger the tooltip, e.g. the
 * dictionary form "Архітектор" matches the cell word "Архітектури".
 */

export const VOCABULARY = {
  // ── Professions / titles ──────────────────────────────────────────────────
  'Ювелір':         { en: 'Jeweller',           rm: 'Bijuteri' },
  'Інформатик':     { en: 'Computer Scientist', rm: 'Informaticher' },
  'Архітектор':     { en: 'Architect',          rm: 'Architect' },

  // ── Buildings / institutions ─────────────────────────────────────────────
  'Університет':    { en: 'University',         rm: 'Universitad' },
  'Факультет':      { en: 'Faculty',            rm: 'Facultad' },
  'Залізниця':      { en: 'Railway',            rm: 'Viafier' },

  // ── Food (custom board) ──────────────────────────────────────────────────
  'Рамен':          { en: 'Ramen',              rm: 'Ramen' },
  'Суші':           { en: 'Sushi',              rm: 'Sushi' },

  // ── Special-square names ─────────────────────────────────────────────────
  'Старт':          { en: 'Start',              rm: 'Entschatta' },
  'Японський':      { en: 'Japanese',           rm: 'Giapunais' },
  'Сад':            { en: 'Garden',             rm: 'Curtin' },
  'Замок':          { en: 'Castle',             rm: 'Chastè' },
  'Люблінський':    { en: 'Lublin',             rm: 'Lublin' },
  "В'язниця":       { en: 'Jail',               rm: 'Praschun' },

  // ── Game mechanics ───────────────────────────────────────────────────────
  'будинок':        { en: 'house',              rm: 'chasa' },
  'готель':         { en: 'hotel',              rm: 'hotel' },
  'оренда':         { en: 'rent',               rm: 'locaziun' },
  'застава':        { en: 'mortgage',           rm: 'ipoteca' },
  'банкрутство':    { en: 'bankruptcy',         rm: 'concurs' },
  'власник':        { en: 'owner',              rm: 'proprietari' },
  'купити':         { en: 'buy',                rm: 'cumprar' },
  'продати':        { en: 'sell',               rm: 'vender' },
};

// First N characters are compared as a case-insensitive prefix.
// 4 is enough to distinguish all current entries and forgiving enough
// to match grammatical case forms ("Архітектори", "Факультету", "будинків", …).
const STEM_LEN = 4;

/**
 * Returns the vocabulary entry whose stem prefixes `word`, or null.
 * The returned object also carries `key` (the dictionary form) for display.
 */
export function findVocabEntry(word) {
  if (!word) return null;
  const lower = String(word).toLowerCase();
  for (const [key, value] of Object.entries(VOCABULARY)) {
    const stem = key.toLowerCase().slice(0, Math.min(STEM_LEN, key.length));
    if (lower.startsWith(stem)) {
      return { key, ...value };
    }
  }
  return null;
}
