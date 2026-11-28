import type { MonsterType } from '../sim/types';

export interface MonsterLootEntry {
  itemId: string;
  weight: number;
  minQty: number;
  maxQty: number;
}

export interface MonsterDef {
  type: MonsterType;
  name: string;
  spriteId: string;
  isBoss: boolean;
  baseHp: number;
  baseSpeed: number;
  baseDamage: number;
  xpReward: number;
  minDay: number;
  dropTable: MonsterLootEntry[];
}

export const MONSTERS: Record<MonsterType, MonsterDef> = {
  walker: {
    type: 'walker',
    name: 'Zombie Xa Lộ',
    spriteId: 'monster_walker',
    isBoss: false,
    baseHp: 35,
    baseSpeed: 6,
    baseDamage: 10,
    xpReward: 15,
    minDay: 1,
    dropTable: [
      { itemId: 'scrap_metal', weight: 40, minQty: 1, maxQty: 2 },
      { itemId: 'monster_core', weight: 30, minQty: 1, maxQty: 1 },
      { itemId: 'battery_pack', weight: 15, minQty: 1, maxQty: 1 },
      { itemId: 'canned_food', weight: 15, minQty: 1, maxQty: 1 },
    ],
  },
  runner: {
    type: 'runner',
    name: 'Zombie Tốc Độ',
    spriteId: 'monster_runner',
    isBoss: false,
    baseHp: 45,
    baseSpeed: 16,
    baseDamage: 14,
    xpReward: 22,
    minDay: 1,
    dropTable: [
      { itemId: 'monster_core', weight: 45, minQty: 1, maxQty: 2 },
      { itemId: 'fuel_can', weight: 25, minQty: 1, maxQty: 1 },
      { itemId: 'electronics', weight: 30, minQty: 1, maxQty: 2 },
    ],
  },
  spitter: {
    type: 'spitter',
    name: 'Quái Phun Axit',
    spriteId: 'monster_spitter',
    isBoss: false,
    baseHp: 60,
    baseSpeed: 9,
    baseDamage: 18,
    xpReward: 30,
    minDay: 2,
    dropTable: [
      { itemId: 'monster_core', weight: 50, minQty: 1, maxQty: 2 },
      { itemId: 'alloy_plate', weight: 25, minQty: 1, maxQty: 2 },
      { itemId: 'battery_pack', weight: 25, minQty: 1, maxQty: 2 },
    ],
  },
  raider: {
    type: 'raider',
    name: 'Kẻ Cướp Xa Lộ',
    spriteId: 'monster_raider',
    isBoss: false,
    baseHp: 85,
    baseSpeed: 18,
    baseDamage: 20,
    xpReward: 40,
    minDay: 2,
    dropTable: [
      { itemId: 'fuel_can', weight: 30, minQty: 1, maxQty: 2 },
      { itemId: 'alloy_plate', weight: 35, minQty: 1, maxQty: 2 },
      { itemId: 'electronics', weight: 35, minQty: 1, maxQty: 2 },
    ],
  },
  boss_juggernaut: {
    type: 'boss_juggernaut',
    name: 'BOSS: Quái Khổng Lồ Trạm Thu Phí',
    spriteId: 'monster_boss',
    isBoss: true,
    baseHp: 850,
    baseSpeed: 12,
    baseDamage: 44,
    xpReward: 150,
    minDay: 1,
    dropTable: [
      { itemId: 'chassis_blueprint', weight: 50, minQty: 1, maxQty: 1 },
      { itemId: 'monster_core', weight: 30, minQty: 2, maxQty: 4 },
      { itemId: 'energy_core', weight: 20, minQty: 1, maxQty: 2 },
    ],
  },
  boss_war_tank: {
    type: 'boss_war_tank',
    name: 'BOSS: Xe Tăng Cướp Xa Lộ',
    spriteId: 'monster_boss_tank',
    isBoss: true,
    baseHp: 1150,
    baseSpeed: 14,
    baseDamage: 42,
    xpReward: 180,
    minDay: 1,
    dropTable: [
      { itemId: 'chassis_blueprint', weight: 50, minQty: 1, maxQty: 1 },
      { itemId: 'alloy_plate', weight: 30, minQty: 4, maxQty: 6 },
      { itemId: 'fuel_can', weight: 20, minQty: 2, maxQty: 3 },
    ],
  },
  boss_acid_spider: {
    type: 'boss_acid_spider',
    name: 'BOSS: Nhện Axit Biến Dị',
    spriteId: 'monster_boss_spider',
    isBoss: true,
    baseHp: 980,
    baseSpeed: 16,
    baseDamage: 38,
    xpReward: 170,
    minDay: 1,
    dropTable: [
      { itemId: 'chassis_blueprint', weight: 50, minQty: 1, maxQty: 1 },
      { itemId: 'monster_core', weight: 35, minQty: 3, maxQty: 5 },
      { itemId: 'medkit', weight: 15, minQty: 2, maxQty: 2 },
    ],
  },
  boss_frost_titan: {
    type: 'boss_frost_titan',
    name: 'BOSS: Titan Băng Giá Phóng Xạ',
    spriteId: 'monster_boss_titan',
    isBoss: true,
    baseHp: 1350,
    baseSpeed: 11,
    baseDamage: 52,
    xpReward: 210,
    minDay: 1,
    dropTable: [
      { itemId: 'chassis_blueprint', weight: 50, minQty: 1, maxQty: 1 },
      { itemId: 'energy_core', weight: 35, minQty: 2, maxQty: 3 },
      { itemId: 'alloy_plate', weight: 15, minQty: 4, maxQty: 6 },
    ],
  },
};

export const BOSS_TYPES: MonsterType[] = [
  'boss_juggernaut',
  'boss_war_tank',
  'boss_acid_spider',
  'boss_frost_titan',
];
