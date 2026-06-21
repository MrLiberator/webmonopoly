/**
 * Property — ownership, houses, and mortgage state for a single buyable cell.
 * GameEngine keeps a Map<cellIndex, Property> for every owned cell.
 *
 * Mortgage mechanics (Task 1 rework):
 *   - Cash on mortgage = 50% of price (unchanged)
 *   - Unmortgage cost  = 75% of price (raised from 55%)
 *   - 5-turn countdown starts the moment a property is mortgaged
 *   - Countdown decrements at the START of the mortgaging player's turn
 *   - When it hits 0, GameEngine forfeits the property back to the bank
 */

import {
  CELLS,
  CELL_TYPE,
  COLOR_GROUPS,
  RAILROAD_INDICES,
  UTILITY_INDICES,
  HOTEL_LEVEL,
  rentProgression,
} from './Board.js';

export const MORTGAGE_RATIO   = 0.5;
export const UNMORTGAGE_RATIO = 0.75;
// How many of the owner's own turns the property can stay mortgaged
// before the bank takes it.
export const MORTGAGE_TURN_LIMIT = 5;

export class Property {
  constructor(cellIndex, ownerId) {
    this.cellIndex = cellIndex;
    this.ownerId = ownerId;
    this.houses = 0;             // 0..4, 5 = hotel
    this.mortgaged = false;
    // Turns LEFT before the bank claims the property (5 → 4 → 3 → 2 → 1 → 0).
    // 0 (and mortgaged === true) means "forfeit this turn".
    this.mortgageTurnsLeft = 0;
  }

  get cell() {
    return CELLS[this.cellIndex];
  }

  hasHotel() {
    return this.houses === HOTEL_LEVEL;
  }

  mortgageValue() {
    return Math.floor(this.cell.price * MORTGAGE_RATIO);
  }

  unmortgageCost() {
    return Math.ceil(this.cell.price * UNMORTGAGE_RATIO);
  }

  /** Cell value used in net-worth calculation. Mortgaged → only mortgage value. */
  netValue() {
    if (this.mortgaged) return this.mortgageValue();
    const houseValue = (this.cell.houseCost || 0) * this.houses;
    return (this.cell.price || 0) + houseValue;
  }

  toJSON() {
    return {
      cellIndex: this.cellIndex,
      ownerId: this.ownerId,
      houses: this.houses,
      mortgaged: this.mortgaged,
      mortgageTurnsLeft: this.mortgageTurnsLeft,
    };
  }

  static fromJSON(data) {
    const p = new Property(data.cellIndex, data.ownerId);
    p.houses = data.houses ?? 0;
    p.mortgaged = data.mortgaged ?? false;
    // Migrate from the old (mortgagedRound) field.
    p.mortgageTurnsLeft = data.mortgageTurnsLeft
      ?? (data.mortgaged ? MORTGAGE_TURN_LIMIT : 0);
    return p;
  }
}

/**
 * Compute rent for a payer landing on cellIndex.
 * Returns 0 if the cell is unowned, owned by the payer, or mortgaged.
 *
 * Monopoly bonus (2× base rent on the whole color group) requires that
 * EVERY property in the group is owned by the same player AND none are
 * mortgaged — a mortgage in the group breaks the bonus.
 */
export function computeRent(cellIndex, properties, payerId, diceTotal) {
  const property = properties.get(cellIndex);
  if (!property || property.ownerId === payerId) return 0;
  if (property.mortgaged) return 0;
  const cell = CELLS[cellIndex];

  if (cell.type === CELL_TYPE.PROPERTY) {
    const ladder = rentProgression(cell);
    if (property.houses > 0) return ladder[property.houses];
    const group = COLOR_GROUPS[cell.color] || [];
    const monopoly = group.every(i => {
      const p = properties.get(i);
      return p && p.ownerId === property.ownerId && !p.mortgaged;
    });
    // v1.1 economy: solo properties pay HALF the original base; collecting
    // the full color group (no mortgages) restores the previous monopoly rate.
    // Houses + hotels (only buildable with monopoly) use the original ladder.
    return monopoly ? ladder[0] : Math.max(1, Math.floor(ladder[0] / 2));
  }

  if (cell.type === CELL_TYPE.RAILROAD) {
    const owned = RAILROAD_INDICES.filter(
      i => properties.get(i)?.ownerId === property.ownerId && !properties.get(i)?.mortgaged
    ).length;
    if (owned === 0) return 0;
    return 25 * 2 ** (owned - 1);
  }

  if (cell.type === CELL_TYPE.UTILITY) {
    const owned = UTILITY_INDICES.filter(
      i => properties.get(i)?.ownerId === property.ownerId && !properties.get(i)?.mortgaged
    ).length;
    if (owned === 0) return 0;
    const multiplier = owned === 2 ? 10 : 4;
    return multiplier * diceTotal;
  }

  return 0;
}

export function ownsFullGroup(cellIndex, properties, ownerId) {
  const cell = CELLS[cellIndex];
  if (cell.type !== CELL_TYPE.PROPERTY) return false;
  const group = COLOR_GROUPS[cell.color] || [];
  return group.every(i => properties.get(i)?.ownerId === ownerId);
}

export function groupHasMortgage(cellIndex, properties) {
  const cell = CELLS[cellIndex];
  const group = COLOR_GROUPS[cell.color] || [];
  return group.some(i => properties.get(i)?.mortgaged);
}

export function canBuildEvenly(cellIndex, properties, ownerId) {
  const cell = CELLS[cellIndex];
  if (cell.type !== CELL_TYPE.PROPERTY) return false;
  const group = COLOR_GROUPS[cell.color] || [];
  if (!group.every(i => properties.get(i)?.ownerId === ownerId)) return false;
  if (groupHasMortgage(cellIndex, properties)) return false;
  const myProperty = properties.get(cellIndex);
  if (!myProperty || myProperty.houses >= HOTEL_LEVEL) return false;
  const counts = group.map(i => properties.get(i).houses);
  const minCount = Math.min(...counts);
  return myProperty.houses === minCount;
}

export function canSellEvenly(cellIndex, properties, ownerId) {
  const cell = CELLS[cellIndex];
  if (cell.type !== CELL_TYPE.PROPERTY) return false;
  const group = COLOR_GROUPS[cell.color] || [];
  if (!group.every(i => properties.get(i)?.ownerId === ownerId)) return false;
  const myProperty = properties.get(cellIndex);
  if (!myProperty || myProperty.houses <= 0) return false;
  const counts = group.map(i => properties.get(i).houses);
  const maxCount = Math.max(...counts);
  return myProperty.houses === maxCount;
}
