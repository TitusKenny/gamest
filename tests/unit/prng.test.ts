import { describe, expect, it } from 'vitest';
import { nextRandom, pickWeighted, randomInt } from '../../src/sim/prng';

describe('Seeded PRNG (mulberry32)', () => {
  it('produces identical sequences for the same seed', () => {
    let s1 = 123456;
    let s2 = 123456;
    for (let i = 0; i < 50; i++) {
      const [ns1, v1] = nextRandom(s1);
      const [ns2, v2] = nextRandom(s2);
      expect(v1).toBe(v2);
      expect(v1).toBeGreaterThanOrEqual(0);
      expect(v1).toBeLessThan(1);
      s1 = ns1;
      s2 = ns2;
    }
  });

  it('randomInt stays within inclusive bounds', () => {
    let s = 98765;
    for (let i = 0; i < 100; i++) {
      const [ns, val] = randomInt(s, 3, 7);
      expect(val).toBeGreaterThanOrEqual(3);
      expect(val).toBeLessThanOrEqual(7);
      s = ns;
    }
  });

  it('pickWeighted returns valid entries deterministically', () => {
    const items = [
      { id: 'a', weight: 10 },
      { id: 'b', weight: 90 },
    ];
    const [, first] = pickWeighted(42, items);
    const [, second] = pickWeighted(42, items);
    expect(first.id).toBe(second.id);
  });
});
