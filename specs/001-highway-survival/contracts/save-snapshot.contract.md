# Contract: Versioned Save Snapshot (`src/storage/saveRepository.ts`)

**Feature**: `001-highway-survival` (v2) | **Storage Key**: `gamest.save.v1`

## 1. Persisted JSON Format
```ts
export const CURRENT_SAVE_VERSION = 1 as const;

export interface SaveSnapshot {
  saveVersion: typeof CURRENT_SAVE_VERSION;
  savedAtIso: string;
  state: GameState; // includes squad.members, vehicle.chassisLevel, vehicle.parts, inventory, clock, weather, stats
}
```

## 2. Repository Interface
```ts
export interface SaveLoadResult {
  ok: boolean;
  snapshot?: SaveSnapshot;
  reason?: 'not_found' | 'corrupted_json' | 'unsupported_version' | 'invalid_schema';
}

export interface SaveRepository {
  save(state: GameState): boolean;
  load(): SaveLoadResult;
  clear(): void;
  hasSave(): boolean;
}
```

## 3. Validation & Resilience Rules
- On `save()`: Only persists when `state.mode !== 'title'` and `state.mode !== 'gameover'`. Clears save on `gameover`.
- On `load()`:
  1. Safely `JSON.parse`; invalid JSON -> `{ ok: false, reason: 'corrupted_json' }`.
  2. Verifies `saveVersion === CURRENT_SAVE_VERSION`.
  3. Validates required fields (`seed`, `squad.members.length >= 1`, `vehicle.chassisLevel` in `1..6`, all 6 `vehicle.parts` keys present and in `0..5`, `inventory.slots` array, `clock.day >= 1`).
  4. Resets transient `projectiles = []` and restores cleanly without crashing.
- Auto-save triggers: every `1 km` milestone, after chest loot / crafting / part upgrade / chassis evolution / hero recruitment / Boss kill / encounter resolution, and every `30 seconds` of driving.
