import type { ItemStack, VehiclePartKey } from '../sim/types';

export interface VehiclePartTierDef {
  level: 1 | 2 | 3 | 4 | 5;
  label: string;
  spriteOverlayId: string;
  cost: ItemStack[];
  bonuses: {
    maxSpeed?: number;
    fuelEfficiency?: number;
    maxFuel?: number;
    maxEnergy?: number;
    solarRechargePerSec?: number;
    maxDurability?: number;
    armor?: number;
    ramDamage?: number;
    turretDps?: number;
    turretRangeMeters?: number;
    turretEnergyPerShot?: number;
    cargoSlots?: number;
    warmthInsulation?: number;
    heatInsulation?: number;
    acidResistance?: number;
    nightVisionBonus?: number;
    rareLootBonus?: number;
  };
}

export interface VehiclePartTrackDef {
  key: VehiclePartKey;
  name: string;
  description: string;
  tiers: VehiclePartTierDef[];
}

export const VEHICLE_PARTS: Record<VehiclePartKey, VehiclePartTrackDef> = {
  engine: {
    key: 'engine',
    name: 'Động Cơ & Ống Xả',
    description: 'Tăng tốc độ tối đa và tiết kiệm xăng.',
    tiers: [
      { level: 1, label: 'Động Cơ V6 Độ', spriteOverlayId: 'part_engine_1', cost: [{ itemId: 'scrap_metal', quantity: 14 }], bonuses: { maxSpeed: 4, fuelEfficiency: 0.08 } },
      { level: 2, label: 'Động Cơ Tăng Áp', spriteOverlayId: 'part_engine_2', cost: [{ itemId: 'scrap_metal', quantity: 26 }, { itemId: 'electronics', quantity: 9 }], bonuses: { maxSpeed: 8, fuelEfficiency: 0.15 } },
      { level: 3, label: 'Động Cơ Diesel V8', spriteOverlayId: 'part_engine_3', cost: [{ itemId: 'alloy_plate', quantity: 18 }, { itemId: 'electronics', quantity: 15 }], bonuses: { maxSpeed: 12, fuelEfficiency: 0.22 } },
      { level: 4, label: 'Động Cơ Lai Tinh Hạch', spriteOverlayId: 'part_engine_4', cost: [{ itemId: 'alloy_plate', quantity: 32 }, { itemId: 'monster_core', quantity: 14 }], bonuses: { maxSpeed: 16, fuelEfficiency: 0.28 } },
      { level: 5, label: 'Động Cơ Phản Lực Lõi', spriteOverlayId: 'part_engine_5', cost: [{ itemId: 'alloy_plate', quantity: 50 }, { itemId: 'energy_core', quantity: 9 }], bonuses: { maxSpeed: 22, fuelEfficiency: 0.35 } },
    ],
  },
  fuelTank: {
    key: 'fuelTank',
    name: 'Bình Nhiên Liệu Phụ',
    description: 'Tăng dung tích bình xăng tối đa cho hành trình dài.',
    tiers: [
      { level: 1, label: 'Thùng Xăng Phụ 30L', spriteOverlayId: 'part_fuel_1', cost: [{ itemId: 'scrap_metal', quantity: 14 }], bonuses: { maxFuel: 30 } },
      { level: 2, label: 'Bình Xăng Kép', spriteOverlayId: 'part_fuel_2', cost: [{ itemId: 'scrap_metal', quantity: 24 }, { itemId: 'wood_plank', quantity: 18 }], bonuses: { maxFuel: 65 } },
      { level: 3, label: 'Bồn Xăng Bọc Thép', spriteOverlayId: 'part_fuel_3', cost: [{ itemId: 'alloy_plate', quantity: 18 }, { itemId: 'scrap_metal', quantity: 28 }], bonuses: { maxFuel: 110 } },
      { level: 4, label: 'Bồn Xăng Chống Nổ', spriteOverlayId: 'part_fuel_4', cost: [{ itemId: 'alloy_plate', quantity: 32 }, { itemId: 'electronics', quantity: 15 }], bonuses: { maxFuel: 165 } },
      { level: 5, label: 'Khoang Nhiên Liệu Chiến Xa', spriteOverlayId: 'part_fuel_5', cost: [{ itemId: 'alloy_plate', quantity: 50 }, { itemId: 'monster_core', quantity: 15 }], bonuses: { maxFuel: 240 } },
    ],
  },
  armorBumper: {
    key: 'armorBumper',
    name: 'Cản Gai & Giáp Thép',
    description: 'Tăng sát thương tông quái, giảm sát thương va chạm & mưa axit.',
    tiers: [
      { level: 1, label: 'Cản Thép Phế Liệu', spriteOverlayId: 'part_armor_1', cost: [{ itemId: 'scrap_metal', quantity: 16 }], bonuses: { maxDurability: 35, armor: 0.06, ramDamage: 22, acidResistance: 0.15 } },
      { level: 2, label: 'Cản Gai Đâm Xuyên', spriteOverlayId: 'part_armor_2', cost: [{ itemId: 'scrap_metal', quantity: 30 }, { itemId: 'wood_plank', quantity: 18 }], bonuses: { maxDurability: 75, armor: 0.12, ramDamage: 42, acidResistance: 0.3 } },
      { level: 3, label: 'Giáp Hợp Kim Hạng Nặng', spriteOverlayId: 'part_armor_3', cost: [{ itemId: 'alloy_plate', quantity: 20 }, { itemId: 'scrap_metal', quantity: 34 }], bonuses: { maxDurability: 130, armor: 0.18, ramDamage: 68, acidResistance: 0.5 } },
      { level: 4, label: 'Lưỡi Ủi Cưa Máy', spriteOverlayId: 'part_armor_4', cost: [{ itemId: 'alloy_plate', quantity: 36 }, { itemId: 'monster_core', quantity: 15 }], bonuses: { maxDurability: 200, armor: 0.24, ramDamage: 95, acidResistance: 0.7 } },
      { level: 5, label: 'Giáp Pháo Đài Chống Axit', spriteOverlayId: 'part_armor_5', cost: [{ itemId: 'alloy_plate', quantity: 56 }, { itemId: 'monster_core', quantity: 24 }], bonuses: { maxDurability: 300, armor: 0.3, ramDamage: 140, acidResistance: 0.9 } },
    ],
  },
  roofTurret: {
    key: 'roofTurret',
    name: 'Tháp Pháo Nóc Xe',
    description: 'Tự động nhắm bắn quái vật & Boss (tiêu thụ Năng lượng).',
    tiers: [
      { level: 1, label: 'Súng Máy Tự Chế', spriteOverlayId: 'part_turret_1', cost: [{ itemId: 'scrap_metal', quantity: 14 }, { itemId: 'electronics', quantity: 7 }], bonuses: { turretDps: 18, turretRangeMeters: 28, turretEnergyPerShot: 0.6 } },
      { level: 2, label: 'Tháp Pháo 2 Nòng', spriteOverlayId: 'part_turret_2', cost: [{ itemId: 'scrap_metal', quantity: 28 }, { itemId: 'electronics', quantity: 16 }], bonuses: { turretDps: 32, turretRangeMeters: 34, turretEnergyPerShot: 0.9 } },
      { level: 3, label: 'Pháo Vulcan Xoay', spriteOverlayId: 'part_turret_3', cost: [{ itemId: 'alloy_plate', quantity: 22 }, { itemId: 'electronics', quantity: 22 }], bonuses: { turretDps: 52, turretRangeMeters: 40, turretEnergyPerShot: 1.2 } },
      { level: 4, label: 'Pháo Plasma Tinh Hạch', spriteOverlayId: 'part_turret_4', cost: [{ itemId: 'alloy_plate', quantity: 38 }, { itemId: 'monster_core', quantity: 18 }], bonuses: { turretDps: 80, turretRangeMeters: 46, turretEnergyPerShot: 1.5 } },
      { level: 5, label: 'Pháo Laser Pháo Đài', spriteOverlayId: 'part_turret_5', cost: [{ itemId: 'alloy_plate', quantity: 58 }, { itemId: 'energy_core', quantity: 11 }], bonuses: { turretDps: 120, turretRangeMeters: 54, turretEnergyPerShot: 1.8 } },
    ],
  },
  cargoCabin: {
    key: 'cargoCabin',
    name: 'Khoang Hàng & Cabin',
    description: 'Tăng ô chứa đồ, cách nhiệt chống Cực Hàn & Cực Nhiệt.',
    tiers: [
      { level: 1, label: 'Giá Nóc Gỗ Thép', spriteOverlayId: 'part_cabin_1', cost: [{ itemId: 'wood_plank', quantity: 14 }, { itemId: 'scrap_metal', quantity: 12 }], bonuses: { cargoSlots: 3, warmthInsulation: 0.15, heatInsulation: 0.15 } },
      { level: 2, label: 'Khoang Kín Cách Nhiệt', spriteOverlayId: 'part_cabin_2', cost: [{ itemId: 'wood_plank', quantity: 28 }, { itemId: 'scrap_metal', quantity: 24 }], bonuses: { cargoSlots: 6, warmthInsulation: 0.35, heatInsulation: 0.35 } },
      { level: 3, label: 'Cabin Sinh Tồn Bọc Thép', spriteOverlayId: 'part_cabin_3', cost: [{ itemId: 'alloy_plate', quantity: 18 }, { itemId: 'wood_plank', quantity: 34 }], bonuses: { cargoSlots: 10, warmthInsulation: 0.55, heatInsulation: 0.55 } },
      { level: 4, label: 'Mô-đun Điều Hòa Kín', spriteOverlayId: 'part_cabin_4', cost: [{ itemId: 'alloy_plate', quantity: 32 }, { itemId: 'electronics', quantity: 22 }], bonuses: { cargoSlots: 14, warmthInsulation: 0.75, heatInsulation: 0.75 } },
      { level: 5, label: 'Khoang Sinh Thái Tận Thế', spriteOverlayId: 'part_cabin_5', cost: [{ itemId: 'alloy_plate', quantity: 50 }, { itemId: 'energy_core', quantity: 9 }], bonuses: { cargoSlots: 20, warmthInsulation: 0.9, heatInsulation: 0.9 } },
    ],
  },
  powerSolar: {
    key: 'powerSolar',
    name: 'Pin Mặt Trời, Đèn & Radar',
    description: 'Tăng Ắc quy Năng lượng, tự sạc ban ngày, mở tầm nhìn đêm & tăng rương hiếm.',
    tiers: [
      { level: 1, label: 'Tấm Pin Mặt Trời Nhỏ', spriteOverlayId: 'part_power_1', cost: [{ itemId: 'electronics', quantity: 8 }, { itemId: 'scrap_metal', quantity: 10 }], bonuses: { maxEnergy: 30, solarRechargePerSec: 0.7, nightVisionBonus: 0.2, rareLootBonus: 0.08 } },
      { level: 2, label: 'Dàn Pin & Đèn Pha Kép', spriteOverlayId: 'part_power_2', cost: [{ itemId: 'electronics', quantity: 18 }, { itemId: 'scrap_metal', quantity: 20 }], bonuses: { maxEnergy: 65, solarRechargePerSec: 1.4, nightVisionBonus: 0.4, rareLootBonus: 0.16 } },
      { level: 3, label: 'Radar Quét Rương & Ắc Quy', spriteOverlayId: 'part_power_3', cost: [{ itemId: 'alloy_plate', quantity: 18 }, { itemId: 'electronics', quantity: 26 }], bonuses: { maxEnergy: 110, solarRechargePerSec: 2.2, nightVisionBonus: 0.65, rareLootBonus: 0.26 } },
      { level: 4, label: 'Lò Phản Ứng Mini', spriteOverlayId: 'part_power_4', cost: [{ itemId: 'alloy_plate', quantity: 32 }, { itemId: 'monster_core', quantity: 18 }], bonuses: { maxEnergy: 170, solarRechargePerSec: 3.2, nightVisionBonus: 0.85, rareLootBonus: 0.36 } },
      { level: 5, label: 'Lõi Năng Lượng Vĩnh Cửu', spriteOverlayId: 'part_power_5', cost: [{ itemId: 'alloy_plate', quantity: 50 }, { itemId: 'energy_core', quantity: 12 }], bonuses: { maxEnergy: 260, solarRechargePerSec: 4.5, nightVisionBonus: 1.0, rareLootBonus: 0.5 } },
    ],
  },
};

export const PART_KEYS: VehiclePartKey[] = [
  'engine',
  'fuelTank',
  'armorBumper',
  'roofTurret',
  'cargoCabin',
  'powerSolar',
];
