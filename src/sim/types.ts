export type GameMode =
  | 'title'
  | 'driving'
  | 'paused'
  | 'encounter'
  | 'minimap'
  | 'route_fork'
  | 'gameover';

export type ZoneId =
  | 'highway_default'
  | 'zone_easy_forest'
  | 'zone_medium_desert'
  | 'zone_hard_inferno';

export type ZoneDifficultyTier = 'easy' | 'medium' | 'hard';

export interface ZoneState {
  activeZone: ZoneId;
  activeTier: ZoneDifficultyTier | null;
  baseDifficulty: number; // permanent difficulty, starts at 0, +1 after each completed zone
  tempDifficultyBonus: number; // 0 on default highway; +1 (easy), +2 (medium), +3 (hard)
  rewardMultiplier: number; // 1.0 | 1.25 | 1.6 | 2.2
  zoneEndDistance: number; // distanceMeters when temporary zone ends & returns to default
  nextForkDistance: number; // distanceMeters when next 3-choice Route Fork appears
}

export type MiniMapKind = 'combat' | 'horror' | 'puzzle' | 'scavenge';

export type MiniMapRarity =
  | 'common'
  | 'rare'
  | 'super_rare'
  | 'epic'
  | 'legendary'
  | 'mythic';

export interface MiniMapGridNode {
  x: number;
  y: number;
  kind: 'event' | 'exit';
  stageIndex: number;
  cleared: boolean;
}

export interface ActiveMiniMapState {
  miniMapId: string;
  rarity: MiniMapRarity;
  entered: boolean; // false = entry choice prompt, true = inside grid
  gridCols: number;
  gridRows: number;
  playerX: number;
  playerY: number;
  timeRemainingSec: number;
  autoMoveCooldownSec: number;
  nodes: MiniMapGridNode[];
  activeNodeIndex: number | null; // index in nodes[] when standing on an uncleared event
  roomsCleared: number;
  roomsRequired: number;
  completed: boolean;
  lastResultText: string;
  lastResultTone: 'info' | 'good' | 'warn' | 'danger';
  earnedSummary: string[];
}

export type ChassisLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type VehiclePartKey =
  | 'engine'
  | 'fuelTank'
  | 'armorBumper'
  | 'roofTurret'
  | 'cargoCabin'
  | 'powerSolar';

export type HeroRole = 'marksman' | 'mechanic' | 'medic_chef' | 'scout' | 'vanguard' | 'scientist';

export type HeroPosition = 'frontline' | 'backline' | 'support';

export type EquipSlot = 'weapon' | 'subWeapon' | 'armor' | 'pants' | 'boots';

export type GearRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface GearInstance {
  uid: string;
  defId: string;
}

export type HeroEquipment = Record<EquipSlot, GearInstance | null>;

export interface HeroEffectiveStats {
  maxHp: number;
  attack: number;
  defense: number;
  fireRateBonus: number;
}

export type ChestTier = 'wood' | 'iron' | 'silver' | 'gold';

export type ObstacleType = 'wreck' | 'pothole' | 'barricade';

export type MonsterType =
  | 'walker'
  | 'runner'
  | 'spitter'
  | 'raider'
  | 'boss_juggernaut'
  | 'boss_war_tank'
  | 'boss_acid_spider'
  | 'boss_frost_titan';

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

export type DisasterType =
  | 'none'
  | 'extreme_blizzard'
  | 'extreme_heatwave'
  | 'extreme_acid_storm'
  | 'blackout_blood_moon';

export type ItemCategory =
  | 'food'
  | 'water'
  | 'medical'
  | 'fuel'
  | 'energy'
  | 'repair'
  | 'material'
  | 'monster_core'
  | 'blueprint';

export interface ItemStack {
  itemId: string;
  quantity: number;
}

export interface HeroMember {
  id: string;
  templateId: string;
  name: string;
  role: HeroRole;
  isLeader: boolean;
  level: number; // 1..10
  xp: number;
  hp: number; // 0..maxHp
  maxHp: number;
  attack: number;
  fireCooldownSec: number;
  skillCooldownSec: number;
  position: HeroPosition;
  crystalPower: number;
  equipment: HeroEquipment;
}

export interface SquadState {
  hunger: number; // 0..100
  thirst: number; // 0..100
  warmth: number; // 0..100
  members: HeroMember[];
}

export interface ModularPartsState {
  engine: number; // 0..5
  fuelTank: number; // 0..5
  armorBumper: number; // 0..5
  roofTurret: number; // 0..5
  cargoCabin: number; // 0..5
  powerSolar: number; // 0..5
}

export interface VehicleState {
  chassisLevel: ChassisLevel;
  parts: ModularPartsState;
  lane: 0 | 1 | 2;
  laneOffsetY: number;
  speed: number; // m/s
  fuel: number;
  energy: number;
  durability: number;
  headlightsOn: boolean;
  climateShieldOn: boolean;
  generatorOn: boolean;
  turretCooldownSec: number;
}

export interface EffectiveVehicleStats {
  maxSpeed: number;
  fuelBurnMultiplier: number;
  maxFuel: number;
  maxEnergy: number;
  solarRechargePerSec: number;
  maxDurability: number;
  armor: number;
  ramDamage: number;
  turretDps: number;
  turretRangeMeters: number;
  turretEnergyPerShot: number;
  turretBarrels: number;
  cargoSlots: number;
  seatCapacity: number;
  warmthInsulation: number;
  heatInsulation: number;
  acidResistance: number;
  nightVisionBonus: number;
  rareLootBonus: number;
}

export interface InventoryState {
  slots: ItemStack[];
}

export interface WorldClockState {
  day: number; // >= 1
  timeOfDay: number; // [0, 1)
  phase: DayPhase;
}

export interface WeatherState {
  activeDisaster: DisasterType;
  disasterRemainingSec: number;
  upcomingDisaster: DisasterType;
  warningRemainingSec: number;
}

export interface RoadEntity {
  id: number;
  kind: 'chest' | 'obstacle' | 'encounter' | 'minimap' | 'wreck_siphon' | 'power_node' | 'rest_stop';
  subType: string;
  worldX: number; // meters
  lane: 0 | 1 | 2 | -1; // -1 = roadside shoulder
  consumed: boolean;
}

export interface MonsterEntity {
  id: number;
  type: MonsterType;
  name: string;
  isBoss: boolean;
  worldX: number; // meters
  lane: 0 | 1 | 2;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackCooldownSec: number;
}

export interface ProjectileEntity {
  id: number;
  source: 'turret' | 'hero' | 'monster';
  worldX: number;
  laneY: number;
  vx: number;
  vy: number;
  damage: number;
  color: string;
  ttlSec: number;
}

export interface ActiveEncounterState {
  encounterId: string;
  sourceEntityId?: number;
  offeredHeroTemplateId?: string;
}

export interface RunStats {
  chestsOpened: number;
  monstersKilled: number;
  bossesKilled: number;
  itemsCrafted: number;
  encountersResolved: number;
  deathReason: string;
}

export interface LogEntry {
  id: number;
  text: string;
  tone: 'info' | 'good' | 'warn' | 'danger';
  day: number;
}

export interface ZombieHordeState {
  active: boolean;
  killed: number;
  targetKills: number;
  nextSpawnSec: number;
  nextHordeDistance: number;
}

export interface GameState {
  seed: number;
  rngState: number;
  mode: GameMode;
  tickCount: number;
  distanceMeters: number;
  lastMilestoneKm: number;
  nextEntityId: number;
  nextSpawnDistance: number;
  nextMiniMapDistance: number;
  nextWaveDistance: number;
  nextBossDistance: number;
  waveWarningSec: number;
  squad: SquadState;
  vehicle: VehicleState;
  inventory: InventoryState;
  gearBag: GearInstance[];
  clock: WorldClockState;
  weather: WeatherState;
  zone: ZoneState;
  horde: ZombieHordeState;
  entities: RoadEntity[];
  monsters: MonsterEntity[];
  projectiles: ProjectileEntity[];
  activeEncounter: ActiveEncounterState | null;
  activeMiniMap: ActiveMiniMapState | null;
  stats: RunStats;
  completedMissionIds: string[];
  log: LogEntry[];
}

export interface FrameInput {
  accelerate: boolean;
  brake: boolean;
  laneUp: boolean;
  laneDown: boolean;
  interact: boolean;
}

export type SimEvent =
  | { type: 'chest_opened'; tier: ChestTier; items: ItemStack[] }
  | { type: 'collision'; damage: number; obstacleType: string }
  | { type: 'turret_fired'; source: 'turret' | 'hero'; worldX: number; laneY: number }
  | { type: 'monster_killed'; monsterType: MonsterType; isBoss: boolean; drops: ItemStack[] }
  | { type: 'boss_spawned'; bossName: string; maxHp: number }
  | { type: 'wave_started'; count: number }
  | { type: 'hero_recruited'; heroName: string; role: HeroRole }
  | { type: 'hero_leveled_up'; heroName: string; newLevel: number }
  | { type: 'part_upgraded'; partKey: VehiclePartKey; newLevel: number }
  | { type: 'chassis_evolved'; newChassisLevel: ChassisLevel; name: string }
  | { type: 'encounter_started'; encounterId: string }
  | { type: 'disaster_started'; disaster: DisasterType }
  | { type: 'milestone_reached'; km: number }
  | { type: 'vital_warning'; vital: 'hp' | 'hunger' | 'thirst' | 'fuel' | 'energy' | 'durability' }
  | { type: 'game_over'; reason: string };

export type PlayerAction =
  | { type: 'USE_ITEM'; itemId: string; targetHeroId?: string }
  | { type: 'DROP_ITEM'; itemId: string }
  | { type: 'CRAFT_RECIPE'; recipeId: string }
  | { type: 'UPGRADE_VEHICLE_PART'; partKey: VehiclePartKey }
  | { type: 'EVOLVE_CHASSIS' }
  | { type: 'RECRUIT_HERO'; heroTemplateId: string; replaceMemberId?: string }
  | { type: 'BROADCAST_SOS_RECRUIT' }
  | { type: 'DISMISS_HERO'; memberId: string }
  | { type: 'EQUIP_GEAR'; heroId: string; gearUid: string }
  | { type: 'UNEQUIP_GEAR'; heroId: string; slot: EquipSlot }
  | { type: 'USE_HERO_SKILL'; heroId: string }
  | { type: 'ABSORB_ENERGY_CRYSTAL'; heroId: string }
  | { type: 'SET_HERO_POSITION'; heroId: string; position: HeroPosition }
  | { type: 'TOGGLE_HEADLIGHTS' }
  | { type: 'TOGGLE_CLIMATE_SHIELD' }
  | { type: 'TOGGLE_GENERATOR' }
  | { type: 'RESOLVE_ENCOUNTER'; choiceId: string }
  | { type: 'ENTER_MINIMAP' }
  | { type: 'MINIMAP_MOVE'; dx: number; dy: number }
  | { type: 'MINIMAP_CHOICE'; choiceId: string }
  | { type: 'LEAVE_MINIMAP' }
  | { type: 'CHOOSE_ROUTE_ZONE'; tier: ZoneDifficultyTier }
  | { type: 'EMERGENCY_SCAVENGE' }
  | { type: 'SET_PAUSED'; paused: boolean };

export interface SimStepResult {
  state: GameState;
  events: SimEvent[];
}
