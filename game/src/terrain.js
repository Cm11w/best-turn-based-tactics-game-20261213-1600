// Terrain that changes the plan: blooming flowers heal and pay pollen,
// sticky honey costs double movement, tall leaves give cover, rocks block.
export const TERRAIN = {
  grass: { name: 'Meadow', moveCost: 1, cover: 0, blocked: false, blurb: 'Open ground.' },
  flower: { name: 'Flower', moveCost: 1, cover: 0, blocked: false, blurb: 'Blooming flowers heal +4 and pay 1 pollen at activation end.' },
  honey: { name: 'Sticky honey', moveCost: 2, cover: 0, blocked: false, blurb: 'Costs 2 move and leaves you sticky (-2 move next activation).' },
  leaf: { name: 'Tall leaves', moveCost: 1, cover: 25, blocked: false, blurb: 'Cover: attackers lose 25% hit chance.' },
  rock: { name: 'Rock', moveCost: 99, cover: 0, blocked: true, blurb: 'Blocks movement.' },
  hive: { name: 'The Hive', moveCost: 99, cover: 0, blocked: true, blurb: 'Protect it. If the hive falls, the mission is lost.' },
};

const CHAR_TO_TERRAIN = { '.': 'grass', f: 'flower', h: 'honey', l: 'leaf', r: 'rock', H: 'hive' };

// A flower blooms on alternating rounds; the blooming set is drawn with a
// bright ring so the rotation is readable before you plan around it.
export function flowerBlooms(flowerIndex, round) {
  return (flowerIndex + round) % 2 === 0;
}

export function parseTerrainRows(rows) {
  const terrain = [];
  const flowers = [];
  let hiveTiles = [];
  rows.forEach((line, row) => {
    const cells = [];
    [...line].forEach((ch, col) => {
      const type = CHAR_TO_TERRAIN[ch] || 'grass';
      cells.push(type);
      if (type === 'flower') flowers.push({ col, row, index: flowers.length });
      if (type === 'hive') hiveTiles.push({ col, row });
    });
    terrain.push(cells);
  });
  return { terrain, flowers, hiveTiles };
}

export function terrainAt(G, col, row) {
  if (row < 0 || col < 0 || row >= G.terrain.length || col >= G.terrain[0].length) return 'rock';
  return G.terrain[row][col];
}
export function isBloomingFlower(G, col, row) {
  if (terrainAt(G, col, row) !== 'flower') return false;
  const flower = G.flowers.find((f) => f.col === col && f.row === row);
  return flower ? flowerBlooms(flower.index, G.round) : false;
}
export function coverAt(G, col, row) {
  return TERRAIN[terrainAt(G, col, row)].cover;
}
