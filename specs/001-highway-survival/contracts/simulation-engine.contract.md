# Contract: Simulation Engine API (`src/sim/`)

**Feature**: `001-highway-survival` (v2) | **Boundary**: Pure Simulation <-> Game Loop / UI / Renderer

## 1. Module Purity Guarantee
- `src/sim/**` MUST NOT import `window`, `document`, `localStorage`, Canvas, or Web Audio APIs.
- All outputs are deterministic functions of `(GameState, Input/Action, dt)`.

## 2. Primary Entry Points

### `createNewGame(seed: number): GameState`
- Initializes Day 1 run with Chassis Level 1 (Ô tô con cũ), all 6 modular parts at Level 0 (except starter headlights), 1 Leader Hero in `squad.members`, 100% vitals, starter kit, and seeded initial highway entities/monsters.

### `stepSimulation(state: GameState, input: FrameInput, dtSec: number): SimStepResult`
- `dtSec`: Fixed `1 / 60` seconds.
- Advances driving physics, vitals decay (scaled by squad size & Chef/Cabin buffs), Mechanic passive repair, highway/monster/boss spawning, monster AI, vehicle ramming collisions, Roof Turret & Marksman auto-fire projectiles, Boss defeat rewards, and day/night/disaster timers.
- `SimEvent` union:
  - `{ type: 'chest_opened'; tier: ChestTier; items: ItemStack[] }`
  - `{ type: 'collision'; damage: number; obstacleType: string }`
  - `{ type: 'turret_fired'; source: 'turret' | 'hero'; worldX: number; laneY: number }`
  - `{ type: 'monster_killed'; monsterType: string; isBoss: boolean; drops: ItemStack[] }`
  - `{ type: 'boss_spawned'; bossName: string; maxHp: number }`
  - `{ type: 'hero_recruited'; heroName: string; role: HeroRole }`
  - `{ type: 'hero_leveled_up'; heroName: string; newLevel: number }`
  - `{ type: 'part_upgraded'; partKey: VehiclePartKey; newLevel: number }`
  - `{ type: 'chassis_evolved'; newChassisLevel: number; name: string }`
  - `{ type: 'encounter_started'; encounterId: string }`
  - `{ type: 'disaster_started'; disaster: DisasterType }`
  - `{ type: 'milestone_reached'; km: number }`
  - `{ type: 'vital_warning'; vital: 'hp' | 'hunger' | 'thirst' | 'fuel' | 'durability' }`
  - `{ type: 'game_over'; reason: string }`

### `dispatchAction(state: GameState, action: PlayerAction): SimStepResult`
Discrete player actions from UI or hotkeys:
- `{ type: 'USE_ITEM'; itemId: string; targetHeroId?: string }`
- `{ type: 'CRAFT_RECIPE'; recipeId: string }`
- `{ type: 'UPGRADE_VEHICLE_PART'; partKey: VehiclePartKey }`
- `{ type: 'EVOLVE_CHASSIS' }`
- `{ type: 'RECRUIT_HERO'; heroTemplateId: string; replaceMemberId?: string }`
- `{ type: 'DISMISS_HERO'; memberId: string }` (cannot dismiss leader)
- `{ type: 'TOGGLE_HEADLIGHTS' }`
- `{ type: 'TOGGLE_CLIMATE_SHIELD' }` (activates heater/AC/energy shield against Extreme Disasters using `energy`)
- `{ type: 'RESOLVE_ENCOUNTER'; choiceId: string }`
- `{ type: 'EMERGENCY_SCAVENGE' }` (usable only when stopped & fuel === 0)
- `{ type: 'SET_PAUSED'; paused: boolean }`

## 3. Read-Only Selectors (`src/sim/selectors.ts`)
- `getEffectiveVehicleStats(state: GameState): EffectiveVehicleStats`
- `getNearbyInteractable(state: GameState): RoadEntity | null`
- `getActiveBoss(state: GameState): MonsterEntity | null`
- `getPartUpgradeStatuses(state: GameState): PartUpgradeAvailability[]`
- `getNextChassisEvolution(state: GameState): ChassisEvolutionAvailability | null`
- `getCraftableRecipes(state: GameState): RecipeAvailability[]`
- `getSquadSummary(state: GameState): SquadSummaryViewModel`
- `getHudViewModel(state: GameState): HudViewModel`
