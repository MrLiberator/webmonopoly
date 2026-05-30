/**
 * EventLog — shows the latest game events, newest first.
 *
 * - `log` comes from the engine; each entry is { key, vars, ts }.
 * - `extraEntries` (optional) is a list of cosmetic, locally-injected
 *   lines (used by the bankruptcy cinematic). Each entry is already a
 *   resolved string — no translation pass.
 *
 * Words that appear in the vocabulary map become tappable EN/Romansh
 * tooltips when Study mode is active (TextWithVocab handles the gating).
 */

import { t } from '../i18n/index.js';
import TextWithVocab from './TextWithVocab.jsx';

export default function EventLog({ log, extraEntries = [] }) {
  const hasAny = extraEntries.length > 0 || (log && log.length > 0);
  if (!hasAny) {
    return <div className="log log-empty">{t('log.empty')}</div>;
  }

  // Newest first: cinematic lines (already in reveal order, newest LAST in array)
  // get reversed so the newest line is on top.
  const reversedExtra = [...extraEntries].reverse();
  const logRows = (log || []).slice(0, 6 - reversedExtra.length).map((entry, idx) => ({
    text: t(entry.key, entry.vars),
    key: `${entry.ts}-${idx}`,
    fromLog: true,
  }));
  const extraRows = reversedExtra.map((text, idx) => ({
    text,
    key: `extra-${idx}`,
    cinematic: true,
  }));
  const rows = [...extraRows, ...logRows].slice(0, 6);

  return (
    <div className="log">
      {rows.map((row, idx) => (
        <div
          key={row.key}
          className={`log-row${idx === 0 ? ' log-new' : ''}${row.cinematic ? ' log-cinematic' : ''}`}
        >
          <TextWithVocab text={row.text} />
        </div>
      ))}
    </div>
  );
}
