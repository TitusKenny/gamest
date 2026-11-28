import type { ChestTier, GameState, ObstacleType } from '../sim/types';
import { getEffectiveVehicleStats } from '../sim/vehicleStats';
import { GRAPHICS_PRESETS, type GraphicsQuality } from './graphicsConfig';
import { getScenePalette } from './palettes';
import { ParticlePool } from './particles';
import {
  drawEncounterBeacon,
  drawFuelWreck,
  drawMiniMapLandmark,
  drawMonster,
  drawObstacle,
  drawPowerStation,
  drawSupplyChest,
} from './pixelAtlas';
import { drawVehicleWithParts } from './vehicleRenderer';

export const VIRTUAL_WIDTH = 480;
export const VIRTUAL_HEIGHT = 270;

const VEHICLE_SCREEN_X = 108;
const PIXELS_PER_METER = 6;
const SHOULDER_Y = 148;
const LANE_Y = [174, 206, 238] as const;

export function laneToScreenY(laneY: number): number {
  const clamped = Math.max(0, Math.min(2, laneY));
  return LANE_Y[0] + clamped * (LANE_Y[1] - LANE_Y[0]);
}

export class GameRenderer {
  private buffer: HTMLCanvasElement;
  private bctx: CanvasRenderingContext2D;
  public particles: ParticlePool;
  public quality: GraphicsQuality = 'high';

  constructor(initialQuality: GraphicsQuality = 'high') {
    this.quality = initialQuality;
    this.buffer = document.createElement('canvas');
    this.buffer.width = VIRTUAL_WIDTH;
    this.buffer.height = VIRTUAL_HEIGHT;
    const ctx = this.buffer.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    ctx.imageSmoothingEnabled = false;
    this.bctx = ctx;
    this.particles = new ParticlePool(160);
  }

  setQuality(q: GraphicsQuality): void {
    this.quality = q;
  }

  updateEffects(state: GameState, dt: number): void {
    const preset = GRAPHICS_PRESETS[this.quality];

    // Exhaust & wheel dust particles when moving
    if (state.mode === 'driving' && state.vehicle.speed > 4) {
      const exhaustStep = this.quality === 'low' ? 12 : this.quality === 'medium' ? 7 : 4;
      if (state.tickCount % exhaustStep === 0) {
        const vy = laneToScreenY(state.vehicle.laneOffsetY);
        this.particles.spawn(VEHICLE_SCREEN_X - 28, vy - 5, -24 - state.vehicle.speed, -6, '#7a8194', 2, 0.35);
        if (this.quality === 'high') {
          this.particles.spawn(VEHICLE_SCREEN_X - 10, vy - 1, -35 - state.vehicle.speed, -3, '#9c8668', 2, 0.25);
        }
      }
    }

    // Floating apocalyptic ash embers on High quality
    if (this.quality === 'high' && state.mode === 'driving' && state.tickCount % 16 === 0) {
      const ashX = (state.tickCount * 53) % VIRTUAL_WIDTH;
      const ashY = 30 + ((state.tickCount * 29) % 110);
      this.particles.spawn(ashX, ashY, -18, 8, '#d97a54', 1, 1.4);
    }

    // Weather particles during Extreme Disasters
    if (state.mode === 'driving' && state.weather.activeDisaster !== 'none') {
      const dis = state.weather.activeDisaster;
      const baseCount = dis === 'extreme_heatwave' ? 1 : 4;
      const count = Math.max(1, Math.round(baseCount * preset.particleDensity));
      for (let i = 0; i < count; i++) {
        const px = (state.tickCount * 37 + i * 131) % VIRTUAL_WIDTH;
        if (dis === 'extreme_blizzard') {
          this.particles.spawn(px, 0, -90, 95, '#e8f4fc', 2, 1.4);
        } else if (dis === 'extreme_acid_storm') {
          this.particles.spawn(px, 0, -45, 170, '#99ff4d', 2, 1.1);
        } else if (dis === 'blackout_blood_moon') {
          this.particles.spawn(VIRTUAL_WIDTH, (px * 3) % VIRTUAL_HEIGHT, -180, 14, '#7a4b3a', 2, 1.2);
        } else if (dis === 'extreme_heatwave') {
          this.particles.spawn(px, VIRTUAL_HEIGHT - 4, -20, -45, '#ff9f43', 2, 0.9);
        }
      }
    }

    this.particles.update(dt);
  }

  render(targetCanvas: HTMLCanvasElement, state: GameState): void {
    const ctx = this.bctx;
    const preset = GRAPHICS_PRESETS[this.quality];
    const pal = getScenePalette(state.clock.phase, state.weather.activeDisaster, state.zone.activeZone);
    const scrollPx = Math.floor(state.distanceMeters * PIXELS_PER_METER);

    // 1. Multi-band pixel sky
    ctx.fillStyle = pal.skyTop;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, 42);
    ctx.fillStyle = pal.skyBottom;
    ctx.fillRect(0, 42, VIRTUAL_WIDTH, 88);
    // Dithered horizon transition band (medium/high)
    if (preset.cloudsAndStars) {
      ctx.fillStyle = pal.skyTop;
      for (let dx = 0; dx < VIRTUAL_WIDTH; dx += 4) {
        ctx.fillRect(dx, 42, 2, 2);
        ctx.fillRect(dx + 2, 44, 2, 2);
      }
    }

    // Pixel Stars at night / blood moon
    if (
      preset.cloudsAndStars &&
      (state.clock.phase === 'night' || state.weather.activeDisaster === 'blackout_blood_moon')
    ) {
      ctx.fillStyle = '#dbe9ff';
      for (let i = 0; i < 24; i++) {
        const sx = (i * 73 + 17) % VIRTUAL_WIDTH;
        const sy = 6 + ((i * 31) % 62);
        if ((state.tickCount + i * 7) % 40 > 6) {
          ctx.fillRect(sx, sy, 1, 1);
        }
      }
    }

    // Sun / Blood Moon with pixel halo
    const celestialX = Math.round(60 + state.clock.timeOfDay * 360);
    const celestialY = Math.round(28 + Math.sin(state.clock.timeOfDay * Math.PI) * -10);
    if (preset.lightingGlow) {
      ctx.fillStyle = 'rgba(255, 240, 190, 0.14)';
      ctx.fillRect(celestialX - 4, celestialY - 4, 24, 24);
    }
    ctx.fillStyle = pal.sunMoon;
    ctx.fillRect(celestialX, celestialY, 16, 16);

    // Drifting pixel clouds (medium/high)
    if (preset.cloudsAndStars) {
      const cloudScroll = Math.floor(scrollPx * 0.04 + state.tickCount * 0.08) % 160;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      for (let cx = -cloudScroll; cx < VIRTUAL_WIDTH + 160; cx += 110) {
        const cy = 18 + (Math.abs(cx + cloudScroll) % 28);
        ctx.fillRect(cx, cy, 34, 6);
        ctx.fillRect(cx + 6, cy - 3, 20, 4);
      }
    }

    // 2. Parallax Layer 1: Distant Mountain Silhouettes (High)
    if (preset.parallaxLayers >= 3) {
      const mtnScroll = Math.floor(scrollPx * 0.06) % 120;
      ctx.fillStyle = pal.farRuins;
      for (let mx = -mtnScroll; mx < VIRTUAL_WIDTH + 120; mx += 120) {
        ctx.fillRect(mx + 12, 92, 44, 38);
        ctx.fillRect(mx + 22, 82, 24, 10);
        ctx.fillRect(mx + 64, 98, 52, 32);
        ctx.fillRect(mx + 78, 88, 22, 10);
      }
    }

    // Parallax Layer 2: Far Ruined Skyscrapers + Blinking Antennas & Smoke Plumes
    const farScroll = Math.floor(scrollPx * 0.14) % 96;
    for (let sx = -farScroll; sx < VIRTUAL_WIDTH + 96; sx += 48) {
      const seed = Math.abs(Math.floor((sx + farScroll) / 48));
      const bh = 24 + ((seed * 19) % 38);
      const bx = Math.round(sx);
      const by = 128 - bh;
      ctx.fillStyle = pal.farRuins;
      ctx.fillRect(bx, by, 30, bh);
      // Broken roofline notch
      ctx.fillStyle = pal.skyBottom;
      ctx.fillRect(bx + 4, by, 8, 5);

      if (preset.parallaxLayers >= 2) {
        // Distant ruined windows
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        for (let wy = by + 8; wy < 122; wy += 7) {
          ctx.fillRect(bx + 5, wy, 4, 3);
          ctx.fillRect(bx + 14, wy, 4, 3);
          ctx.fillRect(bx + 22, wy, 3, 3);
        }
        // Blinking red radio tower antenna
        if (seed % 2 === 0) {
          ctx.fillStyle = '#252833';
          ctx.fillRect(bx + 20, by - 12, 2, 12);
          if (Math.floor(state.tickCount / 25) % 2 === 0) {
            ctx.fillStyle = '#ff4757';
            ctx.fillRect(bx + 20, by - 13, 2, 2);
          }
        }
      }

      // Rising pixel smoke plume on High quality
      if (preset.smokePlumes && seed % 3 === 1) {
        const puff = Math.floor(state.tickCount / 14) % 4;
        ctx.fillStyle = 'rgba(40, 38, 46, 0.45)';
        ctx.fillRect(bx + 8 - puff, by - 6 - puff * 2, 8, 5);
        ctx.fillRect(bx + 4 - puff * 2, by - 12 - puff * 2, 10, 5);
      }
    }

    // Parallax Layer 3: Near Overpass Ruins & Dead Trees (Medium / High)
    if (preset.parallaxLayers >= 2) {
      const nearScroll = Math.floor(scrollPx * 0.32) % 88;
      for (let sx = -nearScroll; sx < VIRTUAL_WIDTH + 88; sx += 88) {
        const bx = Math.round(sx);
        // Broken highway overpass pillar
        ctx.fillStyle = pal.nearRuins;
        ctx.fillRect(bx, 108, 22, 22);
        ctx.fillRect(bx - 4, 106, 30, 4);
        // Dead pixel tree next to it
        ctx.fillRect(bx + 48, 114, 3, 16);
        ctx.fillRect(bx + 44, 116, 4, 2);
        ctx.fillRect(bx + 51, 118, 4, 2);
      }
    }

    // 3. Wasteland ground, roadside shoulder & 3-lane highway
    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, 128, VIRTUAL_WIDTH, 18);
    ctx.fillStyle = pal.shoulder;
    ctx.fillRect(0, 146, VIRTUAL_WIDTH, 16);
    ctx.fillStyle = pal.road;
    ctx.fillRect(0, 162, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 162);

    // Road curb & asphalt cracks (Medium / High)
    ctx.fillStyle = '#252833';
    ctx.fillRect(0, 159, VIRTUAL_WIDTH, 3);
    if (preset.streetDetails) {
      const crackOffset = scrollPx % 90;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let cx = -crackOffset; cx < VIRTUAL_WIDTH; cx += 90) {
        ctx.fillRect(cx + 12, 174, 14, 1);
        ctx.fillRect(cx + 24, 175, 6, 1);
        ctx.fillRect(cx + 50, 218, 18, 1);
      }
      // Roadside broken streetlamps
      const lampOffset = scrollPx % 140;
      for (let lx = -lampOffset; lx < VIRTUAL_WIDTH; lx += 140) {
        ctx.fillStyle = '#363d4f';
        ctx.fillRect(lx, 124, 2, 34);
        ctx.fillRect(lx, 124, 8, 2);
        if (state.clock.phase === 'night' || state.clock.phase === 'dusk') {
          ctx.fillStyle = '#ffe5a3';
          ctx.fillRect(lx + 6, 126, 3, 2);
          if (preset.lightingGlow) {
            ctx.fillStyle = 'rgba(255, 229, 163, 0.1)';
            ctx.fillRect(lx + 1, 128, 14, 26);
          }
        }
      }
    }

    // Guardrail posts along shoulder
    const postOffset = scrollPx % 48;
    for (let gx = -postOffset; gx < VIRTUAL_WIDTH; gx += 48) {
      ctx.fillStyle = '#9aa8bd';
      ctx.fillRect(gx, 156, 3, 6);
    }

    // Dashed highway lane dividers
    const dashOffset = scrollPx % 36;
    ctx.fillStyle = pal.laneLine;
    for (let dx = -dashOffset; dx < VIRTUAL_WIDTH; dx += 36) {
      ctx.fillRect(dx, 190, 18, 2);
      ctx.fillRect(dx, 222, 18, 2);
    }

    // 4. Roadside Chests, Encounters & Mini-Map Landmarks (shoulder)
    for (const ent of state.entities) {
      if (ent.consumed) continue;
      const sx = VEHICLE_SCREEN_X + (ent.worldX - state.distanceMeters) * PIXELS_PER_METER;
      if (sx < -40 || sx > VIRTUAL_WIDTH + 40) continue;
      if (ent.kind === 'chest') {
        drawSupplyChest(ctx, sx, SHOULDER_Y, ent.subType as ChestTier, state.tickCount);
      } else if (ent.kind === 'encounter') {
        drawEncounterBeacon(ctx, sx, SHOULDER_Y + 2, ent.subType, state.tickCount);
      } else if (ent.kind === 'minimap') {
        drawMiniMapLandmark(ctx, sx, SHOULDER_Y + 2, ent.subType, state.tickCount);
      } else if (ent.kind === 'wreck_siphon') {
        drawFuelWreck(ctx, sx, SHOULDER_Y + 6, state.tickCount);
      } else if (ent.kind === 'power_node') {
        drawPowerStation(ctx, sx, SHOULDER_Y + 4, state.tickCount);
      }
    }

    // 5. Road Obstacles, Monsters & Vehicle sorted by lane Y (depth)
    interface Drawable {
      y: number;
      draw: () => void;
    }
    const drawables: Drawable[] = [];

    for (const ent of state.entities) {
      if (ent.consumed || ent.kind !== 'obstacle') continue;
      const sx = VEHICLE_SCREEN_X + (ent.worldX - state.distanceMeters) * PIXELS_PER_METER;
      if (sx < -40 || sx > VIRTUAL_WIDTH + 40) continue;
      const sy = laneToScreenY(ent.lane);
      drawables.push({
        y: sy,
        draw: () => drawObstacle(ctx, sx, sy, ent.subType as ObstacleType),
      });
    }

    for (const m of state.monsters) {
      if (m.hp <= 0) continue;
      const sx = VEHICLE_SCREEN_X + (m.worldX - state.distanceMeters) * PIXELS_PER_METER;
      if (sx < -40 || sx > VIRTUAL_WIDTH + 50) continue;
      const sy = laneToScreenY(m.lane);
      drawables.push({
        y: sy,
        draw: () => drawMonster(ctx, sx, sy, m.type, m.hp, m.maxHp, state.tickCount),
      });
    }

    const vehicleY = laneToScreenY(state.vehicle.laneOffsetY);
    drawables.push({
      y: vehicleY,
      draw: () =>
        drawVehicleWithParts(
          ctx,
          VEHICLE_SCREEN_X,
          vehicleY,
          state.vehicle,
          state.tickCount,
          state.squad.members,
        ),
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // 6. Pixel Projectiles
    for (const p of state.projectiles) {
      const sx = Math.round(VEHICLE_SCREEN_X + (p.worldX - state.distanceMeters) * PIXELS_PER_METER);
      const sy = Math.round(laneToScreenY(p.laneY) - 10);
      if (sx < -10 || sx > VIRTUAL_WIDTH + 10) continue;
      ctx.fillStyle = p.color;
      ctx.fillRect(sx, sy, p.source === 'monster' ? 4 : 6, 2);
    }

    // 7. Particles
    this.particles.render(ctx);

    // 8. Darkness / Night & Headlight Cone + Disaster Tint
    if (pal.darknessAlpha > 0) {
      const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
      const effectiveDark = Math.max(
        0.1,
        pal.darknessAlpha - (state.vehicle.headlightsOn ? 0.14 + stats.nightVisionBonus * 0.2 : 0),
      );
      ctx.fillStyle = `rgba(6, 8, 16, ${effectiveDark.toFixed(2)})`;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

      if (state.vehicle.headlightsOn && state.vehicle.energy > 0) {
        const beamLen = Math.round(160 + stats.nightVisionBonus * 140);
        const startX = VEHICLE_SCREEN_X + 26;
        const startY = Math.round(vehicleY - 8);
        ctx.fillStyle = 'rgba(255, 244, 180, 0.22)';
        ctx.beginPath();
        ctx.moveTo(startX, startY - 3);
        ctx.lineTo(startX + beamLen, startY - 36);
        ctx.lineTo(startX + beamLen, startY + 34);
        ctx.lineTo(startX, startY + 5);
        ctx.closePath();
        ctx.fill();
      }
    }

    if (pal.tintColor) {
      ctx.fillStyle = pal.tintColor;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }

    // 9. Blit virtual 480x270 framebuffer to display canvas (pixel-perfect)
    const outCtx = targetCanvas.getContext('2d');
    if (outCtx) {
      outCtx.imageSmoothingEnabled = false;
      outCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      outCtx.drawImage(this.buffer, 0, 0, targetCanvas.width, targetCanvas.height);
    }
  }
}
