import { CHASSIS_TIERS } from '../data/chassis';
import { ITEMS } from '../data/items';
import { RECIPES } from '../data/recipes';
import { VEHICLE_PARTS } from '../data/vehicleParts';
import { addItem, hasItems, removeItems } from './inventory';
import { getSquadCraftDiscount } from './squad';
import type { ChassisLevel, GameState, SimEvent, VehiclePartKey } from './types';
import { getEffectiveVehicleStats, getTotalPartLevels } from './vehicleStats';

export function craftRecipe(
  state: GameState,
  recipeId: string,
): { ok: boolean; message: string } {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, message: 'Công thức không tồn tại.' };

  if (state.vehicle.chassisLevel < recipe.requiredChassisLevel) {
    return {
      ok: false,
      message: `Cần Tiến Hóa Xe (Khung Gầm) lên Cấp ${recipe.requiredChassisLevel} trong Xưởng Độ Xe [U].`,
    };
  }

  const discount = getSquadCraftDiscount(state.squad);
  if (!hasItems(state, recipe.ingredients, discount)) {
    return { ok: false, message: 'Không đủ nguyên liệu chế tạo.' };
  }

  removeItems(state, recipe.ingredients, discount);
  const { added } = addItem(state, recipe.outputItemId, recipe.outputQty);
  if (added <= 0) {
    return { ok: false, message: 'Kho xe đã đầy, không thể nhận thành phẩm.' };
  }

  state.stats.itemsCrafted += 1;
  const outName = ITEMS[recipe.outputItemId]?.name ?? recipe.outputItemId;
  return { ok: true, message: `Chế tạo thành công ${added}x ${outName}!` };
}

export function upgradeVehiclePart(
  state: GameState,
  partKey: VehiclePartKey,
  events: SimEvent[],
): { ok: boolean; message: string } {
  const track = VEHICLE_PARTS[partKey];
  if (!track) return { ok: false, message: 'Linh kiện không hợp lệ.' };

  const currentLevel = state.vehicle.parts[partKey];
  const chassis = CHASSIS_TIERS[state.vehicle.chassisLevel];
  if (currentLevel >= 5) {
    return { ok: false, message: `${track.name} đã đạt bậc tối đa (Cấp 5).` };
  }
  if (currentLevel >= chassis.maxPartLevelAllowed) {
    return {
      ok: false,
      message: `${chassis.name} (Cấp ${chassis.level}) chỉ lắp được linh kiện tối đa Lv.${chassis.maxPartLevelAllowed}. Hãy bấm "Tiến Hóa Xe" lên Cấp ${chassis.level + 1} ở khung trên!`,
    };
  }

  const nextTier = track.tiers[currentLevel];
  const discount = getSquadCraftDiscount(state.squad);
  if (!hasItems(state, nextTier.cost, discount)) {
    return { ok: false, message: `Thiếu vật liệu để nâng ${track.name} lên Bậc ${nextTier.level}.` };
  }

  const prevStats = getEffectiveVehicleStats(state.vehicle, state.squad);
  removeItems(state, nextTier.cost, discount);
  state.vehicle.parts[partKey] = nextTier.level;
  const newStats = getEffectiveVehicleStats(state.vehicle, state.squad);

  // Grant newly unlocked capacity deltas
  if (newStats.maxFuel > prevStats.maxFuel) {
    state.vehicle.fuel = Math.min(newStats.maxFuel, state.vehicle.fuel + (newStats.maxFuel - prevStats.maxFuel) * 0.5);
  }
  if (newStats.maxEnergy > prevStats.maxEnergy) {
    state.vehicle.energy = Math.min(newStats.maxEnergy, state.vehicle.energy + (newStats.maxEnergy - prevStats.maxEnergy) * 0.5);
  }
  if (newStats.maxDurability > prevStats.maxDurability) {
    state.vehicle.durability = Math.min(
      newStats.maxDurability,
      state.vehicle.durability + (newStats.maxDurability - prevStats.maxDurability),
    );
  }

  events.push({ type: 'part_upgraded', partKey, newLevel: nextTier.level });
  return { ok: true, message: `Đã độ ${nextTier.label} (Bậc ${nextTier.level}) lên xe!` };
}

export function evolveChassis(
  state: GameState,
  events: SimEvent[],
): { ok: boolean; message: string } {
  const current = state.vehicle.chassisLevel;
  if (current >= 6) {
    return { ok: false, message: 'Xe đã tiến hóa tới Pháo Đài Di Động Tận Thế (Cấp 6)!' };
  }

  const nextLevel = (current + 1) as ChassisLevel;
  const nextChassis = CHASSIS_TIERS[nextLevel];
  const totalParts = getTotalPartLevels(state.vehicle);
  if (totalParts < nextChassis.minTotalPartLevels) {
    return {
      ok: false,
      message: `Cần tổng bậc linh kiện đạt ${nextChassis.minTotalPartLevels} (hiện tại ${totalParts}) trước khi tiến hóa.`,
    };
  }

  const discount = getSquadCraftDiscount(state.squad);
  const cost = nextChassis.evolutionCost ?? [];
  if (!hasItems(state, cost, discount)) {
    return { ok: false, message: `Chưa đủ vật liệu/bản thiết kế để tiến hóa lên ${nextChassis.name}.` };
  }

  const prevStats = getEffectiveVehicleStats(state.vehicle, state.squad);
  removeItems(state, cost, discount);
  state.vehicle.chassisLevel = nextLevel;
  const newStats = getEffectiveVehicleStats(state.vehicle, state.squad);

  state.vehicle.durability = Math.min(
    newStats.maxDurability,
    state.vehicle.durability + (newStats.maxDurability - prevStats.maxDurability),
  );
  state.vehicle.fuel = Math.min(
    newStats.maxFuel,
    state.vehicle.fuel + (newStats.maxFuel - prevStats.maxFuel) * 0.6,
  );
  state.vehicle.energy = Math.min(
    newStats.maxEnergy,
    state.vehicle.energy + (newStats.maxEnergy - prevStats.maxEnergy) * 0.6,
  );

  events.push({ type: 'chassis_evolved', newChassisLevel: nextLevel, name: nextChassis.name });
  return {
    ok: true,
    message: `TIẾN HÓA THÀNH CÔNG! Xe đã biến thành ${nextChassis.name} (${nextChassis.seatCapacity} ghế)!`,
  };
}
