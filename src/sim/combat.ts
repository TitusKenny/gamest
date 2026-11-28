import { rollGearForChest } from '../data/equipment';
import { MONSTERS } from '../data/monsters';
import { addItem, collectLootItem } from './inventory';
import { nextRandom, pickWeighted, randomInt } from './prng';
import { getHeroEffectiveStats, getSquadFireRateMultiplier, grantSquadXp } from './squad';
import type { GameState, ItemStack, MonsterEntity, SimEvent } from './types';
import { getEffectiveVehicleStats } from './vehicleStats';

function rollMonsterDrops(state: GameState, monster: MonsterEntity): ItemStack[] {
  const def = MONSTERS[monster.type];
  const rolls = monster.isBoss ? 3 : 1;
  const drops: ItemStack[] = [];
  for (let i = 0; i < rolls; i++) {
    const [r1, entry] = pickWeighted(state.rngState, def.dropTable);
    const [r2, qty] = randomInt(r1, entry.minQty, entry.maxQty);
    state.rngState = r2;
    drops.push({ itemId: entry.itemId, quantity: qty });
  }
  if (monster.isBoss && !drops.some((d) => d.itemId === 'chassis_blueprint')) {
    drops.push({ itemId: 'chassis_blueprint', quantity: 1 });
  }
  return drops;
}

function handleMonsterKilled(state: GameState, monster: MonsterEntity, events: SimEvent[]): void {
  monster.hp = 0;
  state.stats.monstersKilled += 1;
  if (monster.isBoss) state.stats.bossesKilled += 1;

  const def = MONSTERS[monster.type];
  grantSquadXp(state, Math.round(def.xpReward * state.zone.rewardMultiplier), events);

  const drops = rollMonsterDrops(state, monster);
  // Drop Energy Crystal (Tinh Thể Năng Lượng) for hero empowerment!
  if (monster.isBoss) {
    const [rCry, cryQty] = randomInt(state.rngState, 2, 4);
    state.rngState = rCry;
    drops.push({ itemId: 'energy_crystal', quantity: cryQty });
  } else {
    const [rCry, cryRoll] = nextRandom(state.rngState);
    state.rngState = rCry;
    if (cryRoll < 0.55) {
      drops.push({ itemId: 'energy_crystal', quantity: 1 });
    }
  }
  for (const d of drops) {
    const qty = Math.max(1, Math.round(d.quantity * state.zone.rewardMultiplier));
    collectLootItem(state, d.itemId, qty, 0.78);
  }
  if (monster.isBoss) {
    const [nextRng, gearDef] = rollGearForChest(state.rngState, 'gold');
    state.rngState = nextRng;
    if (gearDef) {
      state.gearBag.push({ uid: `gear_${state.nextEntityId++}`, defId: gearDef.id });
    }
  }

  // Track Zombie Horde Invasion kill quota!
  if (state.horde?.active) {
    state.horde.killed += 1;
    if (state.horde.killed >= state.horde.targetKills) {
      state.horde.active = false;
      const [rNext, gap] = randomInt(state.rngState, 1900, 2600);
      state.rngState = rNext;
      state.horde.nextHordeDistance = state.distanceMeters + gap;
      const crystalReward = 3 + Math.min(5, state.clock.day);
      addItem(state, 'energy_crystal', crystalReward);
      addItem(state, 'alloy_plate', 4);
      grantSquadXp(state, 160, events);
      state.log.push({
        id: state.nextEntityId++,
        text: `🏆 ĐÃ QUÉT SẠCH ĐỔ BỘ BẦY ZOMBIE (${state.horde.targetKills}/${state.horde.targetKills})! Thưởng +${crystalReward}x 💎 Tinh Thể Năng Lượng, +4x Hợp Kim & +160 XP!`,
        tone: 'good',
        day: state.clock.day,
      });
      events.push({
        type: 'chest_opened',
        tier: 'silver',
        items: [{ itemId: 'energy_crystal', quantity: crystalReward }],
      });
    }
  }

  events.push({
    type: 'monster_killed',
    monsterType: monster.type,
    isBoss: monster.isBoss,
    drops,
  });
}

function damageRandomHero(state: GameState, amount: number): void {
  const alive = state.squad.members.filter((m) => m.hp > 0);
  if (alive.length === 0) return;
  const [nextRng, idx] = randomInt(state.rngState, 0, alive.length - 1);
  state.rngState = nextRng;
  alive[idx].hp = Math.max(0, alive[idx].hp - amount);
}

export function stepCombat(state: GameState, dtSec: number, events: SimEvent[]): void {
  const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
  const fireRateMult = getSquadFireRateMultiplier(state.squad);

  // 1. Move monsters & enforce MANDATORY ENGAGEMENT (cannot bypass living monsters)
  for (const m of state.monsters) {
    if (m.hp <= 0) continue;

    if (m.isBoss) {
      // Boss paces slightly ahead of the vehicle until defeated
      const targetX = state.distanceMeters + 24;
      if (m.worldX > targetX) {
        m.worldX -= Math.min(m.speed * dtSec, m.worldX - targetX);
      } else {
        m.worldX = targetX;
      }
      m.attackCooldownSec -= dtSec;
      if (m.attackCooldownSec <= 0) {
        if (m.type === 'boss_acid_spider') {
          // 3-lane spread acid spit
          m.attackCooldownSec = 2.6;
          for (const targetLane of [0, 1, 2]) {
            state.projectiles.push({
              id: state.nextEntityId++,
              source: 'monster',
              worldX: m.worldX - 3,
              laneY: m.lane,
              vx: -23,
              vy: (targetLane - m.lane) * 0.85,
              damage: Math.round(m.damage * 0.75),
              color: '#a3ff4d',
              ttlSec: 2.2,
            });
          }
        } else if (m.type === 'boss_war_tank') {
          // Twin heavy cannon shells
          m.attackCooldownSec = 2.1;
          state.projectiles.push({
            id: state.nextEntityId++,
            source: 'monster',
            worldX: m.worldX - 4,
            laneY: m.lane,
            vx: -28,
            vy: (state.vehicle.lane - m.lane) * 0.65,
            damage: m.damage,
            color: '#ff9f43',
            ttlSec: 2.0,
          });
          state.projectiles.push({
            id: state.nextEntityId++,
            source: 'monster',
            worldX: m.worldX - 8,
            laneY: m.lane,
            vx: -26,
            vy: (state.vehicle.lane - m.lane) * 0.65,
            damage: Math.round(m.damage * 0.7),
            color: '#ffd166',
            ttlSec: 2.0,
          });
        } else if (m.type === 'boss_frost_titan') {
          // Rapid frost-plasma bolt + chills squad warmth
          m.attackCooldownSec = 1.9;
          state.squad.warmth = Math.max(0, state.squad.warmth - 4);
          state.projectiles.push({
            id: state.nextEntityId++,
            source: 'monster',
            worldX: m.worldX - 3,
            laneY: m.lane,
            vx: -30,
            vy: (state.vehicle.lane - m.lane) * 0.8,
            damage: m.damage,
            color: '#70d6ff',
            ttlSec: 2.0,
          });
        } else {
          // Juggernaut crimson boulder
          m.attackCooldownSec = 2.4;
          state.projectiles.push({
            id: state.nextEntityId++,
            source: 'monster',
            worldX: m.worldX - 3,
            laneY: m.lane,
            vx: -24,
            vy: (state.vehicle.lane - m.lane) * 0.7,
            damage: m.damage,
            color: '#ff5266',
            ttlSec: 2.2,
          });
        }
      }
      continue;
    }

    // Regular monsters intercept and hold blockade in front of the vehicle (cannot be dodged past!)
    const interceptMinX = state.distanceMeters + 7;
    if (m.worldX > interceptMinX) {
      m.worldX -= m.speed * dtSec;
    } else {
      // Hold right in front of the vehicle & lunge at it
      m.worldX = interceptMinX;
      // Track toward vehicle lane so dodging doesn't bypass combat
      if (m.lane !== state.vehicle.lane && state.tickCount % 45 === 0) {
        m.lane = (m.lane + Math.sign(state.vehicle.lane - m.lane)) as 0 | 1 | 2;
      }
    }

    // Close-range ramming or monster attack
    const closeX = Math.abs(m.worldX - state.distanceMeters) < 8.5;
    const sameLane = Math.abs(m.lane - state.vehicle.laneOffsetY) < 0.75;
    if (closeX && sameLane) {
      m.attackCooldownSec -= dtSec;
      if (m.attackCooldownSec <= 0) {
        m.attackCooldownSec = 1.15;
        if (state.vehicle.speed >= 6) {
          // Vehicle rams monster
          const ramDmg = stats.ramDamage * (0.65 + state.vehicle.speed / Math.max(1, stats.maxSpeed));
          m.hp -= ramDmg;
          const hullDmg = Math.max(2, m.damage * (1 - stats.armor) * 0.5);
          state.vehicle.durability = Math.max(0, state.vehicle.durability - hullDmg);
          events.push({ type: 'collision', damage: Math.round(hullDmg), obstacleType: m.type });
          if (m.hp <= 0) {
            handleMonsterKilled(state, m, events);
          } else {
            m.worldX += 5;
          }
        } else {
          // Monster bites vehicle hull (and squad if hull low)
          const hullDmg = Math.max(2, m.damage * (1 - stats.armor) * 0.75);
          state.vehicle.durability = Math.max(0, state.vehicle.durability - hullDmg);
          if (state.vehicle.durability <= 20) {
            damageRandomHero(state, Math.max(3, Math.round(m.damage * 0.45)));
          }
          events.push({ type: 'collision', damage: Math.round(hullDmg), obstacleType: m.type });
        }
      }
    }
  }

  // 2. Roof Turret Auto-Fire (requires Energy > 0)
  if (stats.turretDps > 0 && state.vehicle.energy > 0.2) {
    state.vehicle.turretCooldownSec -= dtSec * fireRateMult;
    if (state.vehicle.turretCooldownSec <= 0) {
      const target = state.monsters
        .filter((m) => m.hp > 0 && m.worldX >= state.distanceMeters - 4 && m.worldX <= state.distanceMeters + stats.turretRangeMeters)
        .sort((a, b) => a.worldX - b.worldX)[0];
      if (target) {
        const fireInterval = 0.42;
        state.vehicle.turretCooldownSec = fireInterval;
        state.vehicle.energy = Math.max(0, state.vehicle.energy - stats.turretEnergyPerShot);
        const shotDamage = Math.max(6, Math.round(stats.turretDps * fireInterval));
        const dx = Math.max(4, target.worldX - state.distanceMeters);
        const speedProj = 68;
        const travelTime = dx / speedProj;
        state.projectiles.push({
          id: state.nextEntityId++,
          source: 'turret',
          worldX: state.distanceMeters + 2,
          laneY: state.vehicle.laneOffsetY,
          vx: speedProj,
          vy: (target.lane - state.vehicle.laneOffsetY) / Math.max(0.12, travelTime),
          damage: shotDamage,
          color: state.vehicle.parts.roofTurret >= 4 ? '#4de6b8' : '#ffd166',
          ttlSec: 1.3,
        });
        events.push({
          type: 'turret_fired',
          source: 'turret',
          worldX: state.distanceMeters + 2,
          laneY: state.vehicle.laneOffsetY,
        });
      }
    }
  }

  // 3. Squad Hero Auto-Fire (ALL alive heroes defend the vehicle with equipped gear stats!)
  for (const hero of state.squad.members) {
    if (hero.hp <= 0) continue;
    if (hero.skillCooldownSec > 0) {
      hero.skillCooldownSec = Math.max(0, hero.skillCooldownSec - dtSec);
    }
    const hs = getHeroEffectiveStats(hero);
    hero.fireCooldownSec -= dtSec * (fireRateMult + hs.fireRateBonus);
    if (hero.fireCooldownSec > 0) continue;

    const range = hero.role === 'marksman' ? 46 : 32;
    const target = state.monsters
      .filter((m) => m.hp > 0 && m.worldX >= state.distanceMeters - 3 && m.worldX <= state.distanceMeters + range)
      .sort((a, b) => a.worldX - b.worldX)[0];
    if (!target) continue;

    hero.fireCooldownSec = hero.role === 'marksman' ? 0.65 : 1.05;
    const dx = Math.max(4, target.worldX - state.distanceMeters);
    const speedProj = 64;
    const travelTime = dx / speedProj;
    state.projectiles.push({
      id: state.nextEntityId++,
      source: 'hero',
      worldX: state.distanceMeters + 1,
      laneY: state.vehicle.laneOffsetY,
      vx: speedProj,
      vy: (target.lane - state.vehicle.laneOffsetY) / Math.max(0.12, travelTime),
      damage: hs.attack,
      color: hero.role === 'marksman' ? '#7ae59b' : '#ffe5a3',
      ttlSec: 1.2,
    });
    events.push({
      type: 'turret_fired',
      source: 'hero',
      worldX: state.distanceMeters + 1,
      laneY: state.vehicle.laneOffsetY,
    });
  }

  // 4. Advance projectiles & resolve hits
  const surviving: typeof state.projectiles = [];
  for (const p of state.projectiles) {
    p.ttlSec -= dtSec;
    p.worldX += p.vx * dtSec;
    p.laneY += p.vy * dtSec;
    if (p.ttlSec <= 0) continue;

    let hit = false;
    if (p.source === 'monster') {
      if (Math.abs(p.worldX - state.distanceMeters) < 4 && Math.abs(p.laneY - state.vehicle.laneOffsetY) < 0.6) {
        const dmg = Math.max(3, Math.round(p.damage * (1 - stats.armor)));
        state.vehicle.durability = Math.max(0, state.vehicle.durability - dmg);
        if (state.vehicle.durability <= 20) {
          damageRandomHero(state, Math.max(4, Math.round(dmg * 0.5)));
        }
        events.push({ type: 'collision', damage: dmg, obstacleType: 'boss_shot' });
        hit = true;
      }
    } else {
      for (const m of state.monsters) {
        if (m.hp <= 0) continue;
        if (Math.abs(p.worldX - m.worldX) < 4.5 && Math.abs(p.laneY - m.lane) < 0.65) {
          m.hp -= p.damage;
          hit = true;
          if (m.hp <= 0) {
            handleMonsterKilled(state, m, events);
          }
          break;
        }
      }
    }

    if (!hit) surviving.push(p);
  }
  state.projectiles = surviving;
}
