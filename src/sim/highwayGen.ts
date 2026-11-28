import { ENCOUNTER_IDS, ENCOUNTERS } from '../data/encounters';
import { LOOT_TABLES } from '../data/lootTables';
import { MINI_MAP_IDS } from '../data/miniMaps';
import { BOSS_TYPES, MONSTERS } from '../data/monsters';
import { nextRandom, pickWeighted, randomInt } from './prng';
import type {
  ChestTier,
  GameState,
  ItemStack,
  MonsterEntity,
  MonsterType,
  ObstacleType,
  SimEvent,
} from './types';
import { getEffectiveVehicleStats } from './vehicleStats';

const SPAWN_AHEAD_METERS = 160;
const DESPAWN_BEHIND_METERS = 35;

export function rollChestLoot(state: GameState, tier: ChestTier): ItemStack[] {
  const table = LOOT_TABLES[tier];
  const [rng1, rolls] = randomInt(state.rngState, table.rollsMin, table.rollsMax);
  state.rngState = rng1;

  const merged = new Map<string, number>();
  for (let i = 0; i < rolls; i++) {
    const [rng2, entry] = pickWeighted(state.rngState, table.entries);
    const [rng3, qty] = randomInt(rng2, entry.minQty, entry.maxQty);
    state.rngState = rng3;
    merged.set(entry.itemId, (merged.get(entry.itemId) ?? 0) + qty);
  }
  return Array.from(merged.entries()).map(([itemId, quantity]) => ({ itemId, quantity }));
}

function pickChestTier(state: GameState): ChestTier {
  const rareBonus = getEffectiveVehicleStats(state.vehicle, state.squad).rareLootBonus;
  const dayFactor = Math.min(0.25, (state.clock.day - 1) * 0.05);
  const [nextRng, r] = nextRandom(state.rngState);
  state.rngState = nextRng;

  const goldThreshold = 0.01 + rareBonus * 0.04 + dayFactor * 0.08;
  const silverThreshold = goldThreshold + 0.05 + rareBonus * 0.09 + dayFactor * 0.14;
  const ironThreshold = silverThreshold + 0.2;

  if (r < goldThreshold) return 'gold';
  if (r < silverThreshold) return 'silver';
  if (r < ironThreshold) return 'iron';
  return 'wood';
}

export function spawnMonster(
  state: GameState,
  type: MonsterType,
  worldX: number,
  lane: 0 | 1 | 2,
): MonsterEntity {
  const def = MONSTERS[type];
  const effectiveDiff = state.zone.baseDifficulty + state.zone.tempDifficultyBonus;
  const bossTierHpScale = def.isBoss
    ? 1 + state.stats.bossesKilled * 0.45 + (state.vehicle.chassisLevel - 1) * 0.25
    : 1;
  const bossTierDmgScale = def.isBoss
    ? 1 + state.stats.bossesKilled * 0.28 + (state.vehicle.chassisLevel - 1) * 0.16
    : 1;
  const scale = (1.35 + (state.clock.day - 1) * 0.25 + effectiveDiff * 0.28) * bossTierHpScale;
  const maxHp = Math.round(def.baseHp * scale);
  const entity: MonsterEntity = {
    id: state.nextEntityId++,
    type,
    name: def.name,
    isBoss: def.isBoss,
    worldX,
    lane,
    hp: maxHp,
    maxHp,
    speed: def.baseSpeed,
    damage: Math.round(
      def.baseDamage *
        (1.25 + (state.clock.day - 1) * 0.16 + effectiveDiff * 0.18) *
        bossTierDmgScale,
    ),
    attackCooldownSec: 0.45,
  };
  state.monsters.push(entity);
  return entity;
}

export function spawnMonsterWave(state: GameState, count: number, events: SimEvent[]): void {
  const available: MonsterType[] =
    state.clock.day >= 2 ? ['walker', 'runner', 'spitter', 'raider'] : ['walker', 'runner'];

  for (let i = 0; i < count; i++) {
    const [r1, idx] = randomInt(state.rngState, 0, available.length - 1);
    const [r2, laneNum] = randomInt(r1, 0, 2);
    const [r3, offset] = randomInt(r2, 48, 105);
    state.rngState = r3;
    spawnMonster(state, available[idx], state.distanceMeters + offset + i * 10, laneNum as 0 | 1 | 2);
  }
  events.push({ type: 'wave_started', count });
}

export function updateHighwayGeneration(state: GameState, events: SimEvent[]): void {
  const horizon = state.distanceMeters + SPAWN_AHEAD_METERS;

  // Periodic roadside chests (very scarce!), obstacles, and rare encounters
  while (state.nextSpawnDistance < horizon) {
    const [r1, step] = randomInt(state.rngState, 85, 140);
    const [r2, roll] = nextRandom(r1);
    state.rngState = r2;

    const spawnX = state.nextSpawnDistance;

    if (roll < 0.14) {
      // Supply Chest on upper roadside shoulder (-1) — scarce for real survival tension!
      const tier = pickChestTier(state);
      state.entities.push({
        id: state.nextEntityId++,
        kind: 'chest',
        subType: tier,
        worldX: spawnX,
        lane: -1,
        consumed: false,
      });
    } else if (roll < 0.27) {
      // Roadside Abandoned Car Wreck for siphoning fuel directly
      state.entities.push({
        id: state.nextEntityId++,
        kind: 'wreck_siphon',
        subType: 'abandoned_car',
        worldX: spawnX,
        lane: -1,
        consumed: false,
      });
    } else if (roll < 0.36) {
      // Roadside Power / Charging Station for recharging Energy
      state.entities.push({
        id: state.nextEntityId++,
        kind: 'power_node',
        subType: 'charging_station',
        worldX: spawnX,
        lane: -1,
        consumed: false,
      });
    } else if (roll < 0.975) {
      // Road Obstacle in one of 3 lanes
      const obstacles: ObstacleType[] = ['wreck', 'pothole', 'barricade'];
      const [r3, obsIdx] = randomInt(state.rngState, 0, obstacles.length - 1);
      const [r4, laneNum] = randomInt(r3, 0, 2);
      state.rngState = r4;
      state.entities.push({
        id: state.nextEntityId++,
        kind: 'obstacle',
        subType: obstacles[obsIdx],
        worldX: spawnX,
        lane: laneNum as 0 | 1 | 2,
        consumed: false,
      });
    } else {
      // Road Encounter / Kỳ Ngộ (2.5% chance, never back-to-back)
      const hasActiveSpecial = state.entities.some(
        (e) => !e.consumed && (e.kind === 'encounter' || e.kind === 'minimap'),
      );
      if (!hasActiveSpecial) {
        const validIds = ENCOUNTER_IDS.filter((id) => ENCOUNTERS[id].minDay <= state.clock.day);
        const [r3, encIdx] = randomInt(state.rngState, 0, validIds.length - 1);
        state.rngState = r3;
        state.entities.push({
          id: state.nextEntityId++,
          kind: 'encounter',
          subType: validIds[encIdx],
          worldX: spawnX,
          lane: -1,
          consumed: false,
        });
      }
    }

    state.nextSpawnDistance += step;
  }

  // Dedicated ~3km Mini-Map Landmark schedule (big, multi-tier rarity maps every ~3 km!)
  if (horizon >= state.nextMiniMapDistance) {
    const [rMm, mmIdx] = randomInt(state.rngState, 0, MINI_MAP_IDS.length - 1);
    const [rGap, nextGap] = randomInt(rMm, 2800, 3400);
    state.rngState = rGap;
    state.entities.push({
      id: state.nextEntityId++,
      kind: 'minimap',
      subType: MINI_MAP_IDS[mmIdx],
      worldX: state.nextMiniMapDistance,
      lane: -1,
      consumed: false,
    });
    state.nextMiniMapDistance += nextGap;
  }

  // Periodic Monster Attack Waves ("lâu lâu sẽ có quái vật tấn công")
  if (state.distanceMeters >= state.nextWaveDistance - 80 && state.waveWarningSec <= 0) {
    state.waveWarningSec = 3.5;
  }
  if (state.distanceMeters >= state.nextWaveDistance) {
    const isNight = state.clock.phase === 'night';
    const isBloodMoon = state.weather.activeDisaster === 'blackout_blood_moon';
    const baseCount = 3 + Math.min(4, Math.floor(state.clock.day / 2)) + (isNight ? 1 : 0) + (isBloodMoon ? 2 : 0);
    spawnMonsterWave(state, baseCount, events);
    const [rNext, gap] = randomInt(state.rngState, isBloodMoon ? 360 : 520, isBloodMoon ? 500 : 780);
    state.rngState = rNext;
    state.nextWaveDistance = state.distanceMeters + gap;
    state.waveWarningSec = 0;
  }

  // Zombie Horde Invasion ("Đổ bộ bầy Zombie — phải giết đủ số lượng mới hoàn thành!")
  if (state.horde && !state.horde.active && state.distanceMeters >= state.horde.nextHordeDistance) {
    const target = 10 + Math.min(18, state.clock.day * 3);
    state.horde.active = true;
    state.horde.killed = 0;
    state.horde.targetKills = target;
    state.horde.nextSpawnSec = 3.2;
    spawnMonsterWave(state, 5, events);
    state.log.push({
      id: state.nextEntityId++,
      text: `🧟 ĐỔ BỘ BẦY ZOMBIE! Phải tiêu diệt đủ ${target} Zombie/Quái để phá vây và nhận 💎 Tinh Thể Năng Lượng!`,
      tone: 'danger',
      day: state.clock.day,
    });
  }

  // Periodic Tollbooth Boss every 2000m (rotates across all 4 distinct Boss types!)
  const hasActiveBoss = state.monsters.some((m) => m.isBoss && m.hp > 0);
  if (!hasActiveBoss && state.distanceMeters >= state.nextBossDistance) {
    const bossIndex = state.stats.bossesKilled % BOSS_TYPES.length;
    const bossType = BOSS_TYPES[bossIndex];
    const boss = spawnMonster(state, bossType, state.distanceMeters + 75, 1);
    events.push({ type: 'boss_spawned', bossName: boss.name, maxHp: boss.maxHp });
    state.nextBossDistance += 2000;
  }

  // Cleanup far-behind entities & dead/far monsters
  const minX = state.distanceMeters - DESPAWN_BEHIND_METERS;
  state.entities = state.entities.filter((e) => e.worldX >= minX && !e.consumed);
  state.monsters = state.monsters.filter((m) => m.hp > 0 && m.worldX >= minX - 25);
}
