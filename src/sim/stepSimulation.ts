import { DISASTER_TYPES, DISASTERS } from '../data/disasters';
import { rollGearForChest } from '../data/equipment';
import { ITEMS } from '../data/items';
import { LOOT_TABLES } from '../data/lootTables';
import { getActiveStarterMission } from '../data/missions';
import { ZONE_BY_TIER, ZONE_DEFS } from '../data/zones';
import { stepCombat } from './combat';
import { craftRecipe, evolveChassis, upgradeVehiclePart } from './crafting';
import { resolveEncounterChoice, startEncounter } from './encounters';
import { rollChestLoot, spawnMonsterWave, updateHighwayGeneration } from './highwayGen';
import { addItem, collectLootItem, removeItems, useItem } from './inventory';
import {
  enterMiniMap,
  leaveMiniMap,
  moveInMiniMap,
  resolveMiniMapChoice,
  startMiniMapOffer,
  tickMiniMapTimer,
} from './miniMaps';
import { randomInt } from './prng';
import {
  absorbEnergyCrystal,
  dismissHero,
  equipGear,
  getSquadAutoRepairPerSec,
  getSquadHungerDecayFactor,
  pickRecruitableHeroId,
  recruitHero,
  setHeroPosition,
  unequipGear,
  useHeroActiveSkill,
} from './squad';
import type {
  ChestTier,
  DayPhase,
  FrameInput,
  GameState,
  PlayerAction,
  SimEvent,
  SimStepResult,
} from './types';
import { getEffectiveVehicleStats } from './vehicleStats';

const DAY_DURATION_SEC = 150; // 2.5 minutes per full in-game day

export function pushLog(
  state: GameState,
  text: string,
  tone: 'info' | 'good' | 'warn' | 'danger' = 'info',
): void {
  state.log.push({
    id: state.nextEntityId++,
    text,
    tone,
    day: state.clock.day,
  });
  if (state.log.length > 30) {
    state.log.splice(0, state.log.length - 30);
  }
}

function computePhase(t: number): DayPhase {
  if (t < 0.15) return 'dawn';
  if (t < 0.65) return 'day';
  if (t < 0.8) return 'dusk';
  return 'night';
}

export function stepSimulation(
  state: GameState,
  input: FrameInput,
  dtSec: number,
): SimStepResult {
  const events: SimEvent[] = [];
  if (state.mode === 'minimap') {
    const dt = Math.min(0.1, Math.max(0, dtSec));
    tickMiniMapTimer(state, dt, events);
    return { state, events };
  }
  if (state.mode !== 'driving') {
    return { state, events };
  }

  const dt = Math.min(0.1, Math.max(0, dtSec));
  state.tickCount += 1;

  const stats = getEffectiveVehicleStats(state.vehicle, state.squad);

  // 1. Lane switching
  if (input.laneUp && state.vehicle.lane > 0) {
    state.vehicle.lane = (state.vehicle.lane - 1) as 0 | 1 | 2;
  }
  if (input.laneDown && state.vehicle.lane < 2) {
    state.vehicle.lane = (state.vehicle.lane + 1) as 0 | 1 | 2;
  }
  const laneDiff = state.vehicle.lane - state.vehicle.laneOffsetY;
  state.vehicle.laneOffsetY += Math.sign(laneDiff) * Math.min(Math.abs(laneDiff), dt * 7.5);

  // 2. AUTO-DRIVE by default whenever fuel & durability > 0!
  // Holding D/Right boosts to 100% speed; holding A/Left/Space brakes; otherwise auto-cruises smoothly!
  const engagedMonsters = state.monsters.some(
    (m) => m.hp > 0 && m.worldX >= state.distanceMeters - 2 && m.worldX <= state.distanceMeters + 36,
  );
  const effectiveMaxDriveSpeed = engagedMonsters ? Math.min(stats.maxSpeed, 10) : stats.maxSpeed;
  const canDrive = state.vehicle.fuel > 0 && state.vehicle.durability > 0;
  if (!canDrive) {
    state.vehicle.speed = Math.max(0, state.vehicle.speed - 28 * dt);
  } else if (input.brake) {
    state.vehicle.speed = Math.max(0, state.vehicle.speed - 45 * dt);
  } else if (input.accelerate) {
    state.vehicle.speed = Math.min(effectiveMaxDriveSpeed, state.vehicle.speed + 24 * dt);
    if (state.vehicle.speed > effectiveMaxDriveSpeed) {
      state.vehicle.speed = Math.max(effectiveMaxDriveSpeed, state.vehicle.speed - 36 * dt);
    }
  } else {
    // Auto-cruise at 75% of max speed so player never needs to hold gas!
    const autoCruiseSpeed = engagedMonsters
      ? Math.min(effectiveMaxDriveSpeed, 7)
      : Math.max(16, effectiveMaxDriveSpeed * 0.75);
    if (state.vehicle.speed < autoCruiseSpeed) {
      state.vehicle.speed = Math.min(autoCruiseSpeed, state.vehicle.speed + 18 * dt);
    } else if (state.vehicle.speed > autoCruiseSpeed) {
      state.vehicle.speed = Math.max(autoCruiseSpeed, state.vehicle.speed - 14 * dt);
    }
  }

  // Distance progression & Route Zone Fork lifecycle
  state.distanceMeters += state.vehicle.speed * dt;
  const kmNow = Math.floor(state.distanceMeters / 1000);
  if (kmNow > state.lastMilestoneKm) {
    state.lastMilestoneKm = kmNow;
    events.push({ type: 'milestone_reached', km: kmNow });
    pushLog(state, `Đã vượt mốc ${kmNow} km trên cao tốc!`, 'good');
  }

  // Check if a temporary difficulty zone segment has finished -> return to default + permanent baseDifficulty += 1
  if (state.zone.activeZone !== 'highway_default' && state.distanceMeters >= state.zone.zoneEndDistance) {
    const finishedDef = ZONE_DEFS[state.zone.activeZone];
    const bonusNames: string[] = [];
    for (const item of finishedDef.completionBonusItems) {
      const { added } = addItem(state, item.itemId, item.quantity);
      if (added > 0) bonusNames.push(`${added}x ${ITEMS[item.itemId]?.name ?? item.itemId}`);
    }
    if (finishedDef.completionGearTier) {
      const [nextRng, gearDef] = rollGearForChest(state.rngState, finishedDef.completionGearTier);
      state.rngState = nextRng;
      if (gearDef) {
        state.gearBag.push({ uid: `gear_${state.nextEntityId++}`, defId: gearDef.id });
        bonusNames.push(`⚔ ${gearDef.name}`);
      }
    }
    state.zone.activeZone = 'highway_default';
    state.zone.activeTier = null;
    state.zone.tempDifficultyBonus = 0;
    state.zone.rewardMultiplier = 1.0;
    state.zone.baseDifficulty += 1;
    state.zone.nextForkDistance = state.distanceMeters + 1500;
    pushLog(
      state,
      `🏁 Vượt qua ${finishedDef.name}! Thưởng: ${bonusNames.join(', ')}. Trở về Cao tốc (Độ khó gốc -> ${state.zone.baseDifficulty}).`,
      'good',
    );
    events.push({ type: 'milestone_reached', km: state.zone.baseDifficulty });
  } else if (
    state.zone.activeZone === 'highway_default' &&
    state.distanceMeters >= state.zone.nextForkDistance &&
    state.monsters.every((m) => m.hp <= 0)
  ) {
    state.mode = 'route_fork';
    state.vehicle.speed = 0;
    events.push({ type: 'encounter_started', encounterId: 'route_fork' });
    return { state, events };
  }

  // 3. Fuel & Energy simulation (balanced for sustainable highway survival)
  if (state.vehicle.speed > 0.1) {
    const speedRatio = state.vehicle.speed / Math.max(1, stats.maxSpeed);
    const fuelDrain = (0.22 + speedRatio * 0.55) * stats.fuelBurnMultiplier * dt;
    state.vehicle.fuel = Math.max(0, state.vehicle.fuel - fuelDrain);
  }

  // Daytime solar energy recharge + Nighttime kinetic dynamo (powerSolar Lv2+) + Fuel Generator
  const isSunnyDay =
    (state.clock.phase === 'day' || state.clock.phase === 'dawn') &&
    state.weather.activeDisaster !== 'blackout_blood_moon' &&
    state.weather.activeDisaster !== 'extreme_blizzard';
  if (isSunnyDay && stats.solarRechargePerSec > 0) {
    state.vehicle.energy = Math.min(stats.maxEnergy, state.vehicle.energy + stats.solarRechargePerSec * dt);
  }
  // Kinetic wheel dynamo / wind turbine recharges even at night when driving (powerSolar >= 2)
  if (state.vehicle.parts.powerSolar >= 2 && state.vehicle.speed > 4) {
    const kineticGain = 0.45 * (state.vehicle.parts.powerSolar - 1) * dt;
    state.vehicle.energy = Math.min(stats.maxEnergy, state.vehicle.energy + kineticGain);
  }
  // Onboard Fuel-to-Energy Generator (works day & night!)
  if (state.vehicle.generatorOn) {
    if (state.vehicle.fuel <= 0 || state.vehicle.energy >= stats.maxEnergy) {
      state.vehicle.generatorOn = false;
      if (state.vehicle.energy >= stats.maxEnergy) {
        pushLog(state, '⚡ Pin đã sạc đầy 100%, Máy Phát Điện tự động tắt.', 'good');
      } else {
        pushLog(state, '⛽ Hết Xăng! Máy Phát Điện tự động tắt.', 'warn');
      }
    } else {
      state.vehicle.fuel = Math.max(0, state.vehicle.fuel - 0.65 * dt);
      state.vehicle.energy = Math.min(stats.maxEnergy, state.vehicle.energy + 2.8 * dt);
    }
  }

  // AUTO-HEADLIGHTS: automatically turn ON at Dusk/Night/Blackout and OFF during bright Day
  const needsLights =
    state.clock.phase === 'night' ||
    state.clock.phase === 'dusk' ||
    state.weather.activeDisaster === 'blackout_blood_moon';
  state.vehicle.headlightsOn = needsLights && state.vehicle.energy > 0;

  // Energy drain from Headlights & Climate/Energy Shield
  let energyDrain = 0;
  if (state.vehicle.headlightsOn) energyDrain += 0.48;
  if (state.vehicle.climateShieldOn) {
    const dis = state.weather.activeDisaster !== 'none' ? DISASTERS[state.weather.activeDisaster] : null;
    energyDrain += dis ? dis.energyShieldDrainPerSec : 0.7;
  }
  if (energyDrain > 0) {
    const prevPct = state.vehicle.energy / Math.max(1, stats.maxEnergy);
    state.vehicle.energy = Math.max(0, state.vehicle.energy - energyDrain * dt);
    const nextPct = state.vehicle.energy / Math.max(1, stats.maxEnergy);
    if (prevPct > 0.25 && nextPct <= 0.25) {
      pushLog(state, '🔋 CẢNH BÁO PIN YẾU (≤25%)! Nạp Pin hoặc bật ⚙ Máy Phát Điện [G]!', 'danger');
      events.push({ type: 'vital_warning', vital: 'energy' });
    }
    if (state.vehicle.energy <= 0) {
      state.vehicle.headlightsOn = false;
      state.vehicle.climateShieldOn = false;
      pushLog(state, 'CẢNH BÁO: Hết Năng lượng! Đèn pha, Tháp pháo & Khiên đã tắt.', 'danger');
      events.push({ type: 'vital_warning', vital: 'energy' });
    }
  }

  // Mechanic passive hull repair
  const autoRepair = getSquadAutoRepairPerSec(state.squad);
  if (autoRepair > 0 && state.vehicle.durability > 0 && state.vehicle.durability < stats.maxDurability) {
    state.vehicle.durability = Math.min(stats.maxDurability, state.vehicle.durability + autoRepair * dt);
  }

  // 4. World Clock & Extreme Disaster scheduler
  state.clock.timeOfDay += dt / DAY_DURATION_SEC;
  if (state.clock.timeOfDay >= 1) {
    state.clock.timeOfDay -= 1;
    state.clock.day += 1;
    pushLog(state, `--- Bắt đầu Ngày ${state.clock.day} sinh tồn ---`, 'warn');

    // Schedule an Extreme Disaster warning on Day 2+ if none active
    if (
      state.clock.day >= 2 &&
      state.weather.activeDisaster === 'none' &&
      state.weather.upcomingDisaster === 'none'
    ) {
      const [nextRng, idx] = randomInt(state.rngState, 0, DISASTER_TYPES.length - 1);
      state.rngState = nextRng;
      const chosen = DISASTER_TYPES[idx];
      state.weather.upcomingDisaster = chosen;
      state.weather.warningRemainingSec = 14;
      pushLog(state, DISASTERS[chosen].warningText, 'danger');
    }
  }
  state.clock.phase = computePhase(state.clock.timeOfDay);

  // Disaster warning countdown -> activation
  if (state.weather.upcomingDisaster !== 'none') {
    state.weather.warningRemainingSec -= dt;
    if (state.weather.warningRemainingSec <= 0) {
      const activeType = state.weather.upcomingDisaster;
      const def = DISASTERS[activeType];
      state.weather.upcomingDisaster = 'none';
      state.weather.activeDisaster = activeType;
      state.weather.disasterRemainingSec = def.durationSec;
      events.push({ type: 'disaster_started', disaster: activeType });
      pushLog(state, `SIÊU THIÊN TAI ĐỔ BỘ: ${def.name}!`, 'danger');
      if (def.extraMonsterWave) {
        spawnMonsterWave(state, 4, events);
      }
    }
  } else if (state.weather.activeDisaster !== 'none') {
    state.weather.disasterRemainingSec -= dt;
    if (state.weather.disasterRemainingSec <= 0) {
      pushLog(state, `Thiên tai ${DISASTERS[state.weather.activeDisaster].name} đã qua đi.`, 'good');
      state.weather.activeDisaster = 'none';
      state.weather.disasterRemainingSec = 0;
    }
  }

  // 5. Squad Vitals Decay & Extreme Disaster pressure
  const activeDis =
    state.weather.activeDisaster !== 'none' ? DISASTERS[state.weather.activeDisaster] : null;
  const shieldFactor = state.vehicle.climateShieldOn && state.vehicle.energy > 0 ? 0.2 : 1.0;

  const hungerFactor = getSquadHungerDecayFactor(state.squad);
  state.squad.hunger = Math.max(0, state.squad.hunger - 0.2 * hungerFactor * dt);

  const heatThirstMult = activeDis
    ? 1 + (activeDis.thirstMultiplier - 1) * (1 - stats.heatInsulation) * shieldFactor
    : 1;
  state.squad.thirst = Math.max(0, state.squad.thirst - 0.26 * hungerFactor * heatThirstMult * dt);

  const nightCold = state.clock.phase === 'night' ? 0.45 : 0;
  const disasterCold = activeDis ? activeDis.warmthDrainPerSec : 0;
  const netCold = (nightCold + disasterCold) * (1 - stats.warmthInsulation) * shieldFactor;
  if (netCold > 0) {
    state.squad.warmth = Math.max(0, state.squad.warmth - netCold * dt);
  } else {
    state.squad.warmth = Math.min(100, state.squad.warmth + 0.9 * dt);
  }

  if (activeDis && activeDis.durabilityDrainPerSec > 0) {
    const acidMit = activeDis.type === 'extreme_acid_storm' ? 1 - stats.acidResistance : 1;
    const hullDrain = activeDis.durabilityDrainPerSec * acidMit * shieldFactor * dt;
    state.vehicle.durability = Math.max(0, state.vehicle.durability - hullDrain);
  }

  // Starvation / Dehydration / Freezing HP drain
  let hpDrain = 0;
  let deathCause = '';
  if (state.squad.hunger <= 0) {
    hpDrain += 2.2;
    deathCause = 'Tổ đội kiệt sức vì đói.';
  }
  if (state.squad.thirst <= 0) {
    hpDrain += 2.8;
    deathCause = 'Tổ đội kiệt sức vì mất nước.';
  }
  if (state.squad.warmth <= 15) {
    hpDrain += 2.4;
    deathCause = 'Tổ đội đóng băng trong Cực Hàn.';
  }
  if (hpDrain > 0) {
    for (const m of state.squad.members) {
      if (m.hp > 0) m.hp = Math.max(0, m.hp - hpDrain * dt);
    }
  }

  // 6. Highway generation, Obstacle collisions & Chest/Encounter interaction
  if (state.waveWarningSec > 0) {
    state.waveWarningSec = Math.max(0, state.waveWarningSec - dt);
  }
  updateHighwayGeneration(state, events);

  // Reinforce active Zombie Horde until kill quota is reached!
  if (state.horde?.active) {
    state.horde.nextSpawnSec -= dt;
    const remainingNeeded = state.horde.targetKills - state.horde.killed;
    const aliveNonBoss = state.monsters.filter((m) => m.hp > 0 && !m.isBoss).length;
    if (state.horde.nextSpawnSec <= 0 && aliveNonBoss < 5 && remainingNeeded > aliveNonBoss) {
      const toSpawn = Math.min(3, remainingNeeded - aliveNonBoss);
      spawnMonsterWave(state, toSpawn, events);
      state.horde.nextSpawnSec = 3.2;
    }
  }

  for (const ent of state.entities) {
    if (ent.consumed) continue;
    const dist = Math.abs(ent.worldX - state.distanceMeters);

    if (ent.kind === 'obstacle' && dist < 3.6 && Math.abs(ent.lane - state.vehicle.laneOffsetY) < 0.5) {
      ent.consumed = true;
      const rawDmg = ent.subType === 'barricade' ? 22 : ent.subType === 'wreck' ? 18 : 12;
      const dmg = Math.max(3, Math.round(rawDmg * (1 - stats.armor)));
      state.vehicle.durability = Math.max(0, state.vehicle.durability - dmg);
      state.vehicle.speed = Math.max(0, state.vehicle.speed * 0.45);
      events.push({ type: 'collision', damage: dmg, obstacleType: ent.subType });
      pushLog(state, `Va chạm chướng ngại vật! Xe mất ${dmg} Độ bền.`, 'warn');
    }

    // EXTREME DISASTER LOCKDOWN: Cannot leave the vehicle to scavenge, siphon, charge, or explore while a disaster is active!
    const activeDisaster = state.weather.activeDisaster;
    if (
      activeDisaster !== 'none' &&
      dist <= 10 &&
      (ent.kind === 'chest' ||
        ent.kind === 'wreck_siphon' ||
        ent.kind === 'power_node' ||
        ent.kind === 'encounter' ||
        ent.kind === 'minimap')
    ) {
      ent.consumed = true;
      const disName = DISASTERS[activeDisaster].name;
      if (ent.kind === 'minimap') {
        // Reschedule the 3km Map right after the disaster passes so it isn't permanently lost
        state.nextMiniMapDistance = Math.min(state.nextMiniMapDistance, state.distanceMeters + 450);
        pushLog(
          state,
          `⛈ ${disName}! Không thể rời xe vào Bản Đồ lúc này — Bản đồ mới sẽ xuất hiện sau khi thiên tai kết thúc.`,
          'warn',
        );
      } else {
        pushLog(
          state,
          `⛈ ${disName}! Không thể ra khỏi xe lục soát nguyên liệu ven đường — Hãy đợi hết thiên tai!`,
          'warn',
        );
      }
      break;
    }

    // AUTO-COLLECT Supply Chests & AUTO-OPEN Landmark Encounters (only when weather allows leaving the vehicle!)
    if (dist <= 10 && ent.kind === 'chest') {
      ent.consumed = true;
      const tier = ent.subType as ChestTier;
      const loot = rollChestLoot(state, tier);
      const summary: string[] = [];
      for (const item of loot) {
        const scaledQty = Math.max(1, Math.round(item.quantity * state.zone.rewardMultiplier));
        const label = collectLootItem(state, item.itemId, scaledQty, 0.8);
        if (label) {
          summary.push(label);
        }
      }
      // Bonus roll for Hero Equipment inside Supply Chests
      const [nextRng, gearDef] = rollGearForChest(state.rngState, tier);
      state.rngState = nextRng;
      if (gearDef) {
        state.gearBag.push({ uid: `gear_${state.nextEntityId++}`, defId: gearDef.id });
        summary.push(`⚔ ${gearDef.name}`);
      }
      state.stats.chestsOpened += 1;
      events.push({ type: 'chest_opened', tier, items: loot });
      pushLog(
        state,
        `📦 Tự động nhận ${LOOT_TABLES[tier].label}: ${summary.length > 0 ? summary.join(', ') : 'Kho đầy!'}`,
        'good',
      );
      break;
    }

    if (dist <= 10 && ent.kind === 'wreck_siphon') {
      ent.consumed = true;
      const fuelGain = Math.round(18 * state.zone.rewardMultiplier);
      state.vehicle.fuel = Math.min(stats.maxFuel, state.vehicle.fuel + fuelGain);
      addItem(state, 'scrap_metal', 2);
      events.push({ type: 'chest_opened', tier: 'wood', items: [{ itemId: 'scrap_metal', quantity: 2 }] });
      pushLog(state, `⛽ Hút xăng từ xác xe ven đường: +${fuelGain} Xăng & 2x Sắt Phế Liệu!`, 'good');
      break;
    }

    if (dist <= 10 && ent.kind === 'power_node') {
      ent.consumed = true;
      const energyGain = Math.round(24 * state.zone.rewardMultiplier);
      state.vehicle.energy = Math.min(stats.maxEnergy, state.vehicle.energy + energyGain);
      addItem(state, 'battery_pack', 1);
      events.push({ type: 'chest_opened', tier: 'iron', items: [{ itemId: 'battery_pack', quantity: 1 }] });
      pushLog(state, `⚡ Sạc nhanh từ Trạm Điện ven đường: +${energyGain} Năng lượng & 1x Pin!`, 'good');
      break;
    }

    if (dist <= 10 && ent.kind === 'encounter') {
      ent.consumed = true;
      startEncounter(state, ent.subType, events, ent.id);
      break;
    }

    if (dist <= 10 && ent.kind === 'minimap') {
      ent.consumed = true;
      startMiniMapOffer(state, ent.subType, events);
      break;
    }
  }

  // 7. Combat (Monsters, Ramming, Roof Turret, Marksman Heroes, Bosses)
  stepCombat(state, dt, events);

  // 8. Check Game Over
  const aliveCount = state.squad.members.filter((m) => m.hp > 0).length;
  if (aliveCount === 0) {
    state.mode = 'gameover';
    state.stats.deathReason = deathCause || 'Toàn bộ tổ đội đã gục ngã trên đường cao tốc.';
    events.push({ type: 'game_over', reason: state.stats.deathReason });
  }

  checkStarterMissions(state, events);
  return { state, events };
}

function checkStarterMissions(state: GameState, events: SimEvent[]): void {
  let mission = getActiveStarterMission(state);
  while (mission && mission.isCompleted(state)) {
    state.completedMissionIds.push(mission.id);
    const rewardNames: string[] = [];
    for (const r of mission.rewardItems) {
      const { added } = addItem(state, r.itemId, r.quantity);
      if (added > 0) rewardNames.push(`${added}x ${ITEMS[r.itemId]?.name ?? r.itemId}`);
    }
    pushLog(state, `🏆 Hoàn thành NV: ${mission.title}! Thưởng: ${rewardNames.join(', ')}`, 'good');
    events.push({ type: 'chest_opened', tier: 'iron', items: mission.rewardItems });
    mission = getActiveStarterMission(state);
  }
}

export function dispatchAction(state: GameState, action: PlayerAction): SimStepResult {
  const events: SimEvent[] = [];

  switch (action.type) {
    case 'DROP_ITEM': {
      if (removeItems(state, [{ itemId: action.itemId, quantity: 1 }])) {
        pushLog(state, `🗑 Đã bỏ 1x ${ITEMS[action.itemId]?.name ?? action.itemId} để trống kho.`, 'info');
      }
      break;
    }
    case 'SET_PAUSED': {
      if (state.mode === 'driving' && action.paused) state.mode = 'paused';
      else if (state.mode === 'paused' && !action.paused) state.mode = 'driving';
      break;
    }
    case 'TOGGLE_HEADLIGHTS': {
      if (state.vehicle.energy <= 0 && !state.vehicle.headlightsOn) {
        pushLog(state, 'Không đủ Năng lượng để bật Đèn pha!', 'warn');
      } else {
        state.vehicle.headlightsOn = !state.vehicle.headlightsOn;
      }
      break;
    }
    case 'TOGGLE_CLIMATE_SHIELD': {
      if (state.vehicle.energy <= 0 && !state.vehicle.climateShieldOn) {
        pushLog(state, 'Không đủ Năng lượng để bật Sưởi / Khiên Thiên Tai!', 'warn');
      } else {
        state.vehicle.climateShieldOn = !state.vehicle.climateShieldOn;
        pushLog(
          state,
          state.vehicle.climateShieldOn
            ? 'Đã kích hoạt Hệ thống Sưởi / Khiên Năng Lượng!'
            : 'Đã tắt Hệ thống Sưởi / Khiên Năng Lượng.',
          'info',
        );
      }
      break;
    }
    case 'TOGGLE_GENERATOR': {
      if (state.vehicle.fuel <= 0 && !state.vehicle.generatorOn) {
        pushLog(state, 'Không đủ Xăng để chạy Máy Phát Điện!', 'warn');
      } else {
        state.vehicle.generatorOn = !state.vehicle.generatorOn;
        pushLog(
          state,
          state.vehicle.generatorOn
            ? '⚙ Đã bật Máy Phát Điện (đổi Xăng -> Năng lượng cả ngày lẫn đêm)!'
            : '⚙ Đã tắt Máy Phát Điện.',
          'info',
        );
      }
      break;
    }
    case 'USE_ITEM': {
      const msg = useItem(state, action.itemId, action.targetHeroId);
      if (msg) pushLog(state, msg, 'good');
      break;
    }
    case 'CRAFT_RECIPE': {
      const res = craftRecipe(state, action.recipeId);
      pushLog(state, res.message, res.ok ? 'good' : 'warn');
      break;
    }
    case 'UPGRADE_VEHICLE_PART': {
      const res = upgradeVehiclePart(state, action.partKey, events);
      pushLog(state, res.message, res.ok ? 'good' : 'warn');
      break;
    }
    case 'EVOLVE_CHASSIS': {
      const res = evolveChassis(state, events);
      pushLog(state, res.message, res.ok ? 'good' : 'warn');
      break;
    }
    case 'RECRUIT_HERO': {
      const res = recruitHero(state, action.heroTemplateId, events, action.replaceMemberId);
      pushLog(state, res.message, res.ok ? 'good' : 'warn');
      break;
    }
    case 'BROADCAST_SOS_RECRUIT': {
      const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
      if (state.squad.members.length >= stats.seatCapacity) {
        pushLog(state, `Xe đã đầy ${stats.seatCapacity} vị trí! Hãy nâng cấp khung gầm để mở thêm ghế.`, 'warn');
      } else if (state.vehicle.energy < 15) {
        pushLog(state, 'Cần 15 Năng lượng để phát sóng SOS chiêu mộ anh hùng.', 'warn');
      } else {
        state.vehicle.energy = Math.max(0, state.vehicle.energy - 15);
        const heroId = pickRecruitableHeroId(state);
        const res = recruitHero(state, heroId, events);
        pushLog(state, res.message, res.ok ? 'good' : 'warn');
      }
      break;
    }
    case 'DISMISS_HERO': {
      const res = dismissHero(state, action.memberId);
      pushLog(state, res.message, res.ok ? 'info' : 'warn');
      break;
    }
    case 'EQUIP_GEAR': {
      const res = equipGear(state, action.heroId, action.gearUid);
      pushLog(state, res.message, res.ok ? 'good' : 'warn');
      break;
    }
    case 'UNEQUIP_GEAR': {
      const res = unequipGear(state, action.heroId, action.slot);
      pushLog(state, res.message, res.ok ? 'info' : 'warn');
      break;
    }
    case 'USE_HERO_SKILL': {
      const res = useHeroActiveSkill(state, action.heroId);
      pushLog(state, res.message, res.ok ? 'good' : 'warn');
      break;
    }
    case 'ABSORB_ENERGY_CRYSTAL': {
      const res = absorbEnergyCrystal(state, action.heroId);
      pushLog(state, res.message, res.ok ? 'good' : 'warn');
      break;
    }
    case 'SET_HERO_POSITION': {
      const res = setHeroPosition(state, action.heroId, action.position);
      pushLog(state, res.message, res.ok ? 'info' : 'warn');
      break;
    }
    case 'RESOLVE_ENCOUNTER': {
      const res = resolveEncounterChoice(state, action.choiceId, events);
      pushLog(state, res.message, res.tone);
      break;
    }
    case 'ENTER_MINIMAP': {
      enterMiniMap(state);
      break;
    }
    case 'MINIMAP_MOVE': {
      const res = moveInMiniMap(state, action.dx, action.dy, events);
      if (res.message) pushLog(state, res.message, 'good');
      break;
    }
    case 'MINIMAP_CHOICE': {
      const res = resolveMiniMapChoice(state, action.choiceId, events);
      pushLog(state, res.message, res.tone);
      break;
    }
    case 'LEAVE_MINIMAP': {
      leaveMiniMap(state);
      break;
    }
    case 'CHOOSE_ROUTE_ZONE': {
      const def = ZONE_BY_TIER[action.tier];
      if (!def) break;
      state.zone.activeZone = def.id;
      state.zone.activeTier = action.tier;
      state.zone.tempDifficultyBonus = def.difficultyDelta;
      state.zone.rewardMultiplier = def.rewardMultiplier;
      state.zone.zoneEndDistance = state.distanceMeters + def.segmentLengthMeters;
      state.mode = 'driving';
      const totalDiff = state.zone.baseDifficulty + state.zone.tempDifficultyBonus;
      pushLog(
        state,
        `🗺 Tiến vào ${def.name} (${def.segmentLengthMeters}m) · Độ khó ${totalDiff} (+${def.difficultyDelta}) · Thưởng x${def.rewardMultiplier}!`,
        action.tier === 'hard' ? 'danger' : action.tier === 'medium' ? 'warn' : 'good',
      );
      if (action.tier === 'medium') {
        spawnMonsterWave(state, 2, events);
      } else if (action.tier === 'hard') {
        spawnMonsterWave(state, 3, events);
      }
      break;
    }
    case 'EMERGENCY_SCAVENGE': {
      if (state.weather.activeDisaster !== 'none') {
        const disName = DISASTERS[state.weather.activeDisaster].name;
        pushLog(
          state,
          `🔒 Không thể rời xe tìm nguyên liệu trong lúc ${disName}! Hãy bật Khiên [K] và đợi hết thiên tai (${Math.ceil(state.weather.disasterRemainingSec)}s).`,
          'danger',
        );
        break;
      }
      if (state.vehicle.fuel > 0 && state.vehicle.durability > 0) {
        pushLog(state, 'Chỉ cần tìm xăng/sửa khẩn cấp khi xe hết xăng hoặc hỏng giữa đường.', 'info');
      } else {
        const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
        const nearbyWreck = state.entities.find(
          (e) =>
            !e.consumed &&
            Math.abs(e.worldX - state.distanceMeters) <= 40 &&
            (e.kind === 'wreck_siphon' || (e.kind === 'obstacle' && e.subType === 'wreck')),
        );
        if (nearbyWreck) {
          nearbyWreck.consumed = true;
          state.vehicle.fuel = Math.min(stats.maxFuel, state.vehicle.fuel + 24);
          state.vehicle.durability = Math.min(stats.maxDurability, state.vehicle.durability + 18);
          state.squad.hunger = Math.max(0, state.squad.hunger - 6);
          state.squad.thirst = Math.max(0, state.squad.thirst - 8);
          pushLog(state, '⛽ Hút xăng & tháo phụ tùng từ xác xe gần đó (+24 Xăng, +18 Độ bền)!', 'good');
        } else {
          // Stranded with no car nearby: send squad on foot with real monster ambush risk!
          state.squad.hunger = Math.max(0, state.squad.hunger - 14);
          state.squad.thirst = Math.max(0, state.squad.thirst - 16);
          const [r1, roll] = randomInt(state.rngState, 1, 100);
          state.rngState = r1;
          state.vehicle.fuel = Math.min(stats.maxFuel, state.vehicle.fuel + 16);
          state.vehicle.durability = Math.min(stats.maxDurability, state.vehicle.durability + 14);
          if (roll <= 40) {
            const alive = state.squad.members.filter((m) => m.hp > 0);
            if (alive.length > 0) {
              const [r2, idx] = randomInt(state.rngState, 0, alive.length - 1);
              state.rngState = r2;
              const victim = alive[idx];
              victim.hp = Math.max(0, victim.hp - 18);
              if (victim.hp <= 0) {
                pushLog(
                  state,
                  `☠ Đi bộ tìm xăng bị quái phục kích! ${victim.name} ĐÃ TỬ VONG! (+16 Xăng, +14 Độ bền)`,
                  'danger',
                );
                if (!victim.isLeader) {
                  state.squad.members = state.squad.members.filter((m) => m.id !== victim.id);
                }
              } else {
                pushLog(
                  state,
                  `⚠ Đi bộ tìm xăng bị quái tập kích (${victim.name} -18 HP), vẫn mang về +16 Xăng & +14 Độ bền!`,
                  'danger',
                );
              }
              if (state.squad.members.every((m) => m.hp <= 0)) {
                state.mode = 'gameover';
                state.stats.deathReason = 'Tổ đội tử vong khi đi bộ tìm xăng giữa cao tốc.';
                events.push({ type: 'game_over', reason: state.stats.deathReason });
              }
            }
          } else {
            pushLog(state, '🚶 Đi bộ dọc cao tốc tìm được ít xăng dự phòng (+16 Xăng, +14 Độ bền, -Đói/Khát).', 'warn');
          }
        }
      }
      break;
    }
  }

  checkStarterMissions(state, events);
  return { state, events };
}
