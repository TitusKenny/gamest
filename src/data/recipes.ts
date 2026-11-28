import type { ChassisLevel, ItemStack } from '../sim/types';

export interface CraftingRecipeDef {
  id: string;
  name: string;
  outputItemId: string;
  outputQty: number;
  requiredChassisLevel: ChassisLevel;
  ingredients: ItemStack[];
}

export const RECIPES: CraftingRecipeDef[] = [
  {
    id: 'craft_hot_ration',
    name: 'Nấu Khẩu Phần Nóng',
    outputItemId: 'hot_ration',
    outputQty: 1,
    requiredChassisLevel: 1,
    ingredients: [
      { itemId: 'canned_food', quantity: 1 },
      { itemId: 'water_bottle', quantity: 1 },
      { itemId: 'wood_plank', quantity: 1 },
    ],
  },
  {
    id: 'craft_repair_kit',
    name: 'Chế Bộ Sửa Xe',
    outputItemId: 'repair_kit',
    outputQty: 1,
    requiredChassisLevel: 1,
    ingredients: [
      { itemId: 'scrap_metal', quantity: 3 },
      { itemId: 'wood_plank', quantity: 2 },
    ],
  },
  {
    id: 'craft_battery',
    name: 'Chế Pin Năng Lượng',
    outputItemId: 'battery_pack',
    outputQty: 1,
    requiredChassisLevel: 1,
    ingredients: [
      { itemId: 'electronics', quantity: 2 },
      { itemId: 'scrap_metal', quantity: 2 },
    ],
  },
  {
    id: 'craft_fuel',
    name: 'Chiết Can Xăng Thô',
    outputItemId: 'fuel_can',
    outputQty: 1,
    requiredChassisLevel: 1,
    ingredients: [
      { itemId: 'wood_plank', quantity: 3 },
      { itemId: 'monster_core', quantity: 1 },
    ],
  },
  {
    id: 'craft_medkit',
    name: 'Chế Túi Y Tế',
    outputItemId: 'medkit',
    outputQty: 1,
    requiredChassisLevel: 1,
    ingredients: [
      { itemId: 'water_bottle', quantity: 1 },
      { itemId: 'canned_food', quantity: 1 },
      { itemId: 'electronics', quantity: 1 },
    ],
  },
  {
    id: 'craft_alloy_plate',
    name: 'Rèn Tấm Hợp Kim',
    outputItemId: 'alloy_plate',
    outputQty: 2,
    requiredChassisLevel: 2,
    ingredients: [
      { itemId: 'scrap_metal', quantity: 5 },
      { itemId: 'monster_core', quantity: 1 },
    ],
  },
  {
    id: 'craft_energy_core',
    name: 'Tổng Hợp Lõi Năng Lượng',
    outputItemId: 'energy_core',
    outputQty: 1,
    requiredChassisLevel: 2,
    ingredients: [
      { itemId: 'battery_pack', quantity: 2 },
      { itemId: 'monster_core', quantity: 2 },
      { itemId: 'electronics', quantity: 2 },
    ],
  },
  {
    id: 'craft_blueprint',
    name: 'Giải Mã Bản Thiết Kế Khung Gầm',
    outputItemId: 'chassis_blueprint',
    outputQty: 1,
    requiredChassisLevel: 3,
    ingredients: [
      { itemId: 'electronics', quantity: 5 },
      { itemId: 'monster_core', quantity: 4 },
      { itemId: 'alloy_plate', quantity: 3 },
    ],
  },
];
