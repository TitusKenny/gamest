<!--
Sync Impact Report
- Version change: template (unversioned) -> 1.0.0 (initial ratification)
- Modified principles:
  - [PRINCIPLE_1_NAME] -> I. Pixel-Perfect Visual Integrity
  - [PRINCIPLE_2_NAME] -> II. Deterministic Simulation & Renderer Separation
  - [PRINCIPLE_3_NAME] -> III. Data-Driven Survival Content
  - [PRINCIPLE_4_NAME] -> IV. Web-First Performance & Save Resilience
  - [PRINCIPLE_5_NAME] -> V. Testable Core & Playable Vertical Slices
- Added sections:
  - Technical & Pixel-Art Standards
  - Development Workflow & Quality Gates
- Removed sections: None
- Follow-up TODOs:
  - Finalize rendering library choice (raw Canvas 2D vs PixiJS vs Phaser) during `/speckit-plan`.
  - Initialize Git repository if version-controlled branching is desired for Spec Kit feature workflows.
-->

# GameST (Highway Apocalypse Survival) Constitution

## Core Principles

### I. Pixel-Perfect Visual Integrity

The game MUST render at a fixed low-resolution virtual viewport (default `480x270`, 16:9) scaled cleanly to the browser window using integer or nearest-neighbor scaling (`imageSmoothingEnabled = false` and CSS `image-rendering: pixelated`). All world sprites, tiles, vehicles, and camera positions MUST snap to integer virtual pixels when drawn so no sub-pixel shimmering or mixed pixel densities occur. Visual atmosphere (day/dusk/night cycles, ash storms, headlights, campfires) MUST use cohesive limited palettes and pixel-aligned lighting rather than blurry high-resolution gradients.

### II. Deterministic Simulation & Renderer Separation

All core survival simulation logic (player vitals: HP, hunger, thirst, stamina, sanity; vehicle state: fuel, durability, speed, cargo; highway chunk generation; loot rolls; weather/disaster timers; combat and crafting) MUST live in a pure, framework-agnostic simulation layer (`src/sim/`) with zero DOM, Canvas, or audio API dependencies. Randomness MUST use an injectable seeded PRNG so any survival run, loot chest, or road encounter can be reproduced identically. The game loop MUST use a fixed simulation timestep (`60 Hz`, clamped `dt <= 100ms`) decoupled from display refresh rate.

### III. Data-Driven Survival Content

All game content—items, crafting recipes, vehicle upgrades, supply-chest drop tables, highway milestones/biomes, random encounters (abandoned cars, roadblocks, traders, mutants, anomalies), and apocalyptic disasters—MUST be defined in typed declarative data modules or JSON schemas rather than hardcoded inside engine logic. Every content table MUST be validated against its schema at load or test time so adding new survival scenarios (inspired by "Toàn Dân Sinh Tồn Trên Đường Cao Tốc") never requires rewriting core systems.

### IV. Web-First Performance & Save Resilience

The game MUST run smoothly in modern desktop and mobile web browsers at a target of `60 FPS` without garbage-collection hitches in hot loops (reuse object pools for particles, road props, projectiles, and entities). Initial bundle size and asset loading MUST stay lightweight (packed pixel sprite atlases, compact retro/chiptune audio). Player progress MUST persist automatically to versioned local storage (`localStorage` or `IndexedDB` with explicit `saveVersion` migration support) so refreshing or closing the tab never corrupts or loses an active survival run.

### V. Testable Core & Playable Vertical Slices

Every deterministic survival mechanic (resource decay, crafting cost/output, vehicle fuel/distance math, loot probability distribution, save/load serialization) MUST have automated unit tests in the simulation layer. Development MUST proceed in playable vertical slices (YAGNI): each feature milestone MUST yield a runnable browser build before expanding content breadth. Architecture starts strictly single-player client-side; backend services or multiplayer sync MUST NOT be introduced unless explicitly specified and justified.

## Technical & Pixel-Art Standards

- **Language & Build**: TypeScript (`strict: true`) with Vite for fast web bundling and dev server.
- **Rendering Engine**: HTML5 Canvas 2D (default for maximum pixel-art control and minimal bundle size) or lightweight WebGL 2D renderer, to be finalized in the first `/speckit-plan`.
- **Pixel Grid Standard**:
  - Base tile size: `16x16` px (road lanes, shoulders, barriers, debris, grass/wasteland).
  - Characters & small props: `16x16` or `16x24` px.
  - Vehicles (starter car, upgraded RV/armored truck): pixel-grid aligned multiples (e.g., `48x24` to `80x36` px).
  - UI & HUD: Pixel font + crisp pixel-bordered panels (health, hunger, thirst, fuel, distance km, day/weather indicator, inventory slots).
- **Testing**: Vitest for unit and simulation-integration tests; browser smoke verification for rendering and input.
- **Audio**: Web Audio API with lightweight retro/pixel SFX (engine hum, chest open, rain/storm, crafting, alert chimes) and mute toggle.

## Development Workflow & Quality Gates

- **Spec-Driven Lifecycle**: Follow GitHub Spec Kit sequence for every major feature: `/speckit-constitution` -> `/speckit-specify` -> `/speckit-clarify` (when ambiguous) -> `/speckit-plan` -> `/speckit-tasks` -> `/speckit-implement`.
- **Mandatory Quality Gates** before marking any feature complete:
  1. TypeScript compiles cleanly with zero type errors (`tsc --noEmit`).
  2. All simulation unit tests pass.
  3. Manual or automated browser check confirms crisp pixel rendering (`image-rendering: pixelated`), responsive controls, and working save/reload.
- **Simplicity Gate**: Prefer straightforward data structures and pure functions over heavy ECS frameworks or premature abstractions until profiling proves a bottleneck.

## Governance

This Constitution supersedes ad-hoc coding choices across the GameST repository. Every `/speckit-plan` MUST include a Constitution Check verifying compliance with Principles I–V; any deviation MUST be documented and justified in the plan's Complexity Tracking table.

Amendments require updating `.specify/memory/constitution.md` using semantic versioning:
- **MAJOR**: Removing or incompatibly redefining a core principle.
- **MINOR**: Adding a new principle, standard section, or materially expanding mandatory constraints.
- **PATCH**: Clarifications, typo fixes, or non-breaking wording refinements.

**Version**: 1.0.0 | **Ratified**: 2026-11-28 | **Last Amended**: 2026-11-28
