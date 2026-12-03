var TILE = 44, COLS = 21, ROWS = 15;
var DAY_LENGTH = 150;
var START_MONEY = 250;

function makeRng(seed) {
  var s = seed >>> 0;
  return function() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function tileCenter(tx, ty) {
  return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
}

function fmtMoney(n) {
  return '$' + Math.round(n);
}

var STREET_ROWS = [3, 7, 11];
var STREET_COLS = [6, 14];

var PLAZA = { x: 7, y: 8, w: 4, h: 3 };
var FOUNTAIN = { x: 8, y: 8, w: 2, h: 2 };
var GARDEN = { x: 7, y: 12, w: 4, h: 3 };
var GATES = [ { x: 0, y: 7 }, { x: 20, y: 7 } ];

var PLOT_DEFS = [
  {x:0,y:0,unlock:0}, {x:7,y:0,unlock:0}, {x:15,y:0,unlock:150},
  {x:0,y:4,unlock:0}, {x:7,y:4,unlock:180}, {x:15,y:4,unlock:260},
  {x:0,y:8,unlock:220}, {x:15,y:8,unlock:340},
  {x:0,y:12,unlock:420}, {x:15,y:12,unlock:520}
];

function inRect(tx, ty, r) {
  return tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h;
}

function isStreet(tx, ty) {
  return STREET_ROWS.indexOf(ty) !== -1 || STREET_COLS.indexOf(tx) !== -1;
}

function isWalkable(tx, ty) {
  if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return false;
  if (isStreet(tx, ty)) return true;
  if (inRect(tx, ty, PLAZA)) return true;
  return false;
}

function createPlotState(def, index) {
  return {
    index: index,
    x: def.x,
    y: def.y,
    w: 4,
    h: 3,
    unlockCost: def.unlock,
    unlocked: def.unlock === 0,
    building: null
  };
}

function freshDayStats() {
  return {
    revenue: {},
    upkeep: {},
    served: 0,
    happy: 0,
    unhappy: 0,
    totalRevenue: 0,
    totalUpkeep: 0
  };
}

var G = null;

function newGameState(seed) {
  return {
    seed: seed,
    rand: makeRng(seed),
    screen: 'title',
    money: START_MONEY,
    day: 1,
    tod: 0,
    speed: 1,
    paused: false,
    reputation: 3.0,
    plots: PLOT_DEFS.map(createPlotState),
    customers: [],
    popups: [],
    selectedPlot: -1,
    placingType: null,
    spawnTimer: 1.2,
    dayStats: freshDayStats(),
    lastReport: null,
    time: 0
  };
}

function phaseName(tod) {
  var f = tod / DAY_LENGTH;
  if (f < 0.3) return '🌅 Morning';
  if (f < 0.55) return '☀️ Midday';
  if (f < 0.8) return '🌇 Afternoon';
  return '🌆 Dusk';
}

function addRevenue(type, amount) {
  G.money += amount;
  G.dayStats.revenue[type] = (G.dayStats.revenue[type] || 0) + amount;
  G.dayStats.totalRevenue += amount;
}