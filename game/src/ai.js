// Wasp AI: each wasp scores every tile it can reach and every target it
// could sting from there, then takes the best trade. Spitters keep their
// distance, venom hunts the medic, raiders rush the hive on defend maps,
// and the Queen ring-stings crowds and calls fresh raiders.
import { manhattan } from './config.js';
import { reachableTiles, unitAt } from './pathfinding.js';
import { addFloater, burstParticles, logLine, previewAttack, resolveAttack } from './combat.js';
import { makeUnit } from './units.js';
import { tileCenterX, tileCenterY } from './config.js';
import { sfx } from './audio.js';

function targetValue(G, wasp, target) {
  if (target.isHive) return G.objective === 'defend' ? 26 : 12;
  let value = 10 + (target.maxHp - target.hp) * 0.35;
  if (target.kind === 'medic') value += 7;
  if (target.kind === 'scout') value += 3;
  if (wasp.kind === 'venom' && !target.statuses.poison) value += 5;
  return value;
}

function bestAttackPlan(G, wasp) {
  const reach = reachableTiles(G, wasp, wasp.moveLeft);
  const targets = [...G.units.filter((u) => u.alive && u.side === 'bee'), G.hive];
  let best = null;
  for (const tile of reach.values()) {
    for (const target of targets) {
      const dist = target.isHive
        ? Math.min(...G.hiveTiles.map((h) => Math.abs(h.col - tile.col) + Math.abs(h.row - tile.row)))
        : Math.abs(target.col - tile.col) + Math.abs(target.row - tile.row);
      if (dist === 0 || dist > wasp.range) continue;
      const ghost = { ...wasp, col: tile.col, row: tile.row };
      const preview = previewAttack(G, ghost, target);
      let score = preview.damage * (preview.hitChance / 100) + targetValue(G, wasp, target);
      if (preview.lethal) score += 30;
      if (wasp.kind === 'spitter' && dist < 3) score -= (3 - dist) * 4;
      if (G.terrain[tile.row][tile.col] === 'leaf') score += 2.5;
      if (G.terrain[tile.row][tile.col] === 'honey') score -= 2;
      score -= tile.cost * 0.15;
      if (!best || score > best.score) best = { score, tile, target };
    }
  }
  return best;
}

function advancePlan(G, wasp) {
  const reach = reachableTiles(G, wasp, wasp.moveLeft);
  const targets = [...G.units.filter((u) => u.alive && u.side === 'bee'), G.hive];
  let best = null;
  for (const tile of reach.values()) {
    let nearest = Infinity;
    let nearestValue = 0;
    for (const target of targets) {
      const dist = target.isHive
        ? Math.min(...G.hiveTiles.map((h) => Math.abs(h.col - tile.col) + Math.abs(h.row - tile.row)))
        : Math.abs(target.col - tile.col) + Math.abs(target.row - tile.row);
      const weighted = dist - targetValue(G, wasp, target) * 0.04;
      if (weighted < nearest) { nearest = weighted; nearestValue = targetValue(G, wasp, target); }
    }
    let score = -nearest * 10 + nearestValue * 0.1 - tile.cost * 0.1;
    if (G.terrain[tile.row][tile.col] === 'leaf') score += 2;
    if (G.terrain[tile.row][tile.col] === 'honey') score -= 3;
    if (!best || score > best.score) best = { score, tile };
  }
  return best;
}

function adjacentBees(G, unit) {
  return G.units.filter((u) => u.alive && u.side === 'bee'
    && Math.abs(u.col - unit.col) + Math.abs(u.row - unit.row) === 1);
}

export async function runWaspActivation(G, wasp, hooks) {
  // Queen and Brute punish a tight Swarm Link with a ring sting / slam.
  const crowd = adjacentBees(G, wasp);
  if ((wasp.kind === 'queen' || wasp.kind === 'brute') && crowd.length >= 2) {
    G.banner = wasp.kind === 'queen' ? "QUEEN'S RING STING!" : 'BRUTE SLAM!';
    G.bannerUntil = performance.now() + 1100;
    addFloater(G, wasp.col, wasp.row, G.banner, '#fca5a5', true);
    burstParticles(G, wasp.col, wasp.row, '#ef4444', 24);
    sfx.sting();
    await hooks.sleep(420);
    for (const bee of crowd) resolveAttack(G, wasp, bee, -4);
    wasp.hasActed = true;
    return;
  }
  if (wasp.kind === 'queen' && G.round % 3 === 0 && G.units.filter((u) => u.alive && u.side === 'wasp').length < 7) {
    const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dc, dr]) => ({ col: wasp.col + dc, row: wasp.row + dr }))
      .filter((t) => t.col >= 0 && t.row >= 0 && t.col < 11 && t.row < 8
        && !unitAt(G, t.col, t.row) && G.terrain[t.row][t.col] !== 'rock' && G.terrain[t.row][t.col] !== 'hive');
    if (spots.length) {
      const spot = spots[0];
      const raider = makeUnit('wasp', 'raider', spot.col, spot.row);
      raider.px = tileCenterX(spot.col);
      raider.py = tileCenterY(spot.row);
      G.units.push(raider);
      // The called raider joins this round by speed, behind every unit
      // that has already acted and ahead of slower units still to act.
      let insertAt = G.order.length;
      for (let i = G.turnIdx + 1; i < G.order.length; i++) {
        const other = G.units.find((u) => u.id === G.order[i]);
        if (other && other.speed < raider.speed) { insertAt = i; break; }
      }
      G.order.splice(insertAt, 0, raider.id);
      addFloater(G, spot.col, spot.row, 'RAIDER CALLED!', '#fca5a5', true);
      logLine(G, 'The Queen called a fresh Raider!');
      sfx.hurt();
      await hooks.sleep(380);
    }
  }
  const plan = bestAttackPlan(G, wasp);
  if (plan) {
    if (plan.tile.path.length) await hooks.moveAlong(wasp, plan.tile.path);
    await hooks.sleep(240);
    if (plan.target.isHive || plan.target.alive) resolveAttack(G, wasp, plan.target);
    wasp.hasActed = true;
    await hooks.sleep(360);
    return;
  }
  const advance = advancePlan(G, wasp);
  if (advance && advance.tile.path.length) {
    await hooks.moveAlong(wasp, advance.tile.path);
    logLine(G, wasp.name + ' advanced toward the hive.');
  } else {
    logLine(G, wasp.name + ' held position.');
  }
  wasp.hasActed = true;
  await hooks.sleep(220);
}
