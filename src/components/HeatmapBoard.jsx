/**
 * HeatmapBoard — small 11×11 stylised board that paints each cell with an
 * opacity proportional to how often it was visited during the game.
 * Read from `engine.stats.cellVisits`.
 *
 * Renders as a compact SVG so it can be exported to an image later.
 */

import { CELLS, BOARD_MODE, cellDisplayName } from '../game/Board.js';

const CELL = 24;     // px per mini-cell
const PAD  = 4;

function cellGridPos(i) {
  if (i === 0)               return { col: 11, row: 11 };
  if (i >= 1  && i <= 9)     return { col: 11 - i, row: 11 };
  if (i === 10)              return { col: 1,  row: 11 };
  if (i >= 11 && i <= 19)    return { col: 1,  row: 11 - (i - 10) };
  if (i === 20)              return { col: 1,  row: 1 };
  if (i >= 21 && i <= 29)    return { col: 1 + (i - 20), row: 1 };
  if (i === 30)              return { col: 11, row: 1 };
  if (i >= 31 && i <= 39)    return { col: 11, row: 1 + (i - 30) };
  return { col: 1, row: 1 };
}

export default function HeatmapBoard({ engine, greenSkin = 'cities' }) {
  const visits = engine.stats?.cellVisits || {};
  const maxVisits = Math.max(1, ...Object.values(visits));
  const boardMode = engine.boardMode ?? BOARD_MODE.CLASSIC;

  const size = 11 * CELL + PAD * 2;

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="heatmap-board" role="img">
      <rect width={size} height={size} fill="var(--bg-2)" rx="6" />
      {CELLS.map(cell => {
        const { col, row } = cellGridPos(cell.i);
        const x = PAD + (col - 1) * CELL;
        const y = PAD + (row - 1) * CELL;
        const v = visits[cell.i] || 0;
        const intensity = v / maxVisits;
        const fill = v > 0
          ? `rgba(247, 148, 29, ${0.15 + intensity * 0.7})`   // orange ramp
          : 'rgba(255, 255, 255, 0.04)';
        const name = cellDisplayName(cell, { greenSkin, boardMode });
        return (
          <g key={cell.i}>
            <rect
              x={x} y={y} width={CELL - 1} height={CELL - 1}
              fill={fill} stroke="rgba(255,255,255,0.06)" strokeWidth="0.5"
            >
              <title>{name}: {v}</title>
            </rect>
            {v >= maxVisits * 0.5 && (
              <text
                x={x + CELL / 2} y={y + CELL / 2 + 4}
                textAnchor="middle" fontSize="10" fontWeight="700"
                fill="rgba(0,0,0,0.7)"
              >
                {v}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
