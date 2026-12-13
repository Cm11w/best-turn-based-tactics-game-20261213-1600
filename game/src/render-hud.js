// HUD painter: title strip with the objective, the initiative bar in true
// acting order, the command panel with damage preview and ability buttons,
// plus floaters, banner and the bottom control strip.
import { VIEW_W, PANEL_X, PANEL_W, COLORS } from './config.js';
import { ABILITIES, abilitiesFor, abilityReady } from './abilities.js';
import { linkCountFor, previewAttack, swarmLinks } from './combat.js';
import { drawUnitSprite } from './render-units.js';
import { sfx } from './audio.js';

export function drawButton(ctx, G, btn) {
  G.buttons.push(btn);
  const { x, y, w, h } = btn;
  ctx.save();
  ctx.fillStyle = btn.disabled ? '#d6c9a3' : btn.color || '#ffb400';
  ctx.strokeStyle = btn.active ? '#ffffff' : '#7a4a00';
  ctx.lineWidth = btn.active ? 4 : 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = btn.disabled ? '#7a6a45' : btn.textColor || '#2b1d05';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold ' + (btn.fontSize || 17) + 'px system-ui, sans-serif';
  const lines = String(btn.label).split('\n');
  lines.forEach((line, i) => {
    ctx.fillText(line, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * ((btn.fontSize || 17) + 3));
  });
  if (btn.sub) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(btn.sub, x + w / 2, y + h - 11);
  }
  ctx.restore();
}

function panelBox(ctx, x, y, w, h, fill = COLORS.panel) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawTopBar(ctx, G) {
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, '#7c4a03');
  grad.addColorStop(1, '#5c3702');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#ffd21f';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('HIVEFRONT', 22, 34);
  ctx.fillStyle = '#fff7dd';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(G.missionName + '  ·  ' + G.objectiveText, 268, 34);
  ctx.textAlign = 'right';
  ctx.font = 'bold 19px system-ui, sans-serif';
  const defend = G.objective === 'defend' ? ' / ' + G.defendRounds : '';
  ctx.fillText('ROUND ' + G.round + defend + '   POLLEN ' + G.pollen + '   SCORE ' + G.score, VIEW_W - 22, 34);
}

export function drawInitiativeBar(ctx, G, active) {
  ctx.fillStyle = '#3d2c07';
  ctx.fillRect(0, 64, VIEW_W, 60);
  ctx.fillStyle = '#fde68a';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('TURN', 14, 84);
  ctx.fillText('ORDER', 14, 104);
  const order = G.order.map((id) => G.units.find((u) => u.id === id)).filter(Boolean);
  const areaX = 78;
  const chipW = Math.min(96, (VIEW_W - areaX - 14) / Math.max(1, order.length));
  order.forEach((unit, i) => {
    const x = areaX + i * chipW;
    const isActive = G.screen === 'battle' && active && unit.id === active.id;
    const done = i < G.turnIdx;
    ctx.save();
    ctx.globalAlpha = !unit.alive ? 0.3 : done ? 0.55 : 1;
    ctx.fillStyle = isActive ? '#ffb400' : unit.side === 'bee' ? '#fef3c7' : '#fee2e2';
    ctx.strokeStyle = isActive ? '#ffffff' : unit.side === 'bee' ? '#d97706' : '#dc2626';
    ctx.lineWidth = isActive ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(x + 2, 70, chipW - 4, 48, 9);
    ctx.fill();
    ctx.stroke();
    const iconUnit = { ...unit, size: 0.62, flash: 0, bobPhase: i };
    drawUnitSprite(ctx, iconUnit, x + chipW / 2, 92, 0.62, performance.now());
    ctx.fillStyle = '#2b1d05';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const short = unit.name.replace('Pollen ', '').replace(' Hornet', '').toUpperCase();
    ctx.fillText(short, x + chipW / 2, 112);
    ctx.fillStyle = unit.side === 'bee' ? '#92400e' : '#991b1b';
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(unit.speed), x + chipW - 6, 80);
    ctx.restore();
  });
}

export function drawCommandPanel(ctx, G, active, time) {
  const x = PANEL_X;
  const y = 132;
  panelBox(ctx, x, y, PANEL_W, 592);
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  if (!active) { ctx.restore(); return; }
  const isBee = active.side === 'bee';
  // Active unit card.
  ctx.fillStyle = isBee ? '#fef3c7' : '#fee2e2';
  ctx.strokeStyle = isBee ? '#d97706' : '#dc2626';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 10, PANEL_W - 24, 92, 10);
  ctx.fill();
  ctx.stroke();
  drawUnitSprite(ctx, { ...active, flash: 0 }, x + 50, y + 58, 0.82 / (active.size || 1), time);
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText(active.name.toUpperCase(), x + 98, y + 40);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#6b4e12';
  const phaseLabel = G.screen === 'victory' ? 'MISSION COMPLETE'
    : G.screen === 'defeat' ? 'MISSION LOST'
    : isBee ? 'YOUR MOVE' : 'WASP ACTS';
  ctx.fillText(active.role + '  ·  ' + phaseLabel, x + 98, y + 63);
  const ratio = Math.max(0, active.hp / active.maxHp);
  ctx.fillStyle = '#e7dcc0';
  ctx.beginPath();
  ctx.roundRect(x + 98, y + 72, 198, 15, 6);
  ctx.fill();
  ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#eab308' : '#ef4444';
  ctx.beginPath();
  ctx.roundRect(x + 98, y + 72, 198 * ratio, 15, 6);
  ctx.fill();
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('HP ' + active.hp + '/' + active.maxHp, x + 98, y + 84);
  // Stat line and Swarm Link state.
  const links = linkCountFor(G, active);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('MOV ' + active.moveLeft + '/' + active.move + '   RNG ' + active.range
    + '   DMG ' + active.dmg + '   DEF ' + active.def + '   SPD ' + active.speed, x + 16, y + 126);
  if (isBee) {
    ctx.fillStyle = links > 0 ? '#b45309' : '#8a7a55';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillText(links > 0
      ? 'SWARM LINK x' + links + '  (+' + links * 2 + ' DMG, +' + links + ' DEF)'
      : 'NO SWARM LINK - stand beside a bee!', x + 16, y + 150);
  } else {
    ctx.fillStyle = '#991b1b';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillText('Wasps never link. Break their line!', x + 16, y + 150);
  }
  const statuses = Object.entries(active.statuses).filter(([, v]) => v > 0)
    .map(([k, v]) => k.toUpperCase() + ' ' + v).join('   ');
  if (statuses) {
    ctx.fillStyle = '#7e22ce';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(statuses, x + 170, y + 126);
  }
  // Damage preview: the decision box.
  const previewTarget = G.previewId ? G.units.find((u) => u.id === G.previewId && u.alive) : null;
  let cursorY = y + 162;
  if (isBee && previewTarget && previewTarget.side === 'wasp') {
    const p = previewAttack(G, active, previewTarget);
    ctx.fillStyle = '#fff1f2';
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x + 12, cursorY, PANEL_W - 24, 104, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#881337';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(active.name.toUpperCase() + ' → ' + previewTarget.name.toUpperCase(), x + 24, cursorY + 28);
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText('DMG ' + p.damage + '   HIT ' + p.hitChance + '%', x + 24, cursorY + 62);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#6b4e12';
    const parts = ['base ' + active.dmg];
    if (p.linkBonus) parts.push('link +' + p.linkBonus);
    if (p.marked) parts.push('marked +3');
    parts.push('def -' + p.defence);
    if (p.cover) parts.push('cover -' + p.cover + '%');
    ctx.fillText(parts.join('  ·  '), x + 24, cursorY + 84);
    ctx.fillText('Target HP ' + previewTarget.hp + ' → ' + p.targetHpAfter + (p.lethal ? '   LETHAL!' : ''), x + 24, cursorY + 100);
    cursorY += 114;
  } else if (isBee) {
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x + 12, cursorY, PANEL_W - 24, 62, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6b4e12';
    ctx.font = 'bold 16px system-ui, sans-serif';
    const hint = G.pendingAbility
      ? 'Choose a target for ' + ABILITIES[G.pendingAbility].name + ' (Esc cancels)'
      : active.hasActed
        ? 'Action used. Move, then WAIT to end.'
        : 'Blue tiles: move. Red tiles: sting range.\nHover a wasp for damage preview.';
    hint.split('\n').forEach((line, i) => ctx.fillText(line, x + 24, cursorY + 26 + i * 21));
    cursorY += 72;
  }
  // Ability buttons for bees.
  if (isBee) {
    const ids = abilitiesFor(active);
    ids.forEach((id, i) => {
      const spec = ABILITIES[id];
      const blocked = abilityReady(G, active, id);
      const bx = x + 12 + (i % 2) * ((PANEL_W - 24) / 2 + 4);
      const by = cursorY + Math.floor(i / 2) * 62;
      const bw = (PANEL_W - 24) / 2 - 4;
      drawButton(ctx, G, {
        x: bx, y: by, w: bw, h: 54,
        label: (i + 1) + ' ' + spec.name,
        sub: blocked ? blocked : spec.pollen ? spec.pollen + ' pollen' : 'ready',
        fontSize: 16,
        color: G.pendingAbility === id ? '#f472b6' : spec.shared ? '#fde68a' : '#ffd21f',
        active: G.pendingAbility === id,
        disabled: !!blocked || G.busy,
        action: 'ability', abilityId: id,
      });
    });
    cursorY += 130;
    const descId = G.pendingAbility || G.hoverAbility || ids[0];
    if (descId && ABILITIES[descId]) {
      ctx.fillStyle = '#6b4e12';
      ctx.font = 'bold 14px system-ui, sans-serif';
      wrapText(ctx, ABILITIES[descId].name + ': ' + ABILITIES[descId].desc, x + 16, cursorY + 4, PANEL_W - 32, 18, 2);
    }
    cursorY += 36;
    drawButton(ctx, G, {
      x: x + 12, y: cursorY, w: PANEL_W - 24, h: 48,
      label: 'WAIT / END TURN  (E)', fontSize: 20, color: '#86efac',
      disabled: G.busy, action: 'wait',
    });
    cursorY += 62;
  }
  if (!isBee) {
    ctx.fillStyle = '#fff1f2';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x + 12, cursorY, PANEL_W - 24, 318, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#881337';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText('ENEMY PHASE', x + 24, cursorY + 34);
    ctx.fillStyle = '#6b4e12';
    ctx.font = 'bold 16px system-ui, sans-serif';
    wrapText(ctx, 'The wasp AI scores every tile it can reach and every bee it can sting, then takes the best trade.', x + 24, cursorY + 64, PANEL_W - 48, 22, 4);
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillStyle = COLORS.ink;
    ctx.fillText('HIVE HP ' + G.hive.hp + '/' + G.hive.maxHp, x + 24, cursorY + 140);
    ctx.fillText('SWARM LINKS NOW: ' + swarmLinks(G).length, x + 24, cursorY + 168);
    ctx.fillText('WASPS LEFT: ' + G.units.filter((u) => u.alive && u.side === 'wasp').length, x + 24, cursorY + 204);
    ctx.fillText('BEES STANDING: ' + G.units.filter((u) => u.alive && u.side === 'bee').length, x + 24, cursorY + 240);
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#6b4e12';
    wrapText(ctx, 'Objective: ' + G.objectiveText + '.', x + 24, cursorY + 276, PANEL_W - 48, 22, 2);
  }
  // Battle log.
  ctx.fillStyle = '#6b4e12';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.fillText('BATTLE LOG', x + 16, y + 592 - 78);
  ctx.font = '14px system-ui, sans-serif';
  G.log.slice(0, 4).forEach((line, i) => {
    ctx.fillStyle = i === 0 ? COLORS.ink : '#8a7a55';
    ctx.fillText(truncate(ctx, line, PANEL_W - 32), x + 16, y + 592 - 56 + i * 18);
  });
  ctx.restore();
}

function truncate(ctx, text, maxWidth) {
  let out = text;
  while (ctx.measureText(out).width > maxWidth && out.length > 4) out = out.slice(0, -2);
  return out === text ? text : out + '…';
}
export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

export function drawBottomBar(ctx, G) {
  ctx.fillStyle = '#3d2c07';
  ctx.fillRect(0, 736, VIEW_W, 64);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Click blue tile to move · click wasp to sting · WASD cursor · Enter · Tab · 1-4 · E wait', 20, 768);
  const labels = [
    ['MENU', 'menu'], ['HELP (H)', 'help'], [sfx.isMuted() ? 'UNMUTE (M)' : 'MUTE (M)', 'mute'], ['RESTART (R)', 'restart'],
  ];
  labels.forEach(([label, action], i) => {
    drawButton(ctx, G, {
      x: VIEW_W - 456 + i * 112, y: 748, w: 104, h: 40,
      label, fontSize: 14, color: '#fef3c7', action,
    });
  });
}

export function drawFloatersAndBanner(ctx, G, time) {
  for (const p of G.particles) {
    const age = (time - p.born) / p.life;
    if (age >= 1) continue;
    const dt = (time - p.born) / 1000;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * dt, p.y + p.vy * dt + 90 * dt * dt, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of G.floaters) {
    const age = (time - f.born) / f.life;
    if (age >= 1) continue;
    ctx.save();
    ctx.globalAlpha = age < 0.75 ? 1 : 1 - (age - 0.75) / 0.25;
    ctx.font = '900 ' + (f.big ? 30 : 19) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const y = f.y - age * 46;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(43,29,5,0.9)';
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
    ctx.restore();
  }
  G.floaters = G.floaters.filter((f) => time - f.born < f.life);
  G.particles = G.particles.filter((p) => time - p.born < p.life);
  if (G.banner && time < G.bannerUntil) {
    ctx.save();
    ctx.fillStyle = 'rgba(43,29,5,0.82)';
    ctx.beginPath();
    ctx.roundRect(464 - 230, 142, 460, 58, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffb400';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffd21f';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(G.banner, 464, 172);
    ctx.restore();
  }
}

export function swarmLinkSummary(G) {
  return swarmLinks(G).length;
}
