import { CHASSIS_TIERS } from '../data/chassis';
import { updateHighwayGeneration } from './highwayGen';
import { createHeroMember } from './squad';
import type { GameState } from './types';

export function createNewGame(seed: number, startImmediately = true): GameState {
  const normalizedSeed = (seed >>> 0) || 20261128;
  const lv1 = CHASSIS_TIERS[1];

  const state: GameState = {
    seed: normalizedSeed,
    rngState: normalizedSeed,
    mode: startImmediately ? 'driving' : 'title',
    tickCount: 0,
    distanceMeters: 0,
    lastMilestoneKm: 0,
    nextEntityId: 10,
    nextSpawnDistance: 85,
    nextMiniMapDistance: 3000,
    nextWaveDistance: 500,
    nextBossDistance: 2500,
    waveWarningSec: 0,
    squad: {
      hunger: 100,
      thirst: 100,
      warmth: 100,
      members: [createHeroMember('leader_minh', 'hero_1', true)],
    },
    vehicle: {
      chassisLevel: 1,
      parts: {
        engine: 0,
        fuelTank: 0,
        armorBumper: 0,
        roofTurret: 0,
        cargoCabin: 0,
        powerSolar: 0,
      },
      lane: 1,
      laneOffsetY: 1,
      speed: 14,
      fuel: lv1.baseMaxFuel,
      energy: lv1.baseMaxEnergy,
      durability: lv1.baseMaxDurability,
      headlightsOn: false,
      climateShieldOn: false,
      generatorOn: false,
      turretCooldownSec: 0,
    },
    inventory: {
      slots: [
        { itemId: 'scrap_metal', quantity: 5 },
        { itemId: 'wood_plank', quantity: 3 },
        { itemId: 'fuel_can', quantity: 1 },
        { itemId: 'battery_pack', quantity: 1 },
      ],
    },
    gearBag: [
      { uid: 'gear_start_1', defId: 'wpn_rusty_pistol' },
      { uid: 'gear_start_2', defId: 'arm_leather' },
    ],
    clock: {
      day: 1,
      timeOfDay: 0.2, // Morning daylight
      phase: 'day',
    },
    weather: {
      activeDisaster: 'none',
      disasterRemainingSec: 0,
      upcomingDisaster: 'none',
      warningRemainingSec: 0,
    },
    zone: {
      activeZone: 'highway_default',
      activeTier: null,
      baseDifficulty: 0,
      tempDifficultyBonus: 0,
      rewardMultiplier: 1.0,
      zoneEndDistance: 0,
      nextForkDistance: 1500,
    },
    horde: {
      active: false,
      killed: 0,
      targetKills: 0,
      nextSpawnSec: 0,
      nextHordeDistance: 1200,
    },
    entities: [],
    monsters: [],
    projectiles: [],
    activeEncounter: null,
    activeMiniMap: null,
    stats: {
      chestsOpened: 0,
      monstersKilled: 0,
      bossesKilled: 0,
      itemsCrafted: 0,
      encountersResolved: 0,
      deathReason: '',
    },
    completedMissionIds: [],
    log: [
      {
        id: 1,
        text: 'Ngày 1: Bắt đầu sinh tồn! Tới Rương sẽ tự động nhận đồ; tới Cây Xăng/Thị Trấn/SOS sẽ tự hiện lựa chọn.',
        tone: 'good',
        day: 1,
      },
    ],
  };

  updateHighwayGeneration(state, []);
  return state;
}
