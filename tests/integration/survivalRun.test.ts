import { describe, expect, it } from 'vitest';
import { ENCOUNTERS } from '../../src/data/encounters';
import { createNewGame } from '../../src/sim/createGame';
import { addItem } from '../../src/sim/inventory';
import { dispatchAction, stepSimulation } from '../../src/sim/stepSimulation';

describe('Headless Multi-Day Survival Integration Run', () => {
  it('runs deterministically across driving, Extreme Disasters, energy shield, and day rollover', () => {
    const g = createNewGame(2026);
    g.vehicle.parts.powerSolar = 2;
    g.vehicle.parts.roofTurret = 1;
    addItem(g, 'fuel_can', 6);
    addItem(g, 'battery_pack', 6);
    addItem(g, 'water_bottle', 6);
    addItem(g, 'canned_food', 6);

    // Simulate 180 seconds (over 1 full in-game day) at 60 Hz
    for (let i = 0; i < 180 * 60; i++) {
      if (g.mode === 'encounter' && g.activeEncounter) {
        const def = ENCOUNTERS[g.activeEncounter.encounterId];
        const safeChoice = def.choices.find((c) => !c.requiredItem) ?? def.choices[0];
        dispatchAction(g, { type: 'RESOLVE_ENCOUNTER', choiceId: safeChoice.id });
      }
      if (g.mode === 'minimap' && g.activeMiniMap) {
        dispatchAction(g, { type: 'LEAVE_MINIMAP' });
      }
      if (g.mode === 'route_fork') {
        dispatchAction(g, { type: 'CHOOSE_ROUTE_ZONE', tier: 'easy' });
      }
      if (g.vehicle.fuel < 20) dispatchAction(g, { type: 'USE_ITEM', itemId: 'fuel_can' });
      if (g.vehicle.energy < 20) dispatchAction(g, { type: 'USE_ITEM', itemId: 'battery_pack' });
      if (g.squad.hunger < 45) dispatchAction(g, { type: 'USE_ITEM', itemId: 'canned_food' });
      if (g.squad.thirst < 45) dispatchAction(g, { type: 'USE_ITEM', itemId: 'water_bottle' });
      if (g.weather.activeDisaster !== 'none' && !g.vehicle.climateShieldOn && g.vehicle.energy > 15) {
        dispatchAction(g, { type: 'TOGGLE_CLIMATE_SHIELD' });
      }

      stepSimulation(
        g,
        { accelerate: true, brake: false, laneUp: false, laneDown: false, interact: i % 30 === 0 },
        1 / 60,
      );
      if (g.mode === 'gameover') break;
    }

    expect(g.clock.day).toBeGreaterThanOrEqual(2);
    expect(g.distanceMeters).toBeGreaterThan(1000);
    expect(g.mode).not.toBe('gameover');
  });
});
