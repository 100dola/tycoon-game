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
    wall: '#e8d3a2',
    roof: '#b5651d',
    awning: '#e0a458',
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
    wall: '#f0dfba',
    roof: '#a03d2d',
    awning: '#d96c4f',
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
    wall: '#eed9ae',
    roof: '#8a5a2b',
    awning: '#d9a05b',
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
    wall: '#e6cfa5',
    roof: '#5d4126',
    awning: '#7a4a8c',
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
    wall: '#f2e3bb',
    roof: '#374f7a',
    awning: '#4a6fa5',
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