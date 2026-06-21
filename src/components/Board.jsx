/**
 * Board — 11×11 CSS grid with cells arranged along the perimeter
 * (4 corners + 9 cells per side = 40). The inner 9×9 area is
 * available for whatever the parent puts as `children` (event log + dice).
 */

import { CELLS } from '../game/Board.js';
import { ownsFullGroup, groupHasMortgage } from '../game/Property.js';
import Cell from './Cell.jsx';

// Each cell maps to a (col, row) in an 11×11 grid (1-indexed).
function cellGridPos(i) {
  if (i === 0)                 return { col: 11, row: 11 };
  if (i >= 1  && i <= 9)       return { col: 11 - i, row: 11 };
  if (i === 10)                return { col: 1,  row: 11 };
  if (i >= 11 && i <= 19)      return { col: 1,  row: 11 - (i - 10) };
  if (i === 20)                return { col: 1,  row: 1 };
  if (i >= 21 && i <= 29)      return { col: 1 + (i - 20), row: 1 };
  if (i === 30)                return { col: 11, row: 1 };
  if (i >= 31 && i <= 39)      return { col: 11, row: 1 + (i - 30) };
  return { col: 1, row: 1 };
}

function cellEdge(i) {
  if ([0, 10, 20, 30].includes(i)) return 'corner';
  if (i >= 1  && i <= 9)  return 'bottom';
  if (i >= 11 && i <= 19) return 'left';
  if (i >= 21 && i <= 29) return 'top';
  return 'right';
}

export default function Board({ engine, myPlayerId, animPositions = {}, onCellTap, children }) {
  // Visual position may be overridden mid-hop by useGame's animation state.
  const visualPos = (p) => animPositions[p.id] ?? p.position;

  return (
    <div className="board">
      {CELLS.map((cell) => {
        const { col, row } = cellGridPos(cell.i);
        const edge = cellEdge(cell.i);
        const property = engine.properties.get(cell.i);
        const owner = property ? engine.playerById(property.ownerId) : null;
        const playersHere = engine.players.filter(p => visualPos(p) === cell.i);
        // Subtle gold border on every cell of MY monopoly (no mortgages) — Task 3.
        const isMyMonopoly = myPlayerId != null && cell.color &&
          ownsFullGroup(cell.i, engine.properties, myPlayerId) &&
          !groupHasMortgage(cell.i, engine.properties);
        return (
          <div
            key={cell.i}
            className={`cell cell-${edge}`}
            style={{ gridColumn: col, gridRow: row }}
            onClick={() => onCellTap?.(cell.i)}
          >
            <Cell
              cell={cell}
              edge={edge}
              ownerColor={owner?.color}
              houses={property?.houses ?? 0}
              mortgaged={property?.mortgaged ?? false}
              mortgageTurnsLeft={property?.mortgageTurnsLeft ?? 0}
              playersHere={playersHere}
              isMyMonopoly={isMyMonopoly}
            />
          </div>
        );
      })}
      {children}
    </div>
  );
}
