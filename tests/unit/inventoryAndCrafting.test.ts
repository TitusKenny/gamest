import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/sim/createGame';
import { addItem, collectLootItem, getItemCount } from '../../src/sim/inventory';
import { dispatchAction } from '../../src/sim/stepSimulation';

describe('Inventory & Survival Crafting', () => {
  it('consumes reserve items to restore energy, fuel, hunger, and thirst', () => {
    const g = createNewGame(12);
    addItem(g, 'canned_food', 1);
    g.vehicle.energy = 10;
    g.squad.hunger = 40;
    dispatchAction(g, { type: 'USE_ITEM', itemId: 'battery_pack' });
    dispatchAction(g, { type: 'USE_ITEM', itemId: 'canned_food' });
    expect(g.vehicle.energy).toBeGreaterThan(10);
    expect(g.squad.hunger).toBeGreaterThan(40);
  });

  it('directly replenishes vehicle/squad status bars instead of cluttering cargo when directStatusChance = 1', () => {
    const g = createNewGame(14);
    g.squad.thirst = 50;
    const slotsBefore = g.inventory.slots.length;
    const label = collectLootItem(g, 'water_bottle', 1, 1.0);
    expect(g.squad.thirst).toBeGreaterThan(50);
    expect(g.inventory.slots.length).toBe(slotsBefore);
    expect(label).toContain('Khát');
  });

  it('crafts recipes when ingredients are available', () => {
    const g = createNewGame(13);
    addItem(g, 'wood_plank', 5);
    addItem(g, 'scrap_metal', 5);
    const before = getItemCount(g, 'repair_kit');
    dispatchAction(g, { type: 'CRAFT_RECIPE', recipeId: 'craft_repair_kit' });
    expect(getItemCount(g, 'repair_kit')).toBe(before + 1);
    expect(g.stats.itemsCrafted).toBe(1);
  });
});
