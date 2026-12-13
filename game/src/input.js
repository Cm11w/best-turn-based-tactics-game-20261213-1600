// Mouse and keyboard input. Click a blue tile to move, click a wasp in
// red range to sting it, hover anything for its preview. Keyboard mirrors
// every mouse action so the game is fully playable without a pointer.
import { tileAtPixel, manhattan } from './config.js';
import { unitAt } from './pathfinding.js';
import { ABILITIES, abilitiesFor, abilityReady, useAbility } from './abilities.js';
import { addFloater, logLine, resolveAttack } from './combat.js';
import { activeUnit, checkBattleEnd, currentReachable, endActivation, moveAlong } from './state.js';
import { sfx } from './audio.js';

export function nearestWaspInRange(G, unit) {
  const candidates = G.units.filter((u) => u.alive && u.side === 'wasp'
    && manhattan(unit, u) <= unit.range && manhattan(unit, u) > 0)
    .sort((a, b) => a.hp - b.hp);
  return candidates[0] || null;
}

async function maybeAutoEnd(G) {
  const unit = activeUnit();
  if (unit && unit.side === 'bee' && unit.hasActed && unit.hasMoved && !checkBattleEnd()) {
    await endActivation();
  }
}

export async function handleTileAction(G, col, row) {
  if (G.screen !== 'battle' || G.busy || G.showHelp) return;
  const unit = activeUnit();
  if (!unit || unit.side !== 'bee') return;
  G.cursor = { col, row };
  const target = unitAt(G, col, row);
  // Pending ability targeting.
  if (G.pendingAbility) {
    const spec = ABILITIES[G.pendingAbility];
    const dist = Math.abs(col - unit.col) + Math.abs(row - unit.row);
    if (dist <= (spec.range || 0)) {
      if (spec.target === 'enemy' && target && target.side === 'wasp') {
        if (useAbility(G, unit, G.pendingAbility, target)) {
          G.pendingAbility = null;
          if (!checkBattleEnd()) await maybeAutoEnd(G);
          return;
        }
      }
      if (spec.target === 'ally' && target && target.side === 'bee') {
        if (useAbility(G, unit, G.pendingAbility, target)) {
          G.pendingAbility = null;
          await maybeAutoEnd(G);
          return;
        }
      }
      if (spec.target === 'tile' && !target && G.terrain[row][col] !== 'rock' && G.terrain[row][col] !== 'hive') {
        if (useAbility(G, unit, G.pendingAbility, { col, row })) {
          G.pendingAbility = null;
          await maybeAutoEnd(G);
          return;
        }
      }
    }
    logLine(G, spec.name + ' cannot target there.');
    sfx.miss();
    return;
  }
  // Sting a wasp in range.
  if (target && target.side === 'wasp') {
    G.previewId = target.id;
    const dist = manhattan(unit, target);
    if (!unit.hasActed && dist <= unit.range && dist > 0) {
      resolveAttack(G, unit, target);
      unit.hasActed = true;
      if (!checkBattleEnd()) {
        const next = nearestWaspInRange(G, unit);
        G.previewId = next ? next.id : null;
        await maybeAutoEnd(G);
      }
    } else if (unit.hasActed) {
      logLine(G, unit.name + ' already acted. Move or WAIT.');
    } else {
      logLine(G, target.name + ' is out of sting range (' + dist + ' > ' + unit.range + '). Move closer.');
      addFloater(G, col, row, 'OUT OF RANGE', '#fecaca');
    }
    return;
  }
  if (target && target.side === 'bee' && target.id !== unit.id) {
    addFloater(G, col, row, target.name.toUpperCase() + ' ACTS LATER', '#fde68a');
    logLine(G, 'Initiative: ' + unit.name + ' acts now, ' + target.name + ' later. Tab previews bees.');
    return;
  }
  // Move to a reachable tile.
  const dest = currentReachable(unit).get(col + ',' + row);
  if (dest && dest.path.length) {
    G.busy = true;
    await moveAlong(unit, dest.path);
    G.busy = false;
    const wasp = nearestWaspInRange(G, unit);
    G.previewId = wasp ? wasp.id : null;
    await maybeAutoEnd(G);
  } else if (col !== unit.col || row !== unit.row) {
    logLine(G, unit.hasMoved ? unit.name + ' already moved.' : 'That tile is out of reach.');
  }
}

export function triggerAbility(G, abilityId) {
  if (G.screen !== 'battle' || G.busy) return;
  const unit = activeUnit();
  if (!unit || unit.side !== 'bee') return;
  const spec = ABILITIES[abilityId];
  const blocked = abilityReady(G, unit, abilityId);
  if (blocked) {
    logLine(G, spec.name + ' is not ready: ' + blocked + '.');
    sfx.miss();
    return;
  }
  if (spec.target === 'instant') {
    if (useAbility(G, unit, abilityId, null)) {
      G.pendingAbility = null;
      if (!checkBattleEnd()) maybeAutoEnd(G);
    }
  } else {
    G.pendingAbility = G.pendingAbility === abilityId ? null : abilityId;
    sfx.select();
    logLine(G, 'Choose a target for ' + spec.name + ' (range ' + spec.range + ').');
  }
}

export function attachInput(canvas, G, actions, toDesign) {
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toDesign(event);
    const tile = tileAtPixel(x, y);
    G.hover = tile;
    const hoveredButton = G.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    G.hoverAbility = hoveredButton && hoveredButton.abilityId ? hoveredButton.abilityId : null;
    canvas.style.cursor = hoveredButton && !hoveredButton.disabled ? 'pointer' : 'default';
    if (tile && G.screen === 'battle' && !G.busy) {
      const unit = unitAt(G, tile.col, tile.row);
      const active = activeUnit();
      if (unit && unit.side === 'wasp' && active && active.side === 'bee') G.previewId = unit.id;
      G.cursor = tile;
    }
  });
  canvas.addEventListener('pointerdown', async (event) => {
    const { x, y } = toDesign(event);
    sfx.click();
    const button = [...G.buttons].reverse()
      .find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (button) {
      if (!button.disabled) actions.dispatch(button);
      return;
    }
    const tile = tileAtPixel(x, y);
    if (tile) await handleTileAction(G, tile.col, tile.row);
  });
  window.addEventListener('keydown', async (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (key === 'h') { actions.dispatch({ action: 'help' }); return; }
    if (key === 'm') { actions.dispatch({ action: 'mute' }); return; }
    if (key === 'r') { actions.dispatch({ action: 'restart' }); return; }
    if (key === 'escape') {
      if (G.showHelp) G.showHelp = false;
      else G.pendingAbility = null;
      return;
    }
    if (G.screen !== 'battle' || G.showHelp) {
      if (key === 'enter' || key === ' ') actions.dispatch({ action: 'confirmScreen' });
      return;
    }
    const moves = {
      arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
    };
    if (moves[key]) {
      const [dc, dr] = moves[key];
      G.cursor = {
        col: Math.max(0, Math.min(10, G.cursor.col + dc)),
        row: Math.max(0, Math.min(7, G.cursor.row + dr)),
      };
      const unit = unitAt(G, G.cursor.col, G.cursor.row);
      if (unit && unit.side === 'wasp') G.previewId = unit.id;
      sfx.click();
      return;
    }
    if (key === 'enter' || key === ' ') {
      await handleTileAction(G, G.cursor.col, G.cursor.row);
      return;
    }
    if (key === 'tab') {
      event.preventDefault();
      const bees = G.units.filter((u) => u.alive && u.side === 'bee');
      const idx = bees.findIndex((u) => u.col === G.cursor.col && u.row === G.cursor.row);
      const next = bees[(idx + 1) % bees.length];
      if (next) {
        G.cursor = { col: next.col, row: next.row };
        addFloater(G, next.col, next.row, next.name.toUpperCase(), '#fde68a');
      }
      return;
    }
    if (key === 'e') { actions.dispatch({ action: 'wait' }); return; }
    if (['1', '2', '3', '4'].includes(key)) {
      const unit = activeUnit();
      if (unit && unit.side === 'bee') triggerAbility(G, abilitiesFor(unit)[Number(key) - 1]);
    }
  });
}
