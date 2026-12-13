// Board painter: bright meadow grid, readable terrain, the giant hive,
// blue move tiles, red attack range, gold Swarm Links and the units.
import { BOARD_X, BOARD_Y, CELL_W, CELL_H, COLS, ROWS, COLORS, tileCenterX, tileCenterY, tileKey } from './config.js';
import { flowerBlooms } from './terrain.js';
import { attackTilesFrom } from './pathfinding.js';
import { swarmLinks } from './combat.js';
import { drawUnitSprite, drawHpBar, drawStatusChips } from './render-units.js';

function tileRect(col, row) {
  return { x: BOARD_X + col * CELL_W, y: BOARD_Y + row * CELL_H };
}

function drawTerrainTile(ctx, G, col, row, time) {
  const { x, y } = tileRect(col, row);
  const type = G.terrain[row][col];
  ctx.fillStyle = (col + row) % 2 === 0 ? '#8ed35a' : '#7cc94e';
  ctx.fillRect(x, y, CELL_W, CELL_H);
  // Grass tufts, deterministic per tile.
  ctx.strokeStyle = 'rgba(46,107,30,0.5)';
  ctx.lineWidth = 2;
  const seed = (col * 31 + row * 57) % 40;
  for (let i = 0; i < 3; i++) {
    const gx = x + 12 + ((seed + i * 23) % 54);
    const gy = y + CELL_H - 8 - ((seed + i * 11) % 12);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 3, gy - 9);
    ctx.moveTo(gx + 4, gy);
    ctx.lineTo(gx + 7, gy - 10);
    ctx.stroke();
  }
  const cx = x + CELL_W / 2;
  const cy = y + CELL_H / 2;
  if (type === 'flower') {
    const flower = G.flowers.find((f) => f.col === col && f.row === row);
    const blooming = flower && flowerBlooms(flower.index, G.round);
    if (blooming) {
      const pulse = 1 + Math.sin(time / 300) * 0.06;
      ctx.save();
      ctx.strokeStyle = '#ffb400';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, 31 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const [dx, dy] of [[-18, 8], [16, 12], [0, -14]]) {
      const fx = cx + dx;
      const fy = cy + dy;
      const petal = blooming ? '#ff5da2' : '#fbcfe8';
      ctx.fillStyle = petal;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(a) * 8, fy + Math.sin(a) * 8, 7.5, 5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = blooming ? '#ffd21f' : '#fde68a';
      ctx.beginPath();
      ctx.arc(fx, fy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (blooming) {
      ctx.fillStyle = '#7c2d12';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BLOOM +HP', cx, y + 13);
    }
  } else if (type === 'honey') {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(cx - 6, cy, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(cx - 14, cy - 7, 11, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STICKY x2', cx, y + CELL_H - 6);
  } else if (type === 'leaf') {
    for (const [dx, dy, rot] of [[-16, 6, -0.7], [14, 2, 0.6], [0, -12, 0.05]]) {
      ctx.save();
      ctx.translate(cx + dx, cy + dy);
      ctx.rotate(rot);
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#43a047';
      ctx.beginPath();
      ctx.ellipse(-3, -4, 7, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1b4d1e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(0, 24);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#14532d';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COVER', cx, y + 13);
  } else if (type === 'rock') {
    ctx.fillStyle = '#9ca3af';
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy + 22);
    ctx.lineTo(cx - 20, cy - 16);
    ctx.lineTo(cx + 2, cy - 26);
    ctx.lineTo(cx + 28, cy - 8);
    ctx.lineTo(cx + 32, cy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d1d5db';
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy - 16);
    ctx.lineTo(cx + 2, cy - 26);
    ctx.lineTo(cx + 10, cy - 2);
    ctx.lineTo(cx - 8, cy + 4);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawGiantHive(ctx, G, time) {
  if (!G.hiveTiles.length) return;
  const minCol = Math.min(...G.hiveTiles.map((t) => t.col));
  const minRow = Math.min(...G.hiveTiles.map((t) => t.row));
  const cx = BOARD_X + minCol * CELL_W + CELL_W + 20;
  const baseY = BOARD_Y + minRow * CELL_H + CELL_H * 2 - 6;
  ctx.save();
  // Branch.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 64, baseY - 196);
  ctx.quadraticCurveTo(cx, baseY - 216, cx + 70, baseY - 200);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, baseY - 208);
  ctx.lineTo(cx, baseY - 176);
  ctx.stroke();
  // Stacked amber dome, wider than its 2x2 footprint so it reads giant.
  const tiers = [
    [52, 30, -168], [68, 34, -138], [80, 38, -104], [84, 40, -68], [74, 36, -34], [56, 30, -6],
  ];
  tiers.forEach(([halfW, h, top], i) => {
    ctx.fillStyle = i % 2 === 0 ? '#f5a623' : '#e8930c';
    ctx.strokeStyle = '#9a5b00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + top + h / 2, halfW, h / 2 + 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(cx - halfW * 0.35, baseY + top + h / 2 - 6, halfW * 0.4, 7, -0.25, 0, Math.PI * 2);
    ctx.fill();
  });
  // Entrance with warm light and orbiting guard dots.
  ctx.fillStyle = '#4a2c00';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 52, 19, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 50, 11, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = time / 700 + (i / 5) * Math.PI * 2;
    const ox = cx + Math.cos(a) * 82;
    const oy = baseY - 96 + Math.sin(a) * 52;
    ctx.fillStyle = '#ffd21f';
    ctx.beginPath();
    ctx.arc(ox, oy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#33270a';
    ctx.fillRect(ox - 1.5, oy - 5, 3, 10);
  }
  // Hive HP plaque.
  const ratio = Math.max(0, G.hive.hp / G.hive.maxHp);
  ctx.fillStyle = 'rgba(43,29,5,0.88)';
  ctx.beginPath();
  ctx.roundRect(cx - 62, baseY + 2, 124, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#fff7dd';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HIVE ' + G.hive.hp + '/' + G.hive.maxHp, cx, baseY + 16);
  ctx.fillStyle = '#573d08';
  ctx.fillRect(cx - 52, baseY + 21, 104, 6);
  ctx.fillStyle = ratio > 0.35 ? '#4ade80' : '#ef4444';
  ctx.fillRect(cx - 52, baseY + 21, 104 * ratio, 6);
  ctx.restore();
}

export function drawBoard(ctx, G, time, view) {
  // Meadow backdrop and frame.
  ctx.save();
  ctx.fillStyle = '#5da83c';
  ctx.beginPath();
  ctx.roundRect(BOARD_X - 8, BOARD_Y - 8, COLS * CELL_W + 16, ROWS * CELL_H + 16, 14);
  ctx.fill();
  ctx.restore();
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) drawTerrainTile(ctx, G, col, row, time);
  }
  const active = view.active;
  // Blue move tiles first, then red sting-range borders over them, so
  // both overlays read at the same time.
  if (active && active.side === 'bee' && !G.busy) {
    for (const tile of view.reachable.values()) {
      if (tile.col === active.col && tile.row === active.row) continue;
      const { x, y } = tileRect(tile.col, tile.row);
      ctx.fillStyle = COLORS.moveBlue;
      ctx.beginPath();
      ctx.roundRect(x + 5, y + 5, CELL_W - 10, CELL_H - 10, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(x + CELL_W / 2, y + CELL_H / 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    const range = view.pendingRange || active.range;
    for (const tile of attackTilesFrom(active.col, active.row, range)) {
      const { x, y } = tileRect(tile.col, tile.row);
      ctx.fillStyle = 'rgba(255,59,48,0.16)';
      ctx.fillRect(x + 2, y + 2, CELL_W - 4, CELL_H - 4);
      ctx.strokeStyle = 'rgba(220,38,38,0.95)';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(x + 3, y + 3, CELL_W - 6, CELL_H - 6);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(x + CELL_W - 13, y + 4);
      ctx.lineTo(x + CELL_W - 4, y + 13);
      ctx.lineTo(x + CELL_W - 13, y + 22);
      ctx.lineTo(x + CELL_W - 22, y + 13);
      ctx.closePath();
      ctx.fill();
    }
    if (G.hover) {
      const dest = view.reachable.get(tileKey(G.hover.col, G.hover.row));
      if (dest && dest.path.length) {
        ctx.fillStyle = '#ffffff';
        for (const step of dest.path) {
          ctx.beginPath();
          ctx.arc(tileCenterX(step.col), tileCenterY(step.row), 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#1d4ed8';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }
    }
  }
  // Grid lines.
  ctx.strokeStyle = 'rgba(27,77,30,0.55)';
  ctx.lineWidth = 1.6;
  for (let col = 0; col <= COLS; col++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X + col * CELL_W, BOARD_Y);
    ctx.lineTo(BOARD_X + col * CELL_W, BOARD_Y + ROWS * CELL_H);
    ctx.stroke();
  }
  for (let row = 0; row <= ROWS; row++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X, BOARD_Y + row * CELL_H);
    ctx.lineTo(BOARD_X + COLS * CELL_W, BOARD_Y + row * CELL_H);
    ctx.stroke();
  }
  drawGiantHive(ctx, G, time);
  // Units sorted by row for overlap sanity.
  const units = G.units.filter((u) => u.alive).slice().sort((a, b) => a.py - b.py);
  for (const unit of units) {
    const isActive = active && unit.id === active.id;
    const isPreview = G.previewId === unit.id;
    // Ground shadow and team ring.
    ctx.fillStyle = 'rgba(20,40,10,0.3)';
    ctx.beginPath();
    ctx.ellipse(unit.px, unit.py + 30, 30 * unit.size, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = unit.side === 'bee' ? '#f59e0b' : '#dc2626';
    ctx.lineWidth = isActive ? 5 : 3;
    ctx.beginPath();
    ctx.ellipse(unit.px, unit.py + 29, 32 * unit.size, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (isActive) {
      const pulse = 1 + Math.sin(time / 220) * 0.08;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(unit.px, unit.py, 42 * unit.size * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Bouncing arrow over the active unit.
      const ay = unit.py - 58 * unit.size + Math.sin(time / 200) * 4;
      ctx.fillStyle = unit.side === 'bee' ? '#ffb400' : '#ef4444';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(unit.px - 11, ay);
      ctx.lineTo(unit.px + 11, ay);
      ctx.lineTo(unit.px, ay + 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    if (isPreview) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(unit.px, unit.py, 40 * unit.size, 0, Math.PI * 2);
      ctx.stroke();
    }
    const lungeX = unit.lunge > 0 ? unit.facing * unit.lunge * 12 : 0;
    drawUnitSprite(ctx, unit, unit.px + lungeX, unit.py, 1.02, time);
    drawHpBar(ctx, unit, unit.px, unit.py - 46 * unit.size - 8, unit.kind === 'queen' ? 78 : 58);
    drawStatusChips(ctx, unit, unit.px, unit.py + 34);
    // Name tag.
    ctx.save();
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = unit.name.toUpperCase();
    const w = ctx.measureText(label).width + 12;
    ctx.fillStyle = unit.side === 'bee' ? 'rgba(120,72,0,0.88)' : 'rgba(127,29,29,0.9)';
    ctx.beginPath();
    ctx.roundRect(unit.px - w / 2, unit.py + 40, w, 17, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(label, unit.px, unit.py + 53);
    ctx.restore();
  }
  // Swarm Links: thick gold arcs over the formation with a hex node, so
  // the title mechanic reads even when bees stand shoulder to shoulder.
  for (const [a, b] of swarmLinks(G)) {
    const mx = (a.px + b.px) / 2;
    const my = (a.py + b.py) / 2 - 30;
    ctx.save();
    ctx.lineCap = 'round';
    for (const [color, width] of [['rgba(146,64,14,0.92)', 10], ['#ffb400', 6.5], ['#fff3c4', 2.2]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.px, a.py - 14);
      ctx.quadraticCurveTo(mx, my, b.px, b.py - 14);
      ctx.stroke();
    }
    const hx = mx;
    const hy = (a.py + b.py) / 2 - 22;
    ctx.fillStyle = '#ffb400';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = hx + Math.cos(ang) * 9;
      const py = hy + Math.sin(ang) * 9;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7c2d12';
    ctx.font = '900 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+2', hx, hy + 0.5);
    ctx.restore();
  }
  // Keyboard cursor brackets.
  if (G.screen === 'battle' && !G.busy) {
    const { x, y } = tileRect(G.cursor.col, G.cursor.row);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    const L = 16;
    for (const [cx, cy, dx, dy] of [[x + 3, y + 3, 1, 1], [x + CELL_W - 3, y + 3, -1, 1], [x + 3, y + CELL_H - 3, 1, -1], [x + CELL_W - 3, y + CELL_H - 3, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * L, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * L);
      ctx.stroke();
    }
  }
}
