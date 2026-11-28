import { ITEMS } from '../data/items';
import { PART_KEYS } from '../data/vehicleParts';
import { createEmptyEquipment, defaultPositionForRole } from '../sim/squad';
import type { GameState } from '../sim/types';

export const CURRENT_SAVE_VERSION = 1 as const;
export const SAVE_STORAGE_KEY = 'gamest.save.v1';

export interface SaveSnapshot {
  saveVersion: typeof CURRENT_SAVE_VERSION;
  savedAtIso: string;
  state: GameState;
}

export interface SaveLoadResult {
  ok: boolean;
  snapshot?: SaveSnapshot;
  reason?: 'not_found' | 'corrupted_json' | 'unsupported_version' | 'invalid_schema';
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function isValidGameState(raw: unknown): raw is GameState {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Record<string, unknown>;
  if (typeof s.seed !== 'number' || typeof s.distanceMeters !== 'number') return false;

  const squad = s.squad as Record<string, unknown> | undefined;
  if (!squad || !Array.isArray(squad.members) || squad.members.length < 1) return false;

  const vehicle = s.vehicle as Record<string, unknown> | undefined;
  if (!vehicle || typeof vehicle.chassisLevel !== 'number') return false;
  if (vehicle.chassisLevel < 1 || vehicle.chassisLevel > 6) return false;

  const parts = vehicle.parts as Record<string, unknown> | undefined;
  if (!parts) return false;
  for (const key of PART_KEYS) {
    const lv = parts[key];
    if (typeof lv !== 'number' || lv < 0 || lv > 5) return false;
  }

  const inv = s.inventory as Record<string, unknown> | undefined;
  if (!inv || !Array.isArray(inv.slots)) return false;

  const clock = s.clock as Record<string, unknown> | undefined;
  if (!clock || typeof clock.day !== 'number' || clock.day < 1) return false;

  return true;
}

export class SaveRepository {
  private storage: StorageLike | null;

  constructor(storage?: StorageLike | null) {
    this.storage = storage !== undefined ? storage : typeof localStorage !== 'undefined' ? localStorage : null;
  }

  save(state: GameState): boolean {
    if (!this.storage) return false;
    if (state.mode === 'gameover') {
      this.clear();
      return false;
    }
    if (state.mode === 'title') return false;

    const snapshot: SaveSnapshot = {
      saveVersion: CURRENT_SAVE_VERSION,
      savedAtIso: new Date().toISOString(),
      state: {
        ...state,
        projectiles: [], // transient projectiles excluded
      },
    };
    try {
      this.storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(snapshot));
      return true;
    } catch {
      return false;
    }
  }

  load(): SaveLoadResult {
    if (!this.storage) return { ok: false, reason: 'not_found' };
    const raw = this.storage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return { ok: false, reason: 'not_found' };

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, reason: 'corrupted_json' };
    }

    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, reason: 'invalid_schema' };
    }
    const obj = parsed as Record<string, unknown>;
    if (obj.saveVersion !== CURRENT_SAVE_VERSION) {
      return { ok: false, reason: 'unsupported_version' };
    }
    if (!isValidGameState(obj.state)) {
      return { ok: false, reason: 'invalid_schema' };
    }

    // Auto-merge duplicate item stacks respecting each item's stackLimit (99)
    const mergedMap = new Map<string, number>();
    for (const slot of obj.state.inventory.slots) {
      mergedMap.set(slot.itemId, (mergedMap.get(slot.itemId) ?? 0) + slot.quantity);
    }
    const compactedSlots: Array<{ itemId: string; quantity: number }> = [];
    for (const [itemId, total] of mergedMap.entries()) {
      let rem = total;
      const limit = ITEMS[itemId]?.stackLimit ?? 99;
      while (rem > 0) {
        const take = Math.min(limit, rem);
        compactedSlots.push({ itemId, quantity: take });
        rem -= take;
      }
    }

    const restoredState: GameState = {
      ...obj.state,
      nextMiniMapDistance:
        typeof obj.state.nextMiniMapDistance === 'number'
          ? obj.state.nextMiniMapDistance
          : Math.floor(obj.state.distanceMeters) + 3000,
      inventory: { slots: compactedSlots },
      gearBag: Array.isArray(obj.state.gearBag) ? obj.state.gearBag : [],
      completedMissionIds: Array.isArray(obj.state.completedMissionIds)
        ? obj.state.completedMissionIds
        : [],
      activeMiniMap: obj.state.activeMiniMap
        ? {
            ...obj.state.activeMiniMap,
            rarity: obj.state.activeMiniMap.rarity ?? 'common',
          }
        : null,
      vehicle: {
        ...obj.state.vehicle,
        generatorOn: Boolean(obj.state.vehicle.generatorOn),
      },
      zone: obj.state.zone ?? {
        activeZone: 'highway_default',
        activeTier: null,
        baseDifficulty: 0,
        tempDifficultyBonus: 0,
        rewardMultiplier: 1.0,
        zoneEndDistance: 0,
        nextForkDistance: Math.floor(obj.state.distanceMeters) + 1500,
      },
      horde: obj.state.horde ?? {
        active: false,
        killed: 0,
        targetKills: 0,
        nextSpawnSec: 0,
        nextHordeDistance: Math.floor(obj.state.distanceMeters) + 1200,
      },
      squad: {
        ...obj.state.squad,
        members: obj.state.squad.members.map((m) => ({
          ...m,
          skillCooldownSec: typeof m.skillCooldownSec === 'number' ? m.skillCooldownSec : 0,
          position: m.position ?? defaultPositionForRole(m.role),
          crystalPower: typeof m.crystalPower === 'number' ? m.crystalPower : 0,
          equipment: m.equipment ?? createEmptyEquipment(),
        })),
      },
      mode:
        obj.state.mode === 'route_fork'
          ? 'route_fork'
          : obj.state.activeMiniMap
            ? 'minimap'
            : obj.state.activeEncounter
              ? 'encounter'
              : 'driving',
      projectiles: [],
    };

    return {
      ok: true,
      snapshot: {
        saveVersion: CURRENT_SAVE_VERSION,
        savedAtIso: typeof obj.savedAtIso === 'string' ? obj.savedAtIso : '',
        state: restoredState,
      },
    };
  }

  clear(): void {
    this.storage?.removeItem(SAVE_STORAGE_KEY);
  }

  hasSave(): boolean {
    return this.load().ok;
  }
}
