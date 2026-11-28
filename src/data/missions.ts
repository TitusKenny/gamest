import { CHASSIS_TIERS } from './chassis';
import { PART_KEYS, VEHICLE_PARTS } from './vehicleParts';
import { getItemCount, hasItems } from '../sim/inventory';
import { getSquadCraftDiscount } from '../sim/squad';
import type { ChassisLevel, GameState, ItemStack, PlayerAction } from '../sim/types';
import { getEffectiveVehicleStats, getTotalPartLevels } from '../sim/vehicleStats';

export interface StarterMissionDef {
  id: string;
  title: string;
  hint: string;
  rewardItems: ItemStack[];
  isCompleted: (state: GameState) => boolean;
}

export const STARTER_MISSIONS: StarterMissionDef[] = [
  {
    id: 'm1_upgrade_cabin',
    title: 'Độ Khoang Hàng Bậc 1 (Mở thêm +3 ô kho)',
    hint: 'Mở Xưởng Độ Xe [U] -> Nâng Khoang Hàng & Cabin lên Lv.1',
    rewardItems: [
      { itemId: 'scrap_metal', quantity: 4 },
      { itemId: 'wood_plank', quantity: 3 },
      { itemId: 'fuel_can', quantity: 1 },
    ],
    isCompleted: (s) => s.vehicle.parts.cargoCabin >= 1,
  },
  {
    id: 'm2_two_parts',
    title: 'Độ thêm 1 linh kiện xe (Đạt tổng 2 bậc linh kiện)',
    hint: 'Mở Xưởng Độ Xe [U] -> Nâng Tháp Pháo / Cản Gai / Pin / Động Cơ',
    rewardItems: [
      { itemId: 'scrap_metal', quantity: 5 },
      { itemId: 'electronics', quantity: 3 },
      { itemId: 'wood_plank', quantity: 3 },
    ],
    isCompleted: (s) => getTotalPartLevels(s.vehicle) >= 2,
  },
  {
    id: 'm3_evolve_pickup',
    title: 'Tiến hóa lên Xe Bán Tải Độ (Cấp 2 · 3 ghế)',
    hint: 'Mở Xưởng Độ Xe [U] -> Bấm Tiến Hóa lên Cấp 2',
    rewardItems: [
      { itemId: 'chassis_blueprint', quantity: 1 },
      { itemId: 'alloy_plate', quantity: 2 },
      { itemId: 'fuel_can', quantity: 2 },
    ],
    isCompleted: (s) => s.vehicle.chassisLevel >= 2,
  },
  {
    id: 'm4_recruit_hero',
    title: 'Chiêu mộ Anh Hùng thứ 2 vào Tổ Đội',
    hint: 'Mở Tổ Đội [H] -> Bấm Phát SOS Chiêu Mộ (15⚡) hoặc cứu SOS ven đường',
    rewardItems: [
      { itemId: 'battery_pack', quantity: 2 },
      { itemId: 'water_bottle', quantity: 3 },
    ],
    isCompleted: (s) => s.squad.members.length >= 2,
  },
  {
    id: 'm5_clear_minimap',
    title: 'Hoàn thành 1 Map Nhỏ / Sự Kiện ven đường',
    hint: 'Tham gia Làng Mạc, Hang Quái, Hầm Giải Đố hoặc Bệnh Viện Ma',
    rewardItems: [
      { itemId: 'energy_core', quantity: 1 },
      { itemId: 'alloy_plate', quantity: 3 },
    ],
    isCompleted: (s) => s.stats.encountersResolved >= 1,
  },
  {
    id: 'm6_evolve_truck',
    title: 'Tiến hóa lên Xe Tải Bọc Thép (Cấp 3 · 4 ghế)',
    hint: 'Đạt tổng 5 bậc linh kiện & Tiến Hóa lên Cấp 3 trong Xưởng Độ Xe [U]',
    rewardItems: [
      { itemId: 'chassis_blueprint', quantity: 1 },
      { itemId: 'monster_core', quantity: 3 },
    ],
    isCompleted: (s) => s.vehicle.chassisLevel >= 3,
  },
];

export function getActiveStarterMission(state: GameState): StarterMissionDef | null {
  for (const m of STARTER_MISSIONS) {
    if (!state.completedMissionIds.includes(m.id)) return m;
  }
  return null;
}

export interface MissionQuickAction {
  label: string;
  action: PlayerAction;
}

export function getMissionQuickAction(state: GameState): MissionQuickAction | null {
  const mission = getActiveStarterMission(state);
  if (!mission) return null;

  const discount = getSquadCraftDiscount(state.squad);
  const chassis = CHASSIS_TIERS[state.vehicle.chassisLevel];

  if (mission.id === 'm1_upgrade_cabin') {
    const lv = state.vehicle.parts.cargoCabin;
    const tier = VEHICLE_PARTS.cargoCabin.tiers[lv];
    if (tier && lv < chassis.maxPartLevelAllowed && hasItems(state, tier.cost, discount)) {
      return {
        label: '⚡ Độ Khoang Hàng Lv.1 Ngay!',
        action: { type: 'UPGRADE_VEHICLE_PART', partKey: 'cargoCabin' },
      };
    }
    return null;
  }

  if (mission.id === 'm2_two_parts') {
    for (const key of PART_KEYS) {
      const lv = state.vehicle.parts[key];
      const tier = VEHICLE_PARTS[key].tiers[lv];
      if (tier && lv < chassis.maxPartLevelAllowed && hasItems(state, tier.cost, discount)) {
        return {
          label: `⚡ Độ ${VEHICLE_PARTS[key].name.split('&')[0].trim()} Ngay!`,
          action: { type: 'UPGRADE_VEHICLE_PART', partKey: key },
        };
      }
    }
    return null;
  }

  if (mission.id === 'm3_evolve_pickup' || mission.id === 'm6_evolve_truck') {
    if (state.vehicle.chassisLevel < 6) {
      const nextLv = (state.vehicle.chassisLevel + 1) as ChassisLevel;
      const nextChassis = CHASSIS_TIERS[nextLv];
      const totalParts = getTotalPartLevels(state.vehicle);
      if (
        totalParts >= nextChassis.minTotalPartLevels &&
        hasItems(state, nextChassis.evolutionCost ?? [], discount)
      ) {
        return {
          label: `🚀 Tiến Hóa ${nextChassis.shortName} Ngay!`,
          action: { type: 'EVOLVE_CHASSIS' },
        };
      }
    }
    return null;
  }

  if (mission.id === 'm4_recruit_hero') {
    const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
    if (state.squad.members.length < stats.seatCapacity && state.vehicle.energy >= 15) {
      return {
        label: '📡 Gọi SOS Anh Hùng Ngay! (15⚡)',
        action: { type: 'BROADCAST_SOS_RECRUIT' },
      };
    }
    return null;
  }

  return null;
}

/**
 * Returns the set of itemIds still missing for the current active Starter Mission (or next chassis evolution).
 */
export function getMissingMissionItemIds(state: GameState): Set<string> {
  const missing = new Set<string>();
  const mission = getActiveStarterMission(state);
  const discount = getSquadCraftDiscount(state.squad);

  const collectMissing = (costs: readonly ItemStack[]) => {
    for (const c of costs) {
      const need = Math.max(1, Math.ceil(c.quantity * (1 - discount)));
      if (getItemCount(state, c.itemId) < need) {
        missing.add(c.itemId);
      }
    }
  };

  if (mission?.id === 'm1_upgrade_cabin') {
    const tier = VEHICLE_PARTS.cargoCabin.tiers[state.vehicle.parts.cargoCabin];
    if (tier) collectMissing(tier.cost);
    return missing;
  }

  if (mission?.id === 'm2_two_parts') {
    const preferred = VEHICLE_PARTS.roofTurret.tiers[state.vehicle.parts.roofTurret] ??
      VEHICLE_PARTS.armorBumper.tiers[state.vehicle.parts.armorBumper];
    if (preferred) collectMissing(preferred.cost);
    return missing;
  }

  // For evolution missions (or after starter missions), prioritize next chassis evolution materials
  if (state.vehicle.chassisLevel < 6) {
    const nextLv = (state.vehicle.chassisLevel + 1) as ChassisLevel;
    const nextChassis = CHASSIS_TIERS[nextLv];
    collectMissing(nextChassis.evolutionCost ?? []);
  }
  return missing;
}
