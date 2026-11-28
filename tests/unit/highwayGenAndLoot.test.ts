import { describe, expect, it } from 'vitest';
import { getMissingMissionItemIds, getMissionQuickAction } from '../../src/data/missions';
import { createNewGame } from '../../src/sim/createGame';
import { rollChestLoot } from '../../src/sim/highwayGen';
import { dispatchAction, stepSimulation } from '../../src/sim/stepSimulation';
import type { FrameInput } from '../../src/sim/types';

const IDLE: FrameInput = {
  accelerate: false,
  brake: false,
  laneUp: false,
  laneDown: false,
  interact: false,
};

describe('Highway Generation, Chest Loot & Vitals', () => {
  it('generates deterministic highway entities for a given seed', () => {
    const g1 = createNewGame(777);
    const g2 = createNewGame(777);
    expect(g1.entities).toEqual(g2.entities);
  });

  it('rolls valid loot for all 4 chest tiers', () => {
    const g = createNewGame(101);
    for (const tier of ['wood', 'iron', 'silver', 'gold'] as const) {
      const loot = rollChestLoot(g, tier);
      expect(loot.length).toBeGreaterThan(0);
      expect(loot.every((l) => l.quantity > 0)).toBe(true);
    }
  });

  it('drains fuel, hunger, thirst while driving and stops vehicle when fuel hits 0', () => {
    const g = createNewGame(55);
    const initFuel = g.vehicle.fuel;
    const initHunger = g.squad.hunger;
    for (let i = 0; i < 120; i++) {
      stepSimulation(g, { ...IDLE, accelerate: true }, 1 / 60);
    }
    expect(g.distanceMeters).toBeGreaterThan(20);
    expect(g.vehicle.fuel).toBeLessThan(initFuel);
    expect(g.squad.hunger).toBeLessThan(initHunger);

    g.vehicle.fuel = 0;
    for (let i = 0; i < 120; i++) {
      stepSimulation(g, { ...IDLE, accelerate: true }, 1 / 60);
    }
    expect(g.vehicle.speed).toBe(0);
  });

  it('auto-collects roadside chests and auto-triggers landmark encounters without pressing E or changing lanes', () => {
    const g = createNewGame(88);
    g.entities = [
      { id: 901, kind: 'chest', subType: 'gold', worldX: 8, lane: -1, consumed: false },
    ];
    g.vehicle.lane = 2; // Bottom lane — still auto-collects!
    const res1 = stepSimulation(g, IDLE, 1 / 60);
    expect(res1.events.some((e) => e.type === 'chest_opened')).toBe(true);
    expect(g.stats.chestsOpened).toBe(1);

    g.entities = [
      { id: 902, kind: 'encounter', subType: 'abandoned_town', worldX: g.distanceMeters + 5, lane: -1, consumed: false },
    ];
    const res2 = stepSimulation(g, IDLE, 1 / 60);
    expect(res2.events.some((e) => e.type === 'encounter_started')).toBe(true);
    expect(g.mode).toBe('encounter');
    expect(g.activeEncounter?.encounterId).toBe('abandoned_town');
  });

  it('auto-siphons fuel directly from roadside abandoned car wrecks', () => {
    const g = createNewGame(89);
    g.vehicle.fuel = 20;
    g.entities = [
      { id: 903, kind: 'wreck_siphon', subType: 'abandoned_car', worldX: 5, lane: -1, consumed: false },
    ];
    stepSimulation(g, IDLE, 1 / 60);
    expect(g.vehicle.fuel).toBeGreaterThan(20);
  });

  it('auto-enables headlights at night, recharges via generator & roadside power stations', () => {
    const g = createNewGame(90);
    g.clock.timeOfDay = 0.88; // Night
    g.clock.phase = 'night';
    g.vehicle.energy = 20;
    stepSimulation(g, IDLE, 1 / 60);
    expect(g.vehicle.headlightsOn).toBe(true);

    // Night generator converts fuel -> energy
    g.vehicle.generatorOn = true;
    const eBefore = g.vehicle.energy;
    const fBefore = g.vehicle.fuel;
    for (let i = 0; i < 60; i++) {
      stepSimulation(g, { ...IDLE, brake: true }, 1 / 60);
    }
    expect(g.vehicle.energy).toBeGreaterThan(eBefore);
    expect(g.vehicle.fuel).toBeLessThan(fBefore);

    // Roadside charging station recharges directly
    g.vehicle.generatorOn = false;
    g.vehicle.energy = 10;
    g.entities = [
      { id: 904, kind: 'power_node', subType: 'charging_station', worldX: g.distanceMeters + 4, lane: -1, consumed: false },
    ];
    stepSimulation(g, IDLE, 1 / 60);
    expect(g.vehicle.energy).toBeGreaterThan(25);
  });

  it('auto-drives smoothly with zero keys pressed and completes Starter Mission #1 on cargoCabin upgrade', () => {
    const g = createNewGame(91);
    g.vehicle.speed = 0;
    for (let i = 0; i < 60; i++) {
      stepSimulation(g, IDLE, 1 / 60);
    }
    expect(g.vehicle.speed).toBeGreaterThan(10);
    expect(g.distanceMeters).toBeGreaterThan(5);

    // Missing wood_plank for NV1 initially -> no quick action yet
    expect(getMissingMissionItemIds(g).has('wood_plank')).toBe(true);
    expect(getMissionQuickAction(g)).toBeNull();

    // Grant wood_plank + scrap_metal for rebalanced NV1 -> quick action appears immediately and executes NV1!
    g.inventory.slots.push({ itemId: 'wood_plank', quantity: 16 });
    g.inventory.slots.push({ itemId: 'scrap_metal', quantity: 16 });
    const qa = getMissionQuickAction(g);
    expect(qa).not.toBeNull();
    const res = dispatchAction(g, qa!.action);
    expect(g.completedMissionIds).toContain('m1_upgrade_cabin');
    expect(res.events.some((e) => e.type === 'chest_opened')).toBe(true);
  });

  it('blocks leaving the vehicle to loot chests, enter maps, or emergency scavenge during an Extreme Disaster', () => {
    const g = createNewGame(92);
    g.weather.activeDisaster = 'extreme_blizzard';
    g.weather.disasterRemainingSec = 30;
    g.entities = [
      { id: 950, kind: 'chest', subType: 'gold', worldX: 5, lane: -1, consumed: false },
    ];
    stepSimulation(g, IDLE, 1 / 60);
    expect(g.stats.chestsOpened).toBe(0);

    // Mini-map is also blocked and rescheduled instead of entered
    g.entities = [
      { id: 951, kind: 'minimap', subType: 'combat_tunnel', worldX: g.distanceMeters + 4, lane: -1, consumed: false },
    ];
    stepSimulation(g, IDLE, 1 / 60);
    expect(g.mode).toBe('driving');
    expect(g.activeMiniMap).toBeNull();

    // Emergency scavenge on foot is also blocked while disaster is active
    g.vehicle.fuel = 0;
    dispatchAction(g, { type: 'EMERGENCY_SCAVENGE' });
    expect(g.vehicle.fuel).toBe(0);
  });
});
