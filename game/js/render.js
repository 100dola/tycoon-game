var cv = null, cx = null;

function initRender(canvas) {
  cv = canvas;
  cx = canvas.getContext('2d');

  var rng = (function() {
    var seed = 12345;
    return function() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  })();

  var sandDots = [];
  for (var i = 0; i < 380; i++) {
    sandDots.push({
      x: rng() * 924,
      y: rng() * 660,
      r: 1 + rng() * 1.2,
      a: 0.05 + rng() * 0.08
    });
  }

  var sparkles = [];
  var fx = FOUNTAIN.x * TILE, fy = FOUNTAIN.y * TILE, fw = FOUNTAIN.w * TILE, fh = FOUNTAIN.h * TILE;
  for (var i = 0; i < 14; i++) {
    sparkles.push({
      x: fx + rng() * fw,
      y: fy + rng() * fh,
      phase: rng() * Math.PI * 2
    });
  }

  window._renderData = { sandDots: sandDots, sparkles: sparkles };
}

var PALM_TILES = [
  {x:4,y:0},{x:5,y:2},{x:13,y:0},{x:19,y:1},{x:11,y:1},
  {x:4,y:5},{x:19,y:5},{x:13,y:5},{x:4,y:9},{x:13,y:9},{x:20,y:9},
  {x:5,y:12},{x:12,y:13},{x:19,y:13},{x:5,y:14}
];

function drawRoundRect(x, y, w, h, r, fill, stroke) {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  cx.beginPath();
  cx.moveTo(x + r, y);
  cx.lineTo(x + w - r, y);
  cx.quadraticCurveTo(x + w, y, x + w, y + r);
  cx.lineTo(x + w, y + h - r);
  cx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  cx.lineTo(x + r, y + h);
  cx.quadraticCurveTo(x, y + h, x, y + h - r);
  cx.lineTo(x, y + r);
  cx.quadraticCurveTo(x, y, x + r, y);
  cx.closePath();
  if (fill) {
    cx.fillStyle = fill;
    cx.fill();
  }
  if (stroke) {
    cx.strokeStyle = stroke;
    cx.stroke();
  }
}

var _groundGrad = null;

function drawScene() {
  cx.clearRect(0, 0, 924, 660);

  if (!_groundGrad) {
    _groundGrad = cx.createLinearGradient(0, 0, 0, 660);
    _groundGrad.addColorStop(0, '#eed086');
    _groundGrad.addColorStop(1, '#e3b96a');
  }
  cx.fillStyle = _groundGrad;
  cx.fillRect(0, 0, 924, 660);

  var sandDots = window._renderData.sandDots;
  for (var i = 0; i < sandDots.length; i++) {
    var d = sandDots[i];
    cx.beginPath();
    cx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    cx.fillStyle = 'rgba(120,84,30,' + d.a + ')';
    cx.fill();
  }

  for (var gy = 0; gy < ROWS; gy++) {
    for (var gx = 0; gx < COLS; gx++) {
      if (isStreet(gx, gy) || inRect(gx, gy, PLAZA) || inRect(gx, gy, GARDEN)) continue;
      cx.fillStyle = ((gx + gy) % 2 === 0) ? 'rgba(255,246,205,0.06)' : 'rgba(146,102,40,0.05)';
      cx.fillRect(gx * TILE, gy * TILE, TILE, TILE);
    }
  }

  for (var ty = 0; ty < ROWS; ty++) {
    for (var tx = 0; tx < COLS; tx++) {
      if (isStreet(tx, ty)) {
        var px = tx * TILE, py = ty * TILE;
        cx.fillStyle = '#cfa96a';
        cx.fillRect(px, py, TILE, TILE);

        var hx = (tx * 31 + ty * 17) % 40;
        cx.fillStyle = 'rgba(90,60,20,0.18)';
        for (var k = 0; k < 3; k++) {
          var ox = 8 + (hx + k * 13) % 12;
          var oy = 10 + ((hx * 3 + k * 7) % 20);
          cx.beginPath();
          cx.ellipse(px + ox, py + oy, 2, 1.2, 0, 0, Math.PI * 2);
          cx.fill();
        }

        var hash = tx * 31 + ty * 17;
        if (hash % 11 === 0) {
          var skip = false;
          for (var pi = 0; pi < G.plots.length; pi++) {
            var p = G.plots[pi];
            if (tx >= p.x - 1 && tx <= p.x + p.w && ty >= p.y - 1 && ty <= p.y + p.h) { skip = true; break; }
          }
          if (!skip && inRect(tx, ty, PLAZA)) skip = true;
          if (!skip && inRect(tx, ty, GARDEN)) skip = true;
          if (!skip) {
            for (var gi = 0; gi < GATES.length; gi++) {
              if (GATES[gi][0] === tx && GATES[gi][1] === ty) { skip = true; break; }
            }
          }
          if (!skip && inRect(tx, ty, FOUNTAIN)) skip = true;

          if (!skip) {
            var kind = hash % 3;
            if (kind === 0) {
              var rugCols = ['#9d3b54', '#2e6e6a', '#b5651d'];
              var rc = rugCols[(tx * 7 + ty * 13) % 3];
              cx.fillStyle = rc;
              cx.fillRect(px + 5, py + 16, 22, 13);
              cx.strokeStyle = 'rgba(255,246,221,0.7)';
              cx.lineWidth = 1;
              cx.strokeRect(px + 7, py + 18, 18, 9);
              cx.fillStyle = 'rgba(255,246,221,0.5)';
              cx.fillRect(px + 5, py + 20, 22, 1.5);
              cx.fillRect(px + 5, py + 24, 22, 1.5);
            } else if (kind === 1) {
              cx.fillStyle = '#d9b26a';
              cx.beginPath();
              cx.ellipse(px + 11, py + 24, 6, 4, 0, 0, Math.PI * 2);
              cx.fill();
              cx.fillStyle = '#a67c52';
              cx.beginPath();
              cx.ellipse(px + 21, py + 26, 5, 3.5, 0, 0, Math.PI * 2);
              cx.fill();
            } else {
              cx.fillStyle = '#b5853f';
              cx.beginPath();
              cx.moveTo(px + 8, py + 18);
              cx.lineTo(px + 24, py + 18);
              cx.lineTo(px + 21, py + 29);
              cx.lineTo(px + 11, py + 29);
              cx.closePath();
              cx.fill();
              cx.strokeStyle = 'rgba(90,60,20,0.45)';
              cx.lineWidth = 1;
              cx.beginPath();
              cx.moveTo(px + 10, py + 22);
              cx.lineTo(px + 22, py + 22);
              cx.stroke();
              cx.beginPath();
              cx.moveTo(px + 10, py + 25);
              cx.lineTo(px + 22, py + 25);
              cx.stroke();
            }
          }
        }
      }
    }
  }

  var pz = PLAZA;
  var pzx = pz.x * TILE, pzy = pz.y * TILE, pzw = pz.w * TILE, pzh = pz.h * TILE;
  cx.fillStyle = '#cd8a52';
  cx.fillRect(pzx, pzy, pzw, pzh);
  cx.strokeStyle = 'rgba(90,50,20,0.25)';
  cx.lineWidth = 1;
  for (var tx = pz.x; tx <= pz.x + pz.w; tx++) {
    cx.beginPath();
    cx.moveTo(tx * TILE, pzy);
    cx.lineTo(tx * TILE, pzy + pzh);
    cx.stroke();
  }
  for (var ty = pz.y; ty <= pz.y + pz.h; ty++) {
    cx.beginPath();
    cx.moveTo(pzx, ty * TILE);
    cx.lineTo(pzx + pzw, ty * TILE);
    cx.stroke();
  }

  var fn = FOUNTAIN;
  var fnx = fn.x * TILE, fny = fn.y * TILE, fnw = fn.w * TILE, fnh = fn.h * TILE;
  drawRoundRect(fnx + 2, fny + 2, fnw - 4, fnh - 4, 8, '#8a5a2b', null);
  drawRoundRect(fnx + 6, fny + 6, fnw - 12, fnh - 12, 6, '#45a3cc', null);
  drawRoundRect(fnx + 10, fny + 10, fnw - 20, fnh - 20, 4, '#7cc4e4', null);

  var sparkles = window._renderData.sparkles;
  for (var i = 0; i < sparkles.length; i++) {
    var sp = sparkles[i];
    var alpha = 0.4 + 0.3 * Math.sin(G.time * 2 + sp.phase);
    cx.beginPath();
    cx.arc(sp.x, sp.y, 1.5, 0, Math.PI * 2);
    cx.fillStyle = 'rgba(255,255,255,' + alpha + ')';
    cx.fill();
  }

  var cx_f = fnx + fnw / 2, cy_f = fny + fnh / 2;
  cx.beginPath();
  cx.arc(cx_f, cy_f, 4, 0, Math.PI * 2);
  cx.fillStyle = '#6b4a2a';
  cx.fill();
  for (var a = 0; a < 3; a++) {
    var ang = G.time * 3 + a * 2.1;
    cx.beginPath();
    cx.arc(cx_f, cy_f - 6, 5, ang, ang + 0.6);
    cx.strokeStyle = 'rgba(255,255,255,0.7)';
    cx.lineWidth = 2;
    cx.stroke();
  }

  drawFlowerPot(318, 366);
  drawFlowerPot(470, 366);
  drawFlowerPot(318, 470);
  drawFlowerPot(470, 470);
  drawBench(360, 452);
  drawBench(404, 452);

  var gd = GARDEN;
  var gdx = gd.x * TILE, gdy = gd.y * TILE, gdw = gd.w * TILE, gdh = gd.h * TILE;
  cx.fillStyle = '#7d9b4e';
  cx.fillRect(gdx, gdy, gdw, gdh);
  cx.strokeStyle = '#5d7a38';
  cx.lineWidth = 4;
  cx.strokeRect(gdx + 2, gdy + 2, gdw - 4, gdh - 4);

  var flowerColors = ['#e56b9a','#f2d13c','#ffffff','#e8833a'];
  for (var i = 0; i < 26; i++) {
    var hx = (i * 31 + 17) % 40;
    var fx_ = gdx + 10 + (hx % 12) * (gdw - 20) / 12;
    var fy_ = gdy + 10 + ((hx * 3) % 15) * (gdh - 20) / 15;
    cx.beginPath();
    cx.arc(fx_, fy_, 2, 0, Math.PI * 2);
    cx.fillStyle = flowerColors[i % 4];
    cx.fill();
  }

  for (var gi = 0; gi < GATES.length; gi++) {
    var gate = GATES[gi];
    var gx = gate[0], gy = gate[1];
    var tc = tileCenter(gx, gy);
    drawGate(tc, gx === 0);
  }

  for (var pi = 0; pi < PALM_TILES.length; pi++) {
    var pt = PALM_TILES[pi];
    var tc = tileCenter(pt.x, pt.y);
    drawPalm(tc);
  }

  for (var i = 0; i < G.plots.length; i++) {
    drawPlot(G.plots[i]);
  }

  drawBunting(14, 320, 258, 320, 9);
  drawBunting(666, 320, 910, 320, 9);
  drawBunting(316, 150, 476, 150, 6);

  var customers = G.customers.slice().sort(function(a, b) { return a.y - b.y; });
  for (var i = 0; i < customers.length; i++) {
    drawCustomer(customers[i]);
  }

  for (var i = 0; i < G.popups.length; i++) {
    var pop = G.popups[i];
    var alpha = pop.life / 1.4;
    if (alpha > 1) alpha = 1;
    if (alpha < 0) alpha = 0;
    cx.font = 'bold 15px Georgia';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.lineWidth = 3;
    cx.strokeStyle = 'rgba(43,29,18,' + alpha + ')';
    cx.strokeText(pop.text, pop.x, pop.y);
    cx.fillStyle = pop.color;
    cx.fillText(pop.text, pop.x, pop.y);
  }

  var f = G.tod / DAY_LENGTH;
  if (f < 0.3) {
    cx.fillStyle = 'rgba(255,170,60,0.05)';
    cx.fillRect(0, 0, 924, 660);
  } else if (f >= 0.8) {
    cx.fillStyle = 'rgba(50,35,90,0.20)';
    cx.fillRect(0, 0, 924, 660);
  } else if (f >= 0.55) {
    cx.fillStyle = 'rgba(255,130,40,0.07)';
    cx.fillRect(0, 0, 924, 660);
  }

  if (G.selectedPlot >= 0) {
    var plot = G.plots[G.selectedPlot];
    var px = plot.x * TILE, py = plot.y * TILE, pw = plot.w * TILE, ph = plot.h * TILE;
    cx.save();
    cx.shadowColor = '#ffd98a';
    cx.shadowBlur = 10;
    cx.strokeStyle = '#ffd98a';
    cx.lineWidth = 3;
    cx.strokeRect(px, py, pw, ph);
    cx.restore();
    if (G.placingType) {
      var def = BUILDINGS[G.placingType];
      cx.fillStyle = def.awning + '59';
      cx.fillRect(px, py, pw, ph);
    }
  }
}

function drawGate(center, isLeft) {
  var px = center.x, py = center.y;
  var postW = 6, postH = 34;
  var x1 = isLeft ? px - 10 : px + 4;
  var x2 = isLeft ? px - 4 : px + 10;
  cx.fillStyle = '#4a3220';
  cx.fillRect(x1, py - postH, postW, postH);
  cx.fillRect(x2, py - postH, postW, postH);
  cx.fillRect(x1 - 2, py - postH - 4, x2 - x1 + postW + 4, 4);
  cx.beginPath();
  cx.moveTo(px, py - postH - 4);
  cx.lineTo(px + (isLeft ? -8 : 8), py - postH - 14);
  cx.lineTo(px + (isLeft ? -4 : 4), py - postH - 10);
  cx.closePath();
  cx.fillStyle = '#a03d2d';
  cx.fill();
}

function drawPalm(center) {
  var px = center.x, py = center.y;
  cx.beginPath();
  cx.ellipse(px, py + 40, 22, 6, 0, 0, Math.PI * 2);
  cx.fillStyle = 'rgba(0,0,0,0.15)';
  cx.fill();
  for (var i = 0; i < 3; i++) {
    var y = py - 10 + i * 18;
    var w = 10 - i * 1.5;
    cx.fillStyle = '#8a5a2b';
    cx.fillRect(px - w / 2 + (i % 2) * 2, y, w, 20);
  }
  cx.fillStyle = '#4e7d32';
  for (var f = 0; f < 5; f++) {
    var ang = -Math.PI / 2 + (f - 2) * 0.35;
    cx.beginPath();
    cx.moveTo(px, py - 30);
    cx.quadraticCurveTo(px + Math.cos(ang) * 35, py - 30 + Math.sin(ang) * 35, px + Math.cos(ang) * 22, py - 30 + Math.sin(ang) * 22);
    cx.lineWidth = 6;
    cx.stroke();
  }
  cx.beginPath();
  cx.arc(px - 8, py - 35, 2, 0, Math.PI * 2);
  cx.fillStyle = '#e8833a';
  cx.fill();
  cx.beginPath();
  cx.arc(px + 6, py - 32, 2, 0, Math.PI * 2);
  cx.fill();
}

function drawPlot(plot) {
  var px = plot.x * TILE, py = plot.y * TILE, pw = plot.w * TILE, ph = plot.h * TILE;
  cx.fillStyle = 'rgba(120,84,30,0.10)';
  cx.fillRect(px, py, pw, ph);

  if (!plot.unlocked) {
    cx.fillStyle = 'rgba(70,55,40,0.16)';
    cx.fillRect(px, py, pw, ph);
    cx.setLineDash([6, 5]);
    cx.strokeStyle = '#6b4a2a';
    cx.lineWidth = 2;
    cx.strokeRect(px + 2, py + 2, pw - 4, ph - 4);
    cx.setLineDash([]);
    var kind = plot.index % 3;
    if (kind === 0) {
      drawTent(px + pw / 2, py + ph - 14, '#e0522e');
      drawCrates(px + pw - 40, py + ph - 10);
    } else if (kind === 1) {
      drawRugStack(px + 52, py + ph - 16);
      drawBarrels(px + pw - 44, py + ph - 12);
    } else {
      drawBarrels(px + 48, py + ph - 12);
      drawTent(px + pw / 2 + 28, py + ph - 14, '#2e8b6e');
    }
    var sx = px + pw / 2;
    drawRoundRect(sx - 50, py + 10, 100, 26, 6, '#6b4a2a', null);
    cx.font = 'bold 13px Georgia';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillStyle = '#ffd98a';
    cx.fillText('🔒 $' + plot.unlockCost, sx, py + 23);
    return;
  }

  if (!plot.building) {
    cx.setLineDash([8, 6]);
    cx.strokeStyle = '#c9973f';
    cx.lineWidth = 2;
    cx.strokeRect(px + 4, py + 4, pw - 8, ph - 8);
    cx.setLineDash([]);
    cx.font = '26px sans-serif';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillStyle = '#c9973f';
    cx.fillText('🏷', px + pw / 2, py + ph / 2 - 6);
    cx.font = 'bold 13px Georgia';
    cx.fillStyle = 'rgba(122,90,32,0.8)';
    cx.fillText('BUILD', px + pw / 2, py + ph / 2 + 18);
    return;
  }

  drawBuilding(plot);
}

function drawWindow(x, y) {
  cx.fillStyle = '#6b4a2a';
  cx.fillRect(x, y, 16, 16);
  cx.fillStyle = '#ffe9a8';
  cx.fillRect(x + 2, y + 2, 12, 6);
  cx.fillStyle = '#f0a832';
  cx.fillRect(x + 2, y + 8, 12, 6);
  cx.strokeStyle = '#6b4a2a';
  cx.lineWidth = 1.5;
  cx.beginPath();
  cx.moveTo(x + 8, y + 2);
  cx.lineTo(x + 8, y + 14);
  cx.stroke();
  cx.beginPath();
  cx.moveTo(x + 2, y + 8);
  cx.lineTo(x + 14, y + 8);
  cx.stroke();
  cx.fillStyle = '#8a5a2b';
  cx.fillRect(x - 1, y + 16, 18, 3);
}

function drawBuilding(plot) {
  var def = BUILDINGS[plot.building.type];
  var px = plot.x * TILE, py = plot.y * TILE, pw = plot.w * TILE, ph = plot.h * TILE;
  var bx = px + 6, by = py + 8, bw = pw - 12, bh = ph - 14;

  cx.beginPath();
  cx.roundRect(bx + 4, by + 6, bw, bh, 4);
  cx.fillStyle = 'rgba(0,0,0,0.18)';
  cx.fill();

  drawRoundRect(bx, by, bw, bh, 4, def.wall, null);

  cx.strokeStyle = 'rgba(120,84,30,0.05)';
  cx.lineWidth = 1;
  for (var wx = bx + 8; wx < bx + bw - 8; wx += 14) {
    cx.beginPath();
    cx.moveTo(wx, by + 28);
    cx.lineTo(wx, by + bh - 8);
    cx.stroke();
  }
  cx.fillStyle = 'rgba(90,60,20,0.16)';
  cx.fillRect(bx, by + bh - 6, bw, 6);

  drawRoundRect(bx - 3, by - 6, bw + 6, 26, 5, def.roof, null);
  cx.beginPath();
  cx.moveTo(bx - 3, by + 18);
  cx.lineTo(bx + bw + 3, by + 18);
  cx.strokeStyle = '#c9973f';
  cx.lineWidth = 1.5;
  cx.stroke();

  cx.strokeStyle = 'rgba(0,0,0,0.16)';
  cx.lineWidth = 1;
  cx.beginPath();
  cx.moveTo(bx - 1, by + 4);
  cx.lineTo(bx + bw + 1, by + 4);
  cx.stroke();
  cx.beginPath();
  cx.moveTo(bx - 1, by + 12);
  cx.lineTo(bx + bw + 1, by + 12);
  cx.stroke();
  cx.strokeStyle = 'rgba(255,255,255,0.22)';
  cx.beginPath();
  cx.moveTo(bx - 1, by - 4);
  cx.lineTo(bx + bw + 1, by - 4);
  cx.stroke();

  var signW = Math.min(bw - 16, 150);
  var signX = bx + (bw - signW) / 2;
  var signY = by + 2;
  drawRoundRect(signX, signY, signW, 22, 6, '#fff6dd', '#6b4a2a');
  cx.font = 'bold 13px Georgia';
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  cx.fillStyle = '#2b1d12';
  cx.fillText(def.icon + ' ' + def.name, signX + signW / 2, signY + 11);

  var awningY = by + 34;
  var awningW = bw - 20;
  var awningX = bx + 10;
  for (var i = 0; i < awningW; i += 20) {
    cx.fillStyle = (i % 40 === 0) ? def.awning : '#fff6dd';
    cx.fillRect(awningX + i, awningY, 10, 14);
    cx.beginPath();
    cx.arc(awningX + i + 5, awningY + 14, 5, 0, Math.PI, true);
    cx.fill();
  }

  cx.fillStyle = 'rgba(0,0,0,0.10)';
  cx.fillRect(awningX, awningY + 17, awningW, 4);

  var doorX = bx + bw / 2 - 10;
  var doorY = by + bh - 30;
  cx.fillStyle = '#8a5a2b';
  cx.fillRect(doorX - 2, doorY - 2, 24, 32);
  cx.fillStyle = '#4a3220';
  cx.fillRect(doorX, doorY, 20, 30);
  cx.strokeStyle = 'rgba(255,255,255,0.09)';
  cx.lineWidth = 1;
  cx.beginPath();
  cx.moveTo(doorX + 6, doorY + 3);
  cx.lineTo(doorX + 6, doorY + 27);
  cx.stroke();
  cx.beginPath();
  cx.moveTo(doorX + 13, doorY + 3);
  cx.lineTo(doorX + 13, doorY + 27);
  cx.stroke();
  cx.beginPath();
  cx.arc(doorX + 16, doorY + 16, 1.8, 0, Math.PI * 2);
  cx.fillStyle = '#ffcf5c';
  cx.fill();
  cx.fillStyle = '#b09a7a';
  cx.fillRect(doorX - 3, doorY + 30, 26, 4);

  var wy = by + bh - 38;
  drawWindow(bx + 7, wy);
  drawWindow(bx + bw - 23, wy);

  cx.fillStyle = def.awning;
  cx.globalAlpha = 0.85;
  cx.fillRect(bx + 6, by + 28, bw - 12, 4);
  cx.globalAlpha = 1;

  for (var li = 0; li < 2; li++) {
    var lx = li === 0 ? doorX - 14 : doorX + 34;
    cx.beginPath();
    cx.arc(lx, doorY + 8, 6, 0, Math.PI * 2);
    cx.fillStyle = 'rgba(255,190,60,0.30)';
    cx.fill();
    cx.beginPath();
    cx.arc(lx, doorY + 8, 3, 0, Math.PI * 2);
    cx.fillStyle = '#ffcf5c';
    cx.fill();
  }

  if (plot.index % 2 === 0) {
    drawFlowerPot(bx + 14, by + bh - 20);
    drawFlowerPot(bx + 32, by + bh - 18);
  } else {
    drawCrates(bx + bw - 18, by + bh - 10);
  }

  if (plot.building.type === 'bakery' || plot.building.type === 'inn') {
    cx.fillStyle = '#8a5a2b';
    cx.fillRect(bx + bw - 30, by - 15, 11, 11);
    cx.fillStyle = '#6b4a2a';
    cx.fillRect(bx + bw - 32, by - 17, 15, 4);
    for (var k = 0; k < 3; k++) {
      var sx = bx + bw - 24 + Math.sin(G.time * 0.9 + plot.index * 2 + k * 1.4) * 2;
      var sy = by - 24 - k * 7;
      var r = 2.5 + k * 1.3;
      var alpha = 0.34 - 0.09 * k;
      cx.beginPath();
      cx.arc(sx, sy, r, 0, Math.PI * 2);
      cx.fillStyle = 'rgba(240,240,240,' + alpha + ')';
      cx.fill();
    }
  }

  if (plot.building.type === 'carpet') {
    drawRoundRect(doorX - 26, doorY + 6, 7, 24, 3, def.awning, null);
    cx.fillStyle = '#fff6dd';
    cx.fillRect(doorX - 26, doorY + 11, 7, 3);
    cx.fillRect(doorX - 26, doorY + 20, 7, 3);
  }

  if (plot.building.type === 'spice') {
    cx.fillStyle = '#d9b26a';
    cx.beginPath();
    cx.ellipse(bx + 18, by + bh - 3, 7, 4.5, 0, 0, Math.PI * 2);
    cx.fill();
    cx.strokeStyle = 'rgba(90,60,20,0.5)';
    cx.lineWidth = 1;
    cx.beginPath();
    cx.moveTo(bx + 11, by + bh - 7.5);
    cx.lineTo(bx + 25, by + bh - 7.5);
    cx.stroke();
    cx.fillStyle = '#c9563c';
    cx.beginPath();
    cx.ellipse(bx + 30, by + bh - 2, 6, 4, 0, 0, Math.PI * 2);
    cx.fill();
    cx.strokeStyle = 'rgba(90,60,20,0.5)';
    cx.beginPath();
    cx.moveTo(bx + 24, by + bh - 6);
    cx.lineTo(bx + 36, by + bh - 6);
    cx.stroke();
  }

  if (plot.building.serving) {
    var frac = 1 - plot.building.serveTimer / def.service;
    cx.beginPath();
    cx.arc(bx + bw / 2, doorY - 8, 8, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    cx.strokeStyle = '#8ee06a';
    cx.lineWidth = 3;
    cx.lineCap = 'round';
    cx.stroke();
  }
}

function drawCustomer(c) {
  var bob = Math.sin(c.bobPhase) * 1.6;
  var capCols = ['#ffffff', '#f3e2c7', '#d9c9a3'];

  cx.beginPath();
  cx.ellipse(c.x, c.y + 12, 9, 3.5, 0, 0, Math.PI * 2);
  cx.fillStyle = 'rgba(0,0,0,0.18)';
  cx.fill();

  drawRoundRect(c.x - 8, c.y - 6 + bob * 0.3, 16, 20, 6, c.robe, null);
  cx.fillStyle = '#4a3220';
  cx.fillRect(c.x - 6, c.y + 2 + bob * 0.3, 12, 3);

  cx.beginPath();
  cx.arc(c.x, c.y - 12 + bob, 6.5, 0, Math.PI * 2);
  cx.fillStyle = c.skin;
  cx.fill();

  if ((c.patience * 7) % 2 < 1) {
    cx.beginPath();
    cx.arc(c.x, c.y - 12 + bob, 7, Math.PI, 0, true);
    cx.fillStyle = capCols[Math.floor(c.patience * 7) % 3];
    cx.fill();
  }

  if (c.desire && (c.state === 'seek' || c.state === 'queue')) {
    var def = BUILDINGS[c.desire];
    var bx = c.x + 14, by = c.y - 34 + bob;
    drawRoundRect(bx, by, 24, 20, 6, '#ffffff', '#cfa96a');
    cx.beginPath();
    cx.moveTo(bx, by + 10);
    cx.lineTo(bx - 6, by + 16);
    cx.lineTo(bx + 2, by + 10);
    cx.closePath();
    cx.fillStyle = '#ffffff';
    cx.fill();
    cx.strokeStyle = '#cfa96a';
    cx.lineWidth = 1;
    cx.stroke();
    cx.font = '13px sans-serif';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillStyle = '#2b1d12';
    cx.fillText(def.icon, bx + 12, by + 10);
  }

  if (c.state === 'service') {
    var alpha = 0.6 + 0.4 * Math.sin(G.time * 6);
    cx.beginPath();
    cx.arc(c.x + 10, c.y - 16, 3, 0, Math.PI * 2);
    cx.fillStyle = 'rgba(255,217,74,' + alpha + ')';
    cx.fill();
  }
}

function drawBunting(x1, y1, x2, y2, n) {
  var cols = ['#e0522e','#f0a832','#2e8b6e','#8e44ad','#3c6ec9','#e56b9a'];
  var midY = Math.max(y1, y2) + 16;
  cx.strokeStyle = 'rgba(74,50,32,0.55)';
  cx.lineWidth = 1.5;
  cx.beginPath();
  cx.moveTo(x1, y1);
  cx.quadraticCurveTo((x1 + x2) / 2, midY, x2, y2);
  cx.stroke();
  for (var i = 0; i < n; i++) {
    var t = (i + 0.5) / n;
    var mx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    var my = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * midY + t * t * y2;
    cx.beginPath();
    cx.moveTo(mx - 6, my);
    cx.lineTo(mx + 6, my);
    cx.lineTo(mx, my + 13);
    cx.closePath();
    cx.fillStyle = cols[i % cols.length];
    cx.fill();
  }
}

function drawFlowerPot(x, y) {
  cx.beginPath();
  cx.arc(x, y - 6, 8, 0, Math.PI * 2);
  cx.fillStyle = '#4e7d32';
  cx.fill();
  cx.beginPath();
  cx.arc(x - 4, y - 10, 2, 0, Math.PI * 2);
  cx.fillStyle = '#e56b9a';
  cx.fill();
  cx.beginPath();
  cx.arc(x + 4, y - 8, 2, 0, Math.PI * 2);
  cx.fillStyle = '#f2d13c';
  cx.fill();
  cx.fillStyle = '#b5651d';
  cx.fillRect(x - 6, y, 12, 9);
}

function drawBench(x, y) {
  cx.fillStyle = '#6e4a22';
  cx.fillRect(x + 3, y + 8, 4, 5);
  cx.fillRect(x + 29, y + 8, 4, 5);
  cx.fillStyle = '#8a5a2b';
  cx.fillRect(x, y, 36, 7);
  cx.fillStyle = 'rgba(0,0,0,0.2)';
  cx.fillRect(x, y + 3, 36, 1.5);
}

function drawCrate(x, y, s) {
  cx.fillStyle = '#a4713a';
  cx.fillRect(x, y, s, s);
  cx.strokeStyle = '#6e4a22';
  cx.lineWidth = 2;
  cx.strokeRect(x + 1, y + 1, s - 2, s - 2);
  cx.beginPath();
  cx.moveTo(x + 2, y + 2);
  cx.lineTo(x + s - 2, y + s - 2);
  cx.moveTo(x + s - 2, y + 2);
  cx.lineTo(x + 2, y + s - 2);
  cx.lineWidth = 1.5;
  cx.stroke();
}

function drawCrates(x, y) {
  drawCrate(x - 24, y - 20, 20);
  drawCrate(x - 24, y - 40, 20);
  drawCrate(x, y - 18, 18);
}

function drawBarrel(x, y) {
  drawRoundRect(x, y, 18, 24, 5, '#8a5a2b', null);
  cx.fillStyle = '#5d3c1c';
  cx.fillRect(x, y + 5, 18, 3);
  cx.fillRect(x, y + 16, 18, 3);
}

function drawBarrels(x, y) {
  drawBarrel(x - 20, y - 24);
  drawBarrel(x + 2, y - 24);
  drawBarrel(x - 9, y - 46);
}

function drawTent(cx0, baseY, color) {
  cx.beginPath();
  cx.ellipse(cx0, baseY + 4, 46, 7, 0, 0, Math.PI * 2);
  cx.fillStyle = 'rgba(0,0,0,0.15)';
  cx.fill();
  cx.fillStyle = '#f4e3bc';
  cx.fillRect(cx0 - 34, baseY - 24, 68, 24);
  cx.fillStyle = '#4a3220';
  cx.fillRect(cx0 - 5, baseY - 24, 10, 24);
  cx.save();
  cx.beginPath();
  cx.moveTo(cx0 - 44, baseY - 24);
  cx.lineTo(cx0 + 44, baseY - 24);
  cx.lineTo(cx0, baseY - 58);
  cx.closePath();
  cx.clip();
  for (var i = 0; i < 6; i++) {
    cx.fillStyle = (i % 2 === 0) ? color : '#fff6dd';
    cx.fillRect(cx0 - 44 + i * 15, baseY - 58, 15, 36);
  }
  cx.restore();
  cx.beginPath();
  cx.moveTo(cx0 - 44, baseY - 24);
  cx.lineTo(cx0 + 44, baseY - 24);
  cx.lineTo(cx0, baseY - 58);
  cx.closePath();
  cx.strokeStyle = 'rgba(74,50,32,0.6)';
  cx.lineWidth = 1.5;
  cx.stroke();
  cx.beginPath();
  cx.arc(cx0, baseY - 61, 3, 0, Math.PI * 2);
  cx.fillStyle = '#c9973f';
  cx.fill();
}

function drawRugStack(x, y) {
  var cols = ['#8e44ad', '#c0392b', '#f0a832'];
  for (var i = 0; i < 3; i++) {
    drawRoundRect(x - 30, y - 8 - i * 9, 60, 8, 3, cols[i], null);
  }
  cx.strokeStyle = 'rgba(255,246,221,0.8)';
  cx.lineWidth = 1;
  for (var f = 0; f < 5; f++) {
    cx.beginPath();
    cx.moveTo(x - 24 + f * 12, y);
    cx.lineTo(x - 24 + f * 12, y + 4);
    cx.stroke();
  }
}