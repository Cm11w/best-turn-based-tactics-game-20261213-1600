// Screenshot states: real, playable battle states arranged mid-fight so
// each capture shows the game at its most complete. Nothing here is a
// pasted picture; remove ?shot= and the same battle continues.
import { tileCenterX, tileCenterY } from './config.js';
import { buildInitiativeOrder, startBattle } from './state.js';
import { addFloater, burstParticles } from './combat.js';

function place(G, kind, col, row, hp = null) {
  const unit = G.units.find((u) => u.kind === kind && u.alive);
  if (!unit) return null;
  unit.col = col;
  unit.row = row;
  unit.px = tileCenterX(col);
  unit.py = tileCenterY(row);
  if (hp !== null) unit.hp = hp;
  return unit;
}
function makeActive(G, unit) {
  buildInitiativeOrder();
  G.turnIdx = G.order.indexOf(unit.id);
  unit.hasMoved = false;
  unit.hasActed = false;
  unit.moveLeft = unit.move;
  G.cursor = { col: unit.col, row: unit.row };
  G.busy = false;
}

export function setupShot(G, name, seed) {
  G.shotMode = name;
  if (name === 'missions') {
    G.screen = 'menu';
    G.menuMission = 2;
    G.unlockedMission = 5;
    return;
  }
  if (name === 'battle') {
    startBattle('campaign', 5, seed);
    place(G, 'guard', 5, 3, 29);
    place(G, 'lancer', 6, 3, 18);
    place(G, 'bumble', 5, 4, 26);
    place(G, 'medic', 6, 4, 20);
    place(G, 'scout', 4, 2, 15);
    const queen = place(G, 'queen', 7, 3, 54);
    place(G, 'brute', 8, 5, 31);
    place(G, 'venom', 8, 1, 19);
    place(G, 'spitter', 10, 5, 16);
    const raiders = G.units.filter((u) => u.kind === 'raider');
    if (raiders[0]) { raiders[0].col = 8; raiders[0].row = 2; raiders[0].px = tileCenterX(8); raiders[0].py = tileCenterY(2); }
    if (raiders[1]) { raiders[1].col = 9; raiders[1].row = 4; raiders[1].px = tileCenterX(9); raiders[1].py = tileCenterY(4); raiders[1].hp = 11; }
    G.round = 4;
    G.pollen = 8;
    G.score = 620;
    G.hive.hp = 44;
    makeActive(G, queen);
    G.busy = true;
    G.banner = "QUEEN'S RING STING!";
    G.bannerUntil = performance.now() + 60000;
    addFloater(G, 6, 3, '-8', '#fecaca', true);
    addFloater(G, 6, 4, '-6', '#fecaca', true);
    addFloater(G, 5, 2, 'LINK DEF +2', '#fde68a');
    burstParticles(G, 7, 3, '#ef4444', 26);
    G.log = [
      "Queen Hornet ring-stung the linked bees.",
      'Swarm Link defence blunted the sting.',
      'Medic is poisoned for 2 rounds.',
    ];
    const medic = G.units.find((u) => u.kind === 'medic');
    if (medic) medic.statuses.poison = 2;
    return;
  }
  if (name === 'victory') {
    startBattle('campaign', 2, seed);
    place(G, 'guard', 4, 3, 30);
    place(G, 'lancer', 5, 3, 22);
    place(G, 'bumble', 4, 4, 28);
    place(G, 'medic', 5, 4, 23);
    place(G, 'scout', 6, 4, 17);
    for (const wasp of G.units.filter((u) => u.side === 'wasp')) { wasp.alive = false; wasp.hp = 0; }
    G.round = 5;
    G.pollen = 11;
    G.score = 940;
    G.hive.hp = 39;
    G.stats = { kills: 5, beesLost: 0, abilitiesUsed: 4, rounds: 5 };
    G.screen = 'victory';
    G.busy = false;
    addFloater(G, 5, 3, 'SWARM WINS!', '#fde68a', true);
    return;
  }
  // Cover: mid-battle Bloomfield, Lancer active inside a linked formation,
  // move tiles and sting range both lit, damage preview on the Raider.
  startBattle('campaign', 2, seed);
  place(G, 'guard', 3, 3, 31);
  const lancer = place(G, 'lancer', 4, 3, 21);
  place(G, 'bumble', 3, 4, 27);
  place(G, 'medic', 4, 4, 19);
  place(G, 'scout', 4, 2, 21);
  const raiders = G.units.filter((u) => u.kind === 'raider');
  const raider = raiders[0];
  raider.col = 6; raider.row = 3; raider.px = tileCenterX(6); raider.py = tileCenterY(3); raider.hp = 13;
  if (raiders[1]) { raiders[1].col = 9; raiders[1].row = 5; raiders[1].px = tileCenterX(9); raiders[1].py = tileCenterY(5); raiders[1].hp = 18; }
  place(G, 'venom', 6, 4, 16);
  place(G, 'spitter', 8, 2, 16);
  place(G, 'brute', 8, 6, 34);
  const medic = G.units.find((u) => u.kind === 'medic');
  if (medic) medic.statuses.poison = 1;
  G.round = 3;
  G.pollen = 9;
  G.score = 340;
  G.hive.hp = 41;
  makeActive(G, lancer);
  G.previewId = raider.id;
  G.hover = { col: 5, row: 3 };
  G.log = [
    'Lancer is linked to 3 bees: +6 damage.',
    'Raider in sting range. Preview ready.',
    'Blooming flowers heal at activation end.',
  ];
}
