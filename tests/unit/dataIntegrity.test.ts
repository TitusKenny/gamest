import { describe, expect, it } from 'vitest';
import { CHASSIS_LIST } from '../../src/data/chassis';
import { ENCOUNTERS } from '../../src/data/encounters';
import { ITEMS } from '../../src/data/items';
import { LOOT_TABLES } from '../../src/data/lootTables';
import { MONSTERS } from '../../src/data/monsters';
import { RECIPES } from '../../src/data/recipes';
import { PART_KEYS, VEHICLE_PARTS } from '../../src/data/vehicleParts';

describe('Content Data Referential Integrity', () => {
  it('all loot tables reference valid items', () => {
    for (const table of Object.values(LOOT_TABLES)) {
      expect(table.entries.length).toBeGreaterThan(0);
      for (const e of table.entries) {
        expect(ITEMS[e.itemId], `missing loot item ${e.itemId}`).toBeDefined();
      }
    }
  });

  it('all crafting recipes reference valid ingredients and outputs', () => {
    for (const r of RECIPES) {
      expect(ITEMS[r.outputItemId], `missing output ${r.outputItemId}`).toBeDefined();
      for (const ing of r.ingredients) {
        expect(ITEMS[ing.itemId], `missing ingredient ${ing.itemId}`).toBeDefined();
      }
    }
  });

  it('all 6 chassis tiers and 6 modular part tracks reference valid items', () => {
    expect(CHASSIS_LIST).toHaveLength(6);
    for (const c of CHASSIS_LIST) {
      for (const cost of c.evolutionCost ?? []) {
        expect(ITEMS[cost.itemId], `missing chassis cost item ${cost.itemId}`).toBeDefined();
      }
    }
    for (const key of PART_KEYS) {
      const track = VEHICLE_PARTS[key];
      expect(track.tiers).toHaveLength(5);
      for (const tier of track.tiers) {
        for (const cost of tier.cost) {
          expect(ITEMS[cost.itemId], `missing part cost item ${cost.itemId}`).toBeDefined();
        }
      }
    }
  });

  it('all monster drops and encounters reference valid items', () => {
    for (const m of Object.values(MONSTERS)) {
      for (const d of m.dropTable) {
        expect(ITEMS[d.itemId], `missing drop ${d.itemId}`).toBeDefined();
      }
    }
    for (const enc of Object.values(ENCOUNTERS)) {
      for (const c of enc.choices) {
        if (c.requiredItem) {
          expect(ITEMS[c.requiredItem.itemId]).toBeDefined();
        }
        for (const o of c.outcomes) {
          for (const g of o.grantItems ?? []) {
            expect(ITEMS[g.itemId]).toBeDefined();
          }
        }
      }
    }
  });
});
