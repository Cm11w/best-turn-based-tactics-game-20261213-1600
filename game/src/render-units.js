// Procedural unit art: round yellow bees with class silhouettes against
// long red wasps. Guard carries a shield, Lancer a lance, Scout a scarf,
// Medic pink pollen sacs and a cross, Bumble is simply huge; the Queen
// wears a crown and fills her tile.
export function drawBee(ctx, unit, x, y, scale, time, facing = 1) {
  const s = scale * (unit.size || 1);
  const bob = Math.sin(time / 280 + (unit.bobPhase || 0)) * 3 * s;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(facing * s, s);
  // Wings behind the body, flapping.
  const flap = Math.sin(time / 45 + (unit.bobPhase || 0)) * 0.35;
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.strokeStyle = 'rgba(120,160,200,0.7)';
  ctx.lineWidth = 1.6;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.55 + flap));
    ctx.beginPath();
    ctx.ellipse(-4, -20, 17, 8, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Stinger.
  ctx.fillStyle = '#3f2d04';
  ctx.beginPath();
  ctx.moveTo(-24, 2);
  ctx.lineTo(-36, 6);
  ctx.lineTo(-23, 10);
  ctx.closePath();
  ctx.fill();
  // Round striped body.
  ctx.beginPath();
  ctx.ellipse(0, 4, 25, 21, 0, 0, Math.PI * 2);
  ctx.fillStyle = unit.kind === 'bumble' ? '#ffbe0b' : '#ffd21f';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#33270a';
  for (const sx of [-14, -2, 10]) ctx.fillRect(sx, -20, 7, 48);
  ctx.restore();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#7a5200';
  ctx.beginPath();
  ctx.ellipse(0, 4, 25, 21, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Head and eye.
  ctx.beginPath();
  ctx.arc(21, -4, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe45e';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#241a02';
  ctx.beginPath();
  ctx.arc(25, -6, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(26.2, -7.4, 1.3, 0, Math.PI * 2);
  ctx.fill();
  // Antennae with accent tips.
  ctx.strokeStyle = '#3f2d04';
  ctx.lineWidth = 2.2;
  for (const dy of [-4, 3]) {
    ctx.beginPath();
    ctx.moveTo(24, -13);
    ctx.quadraticCurveTo(30, -22 + dy, 36, -20 + dy);
    ctx.stroke();
    ctx.fillStyle = unit.accent;
    ctx.beginPath();
    ctx.arc(36, -20 + dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Class silhouettes.
  if (unit.kind === 'guard') {
    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = '#172554';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(26, -16);
    ctx.lineTo(40, -10);
    ctx.lineTo(40, 12);
    ctx.quadraticCurveTo(40, 24, 26, 28);
    ctx.quadraticCurveTo(18, 12, 20, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(31, 5, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (unit.kind === 'lancer') {
    ctx.strokeStyle = '#5b3a1a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(6, 14);
    ctx.lineTo(52, -14);
    ctx.stroke();
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.moveTo(52, -14);
    ctx.lineTo(66, -20);
    ctx.lineTo(56, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = unit.accent;
    ctx.beginPath();
    ctx.moveTo(38, -6);
    ctx.lineTo(48, -12);
    ctx.lineTo(44, 2);
    ctx.closePath();
    ctx.fill();
  } else if (unit.kind === 'scout') {
    ctx.fillStyle = unit.accent;
    ctx.beginPath();
    ctx.moveTo(10, 8);
    ctx.quadraticCurveTo(-16, 2, -30, 16);
    ctx.quadraticCurveTo(-12, 18, 8, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#164e63';
    ctx.fillRect(12, -16, 18, 6);
  } else if (unit.kind === 'medic') {
    ctx.fillStyle = '#f9a8d4';
    for (const [px, py] of [[-16, 16], [2, 22]]) {
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#be185d';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(31, 14, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(28.6, 8, 4.8, 12);
    ctx.fillRect(25, 11.6, 12, 4.8);
  } else if (unit.kind === 'bumble') {
    ctx.strokeStyle = 'rgba(122,82,0,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 23, 4 + Math.sin(a) * 19);
      ctx.lineTo(Math.cos(a) * 29, 4 + Math.sin(a) * 25);
      ctx.stroke();
    }
    ctx.fillStyle = unit.accent;
    ctx.beginPath();
    ctx.arc(16, -18, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWasp(ctx, unit, x, y, scale, time, facing = -1) {
  const s = scale * (unit.size || 1);
  const bob = Math.sin(time / 230 + (unit.bobPhase || 0)) * 3.4 * s;
  const body = unit.kind === 'queen' ? '#dc2626' : unit.kind === 'brute' ? '#991b1b'
    : unit.kind === 'venom' ? '#7e22ce' : unit.kind === 'spitter' ? '#b45309' : '#ea580c';
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(facing * s, s);
  const flap = Math.sin(time / 38 + (unit.bobPhase || 0)) * 0.4;
  ctx.fillStyle = 'rgba(226,232,240,0.66)';
  ctx.strokeStyle = 'rgba(100,116,139,0.75)';
  ctx.lineWidth = 1.6;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.7 + flap));
    ctx.beginPath();
    ctx.ellipse(-6, -18, 20, 7, -0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Dangling legs.
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 2.4;
  for (const lx of [-8, 2, 12]) {
    ctx.beginPath();
    ctx.moveTo(lx, 12);
    ctx.lineTo(lx - 4, 26);
    ctx.lineTo(lx + 3, 32);
    ctx.stroke();
  }
  // Long pointed abdomen with black bands.
  ctx.beginPath();
  ctx.moveTo(8, -8);
  ctx.quadraticCurveTo(-30, -14, -40, 2);
  ctx.quadraticCurveTo(-28, 16, 6, 12);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#1c0a00';
  for (const sx of [-30, -18, -6]) {
    ctx.save();
    ctx.translate(sx, 0);
    ctx.rotate(0.35);
    ctx.fillRect(-3, -18, 6, 38);
    ctx.restore();
  }
  ctx.restore();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#450a0a';
  ctx.beginPath();
  ctx.moveTo(8, -8);
  ctx.quadraticCurveTo(-30, -14, -40, 2);
  ctx.quadraticCurveTo(-28, 16, 6, 12);
  ctx.closePath();
  ctx.stroke();
  // Huge stinger.
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.moveTo(-38, -1);
  ctx.lineTo(-56, 4);
  ctx.lineTo(-37, 8);
  ctx.closePath();
  ctx.fill();
  // Thorax and angry head.
  ctx.beginPath();
  ctx.ellipse(12, 0, 13, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(27, -5, 10.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.ellipse(30, -6, 4.6, 3.4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c0a00';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, -14);
  ctx.lineTo(35, -9);
  ctx.stroke();
  // Mandibles.
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(35, 2);
  ctx.lineTo(43, 6);
  ctx.moveTo(35, 5);
  ctx.lineTo(42, 12);
  ctx.stroke();
  if (unit.kind === 'spitter') {
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.arc(2, 18, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#365314';
    ctx.stroke();
    ctx.fillStyle = '#d9f99d';
    ctx.beginPath();
    ctx.arc(-1, 15, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (unit.kind === 'venom') {
    ctx.fillStyle = '#d8b4fe';
    ctx.beginPath();
    ctx.arc(-44, 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (unit.kind === 'queen') {
    // Crown and royal cape-wing.
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, -16);
    ctx.lineTo(18, -30);
    ctx.lineTo(25, -20);
    ctx.lineTo(30, -33);
    ctx.lineTo(35, -20);
    ctx.lineTo(41, -29);
    ctx.lineTo(41, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(29, -19, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawUnitSprite(ctx, unit, x, y, scale, time) {
  if (unit.side === 'bee') drawBee(ctx, unit, x, y, scale, time, unit.facing || 1);
  else drawWasp(ctx, unit, x, y, scale, time, unit.facing || -1);
  if (unit.flash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.65, unit.flash);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 30 * scale * (unit.size || 1), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawHpBar(ctx, unit, x, y, width = 58) {
  const ratio = Math.max(0, unit.hp / unit.maxHp);
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,0,0.78)';
  ctx.beginPath();
  ctx.roundRect(x - width / 2 - 2, y - 2, width + 4, 13, 5);
  ctx.fill();
  ctx.fillStyle = ratio > 0.5 ? '#4ade80' : ratio > 0.25 ? '#facc15' : '#ef4444';
  if (ratio > 0) {
    ctx.beginPath();
    ctx.roundRect(x - width / 2, y, width * ratio, 9, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(unit.hp + '/' + unit.maxHp, x, y + 5);
  ctx.restore();
}

const STATUS_ICONS = { poison: ['PSN', '#a855f7'], sticky: ['STK', '#d97706'], stun: ['STUN', '#eab308'], shield: ['SHD', '#2563eb'], marked: ['MRK', '#e11d48'] };
export function drawStatusChips(ctx, unit, x, y) {
  const keys = Object.keys(unit.statuses || {}).filter((k) => unit.statuses[k] > 0);
  keys.forEach((key, i) => {
    const [label, color] = STATUS_ICONS[key] || [key.toUpperCase(), '#666'];
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - 34 + i * 36, y, 34, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x - 17 + i * 36, y + 8);
    ctx.restore();
  });
}
