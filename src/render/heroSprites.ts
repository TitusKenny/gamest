import { GEAR_RARITY_COLORS } from '../data/equipment';
import { HERO_TEMPLATES } from '../data/heroes';
import type { GearRarity } from '../sim/types';

/**
 * Draws a full-body animated 16-bit pixel-art Hero (28x32 virtual pixels).
 * Features breathing idle bob, blinking eyes, animated stance, role weapon, and muzzle flash.
 */
export function drawHeroFullBody(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  templateId: string,
  tick: number,
  isFiring = false,
  weaponRarity?: GearRarity,
): void {
  const tpl = HERO_TEMPLATES[templateId] ?? HERO_TEMPLATES.leader_minh;
  const v = tpl.visual;
  const x = Math.round(originX);
  const breath = Math.floor(tick / 18) % 2;
  const step = Math.floor(tick / 10) % 2;
  const blink = tick % 95 < 4;
  const recoil = isFiring ? -1 : 0;
  const y = Math.round(originY + breath);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x + 6, originY + 28, 14, 3);

  // Legs & Boots (subtle combat ready bounce)
  ctx.fillStyle = '#0c0e14';
  ctx.fillRect(x + 8, originY + 21, 5, 8);
  ctx.fillRect(x + 14, originY + 21, 5, 8);
  ctx.fillStyle = '#252b3b';
  ctx.fillRect(x + 9, originY + 21, 3, 5);
  ctx.fillRect(x + 15, originY + 21, 3, 5);
  // Boots
  ctx.fillStyle = '#4a3728';
  ctx.fillRect(x + 9, originY + 25 + (step === 0 ? 0 : 1), 4, 3);
  ctx.fillRect(x + 15, originY + 25 + (step === 1 ? 0 : 1), 4, 3);

  // Torso / Outfit
  ctx.fillStyle = '#0c0e14';
  ctx.fillRect(x + 7, y + 12, 13, 10);
  ctx.fillStyle = v.outfit;
  ctx.fillRect(x + 8, y + 13, 11, 8);
  // Accent armor strap / scarf
  ctx.fillStyle = v.accent;
  ctx.fillRect(x + 11, y + 13, 4, 8);
  ctx.fillRect(x + 8, y + 19, 11, 1);

  // Head
  ctx.fillStyle = '#0c0e14';
  ctx.fillRect(x + 8, y + 2, 11, 11);
  ctx.fillStyle = v.skin;
  ctx.fillRect(x + 9, y + 4, 9, 8);

  // Hair & Headgear
  ctx.fillStyle = v.hair;
  ctx.fillRect(x + 9, y + 3, 9, 2);
  ctx.fillRect(x + 8, y + 4, 2, 4);
  if (v.gear === 'helmet') {
    ctx.fillStyle = v.outfit;
    ctx.fillRect(x + 8, y + 1, 11, 5);
    ctx.fillStyle = v.accent;
    ctx.fillRect(x + 10, y + 3, 7, 1);
  } else if (v.gear === 'bandana') {
    ctx.fillStyle = v.accent;
    ctx.fillRect(x + 8, y + 4, 11, 2);
    // Flowing bandana tail animated!
    ctx.fillRect(x + 5, y + 5 + step, 3, 2);
  } else if (v.gear === 'goggles') {
    ctx.fillStyle = '#252833';
    ctx.fillRect(x + 9, y + 3, 9, 3);
    ctx.fillStyle = v.accent;
    ctx.fillRect(x + 10, y + 4, 3, 2);
    ctx.fillRect(x + 14, y + 4, 3, 2);
  } else if (v.gear === 'visor') {
    ctx.fillStyle = v.accent;
    ctx.fillRect(x + 10, y + 7, 8, 2);
  } else if (v.gear === 'cap') {
    ctx.fillStyle = v.outfit;
    ctx.fillRect(x + 8, y + 2, 12, 3);
    ctx.fillStyle = v.accent;
    ctx.fillRect(x + 13, y + 2, 2, 2);
  } else if (v.gear === 'hood') {
    ctx.fillStyle = v.outfit;
    ctx.fillRect(x + 7, y + 1, 13, 4);
    ctx.fillRect(x + 7, y + 4, 2, 8);
  }

  // Eyes (with blink animation)
  if (v.gear !== 'visor' && !blink) {
    ctx.fillStyle = '#111';
    ctx.fillRect(x + 12, y + 7, 2, 2);
    ctx.fillRect(x + 16, y + 7, 1, 2);
  }

  // Role Weapon / Tool with recoil & rarity tint
  const wColor = weaponRarity ? GEAR_RARITY_COLORS[weaponRarity] : '#cfd8e3';
  const wx = x + 15 + recoil;
  const wy = y + 15;

  if (tpl.role === 'marksman') {
    // Long sniper / rifle
    ctx.fillStyle = '#252833';
    ctx.fillRect(wx - 2, wy, 12, 3);
    ctx.fillStyle = wColor;
    ctx.fillRect(wx + 2, wy, 10, 2);
  } else if (tpl.role === 'vanguard') {
    // Tactical rifle or energy blade + shield
    ctx.fillStyle = wColor;
    ctx.fillRect(wx, wy - 4, 3, 9);
    ctx.fillStyle = v.accent;
    ctx.fillRect(wx + 3, wy - 1, 4, 6);
  } else if (tpl.role === 'mechanic') {
    // Heavy wrench / welder
    ctx.fillStyle = wColor;
    ctx.fillRect(wx, wy - 2, 8, 2);
    ctx.fillRect(wx + 6, wy - 4, 3, 5);
  } else if (tpl.role === 'medic_chef') {
    // Medkit / stim gun
    ctx.fillStyle = '#e8f1fa';
    ctx.fillRect(wx, wy, 7, 5);
    ctx.fillStyle = '#e04f5f';
    ctx.fillRect(wx + 2, wy + 1, 3, 3);
  } else {
    // Scout SMG
    ctx.fillStyle = '#252833';
    ctx.fillRect(wx, wy, 9, 3);
    ctx.fillStyle = wColor;
    ctx.fillRect(wx + 3, wy, 6, 1);
  }

  // Animated muzzle flash when firing!
  if (isFiring) {
    ctx.fillStyle = '#fff59d';
    ctx.fillRect(wx + 11, wy - 1, 4, 4);
    ctx.fillStyle = '#ff9f43';
    ctx.fillRect(wx + 13, wy, 3, 2);
  }
}

/**
 * Compact animated pixel hero standing/guarding on the vehicle on the highway.
 */
export function drawMiniHeroOnVehicle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  templateId: string,
  tick: number,
  isFiring: boolean,
): void {
  const tpl = HERO_TEMPLATES[templateId] ?? HERO_TEMPLATES.leader_minh;
  const v = tpl.visual;
  const rx = Math.round(x);
  const bob = Math.floor(tick / 14) % 2;
  const ry = Math.round(y + bob);

  // Upper body & head (7x9)
  ctx.fillStyle = '#0c0e14';
  ctx.fillRect(rx - 1, ry - 1, 8, 10);
  ctx.fillStyle = v.skin;
  ctx.fillRect(rx, ry, 6, 4);
  ctx.fillStyle = v.accent;
  ctx.fillRect(rx, ry, 6, 1);
  ctx.fillStyle = v.outfit;
  ctx.fillRect(rx, ry + 4, 6, 4);

  // Weapon pixel pointing forward
  ctx.fillStyle = '#d8e4f5';
  ctx.fillRect(rx + 5, ry + 4, 4, 2);
  if (isFiring) {
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(rx + 9, ry + 3, 3, 3);
  }
}
