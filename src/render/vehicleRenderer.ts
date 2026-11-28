import { CHASSIS_TIERS } from '../data/chassis';
import type { HeroMember, VehicleState } from '../sim/types';
import { drawMiniHeroOnVehicle } from './heroSprites';

function drawGlassWindow(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  ww: number,
  wh: number,
  tint = '#7ec8e3',
): void {
  ctx.fillStyle = '#1b2638';
  ctx.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
  ctx.fillStyle = '#3c6e8c';
  ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = tint;
  ctx.fillRect(wx, wy, ww, Math.max(1, wh - 2));
  // Diagonal pixel specular shine
  ctx.fillStyle = '#d4f4ff';
  ctx.fillRect(wx + 1, wy, 2, 1);
  if (ww >= 6 && wh >= 4) {
    ctx.fillRect(wx + 2, wy + 1, 2, 1);
  }
}

function drawDetailedWheel(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  radiusPx: number,
  spinFrame: number,
): void {
  const d = radiusPx * 2 + 1;
  // Wheel well shadow
  ctx.fillStyle = '#090a0f';
  ctx.fillRect(wx - 1, wy - 2, d + 2, d + 1);
  // Tire tread
  ctx.fillStyle = '#1d2029';
  ctx.fillRect(wx, wy - 1, d, d);
  ctx.fillStyle = '#2d3240';
  ctx.fillRect(wx + 1, wy, d - 2, d - 2);
  // Metallic rim
  const rim = Math.max(3, d - 4);
  const rimOff = Math.floor((d - rim) / 2);
  ctx.fillStyle = '#7e8ba3';
  ctx.fillRect(wx + rimOff, wy - 1 + rimOff, rim, rim);
  // Spinning lug/spoke pixels
  ctx.fillStyle = '#e0e6f0';
  if (spinFrame === 0) {
    ctx.fillRect(wx + rimOff, wy - 1 + rimOff + Math.floor(rim / 2), rim, 1);
  } else {
    ctx.fillRect(wx + rimOff + Math.floor(rim / 2), wy - 1 + rimOff, 1, rim);
  }
}

export function drawVehicleWithParts(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  groundY: number,
  vehicle: VehicleState,
  tick: number,
  squadMembers?: readonly HeroMember[],
): void {
  const chassis = CHASSIS_TIERS[vehicle.chassisLevel];
  const w = chassis.widthPx;
  const h = chassis.heightPx;
  const x = Math.round(centerX - w / 2);
  const bounce = vehicle.speed > 2 ? Math.floor(tick / 6) % 2 : 0;
  const y = Math.round(groundY - h + bounce);

  // Soft pixel ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.fillRect(x + 2, Math.round(groundY - 2), w - 4, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(x - 2, Math.round(groundY - 1), w + 4, 3);

  // Energy Shield Aura when climateShieldOn
  if (vehicle.climateShieldOn && vehicle.energy > 0) {
    ctx.fillStyle = 'rgba(77, 230, 184, 0.1)';
    ctx.fillRect(x - 5, y - 7, w + 10, h + 9);
    ctx.strokeStyle = tick % 20 < 10 ? '#4de6b8' : '#a8ffe4';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 4.5, y - 6.5, w + 9, h + 8);
  }

  // Multi-tone 16-bit palette per chassis tier (1..6)
  const palettes: Record<
    number,
    { hi: string; main: string; shade: string; trim: string; accent: string }
  > = {
    1: { hi: '#ab856a', main: '#825f47', shade: '#593e2d', trim: '#3d2a1f', accent: '#c97a40' }, // Rusty Sedan
    2: { hi: '#6e9474', main: '#4d6e53', shade: '#344d39', trim: '#223326', accent: '#d6a84b' }, // Modified Pickup
    3: { hi: '#7c8ca3', main: '#566378', shade: '#3b4454', trim: '#252b36', accent: '#e09f3e' }, // Armored Truck
    4: { hi: '#f0c35b', main: '#cc942b', shade: '#94671a', trim: '#543a0e', accent: '#e63946' }, // Survival Bus
    5: { hi: '#9c4b56', main: '#6e2f38', shade: '#4a1d24', trim: '#291014', accent: '#ffb703' }, // Heavy War Rig
    6: { hi: '#5e6d8c', main: '#3c465c', shade: '#252c3b', trim: '#e0b453', accent: '#4de6b8' }, // Mobile Fortress
  };
  const col = palettes[vehicle.chassisLevel];

  // Outer dark silhouette
  ctx.fillStyle = '#0c0d14';
  ctx.fillRect(x - 1, y + 5, w + 2, h - 7);

  // Lower hull + 3-tone shading bevel
  ctx.fillStyle = col.main;
  ctx.fillRect(x, y + 6, w, h - 9);
  ctx.fillStyle = col.hi;
  ctx.fillRect(x + 1, y + 6, w - 2, 2);
  ctx.fillStyle = col.shade;
  ctx.fillRect(x, y + h - 7, w, 4);

  // Detailed cabin & windows per tier
  if (vehicle.chassisLevel === 1) {
    // Lv1 Sedan: sloped hood + roof + 2 side windows + rust patches
    ctx.fillStyle = '#0c0d14';
    ctx.fillRect(x + 9, y, w - 20, 7);
    ctx.fillStyle = col.hi;
    ctx.fillRect(x + 10, y + 1, w - 22, 6);
    drawGlassWindow(ctx, x + 12, y + 2, 9, 4);
    drawGlassWindow(ctx, x + 24, y + 2, 10, 4);
    // Door seam & handle + rust spot
    ctx.fillStyle = col.trim;
    ctx.fillRect(x + 22, y + 7, 1, 8);
    ctx.fillStyle = '#d4dde8';
    ctx.fillRect(x + 24, y + 9, 2, 1);
    ctx.fillStyle = col.accent;
    ctx.fillRect(x + 6, y + 10, 4, 2);
  } else if (vehicle.chassisLevel === 2) {
    // Lv2 Pickup: rear cargo bed + sturdy cab + rollbar
    ctx.fillStyle = '#0c0d14';
    ctx.fillRect(x + 22, y, 21, 8);
    ctx.fillStyle = col.hi;
    ctx.fillRect(x + 23, y + 1, 19, 7);
    drawGlassWindow(ctx, x + 26, y + 2, 13, 5);
    // Rear pickup bed rails & cargo crates
    ctx.fillStyle = col.trim;
    ctx.fillRect(x + 1, y + 4, 20, 3);
    ctx.fillStyle = '#9e7446';
    ctx.fillRect(x + 4, y + 2, 7, 4);
    ctx.fillRect(x + 12, y + 3, 6, 3);
    // Door seam & accent stripe
    ctx.fillStyle = col.accent;
    ctx.fillRect(x + 2, y + 11, w - 4, 2);
  } else if (vehicle.chassisLevel === 3) {
    // Lv3 Armored Truck: heavy box body + armored cab + rivets
    ctx.fillStyle = '#0c0d14';
    ctx.fillRect(x + 3, y, w - 10, 12);
    ctx.fillStyle = col.hi;
    ctx.fillRect(x + 4, y + 1, w - 12, 10);
    ctx.fillStyle = col.main;
    ctx.fillRect(x + 4, y + 4, w - 26, 7);
    drawGlassWindow(ctx, x + w - 20, y + 3, 10, 6);
    // Armor rivets & steel ribs
    ctx.fillStyle = col.trim;
    for (let rx = x + 8; rx < x + w - 22; rx += 9) {
      ctx.fillRect(rx, y + 2, 1, 16);
      ctx.fillStyle = '#b8c7de';
      ctx.fillRect(rx + 2, y + 3, 1, 1);
      ctx.fillRect(rx + 2, y + 13, 1, 1);
      ctx.fillStyle = col.trim;
    }
    ctx.fillStyle = col.accent;
    ctx.fillRect(x + 2, y + 14, w - 4, 2);
  } else if (vehicle.chassisLevel === 4) {
    // Lv4 Survival Bus: long armored bus with barred windows & warning stripe
    ctx.fillStyle = '#0c0d14';
    ctx.fillRect(x + 1, y, w - 4, 14);
    ctx.fillStyle = col.hi;
    ctx.fillRect(x + 2, y + 1, w - 6, 12);
    for (let wx = x + 6; wx < x + w - 14; wx += 11) {
      drawGlassWindow(ctx, wx, y + 4, 8, 5);
      // Protective steel window bars
      ctx.fillStyle = '#252833';
      ctx.fillRect(wx + 3, y + 4, 1, 5);
    }
    ctx.fillStyle = col.accent;
    ctx.fillRect(x + 2, y + 16, w - 4, 2);
    ctx.fillStyle = '#1b1d26';
    ctx.fillRect(x + 2, y + 18, w - 4, 1);
  } else if (vehicle.chassisLevel === 5) {
    // Lv5 Heavy War Rig: towering armored juggernaut cab + reinforced side skirts
    ctx.fillStyle = '#0c0d14';
    ctx.fillRect(x + 1, y, w - 8, 16);
    ctx.fillStyle = col.hi;
    ctx.fillRect(x + 2, y + 1, w - 10, 14);
    drawGlassWindow(ctx, x + w - 23, y + 4, 12, 6, '#ffd166');
    drawGlassWindow(ctx, x + 12, y + 5, 10, 5, '#ffd166');
    drawGlassWindow(ctx, x + 28, y + 5, 10, 5, '#ffd166');
    // Armored side skirt & rivets
    ctx.fillStyle = col.trim;
    ctx.fillRect(x + 2, y + 16, w - 4, 5);
    ctx.fillStyle = col.accent;
    ctx.fillRect(x + 4, y + 17, w - 8, 2);
  } else {
    // Lv6 Apocalypse Mobile Fortress: dual-deck landship with glowing energy conduits
    ctx.fillStyle = '#0c0d14';
    ctx.fillRect(x + 1, y, w - 4, 20);
    ctx.fillStyle = col.hi;
    ctx.fillRect(x + 2, y + 1, w - 6, 18);
    ctx.fillStyle = col.main;
    ctx.fillRect(x + 2, y + 9, w - 6, 10);
    // Glowing tactical bridge windows
    drawGlassWindow(ctx, x + w - 26, y + 4, 15, 5, '#4de6b8');
    drawGlassWindow(ctx, x + 10, y + 4, 10, 4, '#4de6b8');
    drawGlassWindow(ctx, x + 25, y + 4, 10, 4, '#4de6b8');
    drawGlassWindow(ctx, x + 40, y + 4, 10, 4, '#4de6b8');
    // Gold fortress trim & energy core vents
    ctx.fillStyle = col.trim;
    ctx.fillRect(x + 2, y + 13, w - 6, 2);
    ctx.fillStyle = col.accent;
    for (let vx = x + 10; vx < x + w - 16; vx += 14) {
      ctx.fillRect(vx, y + 19, 6, 2);
    }
  }

  // Front grille slats & glowing taillights
  ctx.fillStyle = '#1b1f2b';
  ctx.fillRect(x + w - 4, y + h - 11, 4, 6);
  ctx.fillStyle = '#9aa8bd';
  ctx.fillRect(x + w - 3, y + h - 10, 2, 1);
  ctx.fillRect(x + w - 3, y + h - 8, 2, 1);

  // Red taillight
  ctx.fillStyle = vehicle.speed < 4 ? '#ff3b5c' : '#a82032';
  ctx.fillRect(x, y + h - 11, 2, 3);

  // Detailed animated wheels
  const wheelCount = vehicle.chassisLevel <= 2 ? 2 : vehicle.chassisLevel <= 4 ? 3 : 4;
  const wheelRadius = vehicle.chassisLevel >= 5 ? 4 : 3;
  const wheelY = Math.round(groundY - wheelRadius * 2);
  const spin = vehicle.speed > 1 ? Math.floor(tick / Math.max(2, Math.round(10 - vehicle.speed * 0.18))) % 2 : 0;
  for (let i = 0; i < wheelCount; i++) {
    const wx = Math.round(x + 7 + ((w - 22) * i) / Math.max(1, wheelCount - 1));
    drawDetailedWheel(ctx, wx, wheelY, wheelRadius, spin);
  }

  // --- DETAILED LAYERED MODULAR PART OVERLAYS ---
  const a = chassis.partAnchors;

  // 1. Engine (Chrome exhaust stacks / turbo)
  if (vehicle.parts.engine >= 1) {
    const ex = x + a.engine.x;
    const ey = y + a.engine.y;
    ctx.fillStyle = '#363d4f';
    ctx.fillRect(ex - 5, ey - 3, 6, 4);
    ctx.fillStyle = '#d8e4f5';
    ctx.fillRect(ex - 5, ey - 2, 5, 1);
    if (vehicle.parts.engine >= 3) {
      ctx.fillStyle = '#9aa8bd';
      ctx.fillRect(ex - 7, ey - 7, 4, 6);
      ctx.fillStyle = vehicle.parts.engine >= 4 ? '#4de6b8' : '#ff9f43';
      ctx.fillRect(ex - 8, ey - 6, 2, 2);
    }
  }

  // 2. Fuel Tank (Strapped red fuel drums)
  if (vehicle.parts.fuelTank >= 1) {
    const fx = x + a.fuelTank.x;
    const fy = y + a.fuelTank.y;
    const fw = 9 + vehicle.parts.fuelTank * 2;
    ctx.fillStyle = '#121520';
    ctx.fillRect(fx - 1, fy - 1, fw + 2, 6);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(fx, fy, fw, 4);
    ctx.fillStyle = '#f1c40f';
    ctx.fillRect(fx + 2, fy + 1, Math.max(3, fw - 4), 1);
  }

  // 3. Armor Bumper (Riveted steel bullbar + spikes / plasma saw)
  if (vehicle.parts.armorBumper >= 1) {
    const bx = x + a.armorBumper.x;
    const by = y + a.armorBumper.y;
    ctx.fillStyle = '#1b1f2b';
    ctx.fillRect(bx + 1, by - 5, 7, 12);
    ctx.fillStyle = '#9aa8bd';
    ctx.fillRect(bx + 2, by - 4, 5, 10);
    const spikeColor = vehicle.parts.armorBumper >= 4 ? '#4de6b8' : '#eceff1';
    const spikeLen = 3 + Math.min(5, vehicle.parts.armorBumper);
    ctx.fillStyle = spikeColor;
    ctx.fillRect(bx + 7, by - 4, spikeLen, 2);
    ctx.fillRect(bx + 7, by, spikeLen + 1, 2);
    ctx.fillRect(bx + 7, by + 4, spikeLen, 2);
  }

  // 4. Cargo Cabin (Armored roof rack / survival pod)
  if (vehicle.parts.cargoCabin >= 1) {
    const cx = x + a.cargoCabin.x;
    const cy = y + a.cargoCabin.y;
    const cw = 12 + vehicle.parts.cargoCabin * 2;
    ctx.fillStyle = '#141722';
    ctx.fillRect(cx - 1, cy - 5, cw + 2, 6);
    ctx.fillStyle = vehicle.parts.cargoCabin >= 3 ? '#5c667a' : '#7c4d25';
    ctx.fillRect(cx, cy - 4, cw, 4);
    ctx.fillStyle = '#d8e4f5';
    ctx.fillRect(cx + 1, cy - 3, cw - 2, 1);
  }

  // 5. Power Solar & Radar (Multi-cell photovoltaic array + scanning dish)
  if (vehicle.parts.powerSolar >= 1) {
    const px = x + a.powerSolar.x;
    const py = y + a.powerSolar.y;
    const pw = 10 + vehicle.parts.powerSolar * 2;
    ctx.fillStyle = '#0e1824';
    ctx.fillRect(px - 1, py - 4, pw + 2, 5);
    ctx.fillStyle = '#1e6091';
    ctx.fillRect(px, py - 3, pw, 3);
    ctx.fillStyle = '#4cc9f0';
    for (let sx = px + 1; sx < px + pw - 1; sx += 3) {
      ctx.fillRect(sx, py - 2, 2, 1);
    }
    if (vehicle.parts.powerSolar >= 3) {
      ctx.fillStyle = '#e0e1dd';
      ctx.fillRect(px + 4, py - 8, 2, 4);
      ctx.fillRect(px + 2, py - 9, 6, 2);
      if (tick % 24 < 12) {
        ctx.fillStyle = '#4de6b8';
        ctx.fillRect(px + 4, py - 10, 2, 1);
      }
    }
  }

  // 6. Roof Turret (Armored cupola + heavy barrel(s) + energy coils)
  if (vehicle.parts.roofTurret >= 1) {
    const tx = x + a.roofTurret.x;
    const ty = y + a.roofTurret.y;
    const isPlasma = vehicle.parts.roofTurret >= 4;
    ctx.fillStyle = '#11141f';
    ctx.fillRect(tx - 1, ty - 6, 12, 7);
    ctx.fillStyle = '#4a5168';
    ctx.fillRect(tx, ty - 5, 10, 5);
    ctx.fillStyle = '#9aa8bd';
    ctx.fillRect(tx + 1, ty - 4, 8, 2);
    const barrelLen = 9 + vehicle.parts.roofTurret * 2;
    ctx.fillStyle = isPlasma ? '#4de6b8' : '#ffd166';
    ctx.fillRect(tx + 10, ty - 4, barrelLen, 2);
    if (vehicle.chassisLevel === 6 || vehicle.parts.roofTurret >= 2) {
      ctx.fillRect(tx + 10, ty - 1, barrelLen - 1, 2);
    }
  }

  // Headlight pixel lamp
  ctx.fillStyle = vehicle.headlightsOn ? '#fffde7' : '#6c757d';
  ctx.fillRect(x + w - 2, y + h - 10, 3, 3);

  // Animated pixel heroes riding & fighting on the vehicle (up to all 8 seats on Lv6)
  if (squadMembers && squadMembers.length > 0) {
    const alive = squadMembers.filter((m) => m.hp > 0).slice(0, 8);
    for (let i = 0; i < alive.length; i++) {
      const hero = alive[i];
      const row = i >= 4 ? 1 : 0;
      const colIdx = row === 0 ? i : i - 4;
      const hx = Math.round(x + w - 18 - colIdx * 11);
      const hy = Math.round(y + (row === 0 ? -4 : 5));
      if (hx < x + 3) continue;
      const isFiring = hero.fireCooldownSec > 0.48;
      drawMiniHeroOnVehicle(ctx, hx, hy, hero.templateId, tick + i * 7, isFiring);
    }
  }
}
