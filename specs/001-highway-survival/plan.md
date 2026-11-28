# Implementation Plan: Highway Apocalypse Survival (GameST)

**Branch**: `001-highway-survival` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-highway-survival/spec.md` (v2 — Monsters, Hero Squad & 6-Tier Modular Vehicle Evolution)

## Summary

Build **GameST — Highway Apocalypse Survival ("Toàn Dân Sinh Tồn Trên Đường Cao Tốc")**, a single-player pixel-art web survival & vehicle-evolution game. Players drive along an endless 2.5D side-scrolling apocalypse highway, fight highway monsters and Tollbooth Bosses, recruit and level up a **Hero Squad** (5 roles with active/passive synergies), upgrade **6 modular vehicle parts** (Engine, Fuel Tank, Armor/Ram Bumper, Roof Turret, Cargo/Cabin, Lights/Scanner) rendered directly onto the vehicle's pixel sprite, and evolve their chassis across **6 tiers** (Rusty Sedan -> Modified Pickup -> Armored Truck -> Survival Bus -> Heavy War Rig -> Apocalypse Mobile Fortress).

Architecture strictly separates a pure deterministic `60 Hz` TypeScript simulation engine (`src/sim/`) from a `480x270` layered pixel-art HTML5 Canvas 2D renderer (`src/render/`), declarative content tables (`src/data/`), Web Audio retro SFX (`src/audio/`), versioned `localStorage` persistence (`src/storage/`), and a pixel-styled Vietnamese UI overlay (`src/ui/`).

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`), ES2022 target

**Primary Dependencies**: Vite 6.x (dev server & bundler), native HTML5 Canvas 2D + Web Audio API (zero heavy engine runtime)

**Storage**: Browser `localStorage` (`gamest.save.v1`) with versioned JSON `SaveSnapshot` and schema validator

**Testing**: Vitest (unit & deterministic headless simulation tests)

**Target Platform**: Modern desktop & mobile web browsers (Chrome, Edge, Firefox, Safari)

**Project Type**: Single-project client-side web game

**Performance Goals**: Steady `60 FPS` rendering with up to 15 active monsters, 30 projectiles, and 80 pooled particles; fixed `60 Hz` simulation step; initial load `< 2s`

**Constraints**: Offline-capable after load, strict pixel-perfect `480x270` rendering with integer snapping and layered modular sprite compositing, Vietnamese UI readability

**Scale/Scope**: Single-player MVP featuring 6 vehicle chassis tiers, 6 modular part tracks (levels 0..5), 5 hero classes, 5 monster/boss archetypes, 4 supply chest rarities, ~20 items, ~12 crafting recipes, 3 disasters, 6+ random encounters

## Constitution Check

*GATE: Evaluated before Phase 0 research and re-checked after Phase 1 design.*

| Principle | Gate Requirement | Status | Verification / Design Alignment |
|-----------|------------------|--------|----------------------------------|
| **I. Pixel-Perfect Visual Integrity** | Fixed `480x270` virtual canvas, nearest-neighbor scaling, integer snapping, cohesive palette | PASS | Layered modular vehicle rendering draws chassis + mounted part sprites at integer pixel anchor points onto the `480x270` offscreen buffer. |
| **II. Deterministic Simulation & Renderer Separation** | Pure `src/sim/` with zero DOM/Canvas imports, seeded PRNG, fixed `60 Hz` step (`dt <= 100ms`) | PASS | Combat, monster AI, turret/hero auto-fire, modular stat calculation, and squad synergy live purely in `src/sim/`. |
| **III. Data-Driven Survival Content** | Items, recipes, 6 chassis tiers, 6 modular part definitions, hero roster, monster/boss stats, loot tables, disasters, encounters in typed data modules | PASS | All definitions live in `src/data/*.ts` and are validated for referential integrity by `tests/unit/dataIntegrity.test.ts`. |
| **IV. Web-First Performance & Save Resilience** | `60 FPS`, lightweight assets, pooled particles/projectiles, versioned auto-save | PASS | Pooled projectiles/particles; procedural layered pixel atlas baked once at boot; full squad + modular vehicle state persisted in `gamest.save.v1`. |
| **V. Testable Core & Playable Vertical Slices** | Unit tests for all survival/combat/upgrade rules; incremental playable slices; single-player client-side | PASS | Vertical slice rollout: P1 (driving, vitals, chests, basic monsters) -> P2a (6 modular parts + 6 chassis evolution) -> P2b (hero squad + bosses) -> P3 (day-night, disasters, encounters, save). |

*Post-Design Re-check*: All updated Phase 1 artifacts uphold Principles I–V with zero violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-highway-survival/
├── spec.md                              # Feature specification (v2)
├── plan.md                              # This file (/speckit-plan output)
├── research.md                          # Phase 0 architecture decisions
├── data-model.md                        # Phase 1 entities (Squad, Modular Vehicle, Monsters, etc.)
├── quickstart.md                        # Phase 1 setup & validation scenarios
├── contracts/
│   ├── simulation-engine.contract.md    # Pure sim step, actions, combat & squad selectors
│   ├── content-schemas.contract.md      # Data-driven item, part, chassis, hero, monster schemas
│   └── save-snapshot.contract.md        # Versioned localStorage save/load contract
└── tasks.md                             # Phase 2 output (/speckit-tasks - not created here)
```

### Source Code (repository root)

```text
index.html
package.json
tsconfig.json
vite.config.ts
src/
├── main.ts                 # App bootstrap, RAF + fixed 60Hz accumulator, input & UI wiring
├── sim/                    # PURE DETERMINISTIC SIMULATION (zero DOM/Canvas imports)
│   ├── types.ts            # GameState, SquadState, HeroMember, VehicleState, MonsterEntity, Projectile
│   ├── prng.ts             # Seeded mulberry32 PRNG + weighted roller
│   ├── createGame.ts       # Initial Day 1 run factory (Sedan Lv1 + Leader hero)
│   ├── vehicleStats.ts     # Derived vehicle stats from chassisTier + 6 modular parts + squad buffs
│   ├── stepSimulation.ts   # Fixed 60Hz tick (driving, vitals, clock, disasters, collisions)
│   ├── combat.ts           # Monster movement/AI, ramming damage, turret & hero auto-fire, Boss logic
│   ├── squad.ts            # Hero recruitment, replacement, XP/leveling, passive & active skills
│   ├── highwayGen.ts       # Seeded chunk spawner (chests, obstacles, monsters, Boss tollbooths, SOS)
│   ├── inventory.ts        # Add/remove/use item, stack limits, cargo capacity
│   ├── crafting.ts         # Item crafting, modular part upgrades, 6-tier chassis evolution
│   ├── encounters.ts       # Road encounters & SOS hero rescue resolution
│   └── selectors.ts        # Read-only HUD, Workshop, Squad, and Boss bar view models
├── data/                   # DATA-DRIVEN CONTENT TABLES
│   ├── items.ts            # Food, water, medkits, fuel, scrap, monster cores, blueprints
│   ├── chassis.ts          # 6 Vehicle Chassis Tiers (Sedan -> Pickup -> Truck -> Bus -> War Rig -> Mobile Fortress)
│   ├── vehicleParts.ts     # 6 Modular Part Tracks (levels 0..5) + costs + pixel anchor overlays
│   ├── heroes.ts           # 5 Hero Classes, starter roster & recruitable pool
│   ├── monsters.ts         # 4 Highway Monster types + Tollbooth Boss definitions
│   ├── recipes.ts          # Survival crafting recipes
│   ├── lootTables.ts       # Chest (Wood/Iron/Silver/Gold) & Monster/Boss drop tables
│   ├── disasters.ts        # Acid Rain, Sandstorm, Cold Snap parameters
│   └── encounters.ts       # Road encounters (SOS Rescue, Gas Station, Trader, Military Wreck, Ambush)
├── render/                 # PIXEL-PERFECT CANVAS 2D RENDERER
│   ├── pixelAtlas.ts       # Procedural pixel sprite bakery (6 chassis, part overlays, monsters, bosses, chests)
│   ├── vehicleRenderer.ts  # Layered compositing: Chassis sprite + mounted pixel parts at anchor coords
│   ├── palettes.ts         # Day, Dusk, Night, AcidRain, Sandstorm, ColdSnap palettes
│   ├── renderer.ts         # 480x270 buffer, parallax ruins, highway, monsters, projectiles, lighting
│   └── particles.ts        # Pooled pixel particles (muzzle flash, blood/sparks, explosions, weather)
├── audio/
│   └── sfx.ts              # Web Audio retro SFX (turret shots, ram crunch, boss siren, evolve fanfare)
├── storage/
│   └── saveRepository.ts   # Versioned localStorage save/load + schema validation
└── ui/
    ├── hud.ts              # Compact pixel HUD (Squad vitals, Vehicle bars, Boss HP bar, km/Day, Log)
    ├── modals.ts           # Inventory/Crafting, Modular Garage/Evolution, Hero Squad, Encounter, Game Over
    └── styles.css          # Pixel-art CSS framing, integer scaling, crisp pixel borders

tests/
├── unit/
│   ├── prng.test.ts
│   ├── vehicleStatsAndEvolution.test.ts
│   ├── combatAndMonsters.test.ts
│   ├── squadAndHeroes.test.ts
│   ├── inventoryAndCrafting.test.ts
│   ├── highwayGenAndLoot.test.ts
│   ├── dataIntegrity.test.ts
│   └── saveRepository.test.ts
└── integration/
    └── survivalRun.test.ts # Multi-day headless run testing evolution, squad combat, and persistence
```

**Structure Decision**: Kept a clean single-project layout while adding dedicated pure simulation modules (`vehicleStats.ts`, `combat.ts`, `squad.ts`) and a dedicated `vehicleRenderer.ts` for layered pixel-art part compositing across all 6 chassis tiers.

## Complexity Tracking

No Constitution violations were introduced; no complexity waivers required.
