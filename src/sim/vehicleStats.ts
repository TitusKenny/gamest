import { CHASSIS_TIERS } from '../data/chassis';
import { HERO_TEMPLATES } from '../data/heroes';
import { PART_KEYS, VEHICLE_PARTS } from '../data/vehicleParts';
import type { EffectiveVehicleStats, SquadState, VehicleState } from './types';

export function getTotalPartLevels(vehicle: VehicleState): number {
  let sum = 0;
  for (const key of PART_KEYS) {
    sum += vehicle.parts[key];
  }
  return sum;
}

export function getEffectiveVehicleStats(
  vehicle: VehicleState,
  squad?: SquadState,
): EffectiveVehicleStats {
  const chassis = CHASSIS_TIERS[vehicle.chassisLevel];

  let maxSpeed = chassis.baseMaxSpeed;
  let fuelEfficiency = 0;
  let maxFuel = chassis.baseMaxFuel;
  let maxEnergy = chassis.baseMaxEnergy;
  let solarRechargePerSec = 0;
  let maxDurability = chassis.baseMaxDurability;
  let armor = chassis.baseArmor;
  let ramDamage = 14 + vehicle.chassisLevel * 6;
  let turretDps = 0;
  let turretRangeMeters = 0;
  let turretEnergyPerShot = 0;
  let cargoSlots = chassis.baseCargoSlots;
  let warmthInsulation = 0;
  let heatInsulation = 0;
  let acidResistance = 0;
  let nightVisionBonus = 0;
  let rareLootBonus = 0;

  for (const key of PART_KEYS) {
    const level = vehicle.parts[key];
    if (level <= 0) continue;
    const tierDef = VEHICLE_PARTS[key].tiers[level - 1];
    if (!tierDef) continue;
    const b = tierDef.bonuses;
    if (b.maxSpeed) maxSpeed += b.maxSpeed;
    if (b.fuelEfficiency) fuelEfficiency += b.fuelEfficiency;
    if (b.maxFuel) maxFuel += b.maxFuel;
    if (b.maxEnergy) maxEnergy += b.maxEnergy;
    if (b.solarRechargePerSec) solarRechargePerSec += b.solarRechargePerSec;
    if (b.maxDurability) maxDurability += b.maxDurability;
    if (b.armor) armor += b.armor;
    if (b.ramDamage) ramDamage += b.ramDamage;
    if (b.turretDps) turretDps += b.turretDps;
    if (b.turretRangeMeters) turretRangeMeters = Math.max(turretRangeMeters, b.turretRangeMeters);
    if (b.turretEnergyPerShot) turretEnergyPerShot = b.turretEnergyPerShot;
    if (b.cargoSlots) cargoSlots += b.cargoSlots;
    if (b.warmthInsulation) warmthInsulation += b.warmthInsulation;
    if (b.heatInsulation) heatInsulation += b.heatInsulation;
    if (b.acidResistance) acidResistance += b.acidResistance;
    if (b.nightVisionBonus) nightVisionBonus += b.nightVisionBonus;
    if (b.rareLootBonus) rareLootBonus += b.rareLootBonus;
  }

  // Squad passive synergies
  if (squad) {
    for (const member of squad.members) {
      if (member.hp <= 0) continue;
      const tpl = HERO_TEMPLATES[member.templateId];
      if (!tpl) continue;
      if (tpl.passiveBonus.ramDefenseBonus) {
        armor += tpl.passiveBonus.ramDefenseBonus * 0.5;
      }
      if (tpl.passiveBonus.rareLootBonus) {
        rareLootBonus += tpl.passiveBonus.rareLootBonus;
      }
    }
  }

  const turretBarrels = vehicle.chassisLevel === 6 && vehicle.parts.roofTurret >= 1 ? 2 : vehicle.parts.roofTurret >= 1 ? 1 : 0;

  return {
    maxSpeed,
    fuelBurnMultiplier: Math.max(0.45, 1 - fuelEfficiency),
    maxFuel,
    maxEnergy,
    solarRechargePerSec,
    maxDurability,
    armor: Math.min(0.8, armor),
    ramDamage,
    turretDps: turretBarrels === 2 ? Math.round(turretDps * 1.45) : turretDps,
    turretRangeMeters,
    turretEnergyPerShot,
    turretBarrels,
    cargoSlots,
    seatCapacity: chassis.seatCapacity,
    warmthInsulation: Math.min(0.95, warmthInsulation),
    heatInsulation: Math.min(0.95, heatInsulation),
    acidResistance: Math.min(0.95, acidResistance),
    nightVisionBonus: Math.min(1, nightVisionBonus),
    rareLootBonus: Math.min(0.8, rareLootBonus),
  };
}
