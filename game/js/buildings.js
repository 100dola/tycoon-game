var BUILDINGS = {
  tea: {
    key: 'tea',
    name: 'Tea House',
    icon: '🍵',
    cost: 120,
    upkeep: 6,
    price: 6,
    service: 4,
    staff: 1,
    staffName: 'Tea master',
    wall: '#efdcb0',
    roof: '#9c5a24',
    awning: '#2e8b6e',
    blurb: 'Mint tea & quiet corners'
  },
  spice: {
    key: 'spice',
    name: 'Spice Stall',
    icon: '🌶️',
    cost: 90,
    upkeep: 4,
    price: 5,
    service: 3,
    staff: 1,
    staffName: 'Spice merchant',
    wall: '#f4e3bc',
    roof: '#8f2f23',
    awning: '#e0522e',
    blurb: 'Saffron, cumin & chilli'
  },
  bakery: {
    key: 'bakery',
    name: 'Bakery',
    icon: '🍞',
    cost: 160,
    upkeep: 8,
    price: 7,
    service: 5,
    staff: 1,
    staffName: 'Baker',
    wall: '#f0dcae',
    roof: '#7a4a21',
    awning: '#f0a832',
    blurb: 'Hot msemen & honey bread'
  },
  carpet: {
    key: 'carpet',
    name: 'Carpet Shop',
    icon: '🧶',
    cost: 220,
    upkeep: 10,
    price: 12,
    service: 7,
    staff: 1,
    staffName: 'Weaver',
    wall: '#ecd9b8',
    roof: '#4a2f1d',
    awning: '#8e44ad',
    blurb: 'Hand-woven Berber rugs'
  },
  inn: {
    key: 'inn',
    name: 'Grand Inn',
    icon: '🛏️',
    cost: 300,
    upkeep: 14,
    price: 16,
    service: 8,
    staff: 2,
    staffName: 'Innkeeper',
    wall: '#f6e8c2',
    roof: '#2f4a73',
    awning: '#c0392b',
    blurb: 'Rooms for weary caravans'
  }
};

var BUILDING_KEYS = ['tea', 'spice', 'bakery', 'carpet', 'inn'];

function queueTileForPlot(plot) {
  if (plot.y < 7) {
    return { x: plot.x + 1, y: plot.y + 3 };
  } else {
    return { x: plot.x + 2, y: plot.y - 1 };
  }
}

function queueSpotForPlot(plot, i) {
  var q = queueTileForPlot(plot);
  return { x: q.x + i, y: q.y };
}

function builtPlots() {
  return G.plots.filter(function(p) { return p.building !== null; });
}

function countBuiltOfType(type) {
  return builtPlots().filter(function(p) { return p.building.type === type; }).length;
}

function canAfford(amount) {
  return G.money >= amount;
}

function unlockPlot(plot) {
  if (plot.unlocked) return false;
  if (!canAfford(plot.unlockCost)) return false;
  G.money -= plot.unlockCost;
  plot.unlocked = true;
  return true;
}

function buildOnPlot(plot, type) {
  if (!plot.unlocked) return false;
  if (plot.building) return false;
  var bld = BUILDINGS[type];
  if (!bld || !canAfford(bld.cost)) return false;
  G.money -= bld.cost;
  plot.building = {
    type: type,
    queue: [],
    serving: null,
    serveTimer: 0,
    servedToday: 0,
    revenueToday: 0,
    builtDay: G.day
  };
  return true;
}

function dailyUpkeepTotal() {
  var total = 0;
  builtPlots().forEach(function(p) {
    total += BUILDINGS[p.building.type].upkeep;
  });
  return total;
}