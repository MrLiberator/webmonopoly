/**
 * ErrorBoundary — catches any render-time crash in the React tree and shows
 * a friendly Ukrainian fallback. Logs the error to the console so it's still
 * visible in DevTools.
 *
 * Wraps the entire app in src/main.jsx.
 */

import { Component } from 'react';
import { t } from '../i18n/index.js';

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('App crashed:', error, info);
  }

  reload = () => {
    try { window.location.reload(); } catch { /* ignore */ }
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="overlay">
        <div className="card">
          <h1 className="title">{t('fatal.heading')}</h1>
          <p className="hint">{t('fatal.body')}</p>
          <button className="primary block" onClick={this.reload}>
            {t('fatal.reloadBtn')}
          </button>
        </div>
      </div>
    );
  }
}
