import { CHASSIS_TIERS } from '../data/chassis';
import { DISASTERS } from '../data/disasters';
import { ENCOUNTERS } from '../data/encounters';
import { HERO_TEMPLATES } from '../data/heroes';
import { ITEMS } from '../data/items';
import { LOOT_TABLES } from '../data/lootTables';
import { getActiveStarterMission, getMissionQuickAction } from '../data/missions';
import { RECIPES } from '../data/recipes';
import { PART_KEYS, VEHICLE_PARTS } from '../data/vehicleParts';
import { ZONE_DEFS } from '../data/zones';
import { getItemCount, hasItems } from './inventory';
import { getSquadCraftDiscount } from './squad';
import type { ChassisLevel, ChestTier, GameState, MonsterEntity, RoadEntity } from './types';
import { getEffectiveVehicleStats, getTotalPartLevels } from './vehicleStats';

export function getNearbyInteractable(state: GameState): RoadEntity | null {
  let best: RoadEntity | null = null;
  let bestDist = Infinity;
  for (const ent of state.entities) {
    if (ent.consumed) continue;
    if (ent.kind !== 'chest' && ent.kind !== 'encounter') continue;
    const dist = Math.abs(ent.worldX - state.distanceMeters);
    if (dist <= 16 && dist < bestDist) {
      bestDist = dist;
      best = ent;
    }
  }
  return best;
}

export function getInteractLabel(ent: RoadEntity): string {
  if (ent.kind === 'chest') {
    const label = LOOT_TABLES[ent.subType as ChestTier]?.label ?? 'Rương Tiếp Tế';
    return `[E] Mở ${label}`;
  }
  const title = ENCOUNTERS[ent.subType]?.title ?? 'Sự kiện ven đường';
  return `[E] Khám phá: ${title}`;
}

export function getActiveBoss(state: GameState): MonsterEntity | null {
  return state.monsters.find((m) => m.isBoss && m.hp > 0) ?? null;
}

export function getPartUpgradeStatuses(state: GameState) {
  const chassis = CHASSIS_TIERS[state.vehicle.chassisLevel];
  const discount = getSquadCraftDiscount(state.squad);

  return PART_KEYS.map((key) => {
    const track = VEHICLE_PARTS[key];
    const currentLevel = state.vehicle.parts[key];
    const isMax = currentLevel >= 5;
    const lockedByChassis = !isMax && currentLevel >= chassis.maxPartLevelAllowed;
    const nextTier = !isMax ? track.tiers[currentLevel] : null;
    const canAfford = nextTier ? hasItems(state, nextTier.cost, discount) : false;

    return {
      key,
      name: track.name,
      description: track.description,
      currentLevel,
      nextTier,
      isMax,
      lockedByChassis,
      canUpgrade: !isMax && !lockedByChassis && canAfford,
      discount,
    };
  });
}

export function getNextChassisEvolution(state: GameState) {
  if (state.vehicle.chassisLevel >= 6) return null;
  const nextLevel = (state.vehicle.chassisLevel + 1) as ChassisLevel;
  const nextChassis = CHASSIS_TIERS[nextLevel];
  const totalParts = getTotalPartLevels(state.vehicle);
  const discount = getSquadCraftDiscount(state.squad);
  const cost = nextChassis.evolutionCost ?? [];
  const meetsParts = totalParts >= nextChassis.minTotalPartLevels;
  const canAfford = hasItems(state, cost, discount);

  return {
    nextChassis,
    totalParts,
    meetsParts,
    canAfford,
    canEvolve: meetsParts && canAfford,
    discount,
  };
}

export function getCraftableRecipes(state: GameState) {
  const discount = getSquadCraftDiscount(state.squad);
  return RECIPES.map((recipe) => {
    const meetsChassis = state.vehicle.chassisLevel >= recipe.requiredChassisLevel;
    const canAfford = hasItems(state, recipe.ingredients, discount);
    return {
      recipe,
      meetsChassis,
      canAfford,
      canCraft: meetsChassis && canAfford,
      discount,
    };
  });
}

export function getHudViewModel(state: GameState) {
  const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
  const chassis = CHASSIS_TIERS[state.vehicle.chassisLevel];
  const aliveHeroes = state.squad.members.filter((m) => m.hp > 0);
  const totalHp = aliveHeroes.reduce((s, m) => s + m.hp, 0);
  const totalMaxHp = Math.max(1, aliveHeroes.reduce((s, m) => s + m.maxHp, 0));

  const phaseLabels = {
    dawn: 'Bình Minh',
    day: 'Ban Ngày',
    dusk: 'Hoàng Hôn',
    night: 'Ban Đêm',
  } as const;

  const blockingMonsters = state.monsters.filter(
    (m) => m.hp > 0 && m.worldX >= state.distanceMeters - 2 && m.worldX <= state.distanceMeters + 36,
  ).length;

  const energyPctNow = Math.round((state.vehicle.energy / Math.max(1, stats.maxEnergy)) * 100);
  let alertBanner = '';
  if (state.horde?.active) {
    alertBanner = `🧟 ĐỔ BỘ BẦY ZOMBIE: Đã hạ ${state.horde.killed}/${state.horde.targetKills} (Giết đủ để nhận 💎 Tinh Thể!)`;
  } else if (blockingMonsters > 0) {
    alertBanner = `⚔ GIAO CHIẾN BẮT BUỘC: Còn ${blockingMonsters} quái chắn đường!`;
  } else if (energyPctNow <= 25) {
    alertBanner = `🔋 PIN YẾU (${energyPctNow}%)! Bấm ⚡ nạp Pin hoặc bật ⚙ Máy Phát [G]!`;
  } else if (state.weather.activeDisaster !== 'none') {
    const d = DISASTERS[state.weather.activeDisaster];
    alertBanner = `⛈ ${d.name} (${Math.ceil(state.weather.disasterRemainingSec)}s) · 🔒 KHÔNG THỂ RỜI XE LỤC SOÁT`;
  } else if (state.weather.upcomingDisaster !== 'none') {
    const d = DISASTERS[state.weather.upcomingDisaster];
    alertBanner = `⏳ Sắp có ${d.name} (${Math.ceil(state.weather.warningRemainingSec)}s)`;
  } else if (state.waveWarningSec > 0) {
    alertBanner = '🚨 CẢNH BÁO: Đợt quái vật sắp chặn đường!';
  }

  const zoneDef = ZONE_DEFS[state.zone.activeZone];
  const totalDiff = state.zone.baseDifficulty + state.zone.tempDifficultyBonus;
  const distToMapKm = Math.max(0, (state.nextMiniMapDistance - state.distanceMeters) / 1000).toFixed(1);
  const zoneText =
    state.zone.activeZone === 'highway_default'
      ? `${zoneDef.shortName} · Khó: ${totalDiff} · Ngã rẽ: ${Math.max(0, Math.ceil(state.zone.nextForkDistance - state.distanceMeters))}m · 🗺 Map: ${distToMapKm}km`
      : `${zoneDef.shortName} · Khó: ${totalDiff} · x${state.zone.rewardMultiplier} · Còn ${Math.max(0, Math.ceil(state.zone.zoneEndDistance - state.distanceMeters))}m · 🗺 Map: ${distToMapKm}km`;

  const partStatuses = getPartUpgradeStatuses(state);
  const canUpgradeAnyPart = partStatuses.some((p) => p.canUpgrade);
  const nextEvo = getNextChassisEvolution(state);
  let evoTrackerText = '👑 Đã đạt Pháo Đài Cấp 6';
  let evoReady = false;
  if (nextEvo) {
    evoReady = nextEvo.canEvolve;
    if (evoReady) {
      evoTrackerText = `✨ ĐỦ TIẾN HÓA -> ${nextEvo.nextChassis.shortName}!`;
    } else {
      const missingParts = Math.max(0, nextEvo.nextChassis.minTotalPartLevels - nextEvo.totalParts);
      const costSummary = (nextEvo.nextChassis.evolutionCost ?? [])
        .map((c) => {
          const need = Math.max(1, Math.ceil(c.quantity * (1 - nextEvo.discount)));
          const have = getItemCount(state, c.itemId);
          const shortItem = ITEMS[c.itemId]?.name.split(' ')[0] ?? c.itemId;
          return `${shortItem} ${have}/${need}`;
        })
        .join(' · ');
      evoTrackerText = `🚀 ${nextEvo.nextChassis.shortName}: Độ ${nextEvo.totalParts}/${nextEvo.nextChassis.minTotalPartLevels}${missingParts > 0 ? '' : '✓'} · ${costSummary}`;
    }
  }

  const roleIcon: Record<string, string> = {
    vanguard: '🛡',
    marksman: '🎯',
    mechanic: '🔧',
    medic_chef: '❤',
    scout: '⚡',
    scientist: '🧪',
  };
  const heroSkills = aliveHeroes.map((h, idx) => {
    const tpl = HERO_TEMPLATES[h.templateId];
    return {
      heroId: h.id,
      hotkey: idx + 1,
      shortName: h.name.split(' ')[0],
      icon: roleIcon[h.role] ?? '⚡',
      skillName: tpl?.skillName ?? 'Kỹ năng',
      cooldownSec: Math.ceil(h.skillCooldownSec),
      ready: h.skillCooldownSec <= 0,
    };
  });

  const activeMissionDef = getActiveStarterMission(state);
  const missionQuickAction = getMissionQuickAction(state);
  const activeMission = activeMissionDef
    ? {
        title: activeMissionDef.title,
        hint: activeMissionDef.hint,
        rewardText: activeMissionDef.rewardItems
          .map((r) => `+${r.quantity}x ${ITEMS[r.itemId]?.name ?? r.itemId}`)
          .join(', '),
        quickAction: missionQuickAction,
      }
    : null;

  return {
    kmText: `${(state.distanceMeters / 1000).toFixed(2)} km`,
    dayText: `Ngày ${state.clock.day} · ${phaseLabels[state.clock.phase]}${state.vehicle.headlightsOn ? ' · 💡Đèn AUTO' : ''}`,
    chassisText: `Cấp ${chassis.level}: ${chassis.shortName}`,
    squadText: `Đội: ${aliveHeroes.length}/${stats.seatCapacity}`,
    heroSkills,
    activeMission,
    zoneText,
    zoneColor: zoneDef.badgeColor,
    cargoUsed: state.inventory.slots.length,
    cargoMax: stats.cargoSlots,
    gearCount: state.gearBag.length,
    resources: {
      fuelCan: getItemCount(state, 'fuel_can'),
      water: getItemCount(state, 'water_bottle'),
      food: getItemCount(state, 'canned_food') + getItemCount(state, 'hot_ration'),
      battery: getItemCount(state, 'battery_pack') + getItemCount(state, 'energy_core'),
      wood: getItemCount(state, 'wood_plank'),
      scrap: getItemCount(state, 'scrap_metal'),
      electronics: getItemCount(state, 'electronics'),
      alloy: getItemCount(state, 'alloy_plate'),
      crystal: getItemCount(state, 'energy_crystal'),
      blueprint: getItemCount(state, 'chassis_blueprint'),
    },
    canUpgradeAnyPart,
    evoReady,
    evoTrackerText,
    hpPct: Math.round((totalHp / totalMaxHp) * 100),
    hungerPct: Math.round(state.squad.hunger),
    thirstPct: Math.round(state.squad.thirst),
    warmthPct: Math.round(state.squad.warmth),
    fuelPct: Math.round((state.vehicle.fuel / Math.max(1, stats.maxFuel)) * 100),
    energyPct: Math.round((state.vehicle.energy / Math.max(1, stats.maxEnergy)) * 100),
    durabilityPct: Math.round((state.vehicle.durability / Math.max(1, stats.maxDurability)) * 100),
    speedKmh: Math.round(state.vehicle.speed * 3.6),
    alertBanner,
    needsEmergency: state.vehicle.fuel <= 0 || state.vehicle.durability <= 0,
    hasNearbyWreck: state.entities.some(
      (e) =>
        !e.consumed &&
        Math.abs(e.worldX - state.distanceMeters) <= 40 &&
        (e.kind === 'wreck_siphon' || (e.kind === 'obstacle' && e.subType === 'wreck')),
    ),
  };
}
