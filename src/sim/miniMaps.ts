import { rollGearForChest } from '../data/equipment';
import { MINI_MAPS } from '../data/miniMaps';
import { collectLootItem } from './inventory';
import { nextRandom, randomInt } from './prng';
import { getHeroEffectiveStats, grantSquadXp } from './squad';
import type { GameState, MiniMapGridNode, SimEvent } from './types';
import { getEffectiveVehicleStats } from './vehicleStats';

export function getSquadCombatPower(state: GameState): number {
  let power = state.vehicle.parts.roofTurret * 8;
  for (const m of state.squad.members) {
    if (m.hp <= 0) continue;
    const hs = getHeroEffectiveStats(m);
    power += hs.attack;
  }
  return power;
}

function buildMiniMapNodes(state: GameState, miniMapId: string): MiniMapGridNode[] {
  const def = MINI_MAPS[miniMapId];
  const cols = 5;
  const rows = 4;
  // Build candidate cells excluding start (0,1) and exit (4,2)
  const cells: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if ((x === 0 && y === 1) || (x === cols - 1 && y === 2)) continue;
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

  const count = Math.min(def.roomsToSpawn, stageIndices.length, cells.length);
  const nodes: MiniMapGridNode[] = [];
  for (let i = 0; i < count; i++) {
    nodes.push({
      x: cells[i].x,
      y: cells[i].y,
      kind: 'event',
      stageIndex: stageIndices[i],
      cleared: false,
    });
  }
  nodes.push({
    x: cols - 1,
    y: 2,
    kind: 'exit',
    stageIndex: -1,
    cleared: false,
  });
  return nodes;
}

export function startMiniMapOffer(state: GameState, miniMapId: string, events: SimEvent[]): void {
  const def = MINI_MAPS[miniMapId];
  if (!def) return;
  state.mode = 'minimap';
  state.vehicle.speed = 0;
  state.activeMiniMap = {
    miniMapId,
    entered: false,
    gridCols: 5,
    gridRows: 4,
    playerX: 0,
    playerY: 1,
    timeRemainingSec: def.timeLimitSec,
    autoMoveCooldownSec: 0.45,
    nodes: buildMiniMapNodes(state, miniMapId),
    activeNodeIndex: null,
    roomsCleared: 0,
    roomsRequired: def.roomsRequired,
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
  active.completed = true;
  active.activeNodeIndex = null;

  for (const item of def.rewardItems) {
    const label = collectLootItem(state, item.itemId, item.quantity, 0.78);
    if (label) {
      active.earnedSummary.push(label);
    }
  }
  // Direct vehicle & squad status replenishment on Mini-Map completion
  const vStats = getEffectiveVehicleStats(state.vehicle, state.squad);
  state.vehicle.fuel = Math.min(vStats.maxFuel, state.vehicle.fuel + 20);
  state.vehicle.energy = Math.min(vStats.maxEnergy, state.vehicle.energy + 18);
  state.squad.hunger = Math.min(100, state.squad.hunger + 18);
  state.squad.thirst = Math.min(100, state.squad.thirst + 20);
  state.squad.warmth = Math.min(100, state.squad.warmth + 15);
  active.earnedSummary.push('+20 Xăng/+18⚡/+20 Nước/Đói');
  const [nextRng, gearDef] = rollGearForChest(state.rngState, def.rewardGearChestTier);
  state.rngState = nextRng;
  if (gearDef) {
    state.gearBag.push({ uid: `gear_${state.nextEntityId++}`, defId: gearDef.id });
    active.earnedSummary.push(`⚔ ${gearDef.name}`);
  }
  grantSquadXp(state, def.rewardXp, events);
  state.stats.encountersResolved += 1;
  events.push({ type: 'chest_opened', tier: def.rewardGearChestTier, items: def.rewardItems });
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

  let succeeded = true;
  if (opt.isPuzzleCorrect === false) {
    succeeded = false;
  } else if (opt.combatMinPower !== undefined) {
    succeeded = getSquadCombatPower(state) >= opt.combatMinPower;
  } else if (opt.ambushChance && opt.ambushChance > 0) {
    const [nextRng, roll] = nextRandom(state.rngState);
    state.rngState = nextRng;
    if (roll < opt.ambushChance) {
      succeeded = false;
    }
  }

  let message = opt.successText;
  let tone: 'info' | 'good' | 'warn' | 'danger' = 'good';

  if (opt.stageBonusItems && (succeeded || opt.ambushChance)) {
    for (const item of opt.stageBonusItems) {
      const label = collectLootItem(state, item.itemId, item.quantity, 0.78);
      if (label) {
        active.earnedSummary.push(label);
      }
    }
  }

  if (!succeeded) {
    message = opt.failText ?? 'Quái vật phục kích bất ngờ trong lúc lục soát!';
    tone = 'danger';
    const rawDmg = opt.failHpDamage ?? 14;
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
