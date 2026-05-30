import { useState } from 'react';
import { t } from '../i18n/index.js';

export default function WaitingScreen({ code }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked; user can read the code visually */
    }
  };

  return (
    <div className="overlay">
      <div className="card">
        <h1 className="title">{t('waiting.heading')}</h1>
        <p className="hint">{t('waiting.shareCodeHint')}</p>
        <div className="code-big">{code}</div>
        <button className="primary block" onClick={copy}>
          {copied ? t('waiting.copied') : t('waiting.copyBtn')}
        </button>
      </div>
    </div>
  );
}
