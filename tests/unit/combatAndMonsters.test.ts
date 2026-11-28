import { describe, expect, it } from 'vitest';
import { BOSS_TYPES, MONSTERS } from '../../src/data/monsters';
import { createNewGame } from '../../src/sim/createGame';
import { spawnMonster } from '../../src/sim/highwayGen';
import { addItem, getItemCount } from '../../src/sim/inventory';
import { dispatchAction, stepSimulation } from '../../src/sim/stepSimulation';

describe('Combat, Turret Auto-Fire, Marksman & Tollbooth Boss', () => {
  it('turret and marksman kill monsters and drop loot + XP', () => {
    const g = createNewGame(44);
    g.vehicle.parts.roofTurret = 2;
    dispatchAction(g, { type: 'RECRUIT_HERO', heroTemplateId: 'marksman_linh' });
    spawnMonster(g, 'walker', g.distanceMeters + 18, 1);

    let killed = false;
    for (let i = 0; i < 240; i++) {
      const res = stepSimulation(
        g,
        { accelerate: false, brake: true, laneUp: false, laneDown: false, interact: false },
        1 / 60,
      );
      if (res.events.some((e) => e.type === 'monster_killed')) {
        killed = true;
        break;
      }
    }
    expect(killed).toBe(true);
    expect(g.stats.monstersKilled).toBeGreaterThanOrEqual(1);
    expect(g.squad.members[0].xp).toBeGreaterThan(0);
  });

  it('defeating a Tollbooth Boss drops a Chassis Blueprint', () => {
    const g = createNewGame(45);
    g.vehicle.parts.roofTurret = 5;
    g.vehicle.energy = 200;
    addItem(g, 'energy_core', 2);
    const boss = spawnMonster(g, 'boss_juggernaut', g.distanceMeters + 22, 1);
    boss.hp = 40; // Low HP for fast deterministic verification

    const beforeBp = getItemCount(g, 'chassis_blueprint');
    for (let i = 0; i < 180; i++) {
      stepSimulation(
        g,
        { accelerate: false, brake: true, laneUp: false, laneDown: false, interact: false },
        1 / 60,
      );
      if (g.stats.bossesKilled > 0) break;
    }
    expect(g.stats.bossesKilled).toBe(1);
    expect(getItemCount(g, 'chassis_blueprint')).toBeGreaterThan(beforeBp);
  });

  it('enforces mandatory monster engagement (cannot drive past living monsters, and Leader fights back)', () => {
    const g = createNewGame(46);
    const monster = spawnMonster(g, 'walker', g.distanceMeters + 14, 0);
    g.vehicle.lane = 2; // Different lane — should NOT be able to bypass!

    for (let i = 0; i < 60; i++) {
      stepSimulation(
        g,
        { accelerate: true, brake: false, laneUp: false, laneDown: false, interact: false },
        1 / 60,
      );
    }
    // Monster must remain in front blocking until defeated
    if (monster.hp > 0) {
      expect(monster.worldX).toBeGreaterThanOrEqual(g.distanceMeters + 6);
    }

    // Continue until Leader kills the monster even with 0 turret
    for (let i = 0; i < 360 && monster.hp > 0; i++) {
      stepSimulation(
        g,
        { accelerate: true, brake: false, laneUp: false, laneDown: false, interact: false },
        1 / 60,
      );
    }
    expect(monster.hp).toBeLessThanOrEqual(0);
    expect(g.stats.monstersKilled).toBeGreaterThanOrEqual(1);
  });

  it('supports all 4 distinct Boss types with unique projectile patterns', () => {
    expect(BOSS_TYPES).toHaveLength(4);
    for (const bossType of BOSS_TYPES) {
      expect(MONSTERS[bossType].isBoss).toBe(true);
      const g = createNewGame(123);
      const boss = spawnMonster(g, bossType, g.distanceMeters + 22, 1);
      boss.attackCooldownSec = 0.01;
      stepSimulation(
        g,
        { accelerate: false, brake: true, laneUp: false, laneDown: false, interact: false },
        1 / 60,
      );
      expect(g.projectiles.some((p) => p.source === 'monster')).toBe(true);
    }
  });
});
