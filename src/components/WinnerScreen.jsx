import { useEffect, useMemo, useRef } from 'react';
import { t } from '../i18n/index.js';
import { useSettings } from '../hooks/useSettings.js';
import CapitalChart from './CapitalChart.jsx';
import HeatmapBoard from './HeatmapBoard.jsx';

export default function WinnerScreen({ engine, myPlayerId, onNewGame }) {
  const winner = engine.playerById(engine.winnerId);
  const loser  = engine.players.find(p => p.id !== winner?.id);
  const youWon = winner?.id === myPlayerId;
  const settings = useSettings();

  const winnerWorth = winner ? winner.netWorth(engine.ownedBy(winner.id)) : 0;
  const loserWorth  = loser  ? loser.netWorth(engine.ownedBy(loser.id))  : 0;

  // Append finished game to local history exactly once per mount.
  const recorded = useRef(false);
  useEffect(() => {
    if (recorded.current || !winner || !loser) return;
    recorded.current = true;
    settings.appendGameHistory({
      ts: Date.now(),
      winnerName: winner.name,
      loserName:  loser.name,
      turns:      engine.totalTurns,
      boardMode:  engine.boardMode,
    });
  }, [winner, loser, engine.totalTurns, engine.boardMode, settings]);

  // ── Stats panel data ─────────────────────────────────────────────────────
  const winStats = engine.stats?.perPlayer?.[winner?.id];
  const loseStats = engine.stats?.perPlayer?.[loser?.id];

  const totalDice    = (winStats?.rolls   || 0) + (loseStats?.rolls   || 0);
  const totalDoubles = (winStats?.doubles || 0) + (loseStats?.doubles || 0);
  const totalSum     = (winStats?.sum     || 0) + (loseStats?.sum     || 0);
  const avgRoll = totalDice > 0 ? (totalSum / totalDice).toFixed(2) : '—';

  const allBig = [winStats?.biggestRent, loseStats?.biggestRent].filter(Boolean);
  const biggest = allBig.length > 0
    ? allBig.reduce((a, b) => (a.amount >= b.amount ? a : b), { amount: 0, cell: '—' })
    : { amount: 0, cell: '—' };

  const propsBought = (winStats?.propsBought || 0) + (loseStats?.propsBought || 0);
  const housesBuilt = (winStats?.housesBuilt || 0) + (loseStats?.housesBuilt || 0);
  const hotelsBuilt = (winStats?.hotelsBuilt || 0) + (loseStats?.hotelsBuilt || 0);

  // ── Export-as-PNG via dom-to-image fallback (uses html2canvas if present) ─
  const cardRef = useRef(null);
  const onExport = async () => {
    const node = cardRef.current;
    if (!node) return;
    try {
      // Use the browser-native rasteriser via SVG-in-foreignObject. Heavy
      // dependencies (html2canvas) would bloat the bundle for a single feature.
      const dataUrl = await rasterizeNode(node);
      const link = document.createElement('a');
      link.download = `webmonopoly-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.warn('Export failed:', err);
    }
  };

  return (
    <div className="overlay">
      <div className="card winner-card" ref={cardRef}>
        <h1 className="title">{t('winner.heading')}</h1>
        <div className="winner-trophy">🏆</div>
        <p className="winner-name" style={{ color: winner?.color }}>
          {winner?.piece} {winner?.name}
        </p>
        <p className="hint">
          {youWon ? t('winner.youWon') : t('winner.youLost')}
        </p>

        {/* Net worth + bankruptcy summary */}
        <div className="winner-stats">
          <h3 className="stats-heading">{t('winner.statsHeading')}</h3>
          <div className="modal-row">
            <span>{t('winner.rounds')}</span>
            <strong>{engine.round}</strong>
          </div>
          {winner && (
            <div className="modal-row" style={{ color: winner.color }}>
              <span>{winner.piece} {winner.name}</span>
              <strong>${winnerWorth}</strong>
            </div>
          )}
          {loser && (
            <div className="modal-row" style={{ color: loser.color }}>
              <span>{loser.piece} {loser.name}</span>
              <strong>${loserWorth}</strong>
            </div>
          )}
          {engine.bankruptId && loser && (
            <p className="small hint">{t('winner.bankrupt', { player: loser.name })}</p>
          )}
        </div>

        {/* v1.1 — match statistics */}
        <div className="winner-stats">
          <h3 className="stats-heading">{t('stats.heading')}</h3>
          <div className="modal-row small"><span>{t('stats.dice',         { rolls: totalDice, doubles: totalDoubles })}</span></div>
          <div className="modal-row small"><span>{t('stats.avgRoll',      { avg: avgRoll })}</span></div>
          <div className="modal-row small"><span>{t('stats.biggestRent',  { amount: biggest.amount, cell: biggest.cell ?? '—' })}</span></div>
          <div className="modal-row small"><span>{t('stats.propsBought',  { n: propsBought })}</span></div>
          <div className="modal-row small"><span>{t('stats.housesBuilt',  { n: housesBuilt })}</span></div>
          <div className="modal-row small"><span>{t('stats.hotelsBuilt',  { n: hotelsBuilt })}</span></div>
        </div>

        {/* Capital chart */}
        <div className="winner-stats">
          <h3 className="stats-heading">{t('stats.capitalChart')}</h3>
          <CapitalChart engine={engine} />
        </div>

        {/* Heatmap */}
        <div className="winner-stats">
          <h3 className="stats-heading">{t('stats.heatmapTitle')}</h3>
          <HeatmapBoard engine={engine} greenSkin={settings.greenSkin} />
        </div>

        <button className="secondary block" onClick={onExport}>
          {t('stats.exportBtn')}
        </button>
        <button className="primary block" onClick={onNewGame}>
          {t('winner.newGameBtn')}
        </button>
      </div>
    </div>
  );
}

/**
 * Rasterize a DOM node to a PNG dataURL via SVG foreignObject. Lightweight
 * (zero dependency) — quality is fine for "save as picture" exports.
 */
async function rasterizeNode(node) {
  const { width, height } = node.getBoundingClientRect();
  const w = Math.ceil(width);
  const h = Math.ceil(height);
  const cloned = node.cloneNode(true);
  const inlineStyles = collectComputedStyles(node, cloned);
  const wrapper = document.createElement('div');
  wrapper.appendChild(cloned);
  const html = `<div xmlns="http://www.w3.org/1999/xhtml"><style>${inlineStyles}</style>${wrapper.innerHTML}</div>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%">${html}</foreignObject></svg>`;
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = await loadImage(url);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  canvas.getContext('2d').drawImage(img, 0, 0);
  URL.revokeObjectURL(url);
  return canvas.toDataURL('image/png');
}

function collectComputedStyles() {
  // Minimal: pull just the body's font + colors so the rasterised image
  // looks like the UI. Full computed-style inlining is expensive and rare.
  const html = document.documentElement;
  const body = document.body;
  const htmlStyle = window.getComputedStyle(html);
  const bodyStyle = window.getComputedStyle(body);
  return `
    div { font-family: ${bodyStyle.fontFamily}; color: ${bodyStyle.color};
          background: ${bodyStyle.backgroundColor}; font-size: ${htmlStyle.fontSize}; }
  `;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload  = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
