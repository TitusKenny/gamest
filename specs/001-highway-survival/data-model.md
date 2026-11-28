# Data Model: Highway Apocalypse Survival (GameST)

**Feature**: `001-highway-survival` | **Date**: 2026-11-28 (v2)

## 1. Core Runtime Entities (`GameState`)

### `GameState` (Root Aggregate)
| Field | Type | Validation / Invariants |
|-------|------|-------------------------|
| `seed` | `number` (uint32) | Immutable per run; initializes PRNG |
| `rngState` | `number` (uint32) | Updated on every deterministic roll |
| `mode` | `'title' \| 'driving' \| 'paused' \| 'encounter' \| 'gameover'` | Controls active tick & UI modal |
| `tickCount` | `number` (int >= 0) | Incremented by 1 per `60 Hz` sim step |
| `distanceMeters` | `number` (>= 0) | Monotonically increases as vehicle drives forward |
| `squad` | `SquadState` | Hero party members + shared survival vitals |
| `vehicle` | `VehicleState` | 6-tier chassis + 6 modular parts + physics |
| `inventory` | `InventoryState` | Bounded by computed `effectiveCargoSlots` |
| `clock` | `WorldClockState` | Day counter, time-of-day, phase |
| `weather` | `WeatherState` | Active disaster & remaining duration |
| `entities` | `RoadEntity[]` | Active chests, obstacles, encounters, rest stops |
| `monsters` | `MonsterEntity[]` | Active highway monsters & Tollbooth Bosses |
| `projectiles` | `ProjectileEntity[]` | Active shots from Roof Turret & Marksman heroes |
| `nextSpawnDistance` | `number` | Highway generator cursor in meters |
| `nextBossDistance` | `number` | Next Boss Tollbooth milestone (e.g., every 10,000 m / 10 km) |
| `activeEncounter` | `ActiveEncounterState \| null` | Non-null only when `mode === 'encounter'` |
| `stats` | `RunStats` | `chestsOpened`, `monstersKilled`, `bossesKilled`, `itemsCrafted`, `deathReason` |
| `log` | `LogEntry[]` | Bounded ring buffer (max 30 entries) |

### `SquadState` & `HeroMember`
| Field | Type | Range / Rule |
|-------|------|--------------|
| `hunger` | `number` | `0..100`; decays faster with more heroes (mitigated by Chef/Cabin); `0` drains all heroes' `hp` |
| `thirst` | `number` | `0..100`; decays faster than hunger; `0` drains all heroes' `hp` |
| `warmth` | `number` | `0..100`; drains in `ColdSnap`/Night (mitigated by Cabin); `< 20` drains `hp` |
| `members` | `HeroMember[]` | `1 <= members.length <= effectiveSeatCapacity` (unless `gameover`) |

`HeroMember`:
| Field | Type | Description |
|-------|------|-------------|
| `id` | `string` | Unique member instance ID |
| `templateId` | `string` | References `HeroTemplateDef` |
| `name` | `string` | Vietnamese hero name |
| `role` | `'marksman' \| 'mechanic' \| 'medic_chef' \| 'scout' \| 'vanguard'` | Determines combat & passive synergy |
| `isLeader` | `boolean` | Exactly one starting leader; if all members reach `hp === 0` -> `gameover` |
| `level` | `number` | `1..10`, scales `maxHp` and `attack` |
| `xp` | `number` | Earned from monster/boss kills & encounters |
| `hp` | `number` | `0..maxHp` |
| `maxHp` | `number` | Base + level scaling |
| `attack` | `number` | Base + level scaling (used by Marksman shots & Vanguard melee defense) |
| `fireCooldownSec` | `number` | Internal attack timer for auto-fire |

### `VehicleState` & `ModularPartsState`
| Field | Type | Range / Rule |
|-------|------|--------------|
| `chassisLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | 1: Ô tô con cũ -> 2: Bán tải độ -> 3: Xe tải bọc thép -> 4: Xe Bus sinh tồn -> 5: Đầu kéo Chiến Xa -> 6: Pháo Đài Di Động |
| `parts` | `ModularPartsState` | Current upgrade tier (`0..5`) of each of the 6 modular parts |
| `lane` | `0 \| 1 \| 2` | 0: Top (chest shoulder), 1: Middle, 2: Bottom |
| `laneOffsetY` | `number` | Visual interpolation (`0..2`) |
| `speed` | `number` | `0..effectiveMaxSpeed` (m/s) |
| `fuel` | `number` | `0..effectiveMaxFuel` |
| `energy` | `number` | `0..effectiveMaxEnergy`; powers headlights, turret, climate control & energy shield; recharged by batteries/cores or daytime solar |
| `durability` | `number` | `0..effectiveMaxDurability` |
| `headlightsOn` | `boolean` | Expands night/storm visibility cone; drains `energy` |
| `climateShieldOn` | `boolean` | Protects squad & hull during Extreme Disasters (Blizzard/Heatwave/Acid Storm); drains `energy` |
| `turretCooldownSec` | `number` | Auto-fire cooldown when `parts.roofTurret >= 1` and `energy > 0` |

`ModularPartsState`:
| Part Key | Levels | Visual Overlay on Sprite | Gameplay Effect |
|----------|--------|--------------------------|-----------------|
| `engine` | `0..5` | Exhaust pipes / turbo blower | `+maxSpeed`, `-fuelBurnRate` |
| `fuelTank` | `0..5` | Side external fuel drums | `+maxFuel` |
| `armorBumper` | `0..5` | Front spiked ram & side steel plates | `+armor`, `+ramDamage`, `+maxDurability` |
| `roofTurret` | `0..5` | Roof gun mount -> Gatling -> Railgun (dual on Lv6) | Auto-fires pixel rounds at monsters (`dps`, `range`) |
| `cargoCabin` | `0..5` | Roof rack -> armored camper/fortress module | `+cargoSlots`, `+warmthInsulation`, `+acidResistance` |
| `powerSolar` | `0..5` | Solar panels, battery bank, floodlights & radar | `+maxEnergy`, `+daySolarRecharge`, `+nightVisionRange`, `+rareChestChance` |

### `MonsterEntity` & `ProjectileEntity`
`MonsterEntity`:
| Field | Type | Description |
|-------|------|-------------|
| `id` | `number` | Monotonic ID |
| `type` | `'walker' \| 'runner' \| 'spitter' \| 'raider' \| 'boss_juggernaut'` | References `MonsterDef` |
| `isBoss` | `boolean` | Displays dedicated Boss HP bar on HUD |
| `worldX` | `number` | Highway position in meters |
| `lane` | `0 \| 1 \| 2` | Current lane |
| `hp` | `number` | `0..maxHp` |
| `maxHp` | `number` | Scales slightly with `day` / `km` |
| `speed` | `number` | Approach / chase speed |
| `damage` | `number` | Damage dealt to vehicle/squad on contact or spit |
| `attackCooldownSec` | `number` | Attack interval |

`ProjectileEntity`:
- `id`, `source: 'turret' | 'hero' | 'monster'`, `worldX`, `laneY`, `vx`, `vy`, `damage`, `color`, `ttlSec`.

## 2. Derived Vehicle Stats Formula (`src/sim/vehicleStats.ts`)
- `effectiveMaxSpeed = chassis.baseMaxSpeed + parts.engine * engineDef.speedPerLevel`
- `effectiveMaxFuel = chassis.baseMaxFuel + parts.fuelTank * fuelTankDef.capacityPerLevel`
- `effectiveMaxDurability = chassis.baseMaxDurability + parts.armorBumper * armorDef.durabilityPerLevel`
- `effectiveArmor = clamp(chassis.baseArmor + parts.armorBumper * armorDef.armorPerLevel, 0, 0.75)`
- `effectiveCargoSlots = chassis.baseCargoSlots + parts.cargoCabin * cabinDef.slotsPerLevel`
- `effectiveSeatCapacity = chassis.seatCapacity` (2, 3, 4, 6, 7, 8 across Chassis Levels 1..6)

## 3. Chassis Evolution Rules
To evolve from `chassisLevel = N` to `N + 1`:
1. `N < 6`
2. Sum of modular part levels (`sum(Object.values(parts))`) meets `nextChassis.minTotalPartLevels` (e.g., Lv2 requires total part levels >= 2, Lv3 >= 5, Lv4 >= 9, Lv5 >= 14, Lv6 >= 20).
3. Inventory contains all required `nextChassis.evolutionCost` items (including chassis blueprint / monster cores / scrap steel).
4. On evolution: all installed modular part levels are preserved, `fuel` and `durability` gain the newly added max delta, and `seatCapacity` & `cargoSlots` expand immediately.
