// Dijkstra reachability over terrain costs. Units and rocks block; the
// hive blocks too. Returns every reachable tile with its cheapest path.
import { COLS, ROWS, tileKey } from './config.js';
import { TERRAIN, terrainAt } from './terrain.js';

export function unitAt(G, col, row) {
  return G.units.find((u) => u.alive && u.col === col && u.row === row) || null;
}

export function reachableTiles(G, unit, movePoints) {
  const start = tileKey(unit.col, unit.row);
  const cost = new Map([[start, 0]]);
  const cameFrom = new Map();
  const frontier = [{ col: unit.col, row: unit.row, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > cost.get(tileKey(cur.col, cur.row))) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const col = cur.col + dc;
      const row = cur.row + dr;
      if (col < 0 || row < 0 || col >= COLS || row >= ROWS) continue;
      const type = terrainAt(G, col, row);
      if (TERRAIN[type].blocked) continue;
      const occupant = unitAt(G, col, row);
      if (occupant && occupant.id !== unit.id) continue;
      const nextCost = cur.cost + TERRAIN[type].moveCost;
      if (nextCost > movePoints) continue;
      const key = tileKey(col, row);
      if (nextCost < (cost.get(key) ?? Infinity)) {
        cost.set(key, nextCost);
        cameFrom.set(key, tileKey(cur.col, cur.row));
        frontier.push({ col, row, cost: nextCost });
      }
    }
  }
  const result = new Map();
  for (const [key, c] of cost) {
    const [col, row] = key.split(',').map(Number);
    const path = [];
    let k = key;
    while (k && k !== start) {
      const [pc, pr] = k.split(',').map(Number);
      path.unshift({ col: pc, row: pr });
      k = cameFrom.get(k);
    }
    result.set(key, { col, row, cost: c, path });
  }
  return result;
}

// Tiles a unit could strike from where it stands (Manhattan ring).
export function attackTilesFrom(col, row, range) {
  const tiles = [];
  for (let dc = -range; dc <= range; dc++) {
    for (let dr = -range; dr <= range; dr++) {
      const dist = Math.abs(dc) + Math.abs(dr);
      if (dist === 0 || dist > range) continue;
      const c = col + dc;
      const r = row + dr;
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
      tiles.push({ col: c, row: r });
    }
  }
  return tiles;
}
