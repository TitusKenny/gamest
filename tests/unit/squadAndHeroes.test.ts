import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/sim/createGame';
import { getHeroEffectiveStats } from '../../src/sim/squad';
import { dispatchAction, stepSimulation } from '../../src/sim/stepSimulation';

describe('Hero Squad Recruitment & Synergies', () => {
  it('recruits heroes up to seat capacity and applies Mechanic auto-repair', () => {
    const g = createNewGame(30);
    // Lv1 Sedan has 2 seats (1 leader + 1 recruitable)
    const res1 = dispatchAction(g, { type: 'RECRUIT_HERO', heroTemplateId: 'mechanic_tuan' });
    expect(res1.events.some((e) => e.type === 'hero_recruited')).toBe(true);
    expect(g.squad.members).toHaveLength(2);

    // Recruiting a 3rd without upgrading chassis or replacing should be blocked
    const res2 = dispatchAction(g, { type: 'RECRUIT_HERO', heroTemplateId: 'marksman_linh' });
    expect(res2.events.some((e) => e.type === 'hero_recruited')).toBe(false);
    expect(g.squad.members).toHaveLength(2);

    // Mechanic passive repair restores vehicle durability over time
    g.vehicle.durability = 50;
    for (let i = 0; i < 60; i++) {
      stepSimulation(
        g,
        { accelerate: false, brake: true, laneUp: false, laneDown: false, interact: false },
        1 / 60,
      );
    }
    expect(g.vehicle.durability).toBeGreaterThan(50);
  });

  it('unlocks more hero slots as vehicle chassis evolves and allows SOS recruitment into open seats', () => {
    const g = createNewGame(31);
    // Lv1 Sedan: 2 seats
    dispatchAction(g, { type: 'BROADCAST_SOS_RECRUIT' });
    expect(g.squad.members).toHaveLength(2);

    // Full at Lv1 -> cannot recruit 3rd
    dispatchAction(g, { type: 'BROADCAST_SOS_RECRUIT' });
    expect(g.squad.members).toHaveLength(2);

    // Evolve to Lv4 Survival Bus (6 seats) -> can recruit up to 6 heroes
    g.vehicle.chassisLevel = 4;
    g.vehicle.energy = 100;
    for (let i = 0; i < 4; i++) {
      dispatchAction(g, { type: 'BROADCAST_SOS_RECRUIT' });
    }
    expect(g.squad.members).toHaveLength(6);
  });

  it('equips and unequips gear across 5 hero slots and triggers hero active skill', () => {
    const g = createNewGame(32);
    const leader = g.squad.members[0];
    const before = getHeroEffectiveStats(leader);

    // Equip starter pistol & leather armor from gearBag
    expect(g.gearBag.length).toBeGreaterThanOrEqual(2);
    const pistolUid = g.gearBag[0].uid;
    const armorUid = g.gearBag[1].uid;

    dispatchAction(g, { type: 'EQUIP_GEAR', heroId: leader.id, gearUid: pistolUid });
    dispatchAction(g, { type: 'EQUIP_GEAR', heroId: leader.id, gearUid: armorUid });

    const after = getHeroEffectiveStats(leader);
    expect(after.attack).toBeGreaterThan(before.attack);
    expect(after.maxHp).toBeGreaterThan(before.maxHp);
    expect(leader.equipment.weapon).not.toBeNull();
    expect(leader.equipment.armor).not.toBeNull();

    // Unequip weapon back to bag
    dispatchAction(g, { type: 'UNEQUIP_GEAR', heroId: leader.id, slot: 'weapon' });
    expect(leader.equipment.weapon).toBeNull();
    expect(g.gearBag.some((x) => x.uid === pistolUid)).toBe(true);

    // Active skill works and enters cooldown
    leader.hp = 50;
    dispatchAction(g, { type: 'USE_HERO_SKILL', heroId: leader.id });
    expect(leader.hp).toBeGreaterThan(50);
    expect(leader.skillCooldownSec).toBeGreaterThan(0);
  });
});
