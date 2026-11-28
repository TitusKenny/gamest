import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/sim/createGame';
import { dispatchAction, stepSimulation } from '../../src/sim/stepSimulation';

describe('Route Fork Zones (+1/+2/+3 Temp Difficulty, Rewards & Permanent Scaling)', () => {
  it('triggers route fork, applies +3 Hard zone bonus & reward multiplier, then returns to default with baseDifficulty +1', () => {
    const g = createNewGame(707);
    expect(g.zone.baseDifficulty).toBe(0);
    expect(g.zone.tempDifficultyBonus).toBe(0);

    // Drive up to first fork at 1500m
    g.distanceMeters = g.zone.nextForkDistance - 0.2;
    stepSimulation(
      g,
      { accelerate: true, brake: false, laneUp: false, laneDown: false, interact: false },
      1 / 60,
    );
    expect(g.mode).toBe('route_fork');

    // Choose Hard (+3) -> Inferno Zone
    dispatchAction(g, { type: 'CHOOSE_ROUTE_ZONE', tier: 'hard' });
    expect(g.mode).toBe('driving');
    expect(g.zone.activeZone).toBe('zone_hard_inferno');
    expect(g.zone.tempDifficultyBonus).toBe(3);
    expect(g.zone.rewardMultiplier).toBe(2.2);

    const beforeGear = g.gearBag.length;
    // Complete the 200m segment -> returns to default highway & baseDifficulty becomes 1
    g.distanceMeters = g.zone.zoneEndDistance;
    stepSimulation(
      g,
      { accelerate: true, brake: false, laneUp: false, laneDown: false, interact: false },
      1 / 60,
    );
    expect(g.zone.activeZone).toBe('highway_default');
    expect(g.zone.tempDifficultyBonus).toBe(0);
    expect(g.zone.rewardMultiplier).toBe(1.0);
    expect(g.zone.baseDifficulty).toBe(1);
    expect(g.gearBag.length).toBeGreaterThanOrEqual(beforeGear);
  });
});
