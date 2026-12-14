// Pure tactics rules: movement flood-fill, ranges, flanking and damage.

const key = (x, y) => `${x},${y}`;
const inside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const terrainAt = (map, x, y) => TERRAIN[map.rows[y][x]];
const tileChar = (map, x, y) => map.rows[y][x];

function unitAt(units, x, y) {
  return units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs; occupied tiles block, enemies also block passing.
function reachable(map, units, unit) {
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, from: null }]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inside(x, y)) continue;
      const step = terrainAt(map, x, y).cost;
      if (step >= 99) continue;
      const occ = unitAt(units, x, y);
      if (occ && occ.id !== unit.id) continue;
      const cost = cur.cost + step;
      if (cost > unit.move) continue;
      const k = key(x, y);
      if (!best.has(k) || cost < best.get(k).cost) {
        best.set(k, { x, y, cost, from: key(cur.x, cur.y) });
        queue.push({ x, y, cost });
      }
    }
  }
  best.delete(key(unit.x, unit.y));
  return best;
}

function pathTo(reach, unit, x, y) {
  const path = [];
  let k = key(x, y);
  while (k && k !== key(unit.x, unit.y)) {
    const node = reach.get(k);
    if (!node) return [];
    path.unshift({ x: node.x, y: node.y });
    k = node.from;
  }
  return path;
}

function isFlanked(units, attacker, target) {
  return units.some((u) => u.hp > 0 && u.side === attacker.side && u.id !== attacker.id && dist(u, target) === 1);
}

function damageForecast(map, units, attacker, target) {
  const hill = terrainAt(map, attacker.x, attacker.y).atk;
  const cover = terrainAt(map, target.x, target.y).def;
  const flank = isFlanked(units, attacker, target) ? 2 : 0;
  const guard = target.guarding ? 2 : 0; // Wait grants +2 DEF until next activation
  const raw = attacker.atk + hill + flank - target.def - cover - guard;
  return { dmg: Math.max(2, raw), hill, cover, flank, guard, kills: Math.max(2, raw) >= target.hp };
}

function targetsInRange(units, unit, side) {
  return units.filter((u) => u.hp > 0 && u.side === side && dist(unit, u) <= unit.range && dist(unit, u) >= 1);
}

function buildOrder(units) {
  return units.filter((u) => u.hp > 0)
    .sort((a, b) => b.speed - a.speed || (a.side === 'ally' ? -1 : 1) || a.id - b.id)
    .map((u) => u.id);
}
