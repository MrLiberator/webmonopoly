/**
 * TextWithVocab — wraps any words in `text` that match a vocabulary entry
 * with a tappable `<VocabularyWord>` token. A tap pops a small dark tooltip
 * showing the English + Romansh translations.
 *
 * Only active in Study mode (English / Romansh) — in Ukrainian mode the
 * text is rendered plain so the underlines don't distract during play.
 */

import { useEffect, useRef, useState } from 'react';
import { t, isStudyMode } from '../i18n/index.js';
import { findVocabEntry } from '../i18n/vocabulary.js';

export default function TextWithVocab({ text }) {
  if (text == null) return null;
  const str = String(text);
  if (!isStudyMode()) return str;
  const parts = str.split(/(\s+)/);
  return (
    <>
      {parts.map((part, idx) => {
        if (!part || /^\s+$/.test(part)) return part;
        const entry = findVocabEntry(part);
        if (!entry) return part;
        return <VocabularyWord key={idx} display={part} entry={entry} />;
      })}
    </>
  );
}

export function VocabularyWord({ display, entry }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown, { passive: true });
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <span
      ref={rootRef}
      className={`vocab-word${open ? ' vocab-open' : ''}`}
      onClick={(e) => { e.stopPropagation(); setOpen(v => !v); }}
    >
      {display}
      {open && (
        <span className="vocab-tooltip">
          {entry.en} / {entry.rm} ({t('vocab.romanshLabel')})
        </span>
      )}
    </span>
  );
}
