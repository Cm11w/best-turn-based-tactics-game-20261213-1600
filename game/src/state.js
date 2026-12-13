// Battle state and the initiative activation flow. Units act one at a
// time in speed order, exactly as the initiative bar shows: bees wait for
// the player, wasps run their AI, then the next chip lights up.
import { tileCenterX, tileCenterY } from './config.js';
import { makeRng } from './rng.js';
import { MISSIONS, generateSkirmishMap } from './maps.js';
import { parseTerrainRows, isBloomingFlower, terrainAt } from './terrain.js';
import { makeUnit, resetUnitIds } from './units.js';
import { reachableTiles } from './pathfinding.js';
import { addFloater, healUnit, linkCountFor, logLine } from './combat.js';
import { runWaspActivation } from './ai.js';
import { sfx } from './audio.js';

export const G = {
  screen: 'menu', mode: 'campaign', missionIndex: 0, seed: 1,
  rng: makeRng(1), terrain: [], flowers: [], hiveTiles: [],
  hive: null, units: [], order: [], turnIdx: 0, round: 1,
  pollen: 6, score: 0, totalScore: 0, objective: 'rout', objectiveText: '',
  missionName: '', briefing: '', defendRounds: 0,
  cursor: { col: 4, row: 3 }, hover: null, previewId: null,
  pendingAbility: null, busy: false, banner: '', bannerUntil: 0,
  floaters: [], particles: [], log: [], buttons: [],
  stats: { kills: 0, beesLost: 0, abilitiesUsed: 0, rounds: 1 },
  unlockedMission: 0, showHelp: false, shotMode: null, lastMiss: '',
  menuMission: 0, dailyLabel: '',
};

export function activeUnit() {
  const id = G.order[G.turnIdx];
  return G.units.find((u) => u.id === id && u.alive) || null;
}
export function livingBees() { return G.units.filter((u) => u.alive && u.side === 'bee'); }
export function livingWasps() { return G.units.filter((u) => u.alive && u.side === 'wasp'); }

export function startBattle(mode, missionIndex, seed) {
  G.mode = mode;
  G.missionIndex = missionIndex;
  G.seed = seed;
  G.rng = makeRng(seed + missionIndex * 7919);
  const map = mode === 'campaign'
    ? MISSIONS[missionIndex]
    : generateSkirmishMap(makeRng(seed), mode === 'daily' ? 2 : 1);
  const parsed = parseTerrainRows(map.rows);
  G.terrain = parsed.terrain;
  G.flowers = parsed.flowers;
  G.hiveTiles = parsed.hiveTiles;
  G.missionName = mode === 'daily' ? 'Daily Seed ' + G.dailyLabel : map.name;
  G.briefing = map.briefing;
  G.objective = map.objective;
  G.objectiveText = map.objectiveText;
  G.defendRounds = map.rounds || 0;
  const hiveAnchor = G.hiveTiles[0] || { col: 0, row: 3 };
  G.hive = {
    isHive: true, id: 0, name: 'The Hive', side: 'bee',
    col: hiveAnchor.col, row: hiveAnchor.row,
    hp: map.hiveHp, maxHp: map.hiveHp, def: 1, statuses: {}, alive: true, size: 2,
  };
  resetUnitIds();
  G.units = [
    ...map.bees.map(([kind, col, row]) => makeUnit('bee', kind, col, row)),
    ...map.wasps.map(([kind, col, row]) => makeUnit('wasp', kind, col, row)),
  ];
  for (const unit of G.units) {
    unit.px = tileCenterX(unit.col);
    unit.py = tileCenterY(unit.row);
  }
  G.round = 1;
  G.pollen = 6;
  G.score = 0;
  G.floaters = [];
  G.particles = [];
  G.log = [];
  G.stats = { kills: 0, beesLost: 0, abilitiesUsed: 0, rounds: 1 };
  G.pendingAbility = null;
  G.previewId = null;
  G.busy = false;
  G.screen = 'battle';
  buildInitiativeOrder();
  G.turnIdx = -1;
  logLine(G, G.missionName + ': ' + G.objectiveText + '.');
  logLine(G, 'Keep bees adjacent: Swarm Link gives +2 damage, +1 defence per link.');
  advanceActivation();
}

export function buildInitiativeOrder() {
  G.order = G.units.filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || a.id - b.id)
    .map((u) => u.id);
}

export function currentReachable(unit) {
  if (!unit || unit.hasMoved) return new Map();
  return reachableTiles(G, unit, unit.moveLeft);
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, G.fastForward ? Math.min(ms, 30) : ms));
}

export async function moveAlong(unit, path) {
  sfx.move();
  for (const step of path) {
    unit.facing = step.col >= unit.col ? 1 : -1;
    unit.col = step.col;
    unit.row = step.row;
    await sleep(150);
  }
  unit.hasMoved = true;
  if (terrainAt(G, unit.col, unit.row) === 'honey') {
    unit.statuses.sticky = 1;
    addFloater(G, unit.col, unit.row, 'STICKY!', '#fcd34d');
  }
  if (unit.side === 'bee' && linkCountFor(G, unit) > 0) sfx.link();
}

export function checkBattleEnd() {
  if (G.screen !== 'battle') return true;
  const queenDead = G.objective === 'boss' && !G.units.some((u) => u.kind === 'queen' && u.alive);
  const routed = G.objective === 'rout' && livingWasps().length === 0;
  if (queenDead || routed) { finishBattle(true); return true; }
  if (G.hive.hp <= 0) { finishBattle(false, 'The hive fell to the wasps.'); return true; }
  if (livingBees().length === 0) { finishBattle(false, 'Every bee is down.'); return true; }
  return false;
}

function finishBattle(won, reason = '') {
  G.screen = won ? 'victory' : 'defeat';
  G.defeatReason = reason;
  G.stats.rounds = G.round;
  if (won) {
    G.score += 200 + G.hive.hp * 2 + livingBees().length * 40;
    G.totalScore += G.score;
    if (G.mode === 'campaign') G.unlockedMission = Math.max(G.unlockedMission, Math.min(5, G.missionIndex + 1));
    sfx.win();
  } else {
    sfx.lose();
  }
  G.busy = false;
}

function endOfActivationEffects(unit) {
  if (!unit.alive) return;
  if (unit.side === 'bee' && isBloomingFlower(G, unit.col, unit.row)) {
    if (unit.hp < unit.maxHp) healUnit(G, unit, unit, 4);
    G.pollen += 1;
    addFloater(G, unit.col, unit.row, 'BLOOM +1 POLLEN', '#f9a8d4');
  }
}

export async function endActivation() {
  const unit = activeUnit();
  if (unit) endOfActivationEffects(unit);
  G.pendingAbility = null;
  G.previewId = null;
  if (checkBattleEnd()) return;
  await advanceActivation();
}

export async function advanceActivation() {
  if (G.screen !== 'battle') return;
  G.turnIdx++;
  // Skip the dead; roll the round when the bar runs out.
  while (true) {
    if (G.turnIdx >= G.order.length) {
      G.round++;
      G.stats.rounds = G.round;
      for (const unit of G.units) {
        for (const key of Object.keys(unit.statuses)) {
          unit.statuses[key]--;
          if (unit.statuses[key] <= 0) delete unit.statuses[key];
        }
      }
      if (G.objective === 'defend' && G.round > G.defendRounds) {
        finishBattle(true);
        return;
      }
      buildInitiativeOrder();
      G.turnIdx = 0;
      G.banner = 'ROUND ' + G.round;
      G.bannerUntil = performance.now() + 900;
      logLine(G, 'Round ' + G.round + ' begins. Blooming flowers shift.');
    }
    const unit = activeUnit();
    if (unit) break;
    G.turnIdx++;
  }
  const unit = activeUnit();
  unit.hasMoved = false;
  unit.hasActed = false;
  unit.moveLeft = Math.max(1, unit.move - (unit.statuses.sticky ? 2 : 0));
  for (const key of Object.keys(unit.cooldowns)) {
    if (unit.cooldowns[key] > 0) unit.cooldowns[key]--;
  }
  G.cursor = { col: unit.col, row: unit.row };
  if (unit.statuses.poison) {
    unit.hp = Math.max(0, unit.hp - 3);
    unit.flash = 1;
    addFloater(G, unit.col, unit.row, 'POISON -3', '#d8b4fe', true);
    logLine(G, unit.name + ' took 3 poison damage.');
    if (unit.hp <= 0) {
      unit.alive = false;
      if (unit.side === 'bee') G.stats.beesLost++; else { G.stats.kills++; G.pollen += 2; }
      if (checkBattleEnd()) return;
      await advanceActivation();
      return;
    }
  }
  if (unit.statuses.stun) {
    addFloater(G, unit.col, unit.row, 'STUNNED - SKIPS', '#fde68a', true);
    logLine(G, unit.name + ' is stunned and skips this activation.');
    G.busy = true;
    await sleep(650);
    G.busy = false;
    await endActivation();
    return;
  }
  if (unit.side === 'wasp') {
    G.busy = true;
    G.banner = unit.name.toUpperCase() + ' ACTS';
    G.bannerUntil = performance.now() + 700;
    await sleep(380);
    await runWaspActivation(G, unit, { moveAlong, sleep });
    G.busy = false;
    await endActivation();
  } else {
    G.busy = false;
    sfx.select();
  }
}
