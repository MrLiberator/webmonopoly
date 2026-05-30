import { t } from '../i18n/index.js';

/**
 * Board.js — static description of the 40-cell Monopoly board.
 * Now supports two boards (switched per-room):
 *
 *   • CLASSIC_BOARD — the standard Atlantic-City layout (default).
 *   • CUSTOM_BOARD  — the "🥤 Наша Монополія" theme.
 *
 * `CELLS` is a *live binding* (ES `export let`) that points at whichever board
 * is currently active. `setActiveBoard(mode)` switches it and rebuilds the
 * derived constants (COLOR_GROUPS, RAILROAD_INDICES, …) in place so all other
 * modules that imported the constant names automatically see the new values.
 *
 * Engine usage:
 *   GameEngine.newGame()      → calls setActiveBoard(boardMode) before reading CELLS
 *   GameEngine.fromJSON()     → ditto, before reconstructing Property objects
 *
 * Everything in this file is plain data + a small helper or two — no React,
 * no Supabase, no Telegram.
 */

export const CELL_TYPE = {
  GO: 'go',
  PROPERTY: 'property',
  RAILROAD: 'railroad',
  UTILITY: 'utility',
  TAX: 'tax',
  JAIL: 'jail',
  GO_TO_JAIL: 'go_to_jail',
  PARKING: 'parking',
  CHANCE: 'chance',
  COMMUNITY: 'community',
};

export const BOARD_MODE = {
  CLASSIC: 'classic',
  CUSTOM:  'custom',
};

export const COLOR_HEX = {
  brown:      '#955436',
  light_blue: '#aae0fa',
  pink:       '#d93a96',
  orange:     '#f7941d',
  red:        '#ed1b24',
  yellow:     '#fef200',
  green:      '#1fb25a',
  dark_blue:  '#0072bb',
};

// ── CLASSIC ────────────────────────────────────────────────────────────────

export const CLASSIC_BOARD = [
  { i: 0,  name: 'СТАРТ',                     type: 'go',         icon: '🚀' },
  { i: 1,  name: 'Середземноморська авеню',   type: 'property',   color: 'brown',      price: 60,  rent: 2,  houseCost: 50  },
  { i: 2,  name: 'Скриня',                    type: 'community',  icon: '🎁' },
  { i: 3,  name: 'Балтійська авеню',          type: 'property',   color: 'brown',      price: 60,  rent: 4,  houseCost: 50  },
  { i: 4,  name: 'Податок на прибуток',       type: 'tax',        icon: '💰', tax: 200 },
  { i: 5,  name: 'Залізниця Рідінг',          type: 'railroad',   icon: '🚂', price: 200 },
  { i: 6,  name: 'Східна авеню',              type: 'property',   color: 'light_blue', price: 100, rent: 6,  houseCost: 50  },
  { i: 7,  name: 'Шанс',                      type: 'chance',     icon: '❓' },
  { i: 8,  name: 'Вермонтська авеню',         type: 'property',   color: 'light_blue', price: 100, rent: 6,  houseCost: 50  },
  { i: 9,  name: 'Коннектикутська авеню',     type: 'property',   color: 'light_blue', price: 120, rent: 8,  houseCost: 50  },
  { i: 10, name: 'Тюрма',                     type: 'jail',       icon: '🚓' },
  { i: 11, name: 'Площа Сент-Чарльз',         type: 'property',   color: 'pink',       price: 140, rent: 10, houseCost: 100 },
  { i: 12, name: 'Електростанція',            type: 'utility',    icon: '💡', price: 150 },
  { i: 13, name: 'Стейтс-авеню',              type: 'property',   color: 'pink',       price: 140, rent: 10, houseCost: 100 },
  { i: 14, name: 'Вірджинія-авеню',           type: 'property',   color: 'pink',       price: 160, rent: 12, houseCost: 100 },
  { i: 15, name: 'Пенсильванська залізниця',  type: 'railroad',   icon: '🚂', price: 200 },
  { i: 16, name: 'Площа Сент-Джеймс',         type: 'property',   color: 'orange',     price: 180, rent: 14, houseCost: 100 },
  { i: 17, name: 'Скриня',                    type: 'community',  icon: '🎁' },
  { i: 18, name: 'Теннессі-авеню',            type: 'property',   color: 'orange',     price: 180, rent: 14, houseCost: 100 },
  { i: 19, name: 'Нью-Йоркська авеню',        type: 'property',   color: 'orange',     price: 200, rent: 16, houseCost: 100 },
  { i: 20, name: 'Безкоштовна стоянка',       type: 'parking',    icon: '🅿️' },
  { i: 21, name: 'Кентуккі-авеню',            type: 'property',   color: 'red',        price: 220, rent: 18, houseCost: 150 },
  { i: 22, name: 'Шанс',                      type: 'chance',     icon: '❓' },
  { i: 23, name: 'Індіана-авеню',             type: 'property',   color: 'red',        price: 220, rent: 18, houseCost: 150 },
  { i: 24, name: 'Іллінойс-авеню',            type: 'property',   color: 'red',        price: 240, rent: 20, houseCost: 150 },
  { i: 25, name: 'Залізниця Балтімор',        type: 'railroad',   icon: '🚂', price: 200 },
  { i: 26, name: 'Атлантична авеню',          type: 'property',   color: 'yellow',     price: 260, rent: 22, houseCost: 150 },
  { i: 27, name: 'Вентнор-авеню',             type: 'property',   color: 'yellow',     price: 260, rent: 22, houseCost: 150 },
  { i: 28, name: 'Водоканал',                 type: 'utility',    icon: '🚰', price: 150 },
  { i: 29, name: 'Марвін-Ґарденс',            type: 'property',   color: 'yellow',     price: 280, rent: 24, houseCost: 150 },
  { i: 30, name: "До в'язниці",               type: 'go_to_jail', icon: '🚔' },
  { i: 31, name: 'Пасіфік-авеню',             type: 'property',   color: 'green',      price: 300, rent: 26, houseCost: 200 },
  { i: 32, name: 'Північна Кароліна',         type: 'property',   color: 'green',      price: 300, rent: 26, houseCost: 200 },
  { i: 33, name: 'Скриня',                    type: 'community',  icon: '🎁' },
  { i: 34, name: 'Пенсильванія-авеню',        type: 'property',   color: 'green',      price: 320, rent: 28, houseCost: 200 },
  { i: 35, name: 'Коротка залізниця',         type: 'railroad',   icon: '🚂', price: 200 },
  { i: 36, name: 'Шанс',                      type: 'chance',     icon: '❓' },
  { i: 37, name: 'Парк-Плейс',                type: 'property',   color: 'dark_blue',  price: 350, rent: 35, houseCost: 200 },
  { i: 38, name: 'Податок на розкіш',         type: 'tax',        icon: '💎', tax: 100 },
  { i: 39, name: 'Бордволк',                  type: 'property',   color: 'dark_blue',  price: 400, rent: 50, houseCost: 200 },
];

// ── CUSTOM — "🥤 Наша Монополія" ───────────────────────────────────────────
//
// To change a square: edit the entry below. Keep `i` and `type` the same — the
// engine binds positions to behaviours. Prices/rents are free to tune.
// `fanComment` (optional) shows up in italics at the bottom of the property card.
//
// Ideas for the green-group skins (see GREEN_SKINS):
//   Phones:  Motorola Edge 60 Fusion, Samsung A52, Xiaomi Redmi Note 10 Pro
//   Laptops: Lenovo Legion 5, ASUS TUF A16, Razer
// Games tied to "Учіха / ГП / Престолів" pool:
//   Limbo, Inside, Portal, Hollow Knight, Cult of the Lamb, Frostpunk, Silksong

export const CUSTOM_BOARD = [
  { i: 0,  name: 'СТАРТ',                                 type: 'go',         icon: '🏁' },
  { i: 1,  name: 'Uniwersytet Opolski',                   type: 'property',   color: 'brown',      price: 60,  rent: 2,  houseCost: 50 },
  { i: 2,  name: 'Скриня',                                type: 'community',  icon: '🎁' },
  { i: 3,  name: 'Львівська Політехніка',                 type: 'property',   color: 'brown',      price: 60,  rent: 4,  houseCost: 50 },
  { i: 4,  name: 'Податок на Каву',                       type: 'tax',        icon: '☕', tax: 200 },
  { i: 5,  name: 'IC+ Тернопіль-Львів (Укрзалізниця)',     type: 'railroad',   icon: '🚄', price: 200 },
  { i: 6,  name: 'Nissan (GTR)',                          type: 'property',   color: 'light_blue', price: 100, rent: 6,  houseCost: 50,  fanComment: 'Toyota GR GT' },
  { i: 7,  name: 'Шанс',                                  type: 'chance',     icon: '❓' },
  { i: 8,  name: 'Porsche (911)',                         type: 'property',   color: 'light_blue', price: 100, rent: 6,  houseCost: 50,  fanComment: 'ПОРШПОРШПОРШ' },
  { i: 9,  name: 'Ferrari',                               type: 'property',   color: 'light_blue', price: 120, rent: 8,  houseCost: 50,  fanComment: 'Та Ферарі позавідує' },
  { i: 10, name: 'Люблінський Замок',                     type: 'jail',       icon: '🏰' },
  { i: 11, name: 'Яєчня',                                 type: 'property',   color: 'pink',       price: 140, rent: 10, houseCost: 100, fanComment: 'Перевертати яйце — це злочин' },
  { i: 12, name: 'Котячий Wi-Fi',                         type: 'utility',    icon: '🐱', price: 150 },
  { i: 13, name: 'Піца Маргарита',                        type: 'property',   color: 'pink',       price: 140, rent: 10, houseCost: 100 },
  { i: 14, name: 'Суші Сет',                              type: 'property',   color: 'pink',       price: 160, rent: 12, houseCost: 100 },
  { i: 15, name: 'IC+ Ополє-Варшава (PKP Intercity)',      type: 'railroad',   icon: '🚄', price: 200 },
  { i: 16, name: 'Рамен',                                 type: 'property',   color: 'orange',     price: 180, rent: 14, houseCost: 100 },
  { i: 17, name: 'Скриня',                                type: 'community',  icon: '🎁' },
  { i: 18, name: 'Піца',                                  type: 'property',   color: 'orange',     price: 180, rent: 14, houseCost: 100 },
  { i: 19, name: 'Макарони по-флотськи',                  type: 'property',   color: 'orange',     price: 200, rent: 16, houseCost: 100 },
  { i: 20, name: 'Японський Сад',                         type: 'parking',    icon: '🌸' },
  { i: 21, name: 'Monster Bad Apple',                     type: 'property',   color: 'red',        price: 220, rent: 18, houseCost: 150, fanComment: 'Плахой яблака' },
  { i: 22, name: 'Шанс',                                  type: 'chance',     icon: '❓' },
  { i: 23, name: 'Monster Ultra White',                   type: 'property',   color: 'red',        price: 220, rent: 18, houseCost: 150 },
  { i: 24, name: 'Домашня кава',                          type: 'property',   color: 'red',        price: 240, rent: 20, houseCost: 150 },
  { i: 25, name: 'IC+ Львів-Катовіце (Укрзалізниця)',      type: 'railroad',   icon: '🚄', price: 200 },
  { i: 26, name: 'Клан Учіха',                            type: 'property',   color: 'yellow',     price: 260, rent: 22, houseCost: 150, fanComment: 'ваш преподський состав' },
  { i: 27, name: 'Гаррі Поттер',                          type: 'property',   color: 'yellow',     price: 260, rent: 22, houseCost: 150, fanComment: 'на лобі маленький грамчик' },
  { i: 28, name: 'ДТЕК',                                  type: 'utility',    icon: '⚡', price: 150 },
  { i: 29, name: 'Гра Престолів',                         type: 'property',   color: 'yellow',     price: 280, rent: 24, houseCost: 150, fanComment: '6 разів' },
  { i: 30, name: 'До Замку!',                             type: 'go_to_jail', icon: '🏰' },
  { i: 31, name: 'Ополє',                                 type: 'property',   color: 'green',      price: 300, rent: 26, houseCost: 200 },
  { i: 32, name: 'Львів',                                 type: 'property',   color: 'green',      price: 300, rent: 26, houseCost: 200 },
  { i: 33, name: 'Скриня',                                type: 'community',  icon: '🎁' },
  { i: 34, name: 'Катовіце',                              type: 'property',   color: 'green',      price: 320, rent: 28, houseCost: 200 },
  { i: 35, name: 'IC+ Катовіце-Краків (PKP Intercity)',    type: 'railroad',   icon: '🚄', price: 200 },
  { i: 36, name: 'Шанс',                                  type: 'chance',     icon: '❓' },
  { i: 37, name: 'Факультет Інформатики',                 type: 'property',   color: 'dark_blue',  price: 350, rent: 35, houseCost: 200 },
  { i: 38, name: 'Незаконно бути такою/-им красивою/-им', type: 'tax',        icon: '💎', tax: 100 },
  { i: 39, name: 'Факультет Архітектури',                 type: 'property',   color: 'dark_blue',  price: 400, rent: 50, houseCost: 200 },
];

// ── Green-group skins (custom board only) ──────────────────────────────────
//
// Three interchangeable name sets for cells 31/32/34. Prices and mechanics
// stay the same — only the displayed property name changes per skin.

export const GREEN_SKINS = {
  cities:  { 31: 'Ополє',   32: 'Львів',   34: 'Катовіце' },
  phones:  { 31: 'Samsung', 32: 'Xiaomi',  34: 'Motorola' },
  laptops: { 31: 'Lenovo',  32: 'ASUS',    34: 'Razer'    },
};

export const GREEN_SKIN_KEYS = Object.keys(GREEN_SKINS);

// ── Active board (live binding) ─────────────────────────────────────────────

// `let` so we can swap it; consumers that imported the binding see the new value.
export let CELLS            = CLASSIC_BOARD;
export let BOARD_SIZE       = CELLS.length;
export let COLOR_GROUPS     = {};
export let RAILROAD_INDICES = [];
export let UTILITY_INDICES  = [];
export let PROPERTY_INDICES = [];

function rebuildDerived() {
  const groups = {};
  for (const cell of CELLS) {
    if (cell.color) (groups[cell.color] ||= []).push(cell.i);
  }
  COLOR_GROUPS     = groups;
  RAILROAD_INDICES = CELLS.filter(c => c.type === CELL_TYPE.RAILROAD).map(c => c.i);
  UTILITY_INDICES  = CELLS.filter(c => c.type === CELL_TYPE.UTILITY).map(c => c.i);
  PROPERTY_INDICES = CELLS.filter(c => c.type === CELL_TYPE.PROPERTY).map(c => c.i);
  BOARD_SIZE       = CELLS.length;
}
rebuildDerived();

/** Swap the active board. Call this before reading any CELLS-derived data. */
export function setActiveBoard(mode) {
  CELLS = (mode === BOARD_MODE.CUSTOM) ? CUSTOM_BOARD : CLASSIC_BOARD;
  rebuildDerived();
  return CELLS;
}

// ── Constants the rest of the codebase reads ───────────────────────────────

export const GO_POSITION         = 0;
export const JAIL_POSITION       = 10;
export const GO_TO_JAIL_POSITION = 30;
export const MAX_HOUSES          = 4;
export const HOTEL_LEVEL         = 5;

/**
 * Rent progression for a coloured property at house level 0..5 (5 = hotel).
 * Classic Monopoly rule of thumb: base, 5x, 15x, 45x, 80x, 125x.
 */
export function rentProgression(cell) {
  if (!cell.rent) return [];
  const base = cell.rent;
  return [base, base * 5, base * 15, base * 45, base * 80, base * 125];
}

export function cellAt(index) {
  return CELLS[((index % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE];
}

export function isBuyable(cell) {
  return (
    cell.type === CELL_TYPE.PROPERTY ||
    cell.type === CELL_TYPE.RAILROAD ||
    cell.type === CELL_TYPE.UTILITY
  );
}

/**
 * Returns the player-facing name of a cell.
 *
 * Resolution order:
 *   1. Custom-board + green cell + a skin override exists → skin name
 *   2. Classic board + active language has a translation under
 *      `board.classic.cell.<i>` → that translation
 *      (used for English Study mode — uk.js intentionally omits these so we
 *      naturally fall back to cell.name).
 *   3. Plain cell.name (the Ukrainian literal stored in Board.js).
 */
export function cellDisplayName(cell, { greenSkin = 'cities', boardMode = BOARD_MODE.CLASSIC } = {}) {
  if (
    boardMode === BOARD_MODE.CUSTOM &&
    cell?.color === 'green' &&
    GREEN_SKINS[greenSkin]?.[cell.i]
  ) {
    return GREEN_SKINS[greenSkin][cell.i];
  }
  if (boardMode === BOARD_MODE.CLASSIC && cell) {
    const key = `board.classic.cell.${cell.i}`;
    const translated = t(key);
    if (translated && translated !== key) return translated;
  }
  return cell?.name ?? '';
}
