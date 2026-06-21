/**
 * RentToast — small slide-in info card at the bottom of the screen when
 * a rent event happens. Auto-dismisses after 4 seconds; tap to dismiss early.
 *
 * Toast is purely local (not synced) — each client shows its own perspective
 * (red tint when I pay, green when I collect).
 */

import { useEffect, useState } from 'react';
import { t } from '../i18n/index.js';

export default function RentToast({ toast, onDismiss }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!toast) return;
    setVisible(true);
    const t1 = setTimeout(() => setVisible(false), 3700);
    const t2 = setTimeout(() => onDismiss?.(), 4000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [toast, onDismiss]);

  if (!toast) return null;
  const { payerName, ownerName, cellName, amount, perspective, houses } = toast;
  const youAreOwner = perspective === 'owner';

  return (
    <div
      className={`rent-toast ${youAreOwner ? 'rent-toast-in' : 'rent-toast-out'}${visible ? '' : ' rent-toast-hide'}`}
      onClick={() => { setVisible(false); onDismiss?.(); }}
    >
      <div className="rent-toast-cell">{cellName}</div>
      <div className="rent-toast-line">
        {youAreOwner
          ? t('log.rentFromOther', { cell: '', payer: payerName, amount })
              .replace('  ', ' ').trim()
          : t('log.rentToOwner',   { cell: '', owner: ownerName, amount })
              .replace('  ', ' ').trim()}
      </div>
      {houses > 0 && (
        <div className="rent-toast-meta">🏠 × {houses}</div>
      )}
    </div>
  );
}
