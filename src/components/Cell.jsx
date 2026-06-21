import { COLOR_HEX, HOTEL_LEVEL } from '../game/Board.js';

export default function Cell({
  cell, edge, ownerColor, houses, mortgaged,
  mortgageTurnsLeft = 0, playersHere,
  isMyMonopoly = false,
}) {
  const stripColor = cell.color ? COLOR_HEX[cell.color] : null;
  const stripClass = stripColor ? `strip strip-${edge}` : '';

  // Mortgaged → grey tint; owned → faint owner tint.
  const tintStyle = mortgaged
    ? { backgroundColor: 'rgba(120,120,120,0.25)' }
    : ownerColor
      ? { backgroundColor: hexWithAlpha(ownerColor, 0.18) }
      : undefined;

  return (
    <div
      className={`cell-inner${isMyMonopoly ? ' cell-my-monopoly' : ''}`}
      style={tintStyle}
    >
      {stripColor && (
        <div className={stripClass} style={{ backgroundColor: stripColor }} />
      )}

      <div className="cell-body">
        {cell.icon && <div className="cell-icon">{cell.icon}</div>}
        {cell.price != null && <div className="cell-price">${cell.price}</div>}
      </div>

      {mortgaged && (
        <div className="cell-mortgaged" title="ЗАСТАВА">
          {mortgageTurnsLeft > 0 ? mortgageTurnsLeft : '!'}
        </div>
      )}

      {!mortgaged && houses > 0 && (
        <div className="cell-houses">
          {houses === HOTEL_LEVEL
            ? (isMyMonopoly ? '⭐🏨' : '🏨')
            : '🏠'.repeat(houses)}
        </div>
      )}

      {playersHere.length > 0 && (
        <div className="cell-pieces">
          {playersHere.map((p) => (
            <span
              key={p.id}
              className="cell-piece"
              style={{ borderColor: p.color }}
              title={p.name}
            >
              {p.piece}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function hexWithAlpha(hex, alpha) {
  if (!hex || hex.length < 7) return hex;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
