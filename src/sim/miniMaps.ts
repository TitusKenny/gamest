import { rollGearForChest } from '../data/equipment';
import {
  getMiniMapRarityWeights,
  MINI_MAP_RARITIES,
  MINI_MAP_RARITY_ORDER,
  MINI_MAPS,
} from '../data/miniMaps';
import { collectLootItem } from './inventory';
import { nextRandom, randomInt } from './prng';
import { getHeroEffectiveStats, grantSquadXp } from './squad';
import type { GameState, MiniMapGridNode, MiniMapRarity, SimEvent } from './types';
import { getEffectiveVehicleStats } from './vehicleStats';

export function rollMiniMapRarity(state: GameState): MiniMapRarity {
  const weights = getMiniMapRarityWeights(state.zone.activeTier, state.zone.baseDifficulty);
  const total = MINI_MAP_RARITY_ORDER.reduce((sum, r) => sum + weights[r], 0);
  const [nextRng, roll] = nextRandom(state.rngState);
  state.rngState = nextRng;
  let acc = 0;
  const target = roll * total;
  for (const rarity of MINI_MAP_RARITY_ORDER) {
    acc += weights[rarity];
    if (target <= acc) return rarity;
  }
  return 'common';
}

export function getSquadCombatPower(state: GameState): number {
  let power = state.vehicle.parts.roofTurret * 8;
  for (const m of state.squad.members) {
    if (m.hp <= 0) continue;
    const hs = getHeroEffectiveStats(m);
    power += hs.attack;
  }
  return power;
}

function buildMiniMapNodes(
  state: GameState,
  miniMapId: string,
  rarity: MiniMapRarity,
): MiniMapGridNode[] {
  const def = MINI_MAPS[miniMapId];
  const rDef = MINI_MAP_RARITIES[rarity];
  const cols = rDef.gridCols;
  const rows = rDef.gridRows;
  const startY = Math.floor(rows / 2) - 1;
  const exitY = Math.min(rows - 1, Math.floor(rows / 2));

  // Build candidate cells excluding start (0, startY) and exit (cols-1, exitY)
  const cells: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if ((x === 0 && y === startY) || (x === cols - 1 && y === exitY)) continue;
      cells.push({ x, y });
    }
  }

  // Shuffle cells & stage indices deterministically
  const stageIndices = def.stages.map((_, idx) => idx);
  for (let i = stageIndices.length - 1; i > 0; i--) {
    const [r, j] = randomInt(state.rngState, 0, i);
    state.rngState = r;
    [stageIndices[i], stageIndices[j]] = [stageIndices[j], stageIndices[i]];
  }
  for (let i = cells.length - 1; i > 0; i--) {
    const [r, j] = randomInt(state.rngState, 0, i);
    state.rngState = r;
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }

  const count = Math.min(rDef.rooms, cells.length);
  const nodes: MiniMapGridNode[] = [];
  for (let i = 0; i < count; i++) {
    nodes.push({
      x: cells[i].x,
      y: cells[i].y,
      kind: 'event',
      stageIndex: stageIndices[i % stageIndices.length],
      cleared: false,
    });
  }
  nodes.push({
    x: cols - 1,
    y: exitY,
    kind: 'exit',
    stageIndex: -1,
    cleared: false,
  });
  return nodes;
}

export function startMiniMapOffer(state: GameState, miniMapId: string, events: SimEvent[]): void {
  const def = MINI_MAPS[miniMapId];
  if (!def) return;
  const rarity = rollMiniMapRarity(state);
  const rDef = MINI_MAP_RARITIES[rarity];
  const startY = Math.floor(rDef.gridRows / 2) - 1;

  state.mode = 'minimap';
  state.vehicle.speed = 0;
  state.activeMiniMap = {
    miniMapId,
    rarity,
    entered: false,
    gridCols: rDef.gridCols,
    gridRows: rDef.gridRows,
    playerX: 0,
    playerY: Math.max(0, startY),
    timeRemainingSec: rDef.timeLimitSec,
    autoMoveCooldownSec: 0.45,
    nodes: buildMiniMapNodes(state, miniMapId, rarity),
    activeNodeIndex: null,
    roomsCleared: 0,
    roomsRequired: rDef.rooms,
    completed: false,
    lastResultText: '',
    lastResultTone: 'info',
    earnedSummary: [],
  };
  events.push({ type: 'encounter_started', encounterId: miniMapId });
}

export function enterMiniMap(state: GameState): void {
  if (!state.activeMiniMap) return;
  state.activeMiniMap.entered = true;
  state.activeMiniMap.autoMoveCooldownSec = 0.4;
  state.activeMiniMap.lastResultText = '🤖 Nhân vật đang tự động di chuyển khám phá bản đồ...';
  state.activeMiniMap.lastResultTone = 'info';
}

function finishMiniMapSuccess(state: GameState, events: SimEvent[]): void {
  const active = state.activeMiniMap;
  if (!active) return;
  const def = MINI_MAPS[active.miniMapId];
  const rDef = MINI_MAP_RARITIES[active.rarity ?? 'common'];
  active.completed = true;
  active.activeNodeIndex = null;

  const scaledRewards = def.rewardItems.map((item) => ({
    itemId: item.itemId,
    quantity: Math.max(1, Math.round(item.quantity * rDef.rewardMultiplier)),
  }));
  for (const item of scaledRewards) {
    const label = collectLootItem(state, item.itemId, item.quantity, 0.78);
    if (label) {
      active.earnedSummary.push(label);
    }
  }
  if (rDef.bonusBlueprintQty > 0) {
    const bpLabel = collectLootItem(state, 'chassis_blueprint', rDef.bonusBlueprintQty, 1.0);
    if (bpLabel) active.earnedSummary.push(bpLabel);
  }
  // Direct vehicle & squad status replenishment on Mini-Map completion (scales with map tier)
  const vStats = getEffectiveVehicleStats(state.vehicle, state.squad);
  const statusScale = Math.min(2.2, 1 + (rDef.rewardMultiplier - 1) * 0.25);
  const fuelGain = Math.round(22 * statusScale);
  const energyGain = Math.round(20 * statusScale);
  state.vehicle.fuel = Math.min(vStats.maxFuel, state.vehicle.fuel + fuelGain);
  state.vehicle.energy = Math.min(vStats.maxEnergy, state.vehicle.energy + energyGain);
  state.squad.hunger = Math.min(100, state.squad.hunger + Math.round(18 * statusScale));
  state.squad.thirst = Math.min(100, state.squad.thirst + Math.round(20 * statusScale));
  state.squad.warmth = Math.min(100, state.squad.warmth + Math.round(15 * statusScale));
  active.earnedSummary.push(`+${fuelGain} Xăng/+${energyGain}⚡/Hồi trạng thái`);

  for (let i = 0; i < rDef.gearRolls; i++) {
    const [nextRng, gearDef] = rollGearForChest(state.rngState, rDef.gearChestTier);
    state.rngState = nextRng;
    if (gearDef) {
      state.gearBag.push({ uid: `gear_${state.nextEntityId++}`, defId: gearDef.id });
      active.earnedSummary.push(`⚔ ${gearDef.name}`);
    }
  }
  const scaledXp = Math.round(def.rewardXp * rDef.rewardMultiplier);
  grantSquadXp(state, scaledXp, events);
  state.stats.encountersResolved += 1;
  events.push({ type: 'chest_opened', tier: rDef.gearChestTier, items: scaledRewards });
}

export function moveInMiniMap(
  state: GameState,
  dx: number,
  dy: number,
  events: SimEvent[],
): { ok: boolean; message: string } {
  const active = state.activeMiniMap;
  if (!active || !active.entered || active.completed || active.activeNodeIndex !== null) {
    return { ok: false, message: '' };
  }
  const nx = Math.max(0, Math.min(active.gridCols - 1, active.playerX + Math.sign(dx)));
  const ny = Math.max(0, Math.min(active.gridRows - 1, active.playerY + Math.sign(dy)));
  if (nx === active.playerX && ny === active.playerY) return { ok: false, message: '' };

  active.playerX = nx;
  active.playerY = ny;

  const nodeIdx = active.nodes.findIndex((n) => n.x === nx && n.y === ny && !n.cleared);
  if (nodeIdx !== -1) {
    const node = active.nodes[nodeIdx];
    if (node.kind === 'event') {
      active.activeNodeIndex = nodeIdx;
    } else if (node.kind === 'exit') {
      if (active.roomsCleared >= active.roomsRequired) {
        finishMiniMapSuccess(state, events);
        return { ok: true, message: 'Đã mở cổng kho báu và hoàn thành Map Nhỏ!' };
      } else {
        active.lastResultText = `Cần khám phá đủ ${active.roomsRequired} khu vực (hiện ${active.roomsCleared}/${active.roomsRequired}) để mở Cổng Kho Báu!`;
        active.lastResultTone = 'warn';
      }
    }
  }
  return { ok: true, message: '' };
}

export function tickMiniMapTimer(state: GameState, dtSec: number, events: SimEvent[]): void {
  const active = state.activeMiniMap;
  if (state.mode !== 'minimap' || !active || !active.entered || active.completed) return;

  active.timeRemainingSec = Math.max(0, active.timeRemainingSec - dtSec);
  if (active.timeRemainingSec <= 0) {
    // Time expired! Forced emergency retreat with damage
    for (const m of state.squad.members) {
      if (m.hp > 0) m.hp = Math.max(0, m.hp - 10);
    }
    state.activeMiniMap = null;
    if (state.squad.members.every((m) => m.hp <= 0)) {
      state.mode = 'gameover';
      state.stats.deathReason = 'Hết thời gian khám phá Map Nhỏ và bị bầy quái vây kín.';
      events.push({ type: 'game_over', reason: state.stats.deathReason });
    } else {
      state.mode = 'driving';
    }
    return;
  }

  // AUTO-MOVE inside Mini-Map: visit ALL uncleared reward rooms first, then head to the Vault Exit!
  if (active.activeNodeIndex === null) {
    active.autoMoveCooldownSec = (active.autoMoveCooldownSec ?? 0.36) - dtSec;
    if (active.autoMoveCooldownSec <= 0) {
      active.autoMoveCooldownSec = 0.36;
      const unclearedEvents = active.nodes
        .filter((n) => n.kind === 'event' && !n.cleared)
        .sort(
          (a, b) =>
            Math.abs(a.x - active.playerX) +
            Math.abs(a.y - active.playerY) -
            (Math.abs(b.x - active.playerX) + Math.abs(b.y - active.playerY)),
        );
      const target =
        unclearedEvents.length > 0
          ? unclearedEvents[0]
          : active.nodes.find((n) => n.kind === 'exit');
      if (target) {
        const dx = Math.sign(target.x - active.playerX);
        const dy = dx === 0 ? Math.sign(target.y - active.playerY) : 0;
        if (dx !== 0 || dy !== 0) {
          moveInMiniMap(state, dx, dy, events);
        }
      }
    }
  }
}

export function resolveMiniMapChoice(
  state: GameState,
  choiceId: string,
  events: SimEvent[],
): { ok: boolean; message: string; tone: 'info' | 'good' | 'warn' | 'danger' } {
  const active = state.activeMiniMap;
  if (!active || !active.entered || active.completed || active.activeNodeIndex === null) {
    return { ok: false, message: 'Không có phòng nào đang mở.', tone: 'info' };
  }
  const def = MINI_MAPS[active.miniMapId];
  const node = active.nodes[active.activeNodeIndex];
  const stage = def?.stages[node.stageIndex];
  const opt = stage?.options.find((o) => o.id === choiceId);
  if (!def || !node || !stage || !opt) {
    return { ok: false, message: 'Lựa chọn không hợp lệ.', tone: 'warn' };
  }

  if (opt.energyCost && state.vehicle.energy < opt.energyCost) {
    return { ok: false, message: `Cần ${opt.energyCost} Năng lượng cho phương án này.`, tone: 'warn' };
  }
  if (opt.energyCost) {
    state.vehicle.energy = Math.max(0, state.vehicle.energy - opt.energyCost);
  }

  const rDef = MINI_MAP_RARITIES[active.rarity ?? 'common'];
  let succeeded = true;
  if (opt.isPuzzleCorrect === false) {
    succeeded = false;
  } else if (opt.combatMinPower !== undefined) {
    const reqPower = Math.round(opt.combatMinPower * rDef.difficultyMultiplier);
    succeeded = getSquadCombatPower(state) >= reqPower;
  } else if (opt.ambushChance && opt.ambushChance > 0) {
    const [nextRng, roll] = nextRandom(state.rngState);
    state.rngState = nextRng;
    const scaledAmbush = Math.min(0.85, opt.ambushChance + rDef.ambushBonus);
    if (roll < scaledAmbush) {
      succeeded = false;
    }
  }

  let message = opt.successText;
  let tone: 'info' | 'good' | 'warn' | 'danger' = 'good';

  if (opt.stageBonusItems && (succeeded || opt.ambushChance)) {
    for (const item of opt.stageBonusItems) {
      const scaledQty = Math.max(1, Math.round(item.quantity * rDef.rewardMultiplier));
      const label = collectLootItem(state, item.itemId, scaledQty, 0.78);
      if (label) {
        active.earnedSummary.push(label);
      }
    }
  }

  if (!succeeded) {
    message = opt.failText ?? 'Quái vật phục kích bất ngờ trong lúc lục soát!';
    tone = 'danger';
    const rawDmg = Math.round((opt.failHpDamage ?? 14) * rDef.difficultyMultiplier);
    const alive = state.squad.members.filter((m) => m.hp > 0);
    if (alive.length > 0) {
      const [rIdx, idx] = randomInt(state.rngState, 0, alive.length - 1);
      state.rngState = rIdx;
      const victim = alive[idx];
      const vStats = getHeroEffectiveStats(victim);
      const mitigated = Math.max(4, Math.round(rawDmg - vStats.defense * 0.45));
      victim.hp = Math.max(0, victim.hp - mitigated);
      if (victim.hp <= 0) {
        message += ` ☠ ${victim.name} ĐÃ TỬ VONG trong khi lục soát!`;
        if (!victim.isLeader) {
          state.squad.members = state.squad.members.filter((m) => m.id !== victim.id);
        }
      } else {
        message += ` (${victim.name} -${mitigated} HP)`;
      }
    }
    if (state.squad.members.every((m) => m.hp <= 0)) {
      state.activeMiniMap = null;
      state.mode = 'gameover';
      state.stats.deathReason = `Toàn bộ tổ đội đã hy sinh trong ${def.title}.`;
      events.push({ type: 'game_over', reason: state.stats.deathReason });
      return { ok: true, message, tone: 'danger' };
    }
  }

  node.cleared = true;
  active.roomsCleared += 1;
  active.activeNodeIndex = null;
  active.lastResultText = message;
  active.lastResultTone = tone;

  if (active.roomsCleared >= active.roomsRequired) {
    active.lastResultText += ' 🏁 Cổng Kho Báu (ô đích góc phải) đã mở khóa!';
  }

  return { ok: true, message, tone };
}

export function leaveMiniMap(state: GameState): void {
  state.activeMiniMap = null;
  if (state.mode === 'minimap') {
    state.mode = 'driving';
  }
}
