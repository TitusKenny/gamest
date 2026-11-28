import type { ChestTier } from '../sim/types';

export interface LootEntry {
  itemId: string;
  weight: number;
  minQty: number;
  maxQty: number;
}

export interface LootTableDef {
  chestTier: ChestTier;
  label: string;
  rollsMin: number;
  rollsMax: number;
  entries: LootEntry[];
}

export const LOOT_TABLES: Record<ChestTier, LootTableDef> = {
  wood: {
    chestTier: 'wood',
    label: 'Rương Gỗ',
    rollsMin: 2,
    rollsMax: 4,
    entries: [
      { itemId: 'water_bottle', weight: 28, minQty: 1, maxQty: 3 },
      { itemId: 'canned_food', weight: 26, minQty: 1, maxQty: 2 },
      { itemId: 'fuel_can', weight: 20, minQty: 1, maxQty: 2 },
      { itemId: 'battery_pack', weight: 16, minQty: 1, maxQty: 2 },
      { itemId: 'wood_plank', weight: 20, minQty: 3, maxQty: 6 },
      { itemId: 'scrap_metal', weight: 20, minQty: 3, maxQty: 6 },
    ],
  },
  iron: {
    chestTier: 'iron',
    label: 'Rương Sắt',
    rollsMin: 3,
    rollsMax: 5,
    entries: [
      { itemId: 'fuel_can', weight: 24, minQty: 1, maxQty: 2 },
      { itemId: 'water_bottle', weight: 20, minQty: 2, maxQty: 3 },
      { itemId: 'scrap_metal', weight: 24, minQty: 4, maxQty: 8 },
      { itemId: 'battery_pack', weight: 18, minQty: 1, maxQty: 2 },
      { itemId: 'electronics', weight: 18, minQty: 2, maxQty: 4 },
      { itemId: 'repair_kit', weight: 12, minQty: 1, maxQty: 1 },
      { itemId: 'medkit', weight: 10, minQty: 1, maxQty: 1 },
      { itemId: 'hot_ration', weight: 12, minQty: 1, maxQty: 2 },
    ],
  },
  silver: {
    chestTier: 'silver',
    label: 'Rương Bạc',
    rollsMin: 3,
    rollsMax: 5,
    entries: [
      { itemId: 'alloy_plate', weight: 22, minQty: 2, maxQty: 4 },
      { itemId: 'electronics', weight: 20, minQty: 2, maxQty: 4 },
      { itemId: 'energy_core', weight: 14, minQty: 1, maxQty: 2 },
      { itemId: 'fuel_can', weight: 16, minQty: 2, maxQty: 3 },
      { itemId: 'medkit', weight: 14, minQty: 1, maxQty: 2 },
      { itemId: 'monster_core', weight: 12, minQty: 1, maxQty: 2 },
      { itemId: 'chassis_blueprint', weight: 8, minQty: 1, maxQty: 1 },
    ],
  },
  gold: {
    chestTier: 'gold',
    label: 'Rương Vàng',
    rollsMin: 4,
    rollsMax: 6,
    entries: [
      { itemId: 'chassis_blueprint', weight: 24, minQty: 1, maxQty: 1 },
      { itemId: 'alloy_plate', weight: 22, minQty: 4, maxQty: 7 },
      { itemId: 'energy_core', weight: 20, minQty: 1, maxQty: 3 },
      { itemId: 'monster_core', weight: 18, minQty: 2, maxQty: 4 },
      { itemId: 'repair_kit', weight: 10, minQty: 2, maxQty: 3 },
      { itemId: 'hot_ration', weight: 10, minQty: 2, maxQty: 4 },
    ],
  },
};
