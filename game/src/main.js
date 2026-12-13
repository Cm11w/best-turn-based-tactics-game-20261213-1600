// HIVEFRONT entry point: canvas setup, the render loop, button actions
// and mode routing. All rules live in the modules; this file only wires.
import { VIEW_W, VIEW_H, tileCenterX, tileCenterY } from './config.js';
import { dailySeed, seedFromQuery } from './rng.js';
import { G, activeUnit, checkBattleEnd, currentReachable, endActivation, startBattle } from './state.js';
import { ABILITIES } from './abilities.js';
import { drawBoard } from './render-board.js';
import { drawBottomBar, drawCommandPanel, drawFloatersAndBanner, drawInitiativeBar, drawTopBar } from './render-hud.js';
import { drawEndOverlay, drawHelpOverlay, drawMenu } from './render-screens.js';
import { attachInput, triggerAbility } from './input.js';
import { setupShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = seedFromQuery(params);
G.seed = seed;
const today = new Date();
G.dailyLabel = today.getFullYear() + '-'
  + String(today.getMonth() + 1).padStart(2, '0') + '-'
  + String(today.getDate()).padStart(2, '0');

function resize() {
  const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale);
  canvas.height = Math.round(VIEW_H * scale);
  canvas.style.width = canvas.width + 'px';
  canvas.style.height = canvas.height + 'px';
}
addEventListener('resize', resize);
resize();

function toDesign(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW_W,
    y: (event.clientY - rect.top) / rect.height * VIEW_H,
  };
}

const actions = {
  async dispatch(button) {
    switch (button.action) {
      case 'startCampaign':
        sfx.select();
        startBattle('campaign', G.menuMission, seed);
        break;
      case 'startSkirmish':
        sfx.select();
        startBattle('skirmish', 0, seed + Math.floor(performance.now() / 1000) % 100000);
        break;
      case 'startDaily':
        sfx.select();
        startBattle('daily', 0, dailySeed());
        break;
      case 'selectMission':
        G.menuMission = button.missionIndex;
        sfx.click();
        break;
      case 'nextMission':
        startBattle('campaign', Math.min(5, G.missionIndex + 1), seed);
        break;
      case 'restart':
        if (G.screen === 'menu') startBattle('campaign', G.menuMission, seed);
        else startBattle(G.mode, G.missionIndex, G.mode === 'daily' ? dailySeed() : seed);
        break;
      case 'menu':
        G.screen = 'menu';
        G.showHelp = false;
        break;
      case 'help':
        G.showHelp = !G.showHelp;
        sfx.click();
        break;
      case 'mute':
        sfx.toggleMute();
        break;
      case 'wait': {
        const unit = activeUnit();
        if (G.screen === 'battle' && !G.busy && unit && unit.side === 'bee') {
          sfx.click();
          await endActivation();
        }
        break;
      }
      case 'ability':
        triggerAbility(G, button.abilityId);
        break;
      case 'confirmScreen':
        if (G.screen === 'menu') startBattle('campaign', G.menuMission, seed);
        else if (G.screen === 'victory' && G.mode === 'campaign' && G.missionIndex < 5) {
          startBattle('campaign', G.missionIndex + 1, seed);
        } else if (G.screen === 'victory' || G.screen === 'defeat') {
          startBattle(G.mode, G.missionIndex, seed);
        }
        break;
      default:
        break;
    }
  },
};
attachInput(canvas, G, actions, toDesign);

const shot = params.get('shot');
if (shot) setupShot(G, shot, seed);

let lastStatus = '';
function frame(time) {
  // Smooth unit glides toward their tiles; decay hit flashes and lunges.
  for (const unit of G.units) {
    const tx = tileCenterX(unit.col);
    const ty = tileCenterY(unit.row);
    unit.px += (tx - unit.px) * 0.22;
    unit.py += (ty - unit.py) * 0.22;
    if (Math.abs(tx - unit.px) < 0.4) unit.px = tx;
    if (Math.abs(ty - unit.py) < 0.4) unit.py = ty;
    if (unit.flash > 0) unit.flash = Math.max(0, unit.flash - 0.045);
    if (unit.lunge > 0) unit.lunge = Math.max(0, unit.lunge - 0.07);
  }
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  G.buttons = [];
  if (G.screen === 'menu') {
    drawMenu(ctx, G, time);
  } else {
    const active = activeUnit();
    drawTopBar(ctx, G);
    drawInitiativeBar(ctx, G, active);
    const pendingRange = G.pendingAbility ? ABILITIES[G.pendingAbility].range : null;
    drawBoard(ctx, G, time, {
      active,
      reachable: active && active.side === 'bee' ? currentReachable(active) : new Map(),
      pendingRange,
    });
    drawCommandPanel(ctx, G, active, time);
    drawBottomBar(ctx, G);
    drawFloatersAndBanner(ctx, G, time);
    if (G.screen === 'victory' || G.screen === 'defeat') drawEndOverlay(ctx, G, time);
  }
  if (G.showHelp) drawHelpOverlay(ctx, G);
  const active = activeUnit();
  const statusText = G.screen === 'battle' && active
    ? 'Round ' + G.round + '. ' + active.name + ' to act. ' + G.objectiveText + '.'
    : 'HIVEFRONT menu. Choose a mode.';
  if (statusText !== lastStatus) {
    lastStatus = statusText;
    statusEl.textContent = statusText;
  }
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test and QA hooks: the same objects the game itself uses.
window.__hive = { G, startBattle, activeUnit, endActivation, triggerAbility, checkBattleEnd };
