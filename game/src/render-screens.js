// Menu, help and end screens. The menu doubles as the campaign map: six
// missions, three modes and the five bee classes with their silhouettes.
import { VIEW_W, VIEW_H, COLORS } from './config.js';
import { MISSIONS } from './maps.js';
import { BEE_CLASSES, WASP_KINDS } from './units.js';
import { drawButton, wrapText } from './render-hud.js';
import { drawUnitSprite } from './render-units.js';

function skyMeadow(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#8fd8ff');
  grad.addColorStop(0.55, '#cdeffd');
  grad.addColorStop(0.56, '#8ed35a');
  grad.addColorStop(1, '#5da83c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff7ae';
  ctx.beginPath();
  ctx.arc(1170, 92, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [cx, cy, s] of [[180, 84, 1], [560, 58, 0.8], [920, 110, 0.7]]) {
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-36, 8, 24]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s + Math.sin(time / 4000 + cx) * 8, cy + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Flower dots in the grass.
  for (let i = 0; i < 46; i++) {
    const fx = (i * 173) % VIEW_W;
    const fy = 470 + ((i * 97) % 310);
    ctx.fillStyle = ['#ff5da2', '#ffffff', '#ffd21f'][i % 3];
    ctx.beginPath();
    ctx.arc(fx, fy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMenuHive(ctx, cx, baseY, time) {
  ctx.save();
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 150, baseY - 300);
  ctx.quadraticCurveTo(cx, baseY - 330, cx + 160, baseY - 306);
  ctx.stroke();
  const tiers = [[70, 44, -262], [92, 48, -218], [108, 52, -170], [112, 54, -120], [98, 48, -72], [74, 42, -30]];
  tiers.forEach(([halfW, h, top], i) => {
    ctx.fillStyle = i % 2 === 0 ? '#f5a623' : '#e8930c';
    ctx.strokeStyle = '#9a5b00';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + top + h / 2, halfW, h / 2 + 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.fillStyle = '#4a2c00';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 66, 25, 31, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 63, 14, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Two linked bees guarding the entrance, gold line between them.
  const a = { side: 'bee', kind: 'guard', size: 1.05, accent: '#2563eb', facing: 1, bobPhase: 0, flash: 0 };
  const b = { side: 'bee', kind: 'bumble', size: 1.2, accent: '#ea580c', facing: 1, bobPhase: 2, flash: 0 };
  ctx.strokeStyle = '#ffb400';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 128, baseY - 96);
  ctx.lineTo(cx + 128, baseY - 96);
  ctx.stroke();
  drawUnitSprite(ctx, a, cx - 128, baseY - 96, 1.05, time);
  drawUnitSprite(ctx, b, cx + 128, baseY - 96, 1.05, time);
  const queen = { side: 'wasp', kind: 'queen', size: 1.25, accent: '#b91c1c', facing: -1, bobPhase: 1, flash: 0 };
  drawUnitSprite(ctx, queen, cx + 238, baseY - 210, 1.0, time);
  ctx.restore();
}

export function drawMenu(ctx, G, time) {
  skyMeadow(ctx, time);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5c3702';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillText('HIVEFRONT', 44, 96);
  ctx.fillStyle = '#2b1d05';
  ctx.font = 'bold 23px system-ui, sans-serif';
  ctx.fillText('Swarm-link bees defend the giant hive.', 48, 132);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#6b4e12';
  wrapText(ctx, 'Bees standing side by side link with gold: +2 damage and +1 defence per link. Break formation and the wasps win.', 48, 162, 500, 24, 3);
  drawMenuHive(ctx, 300, 560, time);
  // Mode buttons.
  drawButton(ctx, G, {
    x: 48, y: 586, w: 230, h: 58, label: 'CAMPAIGN', sub: '6 missions · mission ' + (G.menuMission + 1),
    fontSize: 22, color: '#ffb400', action: 'startCampaign',
  });
  drawButton(ctx, G, {
    x: 292, y: 586, w: 230, h: 58, label: 'SKIRMISH', sub: 'seeded meadow',
    fontSize: 22, color: '#fef3c7', action: 'startSkirmish',
  });
  drawButton(ctx, G, {
    x: 48, y: 656, w: 230, h: 58, label: 'DAILY SEED', sub: G.dailyLabel,
    fontSize: 22, color: '#fef3c7', action: 'startDaily',
  });
  drawButton(ctx, G, {
    x: 292, y: 656, w: 230, h: 58, label: 'HOW TO PLAY', sub: 'keys and terrain',
    fontSize: 22, color: '#bbf7d0', action: 'help',
  });
  // Campaign map: six mission rows.
  const mx = 600;
  ctx.fillStyle = 'rgba(255,247,221,0.94)';
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(mx, 44, 632, 372, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.ink;
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText('CAMPAIGN — 6 MISSIONS', mx + 24, 86);
  MISSIONS.forEach((mission, i) => {
    const y = 102 + i * 50;
    const selected = G.menuMission === i;
    const locked = i > G.unlockedMission && G.unlockedMission < 5 && !G.shotMode;
    ctx.fillStyle = selected ? '#ffb400' : '#fff3cf';
    ctx.strokeStyle = selected ? '#ffffff' : '#c99a3f';
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.beginPath();
    ctx.roundRect(mx + 18, y, 596, 42, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillText((i + 1) + '. ' + mission.name, mx + 34, y + 28);
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#6b4e12';
    ctx.textAlign = 'right';
    ctx.fillText(locked ? 'win the previous mission' : mission.objectiveText, mx + 598, y + 28);
    ctx.textAlign = 'left';
    G.buttons.push({ x: mx + 18, y, w: 596, h: 42, action: 'selectMission', missionIndex: i, disabled: locked });
  });
  // Bee class cards.
  const classes = Object.values(BEE_CLASSES);
  classes.forEach((spec, i) => {
    const x = 600 + i * 128;
    const y = 436;
    ctx.fillStyle = 'rgba(255,247,221,0.95)';
    ctx.strokeStyle = spec.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, 120, 150, 12);
    ctx.fill();
    ctx.stroke();
    drawUnitSprite(ctx, { side: 'bee', kind: spec.kind, size: spec.size, accent: spec.accent, facing: 1, bobPhase: i, flash: 0 }, x + 60, y + 52, 0.82, time);
    ctx.fillStyle = COLORS.ink;
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(spec.name.replace('Pollen ', '').toUpperCase(), x + 60, y + 102);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#6b4e12';
    ctx.fillText(spec.role, x + 60, y + 122);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('MOV' + spec.move + ' RNG' + spec.range + ' DMG' + spec.dmg, x + 60, y + 141);
    ctx.textAlign = 'left';
  });
  // Wasp kinds strip.
  ctx.fillStyle = 'rgba(69,10,10,0.88)';
  ctx.beginPath();
  ctx.roundRect(600, 602, 632, 112, 14);
  ctx.fill();
  ctx.fillStyle = '#fecaca';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillText('THE WASP SWARM — 5 KINDS', 624, 632);
  Object.values(WASP_KINDS).forEach((spec, i) => {
    const x = 664 + i * 122;
    drawUnitSprite(ctx, { side: 'wasp', kind: spec.kind, size: spec.size, accent: spec.accent, facing: -1, bobPhase: i * 2, flash: 0 }, x, 672, 0.62, time);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(spec.name.replace(' Hornet', '').toUpperCase(), x, 706);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#2b1d05';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('5 bee classes · 12 abilities · terrain that matters · enemy AI · Queen Hornet boss', 600, 748);
  ctx.restore();
}

export function drawHelpOverlay(ctx, G) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,14,2,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLORS.cream;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(240, 70, 800, 660, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'left';
  ctx.font = '900 36px system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY HIVEFRONT', 284, 128);
  const lines = [
    ['Goal', 'Complete the mission objective. If the hive or every bee falls, you lose.'],
    ['Turn order', 'Units act one at a time in speed order, exactly as the top bar shows.'],
    ['Move and sting', 'Blue tiles are movement, red tiles are sting range. Click a tile to move,'],
    ['', 'hover a wasp to preview damage and hit chance, click it to sting.'],
    ['Swarm Link', 'Bees side by side link in gold: +2 damage and +1 defence per link.'],
    ['Abilities', 'Each bee has 2 class abilities plus Honey Surge and Pollen Burst (3 pollen).'],
    ['Terrain', 'Blooming flowers heal +4 and pay pollen. Honey is sticky and costs 2 move.'],
    ['', 'Tall leaves give cover (-25% enemy hit). Rocks block. Flowers alternate rounds.'],
    ['Keys', 'Arrows/WASD cursor · Enter/Space confirm · Tab next bee · 1-4 ability'],
    ['', 'E wait/end · Esc cancel · R restart · M mute · H help'],
    ['Modes', 'Campaign (6 missions), Skirmish (seeded), Daily Seed (same battle all day).'],
  ];
  let y = 176;
  for (const [head, body] of lines) {
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillStyle = '#92400e';
    ctx.fillText(head, 284, y);
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(body, 430, y);
    y += 36;
  }
  drawButton(ctx, G, {
    x: 540, y: 648, w: 200, h: 54, label: 'CLOSE (H)', fontSize: 20, color: '#ffb400', action: 'help',
  });
  ctx.restore();
}

export function drawEndOverlay(ctx, G, time) {
  const won = G.screen === 'victory';
  ctx.save();
  ctx.fillStyle = won ? 'rgba(60,40,0,0.45)' : 'rgba(60,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 340;
  const y = 150;
  const w = 600;
  const h = 470;
  ctx.fillStyle = COLORS.cream;
  ctx.strokeStyle = won ? '#d97706' : '#991b1b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 20);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#92400e' : '#991b1b';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText(won ? 'HIVE SAVED!' : 'HIVE FALLEN', x + w / 2, y + 82);
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(won ? G.missionName + ' complete — ' + G.objectiveText : (G.defeatReason || 'The wasps took the meadow.'), x + w / 2, y + 122);
  // Celebrating / mourning bees.
  const kinds = ['guard', 'lancer', 'medic', 'bumble', 'scout'];
  kinds.forEach((kind, i) => {
    const spec = BEE_CLASSES[kind];
    drawUnitSprite(ctx, {
      side: 'bee', kind, size: spec.size, accent: spec.accent,
      facing: 1, bobPhase: i * 1.4, flash: 0,
    }, x + 110 + i * 96, y + 196 + (won ? Math.abs(Math.sin(time / 260 + i)) * -14 : 8), 0.9, time);
  });
  const stats = [
    ['Rounds', G.stats.rounds],
    ['Wasps defeated', G.stats.kills],
    ['Bees lost', G.stats.beesLost],
    ['Abilities used', G.stats.abilitiesUsed],
    ['Hive HP left', Math.max(0, G.hive.hp) + '/' + G.hive.maxHp],
    ['Pollen banked', G.pollen],
    ['Mission score', G.score],
  ];
  ctx.font = 'bold 20px system-ui, sans-serif';
  stats.forEach(([label, value], i) => {
    const colX = x + 70 + (i % 2) * 280;
    const rowY = y + 262 + Math.floor(i / 2) * 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6b4e12';
    ctx.fillText(label, colX, rowY);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(String(value), colX + 220, rowY);
  });
  const hasNext = won && G.mode === 'campaign' && G.missionIndex < 5;
  if (hasNext) {
    drawButton(ctx, G, {
      x: x + 40, y: y + h - 76, w: 240, h: 56, label: 'NEXT MISSION', fontSize: 20, color: '#ffb400', action: 'nextMission',
    });
  }
  drawButton(ctx, G, {
    x: x + (hasNext ? 300 : 40), y: y + h - 76, w: 240, h: 56,
    label: won ? 'PLAY AGAIN' : 'TRY AGAIN', fontSize: 20, color: '#86efac', action: 'restart',
  });
  if (!hasNext) {
    drawButton(ctx, G, {
      x: x + 320, y: y + h - 76, w: 240, h: 56, label: 'MENU', fontSize: 20, color: '#fef3c7', action: 'menu',
    });
  }
  ctx.restore();
}
