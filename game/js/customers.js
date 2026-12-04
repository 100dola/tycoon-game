var ROBE_COLORS = ['#c9563c','#3c6ec9','#3fa065','#c9a13b','#8c4ac9','#c93c7e','#3bc0c9','#e8e3d5','#e67e22','#16a085','#264653','#9d0208','#606c38','#bc6c25'];
var SKIN_TONES = ['#f2c89b','#d9a066','#b97a45','#8c5a2e'];
var CUSTOMER_SPEED = 74;
var MAX_CUSTOMERS = 26;
var LINE_CAPACITY = 5;

function addPopup(x, y, text, color) {
    G.popups.push({ x: x, y: y, text: text, color: color, life: 1.4 });
}

function findPath(sx, sy, tx, ty) {
    if (sx === tx && sy === ty) return [];
    var startKey = sx + ',' + sy;
    var targetKey = tx + ',' + ty;
    var queue = [[sx, sy]];
    var visited = {};
    var parent = {};
    visited[startKey] = true;
    var dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    while (queue.length > 0) {
        var cur = queue.shift();
        var cx = cur[0], cy = cur[1];
        for (var d = 0; d < 4; d++) {
            var nx = cx + dirs[d][0];
            var ny = cy + dirs[d][1];
            var nkey = nx + ',' + ny;
            if (!visited[nkey] && isWalkable(nx, ny)) {
                visited[nkey] = true;
                parent[nkey] = cx + ',' + cy;
                if (nx === tx && ny === ty) {
                    var path = [];
                    var pk = nkey;
                    while (pk !== startKey) {
                        var parts = pk.split(',');
                        path.unshift({ x: parseInt(parts[0], 10), y: parseInt(parts[1], 10) });
                        pk = parent[pk];
                    }
                    return path;
                }
                queue.push([nx, ny]);
            }
        }
    }
    return null;
}

function moveAlongPath(c, dt) {
    if (!c.path || c.pathIndex >= c.path.length) return true;
    var targetTile = c.path[c.pathIndex];
    var target = tileCenter(targetTile.x, targetTile.y);
    var dx = target.x - c.x;
    var dy = target.y - c.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var step = CUSTOMER_SPEED * dt;
    if (dist <= step) {
        c.x = target.x;
        c.y = target.y;
        c.pathIndex++;
        c.bobPhase += dt * 9;
        return c.pathIndex >= c.path.length;
    } else {
        c.x += (dx / dist) * step;
        c.y += (dy / dist) * step;
        c.bobPhase += dt * 9;
        return false;
    }
}

function nearestGateTile(x, y) {
    var g0 = tileCenter(GATES[0].x, GATES[0].y);
    var g1 = tileCenter(GATES[1].x, GATES[1].y);
    var d0 = (x - g0.x) * (x - g0.x) + (y - g0.y) * (y - g0.y);
    var d1 = (x - g1.x) * (x - g1.x) + (y - g1.y) * (y - g1.y);
    return d0 <= d1 ? GATES[0] : GATES[1];
}

function plotLoad(building) {
    return building.queue.length + (building.serving ? 1 : 0) + (building.incoming || 0);
}

function pickTargetPlot(type) {
    var candidates = builtPlots().filter(function(p) {
        return p.building.type === type && plotLoad(p.building) < LINE_CAPACITY;
    });
    if (candidates.length === 0) return null;
    candidates.sort(function(a, b) {
        return plotLoad(a.building) - plotLoad(b.building);
    });
    return candidates[0];
}

function presentTypes() {
    var types = [];
    builtPlots().forEach(function(p) {
        if (types.indexOf(p.building.type) === -1) types.push(p.building.type);
    });
    return types;
}

function clearIncoming(c) {
    if (c.plot && c.countedIncoming) {
        var b = c.plot.building;
        if (b) {
            b.incoming = Math.max(0, (b.incoming || 0) - 1);
        }
        c.countedIncoming = false;
    }
}

function spawnCustomer() {
    var gate = G.rand() < 0.5 ? GATES[0] : GATES[1];
    var gateCenter = tileCenter(gate.x, gate.y);
    var types = presentTypes();
    var desire = null;
    var plot = null;
    if (types.length > 0) {
        for (var attempt = 0; attempt < 2; attempt++) {
            var t = types[Math.floor(G.rand() * types.length)];
            var p = pickTargetPlot(t);
            if (p) {
                desire = t;
                plot = p;
                break;
            }
        }
    }
    var c = {
        x: gateCenter.x,
        y: gateCenter.y,
        path: [],
        pathIndex: 0,
        state: 'seek',
        desire: desire,
        plot: plot,
        patience: 45 + G.rand() * 25,
        waitTime: 0,
        robe: ROBE_COLORS[Math.floor(G.rand() * ROBE_COLORS.length)],
        skin: SKIN_TONES[Math.floor(G.rand() * SKIN_TONES.length)],
        bobPhase: G.rand() * 6.28,
        idleTimer: 0,
        dead: false,
        countedIncoming: false,
        strolled: false
    };
    if (plot) {
        plot.building.incoming = (plot.building.incoming || 0) + 1;
        c.countedIncoming = true;
        var serviceTile = queueTileForPlot(plot);
        c.path = findPath(gate.x, gate.y, serviceTile.x, serviceTile.y);
        if (!c.path) {
            c.state = 'stroll';
            c.plot = null;
            plot.building.incoming = Math.max(0, (plot.building.incoming || 0) - 1);
            c.countedIncoming = false;
            plot = null;
        }
    }
    if (!plot) {
        c.state = 'stroll';
        var tx, ty, tries = 0;
        do {
            tx = PLAZA.x + Math.floor(G.rand() * PLAZA.w);
            ty = PLAZA.y + Math.floor(G.rand() * PLAZA.h);
            tries++;
        } while (!isWalkable(tx, ty) && tries < 8);
        if (!isWalkable(tx, ty)) {
            tx = gate.x === 0 ? 1 : 19;
            ty = 7;
        }
        c.path = findPath(gate.x, gate.y, tx, ty);
    }
    G.customers.push(c);
}

function sendCustomerHome(c) {
    var plotBefore = c.plot;
    detachFromPlot(c);
    c.state = 'leave';
    var ctx = Math.floor(c.x / TILE);
    var cty = Math.floor(c.y / TILE);
    var gate = nearestGateTile(c.x, c.y);
    c.path = findPath(ctx, cty, gate.x, gate.y);
    c.pathIndex = 0;
    if (!c.path) {
        c.dead = true;
    }
}

function detachFromPlot(c) {
    if (!c.plot) return;
    var b = c.plot.building;
    if (!b) {
        c.plot = null;
        return;
    }
    if (b.serving === c) b.serving = null;
    var qi = b.queue.indexOf(c);
    if (qi >= 0) b.queue.splice(qi, 1);
    if (c.countedIncoming) {
        b.incoming = Math.max(0, (b.incoming || 0) - 1);
        c.countedIncoming = false;
    }
    c.plot = null;
}

function arriveAtShop(c) {
    clearIncoming(c);
    var b = c.plot.building;
    if (b.serving === null && b.queue.length === 0) {
        startService(c);
    } else {
        b.queue.push(c);
        c.state = 'queue';
        assignQueueSpot(c);
    }
}

function assignQueueSpot(c) {
    var i = c.plot.building.queue.indexOf(c);
    var spot = queueSpotForPlot(c.plot, i + 1);
    c.path = [spot];
    c.pathIndex = 0;
}

function startService(c) {
    var b = c.plot.building;
    b.serving = c;
    b.serveTimer = BUILDINGS[b.type].service;
    c.state = 'service';
    var serviceTile = queueTileForPlot(c.plot);
    var center = tileCenter(serviceTile.x, serviceTile.y);
    c.x = center.x;
    c.y = center.y;
    c.path = [];
    c.pathIndex = 0;
}

function finishService(plot) {
    var b = plot.building;
    var c = b.serving;
    var def = BUILDINGS[b.type];
    addRevenue(b.type, def.price);
    b.revenueToday += def.price;
    b.servedToday += 1;
    G.dayStats.served += 1;
    if (c.waitTime <= 30) {
        G.dayStats.happy += 1;
        G.reputation = Math.min(5, G.reputation + 0.02);
    }
    addPopup(c.x, c.y - 34, '+$' + def.price, '#8ee06a');
    b.serving = null;
    sendCustomerHome(c);
    if (b.queue.length > 0) {
        var next = b.queue.shift();
        startService(next);
        refreshQueueSpots(plot);
    }
}

function refreshQueueSpots(plot) {
    var b = plot.building;
    for (var i = 0; i < b.queue.length; i++) {
        assignQueueSpot(b.queue[i]);
    }
}

function giveUp(c) {
    G.dayStats.unhappy += 1;
    G.reputation = Math.max(1, G.reputation - 0.03);
    addPopup(c.x, c.y - 34, '😠', '#ff7a5c');
    var p = c.plot;
    sendCustomerHome(c);
    if (p && p.building) refreshQueueSpots(p);
}

function updateCustomers(dt) {
    if (G.screen === 'play') {
        G.spawnTimer -= dt;
        if (G.spawnTimer <= 0 && G.customers.length < MAX_CUSTOMERS) {
            spawnCustomer();
            var shops = builtPlots().length;
            var base = shops === 0 ? 3.4 : Math.max(0.9, 3.4 - G.reputation * 0.38 - shops * 0.08);
            G.spawnTimer = base * (0.7 + G.rand() * 0.6);
        }
    }
    var built = builtPlots();
    for (var pi = 0; pi < built.length; pi++) {
        var plot = built[pi];
        var b = plot.building;
        if (b.serving) {
            b.serveTimer -= dt;
            if (b.serveTimer <= 0) {
                finishService(plot);
            }
        }
    }
    for (var ci = 0; ci < G.customers.length; ci++) {
        var c = G.customers[ci];
        if (c.state === 'seek') {
            c.waitTime += dt;
            if (c.waitTime > c.patience) {
                giveUp(c);
            } else if (moveAlongPath(c, dt)) {
                arriveAtShop(c);
            }
        } else if (c.state === 'queue') {
            c.waitTime += dt;
            if (c.waitTime > c.patience) {
                giveUp(c);
            } else {
                moveAlongPath(c, dt);
            }
        } else if (c.state === 'stroll') {
            if (c.path && c.pathIndex < c.path.length) {
                var finished = moveAlongPath(c, dt);
                if (finished && !c.strolled) {
                    c.strolled = true;
                    c.idleTimer = 1 + G.rand() * 2.5;
                }
            } else {
                c.idleTimer -= dt;
                if (c.idleTimer <= 0) {
                    sendCustomerHome(c);
                }
            }
        } else if (c.state === 'leave') {
            if (moveAlongPath(c, dt)) {
                c.dead = true;
            }
        }
    }
    G.customers = G.customers.filter(function(c) {
        return !c.dead;
    });
}