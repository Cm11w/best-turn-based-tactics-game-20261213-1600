// The five bee classes and five wasp kinds. Every class differs in
// silhouette, size, accent colour, move, range, damage and speed, so the
// initiative bar and the board read at a glance.
export const BEE_CLASSES = {
  guard: {
    kind: 'guard', name: 'Guard', role: 'Melee tank', hp: 36, move: 3, range: 1,
    dmg: 9, def: 3, speed: 5, size: 1.12, accent: '#2563eb',
    blurb: 'Shield wall for the swarm. Slow, nearly unkillable.',
    abilities: ['shieldWall', 'stingRush'],
  },
  lancer: {
    kind: 'lancer', name: 'Lancer', role: 'Range 2 pierce', hp: 25, move: 4, range: 2,
    dmg: 8, def: 1, speed: 7, size: 1.0, accent: '#7c3aed',
    blurb: 'Stings over the front line. Pierces in a straight line.',
    abilities: ['pierceLine', 'longSting'],
  },
  scout: {
    kind: 'scout', name: 'Scout', role: 'Fast flanker', hp: 21, move: 6, range: 1,
    dmg: 6, def: 0, speed: 10, size: 0.82, accent: '#0891b2',
    blurb: 'First to act, farthest to fly. Marks prey for the swarm.',
    abilities: ['dash', 'markPrey'],
  },
  medic: {
    kind: 'medic', name: 'Pollen Medic', role: 'Healer', hp: 23, move: 4, range: 2,
    dmg: 3, def: 1, speed: 8, size: 0.95, accent: '#db2777',
    blurb: 'Carries pollen sacs. Heals and cleanses venom.',
    abilities: ['pollenHeal', 'cleanseBloom'],
  },
  bumble: {
    kind: 'bumble', name: 'Bumble', role: 'AoE slam', hp: 32, move: 3, range: 1,
    dmg: 7, def: 2, speed: 4, size: 1.3, accent: '#ea580c',
    blurb: 'A round flying drum. Slams every wasp beside her.',
    abilities: ['slam', 'honeyDrop'],
  },
};

export const WASP_KINDS = {
  raider: {
    kind: 'raider', name: 'Raider', role: 'Fast striker', hp: 18, move: 4, range: 1,
    dmg: 7, def: 0, speed: 8, size: 0.95, accent: '#dc2626',
    blurb: 'Darts in, stings, darts out.',
  },
  spitter: {
    kind: 'spitter', name: 'Spitter', role: 'Range 3', hp: 16, move: 3, range: 3,
    dmg: 6, def: 0, speed: 6, size: 0.95, accent: '#65a30d',
    blurb: 'Lobs venom from three tiles away.',
  },
  brute: {
    kind: 'brute', name: 'Brute', role: 'Heavy bruiser', hp: 38, move: 3, range: 1,
    dmg: 11, def: 2, speed: 3, size: 1.3, accent: '#991b1b',
    blurb: 'Slow armour with a wrecking sting.',
  },
  venom: {
    kind: 'venom', name: 'Venom', role: 'Poisoner', hp: 19, move: 5, range: 1,
    dmg: 5, def: 0, speed: 9, size: 0.9, accent: '#9333ea',
    blurb: 'Its sting keeps hurting for two rounds.',
  },
  queen: {
    kind: 'queen', name: 'Queen Hornet', role: 'Boss', hp: 78, move: 3, range: 2,
    dmg: 12, def: 2, speed: 6, size: 1.55, accent: '#b91c1c',
    blurb: 'Crowned terror. Stings in a ring and calls raiders.',
  },
};

let nextUnitId = 1;
export function makeUnit(side, kind, col, row) {
  const spec = side === 'bee' ? BEE_CLASSES[kind] : WASP_KINDS[kind];
  return {
    id: nextUnitId++, side, kind, name: spec.name, role: spec.role,
    col, row, px: 0, py: 0,
    hp: spec.hp, maxHp: spec.hp, move: spec.move, range: spec.range,
    dmg: spec.dmg, def: spec.def, speed: spec.speed, size: spec.size,
    accent: spec.accent, alive: true,
    hasMoved: false, hasActed: false, moveLeft: spec.move,
    cooldowns: {}, statuses: {}, facing: side === 'bee' ? 1 : -1,
    bobPhase: (nextUnitId * 1.37) % 6.28, flash: 0, lunge: 0,
  };
}
export function resetUnitIds() { nextUnitId = 1; }
