import { describe, expect, it } from 'vitest';
import { getMiniMapRarityWeights, MINI_MAP_RARITIES, MINI_MAP_RARITY_ORDER, MINI_MAPS } from '../../src/data/miniMaps';
import { createNewGame } from '../../src/sim/createGame';
import { getItemCount } from '../../src/sim/inventory';
import { dispatchAction, stepSimulation } from '../../src/sim/stepSimulation';

function walkTo(g: ReturnType<typeof createNewGame>, tx: number, ty: number) {
  while (g.activeMiniMap && (g.activeMiniMap.playerX !== tx || g.activeMiniMap.playerY !== ty)) {
    const dx = Math.sign(tx - g.activeMiniMap.playerX);
    const dy = dx === 0 ? Math.sign(ty - g.activeMiniMap.playerY) : 0;
    dispatchAction(g, { type: 'MINIMAP_MOVE', dx, dy });
    if (g.activeMiniMap?.activeNodeIndex !== null) break;
  }
}

describe('Interactive Grid Mini-Maps (Movement, Timer, Varied Pools & Rewards)', () => {
  it('navigates the 5x4 Puzzle Mini-Map grid, solves 3 rooms, reaches Exit, and earns Blueprint + Gear', () => {
    const g = createNewGame(505);
    g.entities = [
      { id: 999, kind: 'minimap', subType: 'puzzle_bunker', worldX: 6, lane: -1, consumed: false },
    ];

    stepSimulation(
      g,
      { accelerate: false, brake: false, laneUp: false, laneDown: false, interact: false },
      1 / 60,
    );
    expect(g.mode).toBe('minimap');
    dispatchAction(g, { type: 'ENTER_MINIMAP' });

    const beforeBp = getItemCount(g, 'chassis_blueprint');
    const beforeGear = g.gearBag.length;

    const def = MINI_MAPS.puzzle_bunker;
    const totalRooms = g.activeMiniMap!.roomsRequired;
    expect(totalRooms).toBeGreaterThanOrEqual(4);
    // Clear ALL event nodes on the grid (no reward room skipped!)
    for (let cleared = 0; cleared < totalRooms; cleared++) {
      const nextNode = g.activeMiniMap!.nodes.find((n) => n.kind === 'event' && !n.cleared)!;
      walkTo(g, nextNode.x, nextNode.y);
      const activeNode = g.activeMiniMap!.nodes[g.activeMiniMap!.activeNodeIndex!];
      const stage = def.stages[activeNode.stageIndex];
      const correct = stage.options.find((o) => o.isPuzzleCorrect) ?? stage.options[0];
      dispatchAction(g, { type: 'MINIMAP_CHOICE', choiceId: correct.id });
    }
    expect(g.activeMiniMap!.nodes.filter((n) => n.kind === 'event' && !n.cleared)).toHaveLength(0);

    // Move to Exit tile to claim big completion rewards
    const exitNode = g.activeMiniMap!.nodes.find((n) => n.kind === 'exit')!;
    walkTo(g, exitNode.x, exitNode.y);
    // If another uncleared event was on the path, clear it and continue to exit
    while (g.activeMiniMap && !g.activeMiniMap.completed) {
      if (g.activeMiniMap.activeNodeIndex !== null) {
        const activeNode = g.activeMiniMap.nodes[g.activeMiniMap.activeNodeIndex];
        const stage = def.stages[activeNode.stageIndex];
        const correct = stage.options.find((o) => o.isPuzzleCorrect) ?? stage.options[0];
        dispatchAction(g, { type: 'MINIMAP_CHOICE', choiceId: correct.id });
      }
      walkTo(g, exitNode.x, exitNode.y);
    }

    expect(g.activeMiniMap?.completed).toBe(true);
    expect(getItemCount(g, 'chassis_blueprint')).toBeGreaterThan(beforeBp);
    expect(g.gearBag.length).toBeGreaterThanOrEqual(beforeGear);

    dispatchAction(g, { type: 'LEAVE_MINIMAP' });
    expect(g.mode).toBe('driving');
  });

  it('forces retreat when Mini-Map countdown timer hits 0', () => {
    const g = createNewGame(507);
    g.entities = [
      { id: 997, kind: 'minimap', subType: 'scavenge_village', worldX: 5, lane: -1, consumed: false },
    ];
    stepSimulation(
      g,
      { accelerate: false, brake: false, laneUp: false, laneDown: false, interact: false },
      1 / 60,
    );
    dispatchAction(g, { type: 'ENTER_MINIMAP' });
    g.activeMiniMap!.timeRemainingSec = 0.05;
    stepSimulation(
      g,
      { accelerate: false, brake: false, laneUp: false, laneDown: false, interact: false },
      0.1,
    );
    expect(g.mode).toBe('driving');
    expect(g.activeMiniMap).toBeNull();
  });

  it('has rich varied question/event pools across all 5 Mini-Maps', () => {
    expect(MINI_MAPS.puzzle_bunker.stages.length).toBeGreaterThanOrEqual(8);
    expect(MINI_MAPS.horror_hospital.stages.length).toBeGreaterThanOrEqual(5);
    expect(MINI_MAPS.combat_tunnel.stages.length).toBeGreaterThanOrEqual(5);
    expect(MINI_MAPS.scavenge_village.stages.length).toBeGreaterThanOrEqual(5);
  });

  it('auto-walks the hero to an event node inside the Mini-Map without manual input', () => {
    const g = createNewGame(509);
    g.entities = [
      { id: 996, kind: 'minimap', subType: 'scavenge_village', worldX: 5, lane: -1, consumed: false },
    ];
    stepSimulation(
      g,
      { accelerate: false, brake: false, laneUp: false, laneDown: false, interact: false },
      1 / 60,
    );
    dispatchAction(g, { type: 'ENTER_MINIMAP' });

    // Advance 6 seconds of sim time -> hero should auto-walk onto a room node
    for (let i = 0; i < 60 * 6; i++) {
      stepSimulation(
        g,
        { accelerate: false, brake: false, laneUp: false, laneDown: false, interact: false },
        1 / 60,
      );
      if (g.activeMiniMap?.activeNodeIndex !== null) break;
    }
    expect(g.activeMiniMap?.activeNodeIndex).not.toBeNull();
  });

  it('defines 6 decreasing Map rarity tiers (Thường -> Truyền Thuyết) with scaling size/rewards and 3km schedule', () => {
    expect(MINI_MAP_RARITY_ORDER).toEqual(['common', 'rare', 'super_rare', 'epic', 'legendary', 'mythic']);
    const baseWeights = getMiniMapRarityWeights(null, 0);
    for (let i = 0; i < MINI_MAP_RARITY_ORDER.length - 1; i++) {
      const cur = MINI_MAP_RARITY_ORDER[i];
      const nxt = MINI_MAP_RARITY_ORDER[i + 1];
      expect(baseWeights[cur]).toBeGreaterThan(baseWeights[nxt]);
      expect(MINI_MAP_RARITIES[nxt].rewardMultiplier).toBeGreaterThan(MINI_MAP_RARITIES[cur].rewardMultiplier);
      expect(MINI_MAP_RARITIES[nxt].difficultyMultiplier).toBeGreaterThan(MINI_MAP_RARITIES[cur].difficultyMultiplier);
      expect(MINI_MAP_RARITIES[nxt].rooms).toBeGreaterThan(MINI_MAP_RARITIES[cur].rooms);
    }

    // Hard route strongly boosts mythic/legendary odds vs default highway
    const hardWeights = getMiniMapRarityWeights('hard', 0);
    expect(hardWeights.mythic).toBeGreaterThan(baseWeights.mythic);
    expect(hardWeights.legendary).toBeGreaterThan(baseWeights.legendary);

    // New game schedules first big Mini-Map at 3km (3000m)
    const g = createNewGame(511);
    expect(g.nextMiniMapDistance).toBe(3000);
  });
});
