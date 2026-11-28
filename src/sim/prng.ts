/**
 * Deterministic mulberry32 PRNG.
 * Takes uint32 state, returns [nextState, floatIn0To1).
 */
export function nextRandom(rngState: number): [number, number] {
  let t = (rngState + 0x6d2b79f5) >>> 0;
  const nextState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [nextState, value];
}

export function randomInt(rngState: number, min: number, max: number): [number, number] {
  const [nextState, r] = nextRandom(rngState);
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  return [nextState, lo + Math.floor(r * (hi - lo + 1))];
}

export function pickWeighted<T extends { weight: number }>(
  rngState: number,
  entries: readonly T[],
): [number, T] {
  let total = 0;
  for (const e of entries) {
    total += e.weight;
  }
  const [nextState, r] = nextRandom(rngState);
  let cursor = r * total;
  for (const e of entries) {
    cursor -= e.weight;
    if (cursor <= 0) {
      return [nextState, e];
    }
  }
  return [nextState, entries[entries.length - 1]];
}
