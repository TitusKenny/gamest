import { ITEMS } from '../data/items';
import { nextRandom } from './prng';
import type { GameState, ItemStack } from './types';
import { getSquadConsumableMultiplier } from './squad';
import { getEffectiveVehicleStats } from './vehicleStats';

const STATUS_ONLY_CATEGORIES = new Set(['food', 'water', 'fuel', 'energy']);

/**
 * Adds loot cleanly:
 * - Crafting materials, blueprints, monster cores, medkits, repair kits always go into Cargo Inventory.
 * - Status supplies (food, water, fuel, energy) replenish vehicle/squad status bars directly (~80%),
 *   with a low ~20% chance of dropping as a pocket reserve item into Cargo Inventory!
 */
export function collectLootItem(
  state: GameState,
  itemId: string,
  quantity: number,
  directStatusChance = 0.8,
): string {
  const def = ITEMS[itemId];
  if (!def || quantity <= 0) return '';

  if (STATUS_ONLY_CATEGORIES.has(def.category) && def.effects) {
    const [nextRng, roll] = nextRandom(state.rngState);
    state.rngState = nextRng;

    if (roll < directStatusChance) {
      const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
      const boost = getSquadConsumableMultiplier(state.squad);
      const eff = def.effects;
      const parts: string[] = [];
      if (eff.hunger) {
        const gain = Math.round(eff.hunger * quantity * 0.6 * boost);
        state.squad.hunger = Math.min(100, state.squad.hunger + gain);
        parts.push(`+${gain} Đói`);
      }
      if (eff.thirst) {
        const gain = Math.round(eff.thirst * quantity * 0.6 * boost);
        state.squad.thirst = Math.min(100, state.squad.thirst + gain);
        parts.push(`+${gain} Khát`);
      }
      if (eff.warmth) {
        const gain = Math.round(eff.warmth * quantity * 0.6 * boost);
        state.squad.warmth = Math.min(100, state.squad.warmth + gain);
        parts.push(`+${gain} Ấm`);
      }
      if (eff.fuel) {
        const gain = Math.round(eff.fuel * quantity * 0.65);
        state.vehicle.fuel = Math.min(stats.maxFuel, state.vehicle.fuel + gain);
        parts.push(`+${gain} Xăng`);
      }
      if (eff.energy) {
        const gain = Math.round(eff.energy * quantity * 0.65);
        state.vehicle.energy = Math.min(stats.maxEnergy, state.vehicle.energy + gain);
        parts.push(`+${gain}⚡`);
      }
      return parts.join('/');
    }
  }

  const { added } = addItem(state, itemId, quantity);
  return added > 0 ? `${added}x ${def.name}` : '';
}

export function getItemCount(state: GameState, itemId: string): number {
  let total = 0;
  for (const slot of state.inventory.slots) {
    if (slot.itemId === itemId) total += slot.quantity;
  }
  return total;
}

export function hasItems(state: GameState, costs: readonly ItemStack[], discount = 0): boolean {
  for (const c of costs) {
    const needed = Math.max(1, Math.ceil(c.quantity * (1 - discount)));
    if (getItemCount(state, c.itemId) < needed) return false;
  }
  return true;
}

export function removeItems(state: GameState, costs: readonly ItemStack[], discount = 0): boolean {
  if (!hasItems(state, costs, discount)) return false;
  for (const c of costs) {
    let remaining = Math.max(1, Math.ceil(c.quantity * (1 - discount)));
    for (let i = state.inventory.slots.length - 1; i >= 0 && remaining > 0; i--) {
      const slot = state.inventory.slots[i];
      if (slot.itemId !== c.itemId) continue;
      const take = Math.min(slot.quantity, remaining);
      slot.quantity -= take;
      remaining -= take;
      if (slot.quantity <= 0) {
        state.inventory.slots.splice(i, 1);
      }
    }
  }
  return true;
}

export function addItem(
  state: GameState,
  itemId: string,
  quantity: number,
): { added: number; rejected: number } {
  const def = ITEMS[itemId];
  if (!def || quantity <= 0) return { added: 0, rejected: quantity };

  const maxSlots = getEffectiveVehicleStats(state.vehicle, state.squad).cargoSlots;
  let remaining = quantity;

  // Fill existing stacks first
  for (const slot of state.inventory.slots) {
    if (slot.itemId !== itemId) continue;
    const space = def.stackLimit - slot.quantity;
    if (space <= 0) continue;
    const put = Math.min(space, remaining);
    slot.quantity += put;
    remaining -= put;
    if (remaining <= 0) break;
  }

  // Allocate new slots
  while (remaining > 0 && state.inventory.slots.length < maxSlots) {
    const put = Math.min(def.stackLimit, remaining);
    state.inventory.slots.push({ itemId, quantity: put });
    remaining -= put;
  }

  const rejected = remaining;
  if (rejected > 0) {
    state.log.push({
      id: state.nextEntityId++,
      text: `⚠ KHO ĐẦY (${state.inventory.slots.length}/${maxSlots})! Không thể nhận ${rejected}x ${def.name}. Hãy dùng/bỏ đồ hoặc nâng Khoang Hàng!`,
      tone: 'danger',
      day: state.clock.day,
    });
    if (state.log.length > 30) {
      state.log.splice(0, state.log.length - 30);
    }
  }

  return { added: quantity - remaining, rejected };
}

export function useItem(state: GameState, itemId: string, targetHeroId?: string): string | null {
  const def = ITEMS[itemId];
  if (!def || !def.effects) return null;
  if (!hasItems(state, [{ itemId, quantity: 1 }])) return null;

  const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
  const boost = getSquadConsumableMultiplier(state.squad);
  const eff = def.effects;

  removeItems(state, [{ itemId, quantity: 1 }]);

  if (eff.hunger) {
    state.squad.hunger = Math.min(100, state.squad.hunger + eff.hunger * boost);
  }
  if (eff.thirst) {
    state.squad.thirst = Math.min(100, state.squad.thirst + eff.thirst * boost);
  }
  if (eff.warmth) {
    state.squad.warmth = Math.min(100, state.squad.warmth + eff.warmth * boost);
  }
  if (eff.hp) {
    const healAmount = eff.hp * boost;
    const target =
      (targetHeroId ? state.squad.members.find((m) => m.id === targetHeroId && m.hp > 0) : null) ??
      [...state.squad.members]
        .filter((m) => m.hp > 0)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (target) {
      target.hp = Math.min(target.maxHp, target.hp + healAmount);
    }
  }
  if (eff.fuel) {
    state.vehicle.fuel = Math.min(stats.maxFuel, state.vehicle.fuel + eff.fuel);
  }
  if (eff.energy) {
    state.vehicle.energy = Math.min(stats.maxEnergy, state.vehicle.energy + eff.energy);
  }
  if (eff.durability) {
    state.vehicle.durability = Math.min(stats.maxDurability, state.vehicle.durability + eff.durability);
  }

  return `Đã dùng ${def.name}.`;
}
