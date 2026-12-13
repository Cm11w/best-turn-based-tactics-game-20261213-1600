// HIVEFRONT layout constants: one 1280x800 design viewport, board left,
// command panel right, initiative bar under the title strip.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const COLS = 11;
export const ROWS = 8;
export const BOARD_X = 24;
export const BOARD_Y = 132;
export const CELL_W = 80;
export const CELL_H = 74;
export const PANEL_X = 920;
export const PANEL_W = 336;

export const COLORS = {
  ink: '#2b1d05',
  cream: '#fff7dd',
  gold: '#ffb400',
  goldDeep: '#e07b00',
  leaf: '#57a639',
  leafDark: '#2e6b1e',
  sky: '#bfe8ff',
  moveBlue: 'rgba(38,132,255,0.42)',
  attackRed: 'rgba(255,59,48,0.34)',
  panel: '#fff3cf',
  panelEdge: '#8a5a12',
};

export function tileCenterX(col) { return BOARD_X + col * CELL_W + CELL_W / 2; }
export function tileCenterY(row) { return BOARD_Y + row * CELL_H + CELL_H / 2; }
export function tileAtPixel(px, py) {
  const col = Math.floor((px - BOARD_X) / CELL_W);
  const row = Math.floor((py - BOARD_Y) / CELL_H);
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  return { col, row };
}
export function manhattan(a, b) { return Math.abs(a.col - b.col) + Math.abs(a.row - b.row); }
export function sameTile(a, b) { return a && b && a.col === b.col && a.row === b.row; }
export function tileKey(col, row) { return col + ',' + row; }
