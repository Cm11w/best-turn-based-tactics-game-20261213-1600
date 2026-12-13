// Twelve abilities: two per bee class plus two shared hive powers paid
// in pollen. Each declares its target kind so input, preview and the AI
// share one honest description of what will happen.
import { BEE_CLASSES } from './units.js';
import { addFloater, burstParticles, healUnit, logLine, resolveAttack } from './combat.js';
import { unitAt } from './pathfinding.js';
import { sfx } from './audio.js';

export const ABILITIES = {
  shieldWall: {
    name: 'Shield Wall', icon: 'SH', cooldown: 3, pollen: 0, target: 'instant',
    desc: 'Guard and adjacent bees gain +3 defence for 2 rounds.',
    execute(G, unit) {
      for (const ally of G.units.filter((u) => u.alive && u.side === 'bee'
        && Math.abs(u.col - unit.col) + Math.abs(u.row - unit.row) <= 1)) {
        ally.statuses.shield = 2;
        addFloater(G, ally.col, ally.row, 'SHIELD +3', '#93c5fd');
      }
      logLine(G, unit.name + ' raised a Shield Wall.');
      sfx.link();
    },
  },
  stingRush: {
    name: 'Sting Rush', icon: 'SR', cooldown: 2, pollen: 0, target: 'enemy', range: 2,
    desc: 'Strike an enemy within 2 tiles for +4 damage.',
    execute(G, unit, target) { resolveAttack(G, unit, target, 4); },
  },
  pierceLine: {
    name: 'Pierce Line', icon: 'PL', cooldown: 3, pollen: 0, target: 'enemy', range: 3,
    desc: 'Sting through a wasp: the wasp behind it takes half damage.',
    execute(G, unit, target) {
      const dc = Math.sign(target.col - unit.col);
      const dr = Math.sign(target.row - unit.row);
      resolveAttack(G, unit, target, 1);
      const behind = unitAt(G, target.col + dc, target.row + dr);
      if (behind && behind.side === 'wasp' && behind.alive) {
        resolveAttack(G, unit, behind, -3);
        logLine(G, 'The lance pierced through to ' + behind.name + '.');
      }
    },
  },
  longSting: {
    name: 'Long Sting', icon: 'LS', cooldown: 2, pollen: 0, target: 'enemy', range: 3,
    desc: 'A range 3 sting at full damage.',
    execute(G, unit, target) { resolveAttack(G, unit, target, 0); },
  },
  dash: {
    name: 'Dash', icon: 'DA', cooldown: 2, pollen: 0, target: 'instant', freeAction: true,
    desc: '+3 move this activation. Does not use your action.',
    execute(G, unit) {
      unit.moveLeft += 3;
      unit.hasMoved = false;
      addFloater(G, unit.col, unit.row, 'DASH +3 MOVE', '#67e8f9');
      burstParticles(G, unit.col, unit.row, '#67e8f9', 10);
      sfx.move();
    },
  },
  markPrey: {
    name: 'Mark Prey', icon: 'MP', cooldown: 3, pollen: 0, target: 'enemy', range: 4,
    desc: 'Mark a wasp within 4: it takes +3 damage from every sting.',
    execute(G, unit, target) {
      target.statuses.marked = 2;
      addFloater(G, target.col, target.row, 'MARKED +3', '#fda4af', true);
      logLine(G, unit.name + ' marked ' + target.name + '. Every sting bites deeper.');
      sfx.select();
    },
  },
  pollenHeal: {
    name: 'Pollen Heal', icon: 'PH', cooldown: 2, pollen: 0, target: 'ally', range: 3,
    desc: 'Heal an ally within 3 tiles for 12 HP.',
    execute(G, unit, target) { healUnit(G, unit, target, 12); },
  },
  cleanseBloom: {
    name: 'Cleanse Bloom', icon: 'CB', cooldown: 2, pollen: 0, target: 'ally', range: 3,
    desc: 'Heal an ally for 6 and wash away poison and sticky honey.',
    execute(G, unit, target) {
      delete target.statuses.poison;
      delete target.statuses.sticky;
      healUnit(G, unit, target, 6);
      addFloater(G, target.col, target.row, 'CLEANSED', '#a7f3d0');
    },
  },
  slam: {
    name: 'Bumble Slam', icon: 'BS', cooldown: 3, pollen: 0, target: 'instant',
    desc: 'Slam every adjacent wasp for 6 damage and stun them.',
    execute(G, unit) {
      const victims = G.units.filter((u) => u.alive && u.side === 'wasp'
        && Math.abs(u.col - unit.col) + Math.abs(u.row - unit.row) === 1);
      addFloater(G, unit.col, unit.row, 'SLAM!', '#fdba74', true);
      burstParticles(G, unit.col, unit.row, '#fb923c', 20);
      sfx.sting();
      for (const victim of victims) {
        victim.hp = Math.max(0, victim.hp - Math.max(1, 6 - victim.def));
        victim.statuses.stun = 1;
        victim.flash = 1;
        addFloater(G, victim.col, victim.row, 'STUNNED', '#fde68a');
        if (victim.hp <= 0) { victim.alive = false; G.stats.kills++; G.pollen += 2; G.score += 60; }
      }
      logLine(G, unit.name + ' slammed ' + victims.length + ' wasp(s) and stunned them.');
    },
  },
  honeyDrop: {
    name: 'Honey Drop', icon: 'HD', cooldown: 3, pollen: 0, target: 'tile', range: 2,
    desc: 'Pour sticky honey on a tile within 2. Wasps crawl through it.',
    execute(G, unit, tile) {
      G.terrain[tile.row][tile.col] = 'honey';
      addFloater(G, tile.col, tile.row, 'STICKY HONEY', '#fbbf24');
      burstParticles(G, tile.col, tile.row, '#f59e0b', 12);
      logLine(G, unit.name + ' poured honey on the trail.');
      sfx.heal();
    },
  },
  honeySurge: {
    name: 'Honey Surge', icon: 'HS', cooldown: 3, pollen: 3, target: 'instant', shared: true,
    desc: 'Shared hive power: heal every adjacent bee for 8. Costs 3 pollen.',
    execute(G, unit) {
      for (const ally of G.units.filter((u) => u.alive && u.side === 'bee'
        && Math.abs(u.col - unit.col) + Math.abs(u.row - unit.row) <= 1)) {
        healUnit(G, unit, ally, 8);
      }
      logLine(G, unit.name + ' called a Honey Surge.');
    },
  },
  pollenBurst: {
    name: 'Pollen Burst', icon: 'PB', cooldown: 3, pollen: 3, target: 'instant', shared: true,
    desc: 'Shared hive power: adjacent wasps take 5 and turn sticky. Costs 3 pollen.',
    execute(G, unit) {
      const victims = G.units.filter((u) => u.alive && u.side === 'wasp'
        && Math.abs(u.col - unit.col) + Math.abs(u.row - unit.row) <= 1);
      addFloater(G, unit.col, unit.row, 'POLLEN BURST!', '#f9a8d4', true);
      burstParticles(G, unit.col, unit.row, '#ec4899', 22);
      sfx.sting();
      for (const victim of victims) {
        victim.hp = Math.max(0, victim.hp - Math.max(1, 5 - victim.def));
        victim.statuses.sticky = 1;
        victim.flash = 1;
        addFloater(G, victim.col, victim.row, 'STICKY', '#fcd34d');
        if (victim.hp <= 0) { victim.alive = false; G.stats.kills++; G.pollen += 2; G.score += 60; }
      }
      logLine(G, unit.name + ' burst pollen over ' + victims.length + ' wasp(s).');
    },
  },
};

export const SHARED_ABILITIES = ['honeySurge', 'pollenBurst'];
export function abilitiesFor(unit) {
  return [...BEE_CLASSES[unit.kind].abilities, ...SHARED_ABILITIES];
}
export function abilityReady(G, unit, abilityId) {
  const spec = ABILITIES[abilityId];
  if ((unit.cooldowns[abilityId] || 0) > 0) return 'cooldown ' + unit.cooldowns[abilityId];
  if (G.pollen < spec.pollen) return 'needs ' + spec.pollen + ' pollen';
  if (unit.hasActed && !spec.freeAction) return 'already acted';
  return null;
}
export function useAbility(G, unit, abilityId, target) {
  const spec = ABILITIES[abilityId];
  if (abilityReady(G, unit, abilityId)) return false;
  G.pollen -= spec.pollen;
  unit.cooldowns[abilityId] = spec.cooldown;
  spec.execute(G, unit, target);
  if (!spec.freeAction) unit.hasActed = true;
  G.stats.abilitiesUsed++;
  return true;
}
