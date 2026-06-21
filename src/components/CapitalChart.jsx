/**
 * CapitalChart — minimal inline SVG line chart of each player's net worth
 * over turns. Reads `engine.stats.perPlayer[id].netHistory`.
 *
 * Two-player only (matches the rest of the app). No tooltips, just the
 * lines + axes labels + final values.
 */

const WIDTH  = 320;
const HEIGHT = 140;
const PADDING_X = 32;
const PADDING_Y = 12;

export default function CapitalChart({ engine }) {
  const players = engine.players;
  if (!engine.stats?.perPlayer) return null;

  // Pull each player's series.
  const series = players.map(p => ({
    color: p.color,
    name:  p.name,
    piece: p.piece,
    points: engine.stats.perPlayer[p.id]?.netHistory || [{ turn: 0, value: p.money }],
  }));

  // Compute bounds.
  const allValues = series.flatMap(s => s.points.map(pt => pt.value));
  const allTurns  = series.flatMap(s => s.points.map(pt => pt.turn));
  const minVal = Math.min(0, ...allValues);
  const maxVal = Math.max(...allValues, 100);
  const maxTurn = Math.max(1, ...allTurns);

  const sx = (turn) => PADDING_X + (turn / maxTurn) * (WIDTH - PADDING_X - 8);
  const sy = (val)  => {
    const range = (maxVal - minVal) || 1;
    return HEIGHT - PADDING_Y - ((val - minVal) / range) * (HEIGHT - PADDING_Y * 2);
  };

  const baselineY = sy(0);

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="capital-chart" role="img">
      {/* Axes */}
      <line x1={PADDING_X} y1={PADDING_Y} x2={PADDING_X} y2={HEIGHT - PADDING_Y}
            stroke="currentColor" strokeOpacity="0.25" />
      <line x1={PADDING_X} y1={baselineY} x2={WIDTH - 8} y2={baselineY}
            stroke="currentColor" strokeOpacity="0.25" strokeDasharray="2 2" />
      <text x={4} y={PADDING_Y + 4} fontSize="9" fill="currentColor" opacity="0.6">
        ${maxVal}
      </text>
      <text x={4} y={HEIGHT - PADDING_Y} fontSize="9" fill="currentColor" opacity="0.6">
        ${minVal}
      </text>

      {/* Series */}
      {series.map((s, idx) => {
        const path = s.points
          .map((pt, i) => `${i === 0 ? 'M' : 'L'}${sx(pt.turn).toFixed(1)},${sy(pt.value).toFixed(1)}`)
          .join(' ');
        const last = s.points[s.points.length - 1];
        return (
          <g key={idx}>
            <path d={path} fill="none" stroke={s.color} strokeWidth="2" />
            {last && (
              <circle cx={sx(last.turn)} cy={sy(last.value)} r="3" fill={s.color} />
            )}
          </g>
        );
      })}

      {/* Final-value labels */}
      {series.map((s, idx) => {
        const last = s.points[s.points.length - 1];
        if (!last) return null;
        return (
          <text
            key={`lbl-${idx}`}
            x={WIDTH - 4} y={PADDING_Y + 10 + idx * 12}
            fontSize="10" textAnchor="end"
            fill={s.color}
          >
            {s.piece} ${last.value}
          </text>
        );
      })}
    </svg>
  );
}
