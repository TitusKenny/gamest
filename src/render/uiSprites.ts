import { GEAR_RARITY_COLORS } from '../data/equipment';
import type { ChassisLevel, EquipSlot, GearRarity, ModularPartsState, VehiclePartKey, VehicleState } from '../sim/types';
import { drawHeroFullBody } from './heroSprites';
import { drawVehicleWithParts } from './vehicleRenderer';

/**
 * Renders an animated full-body pixel-art Hero onto a preview canvas (32x34 virtual pixels).
 */
export function drawHeroPortrait(
  canvas: HTMLCanvasElement,
  templateId: string,
  tick = 0,
  weaponRarity?: GearRarity,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = 32;
  canvas.height = 34;
  ctx.imageSmoothingEnabled = false;

  // Pixel backdrop with subtle floor
  ctx.fillStyle = '#111522';
  ctx.fillRect(0, 0, 32, 34);
  ctx.fillStyle = '#1c2336';
  ctx.fillRect(1, 1, 30, 26);
  ctx.fillStyle = '#2a3247';
  ctx.fillRect(1, 27, 30, 6);

  const isFiring = tick % 90 > 78;
  drawHeroFullBody(ctx, 2, 2, templateId, tick, isFiring, weaponRarity);
}

/**
 * Renders a crisp pixel-art preview of a Vehicle Chassis (with current parts) onto a preview canvas.
 */
export function drawChassisPreview(
  canvas: HTMLCanvasElement,
  chassisLevel: ChassisLevel,
  parts: ModularPartsState,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = 116;
  canvas.height = 56;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#10141f';
  ctx.fillRect(0, 0, 116, 56);
  ctx.fillStyle = '#242938';
  ctx.fillRect(0, 44, 116, 12);
  ctx.fillStyle = '#5c6680';
  ctx.fillRect(0, 44, 116, 1);

  const previewVehicle: VehicleState = {
    chassisLevel,
    parts,
    lane: 1,
    laneOffsetY: 1,
    speed: 0,
    fuel: 100,
    energy: 100,
    durability: 100,
    headlightsOn: true,
    climateShieldOn: false,
    generatorOn: false,
    turretCooldownSec: 0,
  };

  drawVehicleWithParts(ctx, 58, 46, previewVehicle, 0);
}

/**
 * Renders a crisp pixel-art equipment icon showing the NEXT tier visual of a modular vehicle part.
 */
export function drawPartPreview(
  canvas: HTMLCanvasElement,
  partKey: VehiclePartKey,
  targetLevel: number,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = 36;
  canvas.height = 28;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#10141f';
  ctx.fillRect(0, 0, 36, 28);
  ctx.strokeStyle = '#353e56';
  ctx.strokeRect(0.5, 0.5, 35, 27);

  const lv = Math.max(1, Math.min(5, targetLevel));
  const tierColor = ['#9aa8bd', '#ffd166', '#ff9f43', '#4de6b8', '#ff5266'][lv - 1];

  if (partKey === 'engine') {
    ctx.fillStyle = '#4a5168';
    ctx.fillRect(8, 10, 18, 11);
    ctx.fillStyle = tierColor;
    ctx.fillRect(10, 7, 14, 4);
    ctx.fillStyle = '#eceff1';
    for (let i = 0; i < Math.min(3, lv); i++) {
      ctx.fillRect(4, 11 + i * 3, 5, 2);
    }
    if (lv >= 4) {
      ctx.fillStyle = '#4de6b8';
      ctx.fillRect(14, 13, 6, 5);
    }
  } else if (partKey === 'fuelTank') {
    ctx.fillStyle = '#9e2a2b';
    ctx.fillRect(7, 7, 22, 14);
    ctx.fillStyle = tierColor;
    ctx.fillRect(9, 9, 18, 4);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(16, 14, 4, 5);
    if (lv >= 3) {
      ctx.fillStyle = '#d8e4f5';
      ctx.fillRect(7, 7, 3, 14);
      ctx.fillRect(26, 7, 3, 14);
    }
  } else if (partKey === 'armorBumper') {
    ctx.fillStyle = '#5c667a';
    ctx.fillRect(8, 5, 10, 18);
    ctx.fillStyle = tierColor;
    ctx.fillRect(16, 6, 4, 16);
    // Spikes scale with level
    ctx.fillStyle = '#eceff1';
    const spikeLen = 4 + lv * 2;
    ctx.fillRect(20, 7, spikeLen, 3);
    ctx.fillRect(20, 13, spikeLen, 3);
    ctx.fillRect(20, 19, spikeLen, 3);
  } else if (partKey === 'roofTurret') {
    // Base mount
    ctx.fillStyle = '#363d4f';
    ctx.fillRect(7, 14, 14, 9);
    ctx.fillStyle = '#596380';
    ctx.fillRect(9, 10, 10, 6);
    // Barrel(s)
    ctx.fillStyle = tierColor;
    ctx.fillRect(18, 11, 10 + lv, 3);
    if (lv >= 2) {
      ctx.fillRect(18, 15, 9 + lv, 2);
    }
    if (lv >= 4) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(28, 11, 3, 3);
    }
  } else if (partKey === 'cargoCabin') {
    ctx.fillStyle = '#5c4033';
    ctx.fillRect(6, 7, 24, 15);
    ctx.fillStyle = tierColor;
    ctx.fillRect(6, 7, 24, 4);
    ctx.fillStyle = '#89c2d9';
    ctx.fillRect(10, 13, 6, 5);
    ctx.fillRect(20, 13, 6, 5);
  } else if (partKey === 'powerSolar') {
    // Blue solar grid + radar dish
    ctx.fillStyle = '#1e6091';
    ctx.fillRect(5, 12, 26, 10);
    ctx.fillStyle = '#4cc9f0';
    for (let sx = 7; sx < 29; sx += 5) {
      ctx.fillRect(sx, 14, 3, 6);
    }
    ctx.fillStyle = tierColor;
    ctx.fillRect(16, 5, 4, 7);
    ctx.fillRect(12, 4, 12, 3);
  }
}

/**
 * Renders a crisp pixel-art icon for Hero Equipment (Weapon, Sub-Weapon, Armor, Pants, Boots).
 */
export function drawEquipmentIcon(
  canvas: HTMLCanvasElement,
  slot: EquipSlot,
  rarity: GearRarity | 'empty',
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = 24;
  canvas.height = 24;
  ctx.imageSmoothingEnabled = false;

  const border = rarity === 'empty' ? '#363d52' : GEAR_RARITY_COLORS[rarity];
  const main = rarity === 'empty' ? '#2c3244' : border;

  ctx.fillStyle = '#10141f';
  ctx.fillRect(0, 0, 24, 24);
  ctx.strokeStyle = border;
  ctx.strokeRect(0.5, 0.5, 23, 23);

  if (slot === 'weapon') {
    // Rifle / Cannon silhouette
    ctx.fillStyle = main;
    ctx.fillRect(4, 10, 15, 4);
    ctx.fillStyle = '#e0e6f0';
    ctx.fillRect(14, 9, 7, 2);
    ctx.fillStyle = '#5c4033';
    ctx.fillRect(5, 13, 4, 5);
    ctx.fillRect(11, 14, 3, 4);
  } else if (slot === 'subWeapon') {
    // Pistol / Combat knife silhouette
    ctx.fillStyle = main;
    ctx.fillRect(6, 8, 12, 4);
    ctx.fillStyle = '#e0e6f0';
    ctx.fillRect(14, 8, 5, 2);
    ctx.fillStyle = '#5c4033';
    ctx.fillRect(7, 12, 4, 6);
  } else if (slot === 'armor') {
    // Tactical vest / Armor chestplate
    ctx.fillStyle = main;
    ctx.fillRect(6, 5, 12, 14);
    ctx.fillStyle = '#10141f';
    ctx.fillRect(10, 5, 4, 3);
    ctx.fillStyle = '#d8e4f5';
    ctx.fillRect(8, 10, 8, 3);
    ctx.fillRect(9, 14, 6, 3);
  } else if (slot === 'pants') {
    // Tactical trousers
    ctx.fillStyle = main;
    ctx.fillRect(6, 5, 12, 5);
    ctx.fillRect(6, 10, 5, 10);
    ctx.fillRect(13, 10, 5, 10);
    ctx.fillStyle = '#d8e4f5';
    ctx.fillRect(7, 13, 3, 3);
    ctx.fillRect(14, 13, 3, 3);
  } else if (slot === 'boots') {
    // Pair of combat boots
    ctx.fillStyle = main;
    ctx.fillRect(5, 8, 5, 10);
    ctx.fillRect(5, 15, 8, 4);
    ctx.fillRect(13, 8, 5, 10);
    ctx.fillRect(13, 15, 7, 4);
    ctx.fillStyle = '#d8e4f5';
    ctx.fillRect(5, 18, 8, 1);
    ctx.fillRect(13, 18, 7, 1);
  }
}
