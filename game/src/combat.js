// Combat maths and the Swarm Link, the heart of HIVEFRONT: bees standing
// orthogonally adjacent link with a gold line, each link adds +2 damage
// dealt and +1 defence. Wasps never link. Every number here is shown in
// the damage preview before the player commits.
import { tileCenterX, tileCenterY } from './config.js';
import { coverAt } from './terrain.js';
import { sfx } from './audio.js';

export function swarmLinks(G) {
  const bees = G.units.filter((u) => u.alive && u.side === 'bee');
  const links = [];
  for (const a of bees) {
    for (const b of bees) {
      if (b.id <= a.id) continue;
      if (Math.abs(a.col - b.col) + Math.abs(a.row - b.row) === 1) links.push([a, b]);
    }
  }
  return links;
}
export function linkCountFor(G, unit) {
  if (unit.side !== 'bee') return 0;
  return G.units.filter((u) => u.alive && u.side === 'bee' && u.id !== unit.id
    && Math.abs(u.col - unit.col) + Math.abs(u.row - unit.row) === 1).length;
}

// Full preview for one attacker striking one target (unit or the hive).
export function previewAttack(G, attacker, target, bonusDmg = 0) {
  const links = linkCountFor(G, attacker);
  const linkBonus = links * 2;
  const marked = target.statuses && target.statuses.marked > 0 ? 3 : 0;
  const targetLinks = target.side === 'bee' ? linkCountFor(G, target) : 0;
  const shield = target.statuses && target.statuses.shield > 0 ? 3 : 0;
  const defence = (target.def || 0) + targetLinks + shield;
  const cover = target.isHive ? 0 : coverAt(G, target.col, target.row);
  const hitChance = Math.max(35, Math.min(100, 92 - cover));
  const raw = attacker.dmg + bonusDmg + linkBonus + marked;
  const damage = Math.max(1, raw - defence);
  return {
    attacker, target, links, linkBonus, marked, targetLinks, shield,
    defence, cover, hitChance, raw, damage,
    targetHpAfter: Math.max(0, target.hp - damage),
    lethal: damage >= target.hp,
  };
}

export function addFloater(G, col, row, text, color = '#fff', big = false) {
  G.floaters.push({
    x: tileCenterX(col), y: tileCenterY(row) - 34, text, color, big,
    born: performance.now(), life: big ? 1900 : 1400,
  });
}
export function burstParticles(G, col, row, color, count = 14) {
  const cx = tileCenterX(col);
  const cy = tileCenterY(row);
  for (let i = 0; i < count; i++) {
    const angle = G.rng.next() * Math.PI * 2;
    const speed = 40 + G.rng.next() * 130;
    G.particles.push({
      x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      born: performance.now(), life: 550 + G.rng.next() * 400, color,
      size: 2.5 + G.rng.next() * 3.5,
    });
  }
}
export function logLine(G, text) {
  G.log.unshift(text);
  G.log = G.log.slice(0, 6);
}

// Resolve one strike. Returns the preview so callers can narrate the miss
// reason: cover, or a plain dodge. Poison rides on venom wasp stings.
export function resolveAttack(G, attacker, target, bonusDmg = 0, opts = {}) {
  const preview = previewAttack(G, attacker, target, bonusDmg);
  attacker.lunge = 1;
  attacker.facing = target.col >= attacker.col ? 1 : -1;
  const roll = G.rng.next() * 100;
  if (roll >= preview.hitChance) {
    const reason = preview.cover > 0 ? 'leaf cover' : 'dodged';
    addFloater(G, target.col, target.row, 'MISS · ' + reason, '#e0f2fe', true);
    logLine(G, attacker.name + ' missed ' + target.name + ' (' + reason + ', ' + preview.hitChance + '% to hit).');
    sfx.miss();
    return { ...preview, hit: false, reason };
  }
  target.hp = Math.max(0, target.hp - preview.damage);
  target.flash = 1;
  addFloater(G, target.col, target.row, '-' + preview.damage, target.side === 'bee' ? '#fecaca' : '#fef08a', true);
  burstParticles(G, target.col, target.row, target.side === 'bee' ? '#fbbf24' : '#ef4444');
  sfx.sting();
  if (attacker.side === 'bee') { G.score += preview.damage * 2; }
  logLine(G, attacker.name + ' stung ' + target.name + ' for ' + preview.damage
    + (preview.linkBonus ? ' (Swarm Link +' + preview.linkBonus + ')' : '') + '.');
  if (attacker.kind === 'venom' && target.alive && !target.isHive && target.hp > 0) {
    target.statuses.poison = 2;
    addFloater(G, target.col, target.row, 'POISONED', '#d8b4fe');
    logLine(G, target.name + ' is poisoned for 2 rounds.');
  }
  if (opts.poison && target.hp > 0 && !target.isHive) target.statuses.poison = 2;
  if (target.hp <= 0 && !target.isHive) killUnit(G, attacker, target);
  if (target.isHive && target.hp <= 0) logLine(G, 'The hive is shattered!');
  return { ...preview, hit: true };
}

export function healUnit(G, healer, target, amount) {
  const healed = Math.min(amount, target.maxHp - target.hp);
  target.hp += healed;
  addFloater(G, target.col, target.row, '+' + healed + ' HP', '#86efac', true);
  burstParticles(G, target.col, target.row, '#f9a8d4', 10);
  sfx.heal();
  logLine(G, healer.name + ' healed ' + target.name + ' for ' + healed + '.');
  return healed;
}

export function killUnit(G, killer, target) {
  target.alive = false;
  target.hp = 0;
  burstParticles(G, target.col, target.row, target.side === 'bee' ? '#fde68a' : '#f87171', 22);
  addFloater(G, target.col, target.row, target.side === 'bee' ? 'DOWN!' : 'DEFEATED!', '#ffffff', true);
  if (target.side === 'wasp') {
    G.stats.kills++;
    G.pollen += 2;
    G.score += 60;
    logLine(G, target.name + ' defeated. +2 pollen.');
  } else {
    G.stats.beesLost++;
    logLine(G, target.name + ' is down!');
    sfx.hurt();
  }
  if (killer && killer.side === 'bee') G.score += 10;
}
