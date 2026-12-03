function parseGameParams() {
  var params = new URLSearchParams(location.search);
  return {
    seed: parseInt(params.get('seed') || '7') || 7,
    shot: params.get('shot'),
    ff: parseFloat(params.get('ff') || '0') || 0
  };
}

function forceBuild(plotIndex, type) {
  var plot = G.plots[plotIndex];
  plot.unlocked = true;
  plot.building = {
    type: type,
    queue: [],
    serving: null,
    serveTimer: 0,
    servedToday: 0,
    revenueToday: 0,
    builtDay: G.day,
    incoming: 0
  };
}

function sprinkleCustomers(n) {
  for (var i = 0; i < n; i++) {
    var before = G.customers.length;
    spawnCustomer();
    if (G.customers.length > before) {
      var c = G.customers[G.customers.length - 1];
      for (var j = 0; j < 42; j++) {
        if (moveAlongPath(c, 0.45)) break;
      }
    }
  }
}

function stepGame(dt) {
  G.time += dt;
  for (var i = G.popups.length - 1; i >= 0; i--) {
    G.popups[i].life -= dt;
    G.popups[i].y -= 20 * dt;
    if (G.popups[i].life <= 0) G.popups.splice(i, 1);
  }
  if (G.screen !== 'play' || G.paused) return;
  G.tod += dt;
  updateCustomers(dt);
  if (G.tod >= DAY_LENGTH) endDay();
}

function fastForward(seconds) {
  var steps = Math.floor(seconds / 0.1);
  for (var i = 0; i < steps; i++) stepGame(0.1);
}

function endDay() {
  var rows = [];
  for (var b = 0; b < BUILDING_KEYS.length; b++) {
    var key = BUILDING_KEYS[b];
    var served = 0, revenue = 0, count = 0;
    for (var p = 0; p < G.plots.length; p++) {
      var plot = G.plots[p];
      if (plot.building && plot.building.type === key) {
        served += plot.building.servedToday;
        revenue += plot.building.revenueToday;
        count++;
      }
    }
    if (count > 0) rows.push({ type: key, count: count, served: served, revenue: revenue });
  }
  var totalUpkeep = dailyUpkeepTotal();
  G.money -= totalUpkeep;
  G.dayStats.totalUpkeep = totalUpkeep;
  var report = {
    day: G.day,
    rows: rows,
    totalRevenue: G.dayStats.totalRevenue,
    totalUpkeep: totalUpkeep,
    net: G.dayStats.totalRevenue - totalUpkeep,
    money: G.money,
    reputation: G.reputation,
    served: G.dayStats.served,
    happyPct: satisfactionPct()
  };
  G.lastReport = report;
  G.screen = 'profit';
  showProfitScreen(report);
  refreshHUD();
  renderStaffPanel();
}

function nextDay() {
  G.day += 1;
  G.tod = 0;
  G.dayStats = freshDayStats();
  for (var p = 0; p < G.plots.length; p++) {
    var plot = G.plots[p];
    if (plot.building) {
      plot.building.servedToday = 0;
      plot.building.revenueToday = 0;
    }
  }
  G.customers = [];
  G.popups = [];
  G.spawnTimer = 1.0;
  G.screen = 'play';
  hideProfitScreen();
  refreshAll();
}

function startGame() {
  hideTitleScreen();
  G.screen = 'play';
  refreshAll();
}

function applyScene(params) {
  var shot = params.shot;
  if (shot === 'market') {
    forceBuild(0, 'tea');
    forceBuild(1, 'spice');
    forceBuild(2, 'carpet');
    forceBuild(3, 'bakery');
    forceBuild(4, 'carpet');
    forceBuild(5, 'bakery');
    forceBuild(6, 'inn');
    forceBuild(7, 'spice');
    forceBuild(8, 'tea');
    G.money = 640;
    G.day = 4;
    G.reputation = 4.6;
    G.screen = 'play';
    fastForward(params.ff > 0 ? params.ff : 70);
    if (G.customers.length < 20) sprinkleCustomers(20 - G.customers.length);
    var doors = [4, 6, 1];
    for (var di = 0; di < doors.length; di++) {
      var dp = G.plots[doors[di]];
      var qt = queueTileForPlot(dp);
      var ctr = tileCenter(qt.x, qt.y);
      addPopup(ctr.x, ctr.y - 18, '+$' + BUILDINGS[dp.building.type].price, '#8ee06a');
      G.popups[G.popups.length - 1].life = 1.15 + di * 0.3;
    }
    G.tod = 68;
  } else if (shot === 'build') {
    forceBuild(0, 'tea');
    forceBuild(3, 'spice');
    forceBuild(6, 'inn');
    G.plots[4].unlocked = true;
    G.money = 380;
    G.day = 2;
    G.reputation = 3.6;
    G.selectedPlot = 4;
    G.screen = 'play';
    sprinkleCustomers(8);
    fastForward(params.ff);
    G.tod = 40;
  } else if (shot === 'profit') {
    forceBuild(0, 'tea');
    forceBuild(1, 'spice');
    forceBuild(3, 'bakery');
    forceBuild(4, 'carpet');
    forceBuild(6, 'inn');
    forceBuild(8, 'tea');
    G.money = 560;
    G.day = 2;
    G.reputation = 4.0;
    G.screen = 'play';
    fastForward(DAY_LENGTH + 2);
  } else {
    forceBuild(0, 'tea');
    forceBuild(1, 'spice');
    forceBuild(3, 'bakery');
    forceBuild(4, 'carpet');
    forceBuild(2, 'carpet');
    forceBuild(6, 'inn');
    G.screen = 'title';
    sprinkleCustomers(12);
    G.tod = 45;
    showTitleScreen();
  }
}

function plotIndexAtTile(tx, ty) {
  for (var i = 0; i < G.plots.length; i++) {
    var p = G.plots[i];
    if (tx >= p.x && tx < p.x + p.w && ty >= p.y && ty < p.y + p.h) return p.index;
  }
  return -1;
}

function onCanvasClick(e) {
  var canvas = el('game');
  var rect = canvas.getBoundingClientRect();
  var tx = Math.floor((e.clientX - rect.left) / TILE);
  var ty = Math.floor((e.clientY - rect.top) / TILE);
  G.selectedPlot = plotIndexAtTile(tx, ty);
  renderBuildPanel();
}

function onKeyDown(e) {
  if (e.key === ' ') {
    e.preventDefault();
    el('btn-pause').click();
  } else if (e.key === '1') {
    el('btn-speed1').click();
  } else if (e.key === '2') {
    el('btn-speed2').click();
  } else if (e.key === '3') {
    el('btn-speed4').click();
  }
}

var lastTs = 0, panelTimer = 0;

function gameLoop(ts) {
  requestAnimationFrame(gameLoop);
  if (!lastTs) lastTs = ts;
  var dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  stepGame(dt * G.speed);
  drawScene();
  refreshHUD();
  panelTimer += dt;
  if (panelTimer > 0.75) {
    panelTimer = 0;
    renderStaffPanel();
  }
}

function initGame() {
  var params = parseGameParams();
  G = newGameState(params.seed);
  initRender(el('game'));
  bindUIButtons(startGame, nextDay);
  el('game').addEventListener('click', onCanvasClick);
  document.addEventListener('keydown', onKeyDown);
  applyScene(params);
  refreshAll();
  if (G.screen === 'title') showTitleScreen(); else hideTitleScreen();
  requestAnimationFrame(gameLoop);
}

initGame();