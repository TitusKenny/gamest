import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/sim/createGame';
import { SaveRepository, type StorageLike } from '../../src/storage/saveRepository';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

describe('Versioned SaveRepository', () => {
  it('saves and restores full squad, modular parts, and chassis state', () => {
    const repo = new SaveRepository(createMemoryStorage());
    const g = createNewGame(999);
    g.distanceMeters = 1450;
    g.vehicle.chassisLevel = 4;
    g.vehicle.parts.roofTurret = 3;
    g.vehicle.energy = 42;

    expect(repo.save(g)).toBe(true);
    const loaded = repo.load();
    expect(loaded.ok).toBe(true);
    expect(loaded.snapshot?.state.distanceMeters).toBe(1450);
    expect(loaded.snapshot?.state.vehicle.chassisLevel).toBe(4);
    expect(loaded.snapshot?.state.vehicle.parts.roofTurret).toBe(3);
    expect(loaded.snapshot?.state.vehicle.energy).toBe(42);
  });

  it('gracefully handles corrupted JSON without throwing', () => {
    const storage = createMemoryStorage();
    storage.setItem('gamest.save.v1', '{broken json');
    const repo = new SaveRepository(storage);
    const res = repo.load();
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('corrupted_json');
  });
});
