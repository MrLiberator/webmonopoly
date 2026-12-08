import { useEffect, useRef } from 'react';
import { t } from '../i18n/index.js';
import { useSettings } from '../hooks/useSettings.js';
import CapitalChart from './CapitalChart.jsx';
import HeatmapBoard from './HeatmapBoard.jsx';

export default function WinnerScreen({ engine, onNewGame }) {
  const winner = engine.playerById(engine.winnerId)
              || engine.players.find(p => !p.bankrupt);
  const losers = engine.players.filter(p => p.id !== winner?.id);
  const settings = useSettings();

  const worth = (p) => p.netWorth(engine.ownedBy(p.id));
  // Final standings: winner first, then everyone else by net worth.
  const standings = [winner, ...[...losers].sort((a, b) => worth(b) - worth(a))]
    .filter(Boolean);

  // Append finished game to local history exactly once per mount.
  const recorded = useRef(false);
  useEffect(() => {
    if (recorded.current || !winner || losers.length === 0) return;
    recorded.current = true;
    settings.appendGameHistory({
      ts: Date.now(),
      winnerName: winner.name,
      loserName:  losers.map(p => p.name).join(', '),
      turns:      engine.totalTurns,
      boardMode:  engine.boardMode,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [winner, engine.totalTurns, engine.boardMode, settings]);

  // ── Stats panel data (summed over every player) ──────────────────────────
  const allStats = engine.players
    .map(p => engine.stats?.perPlayer?.[p.id])
    .filter(Boolean);
  const sum = (field) => allStats.reduce((acc, s) => acc + (s[field] || 0), 0);

  const totalDice    = sum('rolls');
  const totalDoubles = sum('doubles');
  const totalSum     = sum('sum');
  const avgRoll = totalDice > 0 ? (totalSum / totalDice).toFixed(2) : '—';

  const allBig = allStats.map(s => s.biggestRent).filter(Boolean);
  const biggest = allBig.length > 0
    ? allBig.reduce((a, b) => (a.amount >= b.amount ? a : b), { amount: 0, cell: '—' })
    : { amount: 0, cell: '—' };

  const propsBought = sum('propsBought');
  const housesBuilt = sum('housesBuilt');
  const hotelsBuilt = sum('hotelsBuilt');
  const bankruptPlayer = engine.playerById(engine.bankruptId);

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
          {t('winner.hotseatWon', { player: winner?.name ?? '' })}
        </p>

        {/* Net worth + bankruptcy summary */}
        <div className="winner-stats">
          <h3 className="stats-heading">{t('winner.statsHeading')}</h3>
          <div className="modal-row">
            <span>{t('winner.rounds')}</span>
            <strong>{engine.round}</strong>
          </div>
          {standings.map(p => (
            <div key={p.id} className="modal-row" style={{ color: p.color }}>
              <span>{p.piece} {p.name}{p.bankrupt ? ' 💸' : ''}</span>
              <strong>${worth(p)}</strong>
            </div>
          ))}
          {bankruptPlayer && (
            <p className="small hint">{t('winner.bankrupt', { player: bankruptPlayer.name })}</p>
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
