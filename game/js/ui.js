function el(id) {
  return document.getElementById(id);
}

function refreshHUD() {
  el('hud-money').textContent = '💰 ' + fmtMoney(G.money);
  el('hud-day').textContent = '📅 Day ' + G.day;
  el('hud-clock').textContent = phaseName(G.tod);
  el('hud-rep').textContent = '⭐ ' + G.reputation.toFixed(1) + ' Reputation';
  el('hud-served').textContent = '👥 ' + G.dayStats.served + ' served';
}

function satisfactionPct() {
  var happy = G.dayStats.happy;
  var unhappy = G.dayStats.unhappy;
  if (happy + unhappy === 0) return 100;
  return Math.round(100 * happy / (happy + unhappy));
}

function renderStaffPanel() {
  var built = builtPlots();
  var list = el('staff-list');
  var totals = el('staff-totals');

  if (built.length === 0) {
    list.innerHTML = '<p class="staff-empty">No shops yet — select a plot and build your first stall!</p>';
    totals.innerHTML = '';
    return;
  }

  var rows = [];
  var servedTotal = 0;
  for (var i = 0; i < built.length; i++) {
    var plot = built[i];
    var b = plot.building;
    var def = BUILDINGS[b.type];
    servedTotal += b.servedToday;
    rows.push(
      '<div class="staff-row">' +
        '<span class="sr-name">' + def.icon + ' ' + def.name + '</span><br>' +
        '🧑 ' + def.staffName + (def.staff > 1 ? ' ×' + def.staff : '') +
        ' · 👥 ' + b.servedToday + ' served · 💵 ' + fmtMoney(b.revenueToday) +
      '</div>'
    );
  }

  list.innerHTML = rows.join('');

  var pct = satisfactionPct();
  totals.innerHTML =
    '👥 Served today: <b>' + G.dayStats.served + '</b> · 😊 Satisfaction: <b>' + pct + '%</b><br>' +
    '🧾 Upkeep due at dusk: <b>' + fmtMoney(dailyUpkeepTotal()) + '</b>';
}

function buildingCardHTML(key) {
  var def = BUILDINGS[key];
  var affordable = canAfford(def.cost);
  return (
    '<button class="build-card" data-build="' + key + '"' + (affordable ? '' : ' disabled') + '>' +
      '<span class="bc-head">' + def.icon + ' ' + def.name +
        '<span class="bc-cost">💰 ' + fmtMoney(def.cost) + '</span>' +
      '</span>' +
      '<span class="bc-stats">Earns ' + fmtMoney(def.price) + '/guest · ⏱ ' + def.service + 's · Upkeep ' + fmtMoney(def.upkeep) + '/day · 🧑 ' + def.staff + ' staff</span>' +
      '<span class="bc-stats">' + def.blurb + '</span>' +
    '</button>'
  );
}

function renderBuildPanel() {
  var plot = G.plots[G.selectedPlot];
  var title = el('build-title');
  var content = el('build-content');

  if (G.selectedPlot < 0) {
    title.textContent = '🏗️ Build';
    var priceRows = [];
    for (var i = 0; i < BUILDING_KEYS.length; i++) {
      var d = BUILDINGS[BUILDING_KEYS[i]];
      priceRows.push(
        '<div class="staff-row">' + d.icon + ' ' + d.name +
        ' — 💰 ' + fmtMoney(d.cost) + ' · earns ' + fmtMoney(d.price) + '/guest · upkeep ' + fmtMoney(d.upkeep) + '/day' +
        '</div>'
      );
    }
    content.innerHTML =
      '<p class="panel-note">Select a plot on the market square to build. Buildings earn from every guest and pay upkeep at dusk.</p>' +
      priceRows.join('');
    return;
  }

  if (!plot.unlocked) {
    title.textContent = '🔒 Locked Plot';
    var unlockCost = plot.unlockCost;
    var affordable = canAfford(unlockCost);
    content.innerHTML =
      '<p class="panel-note">The city still owns this plot. Unlock it to build here.</p>' +
      '<button class="build-card" data-unlock="1"' + (affordable ? '' : ' disabled') + '>' +
        '<span class="bc-head">🔓 Unlock this plot' +
          '<span class="bc-cost">💰 ' + fmtMoney(unlockCost) + '</span>' +
        '</span>' +
      '</button>';
    var unlockBtn = content.querySelector('[data-unlock]');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', function() {
        unlockPlot(plot);
        showToast('🔓 Plot unlocked!');
        refreshAll();
      });
    }
    return;
  }

  if (!plot.building) {
    title.textContent = '🏗️ Choose a Building';
    var cards = [];
    for (var j = 0; j < BUILDING_KEYS.length; j++) {
      cards.push(buildingCardHTML(BUILDING_KEYS[j]));
    }
    content.innerHTML = cards.join('');
    var buildBtns = content.querySelectorAll('[data-build]');
    for (var k = 0; k < buildBtns.length; k++) {
      (function(btn) {
        btn.addEventListener('click', function() {
          var type = btn.getAttribute('data-build');
          if (buildOnPlot(plot, type)) {
            showToast(BUILDINGS[type].icon + ' ' + BUILDINGS[type].name + ' built!');
          }
          refreshAll();
        });
      })(buildBtns[k]);
    }
    return;
  }

  var b = plot.building;
  var def = BUILDINGS[b.type];
  title.textContent = def.icon + ' ' + def.name;
  content.innerHTML =
    '<div class="staff-row">👥 Served today: <b>' + b.servedToday + '</b> · 💵 Revenue: <b>' + fmtMoney(b.revenueToday) + '</b></div>' +
    '<div class="staff-row">🧑 Staff: ' + def.staffName + (def.staff > 1 ? ' ×' + def.staff : '') + ' · 🧾 Upkeep ' + fmtMoney(def.upkeep) + '/day</div>' +
    '<div class="staff-row">⏳ Queue: ' + b.queue.length + ' waiting' + (b.serving ? ' · 1 being served' : '') + '</div>' +
    '<p class="panel-note">' + def.blurb + '</p>';
}

function refreshAll() {
  refreshHUD();
  renderBuildPanel();
  renderStaffPanel();
}

var toastTimer = null;

function showToast(msg) {
  var t = el('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function() {
    t.classList.add('hidden');
  }, 2200);
}

function showTitleScreen() {
  el('title-screen').classList.remove('hidden');
}

function hideTitleScreen() {
  el('title-screen').classList.add('hidden');
}

function showProfitScreen(report) {
  el('profit-title').textContent = '📊 Day ' + report.day + ' — Profit Report';

  var rowsHtml = [];
  for (var i = 0; i < report.rows.length; i++) {
    var r = report.rows[i];
    var d = BUILDINGS[r.type];
    rowsHtml.push(
      '<tr>' +
        '<td>' + d.icon + ' ' + d.name + '</td>' +
        '<td class="num">' + r.served + '</td>' +
        '<td class="num">' + fmtMoney(r.revenue) + '</td>' +
      '</tr>'
    );
  }
  rowsHtml.push(
    '<tr>' +
      '<td>🧾 Upkeep & wages</td>' +
      '<td class="num">—</td>' +
      '<td class="num">−' + fmtMoney(report.totalUpkeep) + '</td>' +
    '</tr>'
  );
  el('profit-rows').innerHTML = rowsHtml.join('');

  var netColor = report.net >= 0 ? '#8ee06a' : '#ff7a5c';
  el('profit-summary').innerHTML =
    'Gross revenue: <b>' + fmtMoney(report.totalRevenue) + '</b> · Net profit: <b style="color:' + netColor + '">' + fmtMoney(report.net) + '</b><br>' +
    '💰 Balance: <b>' + fmtMoney(report.money) + '</b> · ⭐ ' + report.reputation.toFixed(1) + ' · 👥 ' + report.served + ' guests (' + report.happyPct + '% happy)';

  el('btn-next-day').textContent = '☀️ Start Day ' + (report.day + 1);
  el('profit-screen').classList.remove('hidden');
}

function hideProfitScreen() {
  el('profit-screen').classList.add('hidden');
}

function bindUIButtons(onStart, onNextDay) {
  el('btn-start').addEventListener('click', onStart);
  el('btn-next-day').addEventListener('click', onNextDay);

  el('btn-pause').addEventListener('click', function() {
    G.paused = !G.paused;
    this.textContent = G.paused ? '▶ Resume' : '⏸ Pause';
  });

  function wireSpeed(id, val) {
    var btn = el(id);
    btn.addEventListener('click', function() {
      G.speed = val;
      var buttons = ['btn-speed1', 'btn-speed2', 'btn-speed4'];
      for (var i = 0; i < buttons.length; i++) {
        el(buttons[i]).classList.toggle('active', buttons[i] === id);
      }
    });
  }

  wireSpeed('btn-speed1', 1);
  wireSpeed('btn-speed2', 2);
  wireSpeed('btn-speed4', 4);
}