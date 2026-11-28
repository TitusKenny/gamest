---

description: "Actionable, dependency-ordered task list for Highway Apocalypse Survival (GameST)"
---

# Tasks: Highway Apocalypse Survival (GameST)

**Input**: Design documents from `specs/001-highway-survival/`

**Prerequisites**: `plan.md`, `spec.md` (v2), `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Tests**: Included per Constitution Principle V (Testable Core — deterministic Vitest unit and headless simulation integration tests).

**Organization**: Tasks are grouped by user story (`US1`–`US4`) so each story can be implemented, tested, and verified independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Maps to user story in `spec.md` (`US1`, `US2`, `US3`, `US4`)
- Exact repository-relative file paths are included in every task.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize TypeScript + Vite + Vitest project layout and pixel-art web shell.

- [X] T001 Create project directory structure (`src/sim/`, `src/data/`, `src/render/`, `src/audio/`, `src/storage/`, `src/ui/`, `tests/unit/`, `tests/integration/`) per `plan.md`
- [X] T002 Initialize `package.json` with Vite, TypeScript (`strict: true`), and Vitest scripts (`dev`, `build`, `typecheck`, `test`) in `package.json`
- [X] T003 [P] Configure TypeScript strict compiler options in `tsconfig.json` and Vite/Vitest config in `vite.config.ts`
- [X] T004 [P] Create pixel-art HTML host page in `index.html` and pixel-perfect integer-scaling styles (`image-rendering: pixelated`) in `src/ui/styles.css`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core pure-simulation types, seeded PRNG, data-driven content schemas, and pixel atlas foundation required by all user stories.

**⚠️ CRITICAL**: Complete this phase before starting any user story phase.

- [X] T005 Define core pure simulation types in `src/sim/types.ts` citing `data-model.md` constraints for `GameState.seed`, `GameState.rngState`, `GameState.mode`, `GameState.tickCount`, `GameState.distanceMeters`, `GameState.log`, `SquadState.hunger`, `SquadState.thirst`, `SquadState.warmth`, `SquadState.members`, `HeroMember.role`, `HeroMember.level`, `HeroMember.hp`, `VehicleState.chassisLevel`, `VehicleState.lane`, `VehicleState.speed`, `VehicleState.fuel`, `VehicleState.energy`, `VehicleState.durability`, `ModularPartsState.engine`, `ModularPartsState.fuelTank`, `ModularPartsState.armorBumper`, `ModularPartsState.roofTurret`, `ModularPartsState.cargoCabin`, `ModularPartsState.powerSolar`, `MonsterEntity.type`, `MonsterEntity.hp`, `WorldClockState.day`, `WorldClockState.timeOfDay`, and `WeatherState.activeDisaster`
- [X] T006 [P] Implement deterministic `mulberry32` PRNG and weighted table roller in `src/sim/prng.ts`
- [X] T007 [P] Create base item catalog (food, water, medkits, fuel, batteries/energy cores, scrap, monster cores, chassis blueprints) in `src/data/items.ts` matching `contracts/content-schemas.contract.md`
- [X] T008 [P] Create 6-tier vehicle chassis catalog (Sedan Lv1 -> Pickup Lv2 -> Armored Truck Lv3 -> Survival Bus Lv4 -> Heavy War Rig Lv5 -> Mobile Fortress Lv6) with pixel anchor coordinates in `src/data/chassis.ts`
- [X] T009 [P] Create 6 modular vehicle part tracks (`engine`, `fuelTank`, `armorBumper`, `roofTurret`, `cargoCabin`, `powerSolar`, levels 0..5) in `src/data/vehicleParts.ts`
- [X] T010 [P] Create apocalyptic color palettes (Day, Dusk, Night, Extreme Blizzard, Extreme Heatwave, Extreme Acid Storm, Blackout Blood Moon) in `src/render/palettes.ts`
- [X] T011 [P] Implement procedural pixel sprite matrix bakery and `SpriteAtlas` interface in `src/render/pixelAtlas.ts`
- [X] T012 [P] Implement pooled pixel particle system in `src/render/particles.ts`
- [X] T013 [P] Implement Web Audio API retro SFX synthesizer with mute toggle in `src/audio/sfx.ts`
- [X] T014 Implement derived vehicle stats calculator (`getEffectiveVehicleStats`) in `src/sim/vehicleStats.ts`
- [X] T015 [P] Add unit tests for PRNG determinism in `tests/unit/prng.test.ts` and content referential integrity in `tests/unit/dataIntegrity.test.ts`

**Checkpoint**: Foundation ready — all user stories can now build cleanly on `src/sim/`, `src/data/`, and `src/render/`.

---

## Phase 3: User Story 1 - Lái xe trên đường cao tốc vô tận, Né/Tông quái & Nhặt rương tiếp tế (Priority: P1) 🎯 MVP

**Goal**: Deliver a playable pixel-art web survival MVP where players drive along an endless 3-lane highway, manage HP/Hunger/Thirst/Fuel/Energy/Durability, loot 4 tiers of supply chests, and dodge/ram periodic highway monsters.

**Independent Test**: Open the game in browser, click "Bắt đầu sinh tồn", drive 5 km, open 2 roadside supply chests (`E`), consume food/water/fuel/battery from inventory, collide with or ram a monster, and verify Game Over triggers when squad HP hits 0.

### Implementation for User Story 1

- [X] T016 [P] [US1] Create 4-tier supply chest loot tables (Wood, Iron, Silver, Gold) in `src/data/lootTables.ts`
- [X] T017 [P] [US1] Create base highway monster definitions (`walker`, `runner`, `spitter`, `raider`) in `src/data/monsters.ts`
- [X] T018 [P] [US1] Implement inventory management (`addItem`, `removeItem`, `useItem`, stack & cargo slot limits) in `src/sim/inventory.ts`
- [X] T019 [US1] Implement initial Day 1 state factory (`createNewGame`) in `src/sim/createGame.ts`
- [X] T020 [US1] Implement seeded highway chunk generator (obstacles, supply chests, periodic monster attack waves) in `src/sim/highwayGen.ts`
- [X] T021 [US1] Implement basic monster movement, ramming collision damage, and monster loot drops in `src/sim/combat.ts`
- [X] T022 [US1] Implement fixed `60 Hz` `stepSimulation` (driving, lane switching, fuel/energy/hunger/thirst/warmth decay, chest interaction, game-over detection) and `dispatchAction` (`USE_ITEM`, `EMERGENCY_SCAVENGE`, `SET_PAUSED`) in `src/sim/stepSimulation.ts`
- [X] T023 [US1] Implement read-only HUD and nearby interactable selectors in `src/sim/selectors.ts`
- [X] T024 [US1] Implement `480x270` virtual canvas renderer (parallax wasteland sky/ruins, 3-lane scrolling highway, chests, obstacles, monsters, basic vehicle draw, integer snapping) in `src/render/renderer.ts`
- [X] T025 [US1] Implement compact pixel-styled HUD (vital bars, fuel, energy, durability, km/Day, interact prompt, survival log) in `src/ui/hud.ts` and Title/Inventory/Game Over overlays in `src/ui/modals.ts`
- [X] T026 [US1] Wire RAF + fixed `60 Hz` accumulator (`dt <= 100ms`), keyboard/touch controls, visibility auto-pause, audio cues, and UI in `src/main.ts`
- [X] T027 [P] [US1] Add unit tests for highway generation, chest loot, inventory limits, and vitals/fuel/energy decay in `tests/unit/highwayGenAndLoot.test.ts`

**Checkpoint**: User Story 1 (MVP) is playable end-to-end in the browser and passes all unit tests.

---

## Phase 4: User Story 2 - Độ từng linh kiện mô-đun & Tiến hóa khung gầm 6 cấp tới Pháo Đài Di Động (Priority: P2)

**Goal**: Enable players to craft survival supplies, independently upgrade all 6 modular vehicle parts (with live pixel overlays rendered on the vehicle and auto-firing Roof Turret), and evolve the chassis across all 6 tiers (Sedan -> Pickup -> Armored Truck -> Survival Bus -> Heavy War Rig -> Mobile Fortress).

**Independent Test**: Upgrade `armorBumper` and `roofTurret` in the Garage modal (`U`), confirm pixel overlays appear on the vehicle sprite and turret auto-fires at monsters using energy, then evolve chassis from Lv1 to Lv2 (and verify Lv1->Lv6 rules in unit tests) confirming preserved parts and expanded seats/cargo.

### Implementation for User Story 2

- [X] T028 [P] [US2] Create survival crafting recipes (purified water, cooked rations, medkit, fuel can, battery pack, repair kit, reinforced plates) in `src/data/recipes.ts`
- [X] T029 [US2] Implement crafting, modular part upgrade (`UPGRADE_VEHICLE_PART`), and 6-tier chassis evolution (`EVOLVE_CHASSIS`) logic in `src/sim/crafting.ts`
- [X] T030 [US2] Extend `src/sim/combat.ts` and `src/sim/stepSimulation.ts` with energy-powered Roof Turret auto-targeting, pixel projectile physics, dual-turret bonus on Lv6 Mobile Fortress, and daytime `powerSolar` energy recharge
- [X] T031 [US2] Implement layered modular vehicle pixel compositor (`drawVehicleWithParts`) drawing all 6 chassis sprites plus mounted part overlays at `partAnchors` in `src/render/vehicleRenderer.ts` and integrate into `src/render/renderer.ts`
- [X] T032 [US2] Add Workshop / Modular Garage & 6-Tier Chassis Evolution modal (`U`) plus Crafting tab (`C`) in `src/ui/modals.ts` and expose availability selectors in `src/sim/selectors.ts`
- [X] T033 [P] [US2] Add unit tests for crafting, modular part upgrades, derived stats, and 6-tier chassis evolution in `tests/unit/vehicleStatsAndEvolution.test.ts` and `tests/unit/inventoryAndCrafting.test.ts`

**Checkpoint**: Modular part upgrades, auto-firing turrets, and full 6-tier vehicle evolution work visually and mechanically.

---

## Phase 5: User Story 3 - Chiêu mộ Anh hùng, Hợp Tổ Đội & Chiến đấu Boss Quái Vật (Priority: P2)

**Goal**: Allow players to recruit and manage a Hero Squad (5 classes with passive/active synergies bounded by vehicle `seatCapacity`), level heroes via combat XP, and battle periodic Tollbooth Bosses that drop Chassis Blueprints and Gold Chests.

**Independent Test**: Recruit a Marksman and Mechanic via SOS encounter, verify Marksman auto-fires projectiles and earns XP while Mechanic passively repairs hull, verify squad food/water scaling, and defeat a Tollbooth Boss to collect a Chassis Blueprint.

### Implementation for User Story 3

- [X] T034 [P] [US3] Create 5 Hero Class templates (`marksman`, `mechanic`, `medic_chef`, `scout`, `vanguard`) and recruitable hero roster in `src/data/heroes.ts`
- [X] T035 [P] [US3] Add Tollbooth Boss (`boss_juggernaut`) definitions and blueprint drop tables in `src/data/monsters.ts`
- [X] T036 [US3] Implement Hero Squad management (`RECRUIT_HERO`, `DISMISS_HERO`, replacement when seats full, XP/leveling, passive Mechanic repair, Chef/Medic boosts, Scout loot bonus, Vanguard defense) in `src/sim/squad.ts`
- [X] T037 [US3] Extend `src/sim/combat.ts` and `src/sim/highwayGen.ts` with Marksman auto-fire support, periodic Tollbooth Boss spawning (`nextBossDistance`), Boss attack patterns, and squad member HP/death handling
- [X] T038 [US3] Render Boss sprites, Boss HP bar on HUD, and Hero Squad management modal (`H`) in `src/render/renderer.ts`, `src/ui/hud.ts`, and `src/ui/modals.ts`
- [X] T039 [P] [US3] Add unit tests for squad recruitment/limits/skills/XP in `tests/unit/squadAndHeroes.test.ts` and Boss combat/turret/hero projectiles in `tests/unit/combatAndMonsters.test.ts`

**Checkpoint**: Hero Squad synergy and periodic Tollbooth Boss battles work end-to-end.

---

## Phase 6: User Story 4 - Chu kỳ Ngày–Đêm, Thiên tai siêu cực, Sự kiện ngẫu nhiên & Lưu tự động (Priority: P3)

**Goal**: Complete the long-form survival loop with Day/Dusk/Night lighting & headlights, 4 Extreme Disasters with early-warning countdowns and Energy-powered Climate/Shield toggle, 6+ choice-based road encounters (including SOS Hero Rescue), and versioned `localStorage` auto-save/resume.

**Independent Test**: Survive into Night and through an Extreme Disaster (toggle headlights `L` and climate/shield), resolve an SOS/Trader encounter, reload the browser tab (`F5`), click "Tiếp tục hành trình", and verify 100% state restoration.

### Implementation for User Story 4

- [X] T040 [P] [US4] Create 4 Extreme Disaster definitions (`extreme_blizzard`, `extreme_heatwave`, `extreme_acid_storm`, `blackout_blood_moon`) with warning countdowns in `src/data/disasters.ts`
- [X] T041 [P] [US4] Create 6+ road encounter definitions (SOS Hero Rescue, Abandoned Gas Station, Wandering Trader, Military Convoy Wreck, Locked Vault Chest, Highway Ambush) in `src/data/encounters.ts`
- [X] T042 [US4] Implement encounter trigger & choice resolution (`RESOLVE_ENCOUNTER`) in `src/sim/encounters.ts` and integrate Day/Night clock, disaster countdowns, `TOGGLE_HEADLIGHTS`, and `TOGGLE_CLIMATE_SHIELD` into `src/sim/stepSimulation.ts`
- [X] T043 [US4] Implement pixel Day/Dusk/Night darkness overlay, pixel headlight cone, and Extreme Disaster particle/tint effects (blizzard snow, heat shimmer, acid rain, blackout sandstorm) in `src/render/renderer.ts` and Encounter modal in `src/ui/modals.ts`
- [X] T044 [US4] Implement versioned `localStorage` persistence (`gamest.save.v1`, schema validation, corruption fallback, auto-save triggers) in `src/storage/saveRepository.ts` and wire Continue/New Run flow in `src/main.ts`
- [X] T045 [P] [US4] Add unit tests for save/load & corruption fallback in `tests/unit/saveRepository.test.ts` and multi-day headless survival integration test in `tests/integration/survivalRun.test.ts`

**Checkpoint**: Full survival loop (Day/Night, Extreme Disasters, Encounters, Auto-Save) is complete and verified.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final balance tuning, responsive controls polish, full automated test verification, and production build validation.

- [X] T046 [P] Polish pixel sprite details across all 6 chassis tiers, part overlays, monsters, bosses, and chests in `src/render/pixelAtlas.ts` and add touch/on-screen quick action buttons in `src/ui/hud.ts`
- [X] T047 Tune survival pacing (chest frequency, monster attack wave cadence, fuel/energy/food economy, 6-tier evolution curve) across `src/data/*.ts`
- [X] T048 Run full validation suite (`npm run typecheck`, `npm test`, `npm run build`) and execute `specs/001-highway-survival/quickstart.md` browser smoke scenarios

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Setup)** -> **Phase 2 (Foundational)** -> blocks all user stories (`US1`–`US4`).
- **Phase 3 (`US1` - MVP)** -> recommended first playable milestone.
- **Phase 4 (`US2` - Modular Vehicle & 6-Tier Evolution)** and **Phase 5 (`US3` - Hero Squad & Bosses)** -> both depend on Foundational + `US1` core loop; can proceed sequentially (`US2` -> `US3`) or in parallel on separate files.
- **Phase 6 (`US4` - Day/Night, Extreme Disasters, Encounters, Save)** -> depends on `US1`–`US3` state fields (`vehicle.parts`, `squad.members`) to persist and interact cleanly.
- **Phase 7 (Polish)** -> depends on all stories complete.

### Parallel Opportunities
- **Phase 2**: `T006`, `T007`, `T008`, `T009`, `T010`, `T011`, `T012`, `T013` are independent modules and can be created in parallel.
- **Phase 3 (`US1`)**: `T016`, `T017`, `T018` can run in parallel before `T019`–`T022`.
- **Phase 4 (`US2`)**: `T028` and `T033` tests can be authored alongside `T029`–`T031`.
- **Phase 5 (`US3`)**: `T034`, `T035` can run in parallel before `T036`–`T038`.
- **Phase 6 (`US4`)**: `T040`, `T041` can run in parallel before `T042`–`T044`.

## Implementation Strategy

- **MVP First**: Complete Phase 1 + Phase 2 + Phase 3 (`T001`–`T027`) to get a playable pixel highway survival game in the browser immediately.
- **Full Feature Delivery**: Layer Phase 4 (`US2` modular parts + 6 chassis tiers), Phase 5 (`US3` Hero Squad + Tollbooth Bosses), Phase 6 (`US4` Extreme Disasters + Encounters + Auto-Save), and Phase 7 Polish (`T028`–`T048`).
