/**
 * PropertyModal — full card for a single cell.
 *
 * Shows price, owner, rent ladder, house cost, payback, and (when it's my turn
 * and I own the property) the full management actions:
 *   • Sell house / hotel  (even-sell)
 *   • Mortgage / Unmortgage
 *   • Build house / hotel (even-build, monopoly required)
 *
 * For non-buyable special squares (GO, taxes, jail, parking, etc.) the
 * "owner" row is replaced with a short narrative description from i18n.
 *
 * Cell title words that appear in the VOCABULARY map (Task 4) are wrapped
 * in a tappable token that pops a small EN/Romansh tooltip.
 */

import { useEffect, useRef, useState } from 'react';
import { t, isStudyMode } from '../i18n/index.js';
import {
  CELL_TYPE,
  COLOR_HEX,
  COLOR_GROUPS,
  RAILROAD_INDICES,
  UTILITY_INDICES,
  HOTEL_LEVEL,
  BOARD_MODE,
  cellAt,
  cellDisplayName,
  isBuyable,
  rentProgression,
} from '../game/Board.js';
import {
  ownsFullGroup,
  canBuildEvenly,
  canSellEvenly,
  UNMORTGAGE_RATIO,
} from '../game/Property.js';
import TextWithVocab from './TextWithVocab.jsx';

const MAX_HOUSES_BEFORE_HOTEL = 4;

export default function PropertyModal({
  cellIndex,
  engine,
  myPlayerId,
  isMyTurn,
  greenSkin = 'cities',
  onClose,
  onBuyHouse,
  onSellHouse,
  onMortgage,
  onUnmortgage,
}) {
  const cell      = cellAt(cellIndex);
  const property  = engine.properties.get(cellIndex);
  const owner     = property ? engine.playerById(property.ownerId) : null;
  const isMine    = owner?.id === myPlayerId;
  const stripColor = cell.color ? COLOR_HEX[cell.color] : null;
  const boardMode = engine.boardMode ?? BOARD_MODE.CLASSIC;
  const displayName = cellDisplayName(cell, { greenSkin, boardMode });

  const me = engine.playerById(myPlayerId);

  // ── Build / sell / mortgage gating ─────────────────────────────────────────
  const canBuild = isMine && isMyTurn &&
    cell.type === CELL_TYPE.PROPERTY &&
    canBuildEvenly(cellIndex, engine.properties, myPlayerId) &&
    (me?.money ?? 0) >= (cell.houseCost ?? 0);

  const canSell = isMine && isMyTurn &&
    cell.type === CELL_TYPE.PROPERTY &&
    canSellEvenly(cellIndex, engine.properties, myPlayerId);

  const canMortgage = isMine && isMyTurn &&
    property && !property.mortgaged && (property.houses ?? 0) === 0;

  const unmortgageCost = property ? Math.ceil((cell.price ?? 0) * UNMORTGAGE_RATIO) : 0;
  const canUnmortgage  = isMine && isMyTurn &&
    property?.mortgaged === true &&
    (me?.money ?? 0) >= unmortgageCost;

  const sellRefund = cell.houseCost ? Math.floor(cell.houseCost / 2) : 0;

  // ── Special-square description (Task 5) ────────────────────────────────────
  const specialDescKey = `cell.desc.pos${cell.i}`;
  const specialDesc    = t(specialDescKey);
  const hasSpecialDesc = specialDesc !== specialDescKey;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>

        {stripColor && (
          <div className="modal-strip" style={{ backgroundColor: stripColor }} />
        )}

        <h2 className="modal-title">
          {cell.icon ? `${cell.icon} ` : ''}
          <TextWithVocab text={displayName} />
          {property?.mortgaged && (
            <span className="mortgage-badge">
              {t('property.mortgagedCountdown', {
                n: property.mortgageTurnsLeft ?? 0,
              })}
            </span>
          )}
        </h2>

        {cell.price != null && (
          <div className="modal-row">
            <span>{t('property.price')}</span>
            <strong>${cell.price}</strong>
          </div>
        )}

        {/* Either the owner row (buyable) or a narrative description (special) */}
        {isBuyable(cell) ? (
          <div className="modal-row">
            <span>{t('property.owner')}</span>
            <strong style={{ color: owner?.color }}>
              {owner ? `${owner.piece} ${owner.name}` : t('property.ownerNone')}
            </strong>
          </div>
        ) : hasSpecialDesc ? (
          <p className="special-desc"><TextWithVocab text={specialDesc} /></p>
        ) : null}

        {/* Rent table — only for non-mortgaged properties */}
        {cell.type === CELL_TYPE.PROPERTY && !property?.mortgaged && (
          <PropertyRentTable cell={cell} property={property} engine={engine} />
        )}

        {cell.type === CELL_TYPE.RAILROAD && property && !property.mortgaged && (
          <RailroadInfo property={property} engine={engine} />
        )}

        {cell.type === CELL_TYPE.UTILITY && property && !property.mortgaged && (
          <UtilityInfo property={property} engine={engine} />
        )}

        {/* Action buttons */}
        <div className="modal-actions">

          {canSell && (
            <button
              className="secondary"
              onClick={() => { onSellHouse(cellIndex); onClose(); }}
            >
              {property.hasHotel()
                ? t('property.sellHotelBtn', { amount: sellRefund })
                : t('property.sellHouseBtn', { amount: sellRefund })}
            </button>
          )}

          {canMortgage && (
            <button
              className="secondary"
              onClick={() => { onMortgage(cellIndex); onClose(); }}
            >
              {t('property.mortgageBtn', { amount: property.mortgageValue() })}
            </button>
          )}

          {canUnmortgage && (
            <button
              className="secondary"
              onClick={() => { onUnmortgage(cellIndex); onClose(); }}
            >
              {t('property.unmortgageBtn', { cost: unmortgageCost })}
            </button>
          )}

          {canBuild && (() => {
            const upgradingToHotel = (property?.houses ?? 0) >= MAX_HOUSES_BEFORE_HOTEL;
            const bankEmpty = upgradingToHotel
              ? (engine.hotelBank ?? 0) <= 0
              : (engine.houseBank ?? 0) <= 0;
            return (
              <button
                className="primary"
                disabled={bankEmpty}
                onClick={() => { onBuyHouse(cellIndex); onClose(); }}
                title={bankEmpty
                  ? t(upgradingToHotel ? 'property.cantBuildNoHotels' : 'property.cantBuildNoHouses')
                  : undefined}
              >
                {bankEmpty
                  ? t(upgradingToHotel ? 'property.cantBuildNoHotels' : 'property.cantBuildNoHouses')
                  : upgradingToHotel
                    ? t('property.buildHotelBtn', { cost: cell.houseCost })
                    : t('property.buildHouseBtn', { cost: cell.houseCost })}
              </button>
            );
          })()}

          <button onClick={onClose}>{t('property.closeBtn')}</button>
        </div>

        {/* Optional fan-comment from the custom theme — exact text, no label. */}
        {cell.fanComment && (
          <p className="fan-comment">{cell.fanComment}</p>
        )}
      </div>
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────────

function PropertyRentTable({ cell, property, engine }) {
  const ladder  = rentProgression(cell);
  const ownerId = property?.ownerId;
  const monopoly =
    ownerId != null &&
    (COLOR_GROUPS[cell.color] || []).every(
      (i) => engine.properties.get(i)?.ownerId === ownerId
    );

  const rows = [
    { label: t('property.rentBase'),    value: ladder[0], active: !property || property.houses === 0 },
    ...(monopoly
      ? [{ label: t('property.rentMonopoly'), value: ladder[0] * 2, active: property?.houses === 0 }]
      : []),
    { label: t('property.house', { n: 1 }), value: ladder[1], active: property?.houses === 1 },
    { label: t('property.house', { n: 2 }), value: ladder[2], active: property?.houses === 2 },
    { label: t('property.house', { n: 3 }), value: ladder[3], active: property?.houses === 3 },
    { label: t('property.house', { n: 4 }), value: ladder[4], active: property?.houses === 4 },
    { label: t('property.hotel'),           value: ladder[5], active: property?.houses === HOTEL_LEVEL },
  ];

  const currentRent = property
    ? (property.houses > 0
        ? ladder[property.houses]
        : (monopoly ? ladder[0] * 2 : ladder[0]))
    : (monopoly ? ladder[0] * 2 : ladder[0]);

  const payback = currentRent ? Math.ceil((cell.price ?? 0) / currentRent) : null;

  return (
    <>
      <table className="rent-table">
        <tbody>
          {rows.map((r, idx) => (
            <tr key={idx} className={r.active ? 'rent-active' : ''}>
              <td>{r.label}</td>
              <td className="num">${r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {cell.houseCost != null && (
        <div className="modal-row small">
          <span>{t('property.houseCost')}</span>
          <span>${cell.houseCost}</span>
        </div>
      )}
      <div className="modal-row small">
        <span>{t('property.payback')}</span>
        <span>
          {payback ? t('property.paybackTurns', { n: payback }) : t('property.paybackNa')}
        </span>
      </div>
    </>
  );
}

function RailroadInfo({ property, engine }) {
  const owned = RAILROAD_INDICES.filter(
    (i) => engine.properties.get(i)?.ownerId === property.ownerId &&
           !engine.properties.get(i)?.mortgaged
  ).length;
  const rent = 25 * 2 ** Math.max(0, owned - 1);
  return (
    <div className="modal-row small">
      {t('property.railroadRent', { owned, rent })}
    </div>
  );
}

function UtilityInfo({ property, engine }) {
  const owned = UTILITY_INDICES.filter(
    (i) => engine.properties.get(i)?.ownerId === property.ownerId &&
           !engine.properties.get(i)?.mortgaged
  ).length;
  const multiplier = owned === 2 ? 10 : 4;
  return (
    <div className="modal-row small">
      {t('property.utilityRent', { owned, multiplier })}
    </div>
  );
}
