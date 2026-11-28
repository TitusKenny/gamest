import type { ChassisLevel, ItemStack, VehiclePartKey } from '../sim/types';

export interface VehicleChassisDef {
  level: ChassisLevel;
  name: string;
  shortName: string;
  spriteId: string;
  widthPx: number;
  heightPx: number;
  baseMaxSpeed: number;
  baseMaxFuel: number;
  baseMaxEnergy: number;
  baseMaxDurability: number;
  baseArmor: number;
  baseCargoSlots: number;
  seatCapacity: number;
  maxPartLevelAllowed: number;
  minTotalPartLevels: number;
  evolutionCost?: ItemStack[];
  partAnchors: Record<VehiclePartKey, { x: number; y: number }>;
}

export const CHASSIS_TIERS: Record<ChassisLevel, VehicleChassisDef> = {
  1: {
    level: 1,
    name: 'Ô Tô Con Cũ Kỹ',
    shortName: 'Ô Tô Cũ',
    spriteId: 'chassis_1',
    widthPx: 48,
    heightPx: 22,
    baseMaxSpeed: 32,
    baseMaxFuel: 70,
    baseMaxEnergy: 60,
    baseMaxDurability: 100,
    baseArmor: 0.05,
    baseCargoSlots: 18,
    seatCapacity: 2,
    maxPartLevelAllowed: 2,
    minTotalPartLevels: 0,
    partAnchors: {
      engine: { x: 4, y: 12 },
      fuelTank: { x: 10, y: 14 },
      armorBumper: { x: 42, y: 12 },
      roofTurret: { x: 20, y: 0 },
      cargoCabin: { x: 12, y: 2 },
      powerSolar: { x: 28, y: 2 },
    },
  },
  2: {
    level: 2,
    name: 'Xe Bán Tải Độ',
    shortName: 'Bán Tải',
    spriteId: 'chassis_2',
    widthPx: 56,
    heightPx: 24,
    baseMaxSpeed: 36,
    baseMaxFuel: 95,
    baseMaxEnergy: 80,
    baseMaxDurability: 145,
    baseArmor: 0.12,
    baseCargoSlots: 22,
    seatCapacity: 3,
    maxPartLevelAllowed: 3,
    minTotalPartLevels: 5,
    evolutionCost: [
      { itemId: 'scrap_metal', quantity: 36 },
      { itemId: 'wood_plank', quantity: 24 },
      { itemId: 'electronics', quantity: 10 },
    ],
    partAnchors: {
      engine: { x: 4, y: 13 },
      fuelTank: { x: 14, y: 15 },
      armorBumper: { x: 50, y: 13 },
      roofTurret: { x: 26, y: 0 },
      cargoCabin: { x: 6, y: 4 },
      powerSolar: { x: 34, y: 2 },
    },
  },
  3: {
    level: 3,
    name: 'Xe Tải Bọc Thép',
    shortName: 'Xe Tải',
    spriteId: 'chassis_3',
    widthPx: 66,
    heightPx: 28,
    baseMaxSpeed: 38,
    baseMaxFuel: 130,
    baseMaxEnergy: 105,
    baseMaxDurability: 210,
    baseArmor: 0.2,
    baseCargoSlots: 26,
    seatCapacity: 4,
    maxPartLevelAllowed: 4,
    minTotalPartLevels: 10,
    evolutionCost: [
      { itemId: 'scrap_metal', quantity: 60 },
      { itemId: 'alloy_plate', quantity: 24 },
      { itemId: 'electronics', quantity: 20 },
      { itemId: 'chassis_blueprint', quantity: 3 },
    ],
    partAnchors: {
      engine: { x: 4, y: 16 },
      fuelTank: { x: 18, y: 18 },
      armorBumper: { x: 60, y: 15 },
      roofTurret: { x: 32, y: 0 },
      cargoCabin: { x: 8, y: 4 },
      powerSolar: { x: 44, y: 2 },
    },
  },
  4: {
    level: 4,
    name: 'Xe Bus Sinh Tồn',
    shortName: 'Xe Bus',
    spriteId: 'chassis_4',
    widthPx: 78,
    heightPx: 32,
    baseMaxSpeed: 40,
    baseMaxFuel: 170,
    baseMaxEnergy: 140,
    baseMaxDurability: 290,
    baseArmor: 0.28,
    baseCargoSlots: 30,
    seatCapacity: 6,
    maxPartLevelAllowed: 4,
    minTotalPartLevels: 15,
    evolutionCost: [
      { itemId: 'alloy_plate', quantity: 45 },
      { itemId: 'scrap_metal', quantity: 85 },
      { itemId: 'monster_core', quantity: 18 },
      { itemId: 'chassis_blueprint', quantity: 5 },
    ],
    partAnchors: {
      engine: { x: 4, y: 20 },
      fuelTank: { x: 24, y: 22 },
      armorBumper: { x: 72, y: 18 },
      roofTurret: { x: 40, y: 0 },
      cargoCabin: { x: 12, y: 4 },
      powerSolar: { x: 54, y: 2 },
    },
  },
  5: {
    level: 5,
    name: 'Đầu Kéo Chiến Xa',
    shortName: 'Chiến Xa',
    spriteId: 'chassis_5',
    widthPx: 88,
    heightPx: 36,
    baseMaxSpeed: 44,
    baseMaxFuel: 220,
    baseMaxEnergy: 180,
    baseMaxDurability: 390,
    baseArmor: 0.36,
    baseCargoSlots: 36,
    seatCapacity: 7,
    maxPartLevelAllowed: 5,
    minTotalPartLevels: 21,
    evolutionCost: [
      { itemId: 'alloy_plate', quantity: 70 },
      { itemId: 'electronics', quantity: 38 },
      { itemId: 'monster_core', quantity: 30 },
      { itemId: 'chassis_blueprint', quantity: 7 },
    ],
    partAnchors: {
      engine: { x: 6, y: 22 },
      fuelTank: { x: 28, y: 24 },
      armorBumper: { x: 82, y: 20 },
      roofTurret: { x: 48, y: 0 },
      cargoCabin: { x: 14, y: 4 },
      powerSolar: { x: 62, y: 2 },
    },
  },
  6: {
    level: 6,
    name: 'Pháo Đài Di Động Tận Thế',
    shortName: 'Pháo Đài',
    spriteId: 'chassis_6',
    widthPx: 98,
    heightPx: 40,
    baseMaxSpeed: 48,
    baseMaxFuel: 300,
    baseMaxEnergy: 250,
    baseMaxDurability: 550,
    baseArmor: 0.48,
    baseCargoSlots: 42,
    seatCapacity: 8,
    maxPartLevelAllowed: 5,
    minTotalPartLevels: 26,
    evolutionCost: [
      { itemId: 'alloy_plate', quantity: 95 },
      { itemId: 'energy_core', quantity: 16 },
      { itemId: 'monster_core', quantity: 48 },
      { itemId: 'chassis_blueprint', quantity: 10 },
    ],
    partAnchors: {
      engine: { x: 6, y: 24 },
      fuelTank: { x: 30, y: 26 },
      armorBumper: { x: 92, y: 22 },
      roofTurret: { x: 52, y: 0 },
      cargoCabin: { x: 16, y: 4 },
      powerSolar: { x: 68, y: 2 },
    },
  },
};

export const CHASSIS_LIST = [
  CHASSIS_TIERS[1],
  CHASSIS_TIERS[2],
  CHASSIS_TIERS[3],
  CHASSIS_TIERS[4],
  CHASSIS_TIERS[5],
  CHASSIS_TIERS[6],
];
