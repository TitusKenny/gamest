# Phase 0 Research: Highway Apocalypse Survival (GameST)

**Feature**: `001-highway-survival` | **Date**: 2026-11-28

## 1. Rendering Engine & Pixel-Art Display Pipeline

- **Decision**: Use native **HTML5 Canvas 2D** with an internal offscreen virtual framebuffer at `480x270` (16:9) blitted to the viewport canvas with `imageSmoothingEnabled = false` and CSS `image-rendering: pixelated`.
- **Rationale**:
  - Zero external engine runtime overhead (bundle stays tiny and loads in < 1s).
  - Complete pixel-level control over integer coordinate snapping, palette-based day/dusk/night lighting overlays, and crisp pixel fonts.
  - Naturally enforces Constitution Principle I (Pixel-Perfect Visual Integrity) and Principle IV (Web-First Performance).
- **Alternatives considered**:
  - *Phaser 3*: Full-featured, but adds ~1MB+ runtime weight and couples scene/physics state tightly to framework lifecycles, working against Principle II (headless deterministic simulation).
  - *PixiJS*: Great WebGL batching, but unnecessary complexity for a `480x270` 2D pixel game with < 100 sprites per frame; adds shader/context-loss edge cases.

## 2. Camera Perspective & Highway Layout

- **Decision**: **2.5D Side-Scrolling Highway** with 3 discrete driving lanes (Top/Middle/Bottom lane) plus an upper roadside shoulder where supply chests, abandoned wrecks, milestone signs, and rest stops spawn.
- **Rationale**:
  - Showcases the iconic vehicle silhouette evolving visually across tiers (Rusty Sedan -> Armored Pickup -> Apocalypse RV), which is central to the "Toàn Dân Sinh Tồn Trên Đường Cao Tốc" fantasy.
  - Leaves ~45% vertical screen space for atmospheric pixel skies (blood sunset, night stars, acid-rain clouds, sandstorm haze) and parallax ruins in the background.
  - Easy to read at `480x270` and intuitive for both keyboard (`W/S` lane switch, `A/D` throttle/brake) and touch/mouse controls.
- **Alternatives considered**:
  - *Top-down vertical scrolling*: Good for bullet-hell/dodging, but hides the sky/weather atmosphere and makes vehicle visual upgrades less expressive.

## 3. Pixel Art Asset Strategy for MVP & Extensibility

- **Decision**: **Procedural Pixel Sprite Bakery (Matrix-to-OffscreenCanvas Atlas)** for MVP, abstracted behind a `SpriteAtlas` interface that also supports loading PNG sprite sheets exported from Aseprite later.
- **Rationale**:
  - Produces authentic, crisp pixel art immediately (16x16 tiles, 16x16 chests/items, 48x24 to 72x32 vehicles, pixel weather particles) with zero broken image paths or external asset licensing issues.
  - Guarantees palette cohesion across day/dusk/night/disaster moods.
  - Because rendering only queries `SpriteAtlas.draw(ctx, spriteId, x, y)`, swapping in hand-drawn Aseprite PNGs later requires zero simulation or renderer rewrites.
- **Alternatives considered**:
  - *External free sprite packs immediately*: Risk of mismatched pixel densities and palettes (violating Principle I) and licensing friction.

## 4. Deterministic Simulation & Seeded PRNG

- **Decision**: Pure TypeScript simulation module (`src/sim/`) driven by a fixed `60 Hz` (`1/60s`) step function `stepSimulation(state, input, dt)` with `mulberry32` seeded PRNG and clamped frame delta (`dt <= 100ms`).
- **Rationale**:
  - Enables 100% deterministic unit tests in Vitest without mocking browser APIs.
  - Reproducible highway generation and loot chest rolls for debugging and balance tuning.
  - Protects players from unfair death during browser tab throttling.
- **Alternatives considered**:
  - *Variable-dt `Math.random()` inside render loop*: Non-deterministic, untestable, prone to physics/decay drift across 60Hz/144Hz monitors.

## 5. Audio Synthesis (Retro Pixel SFX)

- **Decision**: Lightweight **Web Audio API procedural retro synthesizer** (`src/audio/sfx.ts`) generating chiptune/8-bit cues (engine hum pulse, chest unlock arpeggio, crash noise burst, crafting clink, acid rain hiss, low-vital beep) with user-gesture unlock and mute toggle.
- **Rationale**: Zero audio file download latency, authentic retro pixel feel, trivial mute/volume control.
- **Alternatives considered**:
  - *Pre-recorded MP3/OGG packs*: Larger download footprint and asset management overhead for MVP.

## 6. Vietnamese Pixel Font & UI Strategy

- **Decision**: Render HUD and modal overlays using crisp pixel-styled HTML/CSS overlay scaled alongside the canvas (using a Vietnamese-capable pixel font such as `Silkscreen` / `VT323` / `Press Start 2P` fallback or `Pixelify Sans` / crisp monospace pixel styling) OR canvas-drawn pixel HUD bars + compact DOM modal for Vietnamese text readability (inventory, crafting, event choices).
- **Rationale**: Vietnamese diacritics (`ắ, ệ, ữ, ộ...`) become illegible at tiny 5x7 bitmap sizes on a `480x270` canvas. Rendering the world + diegetic HUD bars on the `480x270` pixel canvas while rendering Vietnamese text dialogs (inventory, crafting, encounters, survival log) in a matching crisp pixel-bordered overlay guarantees both authentic pixel aesthetics and 100% Vietnamese readability.
- **Alternatives considered**:
  - *Custom Vietnamese 8x12 bitmap font on Canvas*: High initial effort and harder accessibility/copying; can be added later as an optional retro toggle.

## 7. Persistence & Save Schema

- **Decision**: Auto-save serialized `SaveSnapshot` JSON to `localStorage` under key `gamest.save.v1` with explicit `saveVersion: 1` field, schema validation on load, and graceful fallback on corruption.
- **Rationale**: Synchronous, zero-dependency, offline-ready, instant resume on page reload (`F5`).
- **Alternatives considered**:
  - *IndexedDB*: Overkill for a single ~10–30 KB JSON survival snapshot; easy to migrate to later behind the `SaveRepository` interface if multiple save slots or replays are added.
