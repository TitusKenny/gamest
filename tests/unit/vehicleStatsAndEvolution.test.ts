import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/sim/createGame';
import { addItem } from '../../src/sim/inventory';
import { dispatchAction } from '../../src/sim/stepSimulation';
import { getEffectiveVehicleStats } from '../../src/sim/vehicleStats';

describe('Modular Parts & 6-Tier Chassis Evolution', () => {
  it('upgrades modular parts and increases derived vehicle stats', () => {
    const g = createNewGame(10);
    addItem(g, 'scrap_metal', 25);
    addItem(g, 'electronics', 15);

    const before = getEffectiveVehicleStats(g.vehicle, g.squad);
    const res1 = dispatchAction(g, { type: 'UPGRADE_VEHICLE_PART', partKey: 'roofTurret' });
    const res2 = dispatchAction(g, { type: 'UPGRADE_VEHICLE_PART', partKey: 'powerSolar' });

    expect(res1.events.some((e) => e.type === 'part_upgraded')).toBe(true);
    expect(res2.events.some((e) => e.type === 'part_upgraded')).toBe(true);

    const after = getEffectiveVehicleStats(g.vehicle, g.squad);
    expect(after.turretDps).toBeGreaterThan(before.turretDps);
    expect(after.maxEnergy).toBeGreaterThan(before.maxEnergy);
    expect(after.solarRechargePerSec).toBeGreaterThan(0);
  });

  it('evolves vehicle from Lv1 Sedan up to Lv6 Mobile Fortress while preserving parts', () => {
    const g = createNewGame(20);
    // Upgrade cargoCabin first or grant generous materials step-by-step
    const grantAll = () => {
      g.inventory.slots = [];
      addItem(g, 'scrap_metal', 99);
      addItem(g, 'wood_plank', 99);
      addItem(g, 'electronics', 99);
      addItem(g, 'alloy_plate', 99);
      addItem(g, 'monster_core', 99);
      addItem(g, 'energy_core', 50);
      addItem(g, 'chassis_blueprint', 20);
    };

    const partOrder = ['cargoCabin', 'engine', 'armorBumper', 'roofTurret', 'powerSolar', 'fuelTank'] as const;

    for (let targetLevel = 2; targetLevel <= 6; targetLevel++) {
      grantAll();
      // Upgrade parts until we meet minTotalPartLevels
      for (const pk of partOrder) {
        grantAll();
        dispatchAction(g, { type: 'UPGRADE_VEHICLE_PART', partKey: pk });
      }
      grantAll();
      const res = dispatchAction(g, { type: 'EVOLVE_CHASSIS' });
      expect(res.events.some((e) => e.type === 'chassis_evolved')).toBe(true);
      expect(g.vehicle.chassisLevel).toBe(targetLevel);
    }

    const finalStats = getEffectiveVehicleStats(g.vehicle, g.squad);
    expect(finalStats.seatCapacity).toBe(8);
    expect(finalStats.turretBarrels).toBe(2);
    expect(g.vehicle.parts.roofTurret).toBeGreaterThanOrEqual(4);
  });
});
