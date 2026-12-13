// Six campaign missions, each a hand-laid 11x8 meadow: '.' grass, 'f'
// flower, 'h' sticky honey, 'l' tall leaves (cover), 'r' rock, 'H' hive.
// Objectives rotate rout / defend the hive / kill the boss so no two
// missions ask for the same plan.
export const MISSIONS = [
  {
    name: 'First Sting', objective: 'rout', objectiveText: 'Defeat every wasp',
    briefing: 'Raiders found the meadow. Form a Swarm Link and sting back.',
    hiveHp: 40,
    rows: [
      '..f....l...',
      '....r....f.',
      '.l....f....',
      'HH..f...r..',
      'HH....l....',
      '..f....h...',
      '....l....f.',
      '.f....r....',
    ],
    bees: [['guard', 3, 3], ['lancer', 3, 4], ['scout', 2, 2], ['medic', 2, 5]],
    wasps: [['raider', 9, 2], ['raider', 10, 4], ['raider', 9, 6], ['spitter', 10, 1]],
  },
  {
    name: 'Honey Trail', objective: 'defend', rounds: 5, objectiveText: 'Protect the hive for 5 rounds',
    briefing: 'A honey spill slows the trail. Hold the hive until round 5 ends.',
    hiveHp: 46,
    rows: [
      '..f..h..l..',
      '....hh...f.',
      '.l..hh..r..',
      'HH..hh.....',
      'HH..hh..l..',
      '..f.hh.....',
      '....hh..f..',
      '.f..h...r..',
    ],
    bees: [['guard', 3, 3], ['bumble', 3, 4], ['lancer', 2, 2], ['medic', 2, 5], ['scout', 3, 6]],
    wasps: [['raider', 9, 1], ['raider', 10, 3], ['venom', 9, 5], ['spitter', 10, 6], ['raider', 8, 7]],
  },
  {
    name: 'Bloomfield', objective: 'rout', objectiveText: 'Defeat every wasp',
    briefing: 'Flowers bloom in turns. Fight from the blooms, link up, heal free.',
    hiveHp: 46,
    rows: [
      '.f..l..f...',
      '..f...r..l.',
      '.l..f....f.',
      'HH..f..l...',
      'HH...f.....',
      '..l..f..r..',
      '.f....l..f.',
      '...f....l..',
    ],
    bees: [['guard', 3, 3], ['lancer', 4, 3], ['bumble', 3, 4], ['medic', 4, 4], ['scout', 2, 6]],
    wasps: [['raider', 8, 2], ['venom', 9, 4], ['spitter', 10, 2], ['brute', 9, 6], ['raider', 10, 5]],
  },
  {
    name: 'Sticky Hollow', objective: 'defend', rounds: 6, objectiveText: 'Protect the hive for 6 rounds',
    briefing: 'Rocks funnel the swarm through honey. Drop more honey, hold the choke.',
    hiveHp: 52,
    rows: [
      '..f.r...l..',
      '....r.h..f.',
      '.l..r.hh...',
      'HH....hh.r.',
      'HH....hh...',
      '..f.r.hh.l.',
      '....r.h....',
      '.f..r...f..',
    ],
    bees: [['guard', 3, 3], ['bumble', 3, 4], ['lancer', 4, 4], ['medic', 2, 2], ['scout', 2, 6]],
    wasps: [['brute', 9, 3], ['raider', 10, 2], ['venom', 9, 5], ['spitter', 10, 6], ['raider', 8, 1], ['raider', 10, 7]],
  },
  {
    name: 'Venom Dusk', objective: 'rout', objectiveText: 'Defeat every wasp',
    briefing: 'Venom wasps poison on every sting. Cleanse fast, kill the spitters first.',
    hiveHp: 52,
    rows: [
      '.l..f...r..',
      '..r...l..f.',
      '.f..h....l.',
      'HH...l..f..',
      'HH..f....r.',
      '..l...h....',
      '.f..r...l..',
      '...l..f....',
    ],
    bees: [['guard', 3, 3], ['lancer', 3, 4], ['scout', 4, 2], ['medic', 2, 5], ['bumble', 4, 5]],
    wasps: [['venom', 8, 1], ['venom', 9, 6], ['spitter', 10, 3], ['spitter', 10, 5], ['brute', 9, 4], ['raider', 8, 7]],
  },
  {
    name: "Queen's Shadow", objective: 'boss', objectiveText: 'Defeat the Queen Hornet',
    briefing: 'The Queen herself comes for the hive. Break her ring sting, end the war.',
    hiveHp: 60,
    rows: [
      '..f..l..f..',
      '.l...r.....',
      '..f....l.r.',
      'HH..f......',
      'HH....h..l.',
      '..l..f.....',
      '.f...r..f..',
      '....l......',
    ],
    bees: [['guard', 3, 3], ['lancer', 4, 3], ['bumble', 3, 4], ['medic', 4, 4], ['scout', 2, 2]],
    wasps: [['queen', 9, 3], ['brute', 8, 5], ['venom', 9, 1], ['spitter', 10, 6], ['raider', 8, 2], ['raider', 10, 4]],
  },
];

// Skirmish and Daily Seed share this seeded meadow generator: scatter
// terrain, keep the hive corner clear, mirror wasp pressure to the east.
export function generateSkirmishMap(rng, difficulty = 1) {
  const rows = [];
  for (let r = 0; r < 8; r++) {
    let line = '';
    for (let c = 0; c < 11; c++) {
      if (c < 2 && (r === 3 || r === 4)) { line += 'H'; continue; }
      if (c <= 3) { line += rng.chance(0.14) ? 'f' : '.'; continue; }
      const roll = rng.next();
      if (roll < 0.12) line += 'f';
      else if (roll < 0.2) line += 'l';
      else if (roll < 0.26) line += 'h';
      else if (roll < 0.31) line += 'r';
      else line += '.';
    }
    rows.push(line);
  }
  const kinds = ['raider', 'raider', 'spitter', 'venom', 'brute', 'raider', 'spitter'];
  const count = 4 + difficulty;
  const used = new Set();
  const wasps = [];
  for (let i = 0; i < count; i++) {
    let col = 8, row = 0, guard = 0;
    do {
      col = rng.range(7, 10);
      row = rng.range(0, 7);
      guard++;
    } while ((used.has(col + ',' + row) || rows[row][col] === 'r') && guard < 40);
    used.add(col + ',' + row);
    wasps.push([kinds[i % kinds.length], col, row]);
  }
  return {
    name: 'Skirmish Meadow', objective: 'rout', objectiveText: 'Defeat every wasp',
    briefing: 'A seeded meadow. Same seed, same battle.',
    hiveHp: 50, rows,
    bees: [['guard', 3, 3], ['lancer', 4, 3], ['bumble', 3, 4], ['medic', 4, 4], ['scout', 2, 2]],
    wasps,
  };
}
