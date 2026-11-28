import { ENCOUNTERS } from '../data/encounters';
import { MINI_MAPS } from '../data/miniMaps';
import type { ChestTier, MonsterType, ObstacleType } from '../sim/types';

function drawPixelTag(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  text: string,
  borderColor: string,
  textColor: string,
): void {
  ctx.font = 'bold 7px monospace';
  const metrics = ctx.measureText(text);
  const w = Math.ceil(metrics.width) + 6;
  const h = 10;
  const x = Math.round(centerX - w / 2);
  const y = Math.round(topY - h);

  ctx.fillStyle = 'rgba(10, 12, 18, 0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, Math.round(centerX), y + 5.5);
}

export function drawSupplyChest(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tier: ChestTier,
  tick: number,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y) - 2;

  const colors: Record<ChestTier, { body: string; trim: string; glow: string; tag: string }> = {
    wood: { body: '#8a5428', trim: '#d69e5c', glow: '#f2c166', tag: 'RƯƠNG GỖ' },
    iron: { body: '#525c6e', trim: '#b8c7de', glow: '#d8e4f5', tag: 'RƯƠNG SẮT' },
    silver: { body: '#6b8ab8', trim: '#e0eeff', glow: '#70d6ff', tag: 'RƯƠNG BẠC' },
    gold: { body: '#c98e14', trim: '#ffe66d', glow: '#fff8b8', tag: 'RƯƠNG VÀNG' },
  };
  const c = colors[tier];

  // Glowing ground beacon so chests are unmistakable
  const pulse = Math.floor(tick / 12) % 2 === 0;
  ctx.fillStyle = pulse ? 'rgba(255, 224, 102, 0.25)' : 'rgba(255, 224, 102, 0.12)';
  ctx.fillRect(rx - 4, ry - 4, 26, 20);

  // Chest body (18x14)
  ctx.fillStyle = '#0d0e14';
  ctx.fillRect(rx - 1, ry - 1, 20, 16);
  ctx.fillStyle = c.body;
  ctx.fillRect(rx, ry, 18, 14);
  ctx.fillStyle = c.trim;
  ctx.fillRect(rx, ry, 18, 4);
  ctx.fillRect(rx, ry + 6, 18, 2);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(rx + 7, ry + 5, 4, 4);

  drawPixelTag(ctx, rx + 9, ry - 4, c.tag, c.trim, c.glow);
}

export function drawEncounterBeacon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  subType: string,
  tick: number,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const blink = Math.floor(tick / 12) % 2 === 0;
  const label = ENCOUNTERS[subType]?.mapLabel ?? 'ĐỊA ĐIỂM';

  if (subType === 'abandoned_gas_station') {
    // Distinct Pixel Gas Station Canopy + Pump
    ctx.fillStyle = '#121520';
    ctx.fillRect(rx - 14, ry - 20, 34, 6);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(rx - 13, ry - 19, 32, 4);
    ctx.fillStyle = '#d8e4f5';
    ctx.fillRect(rx - 10, ry - 14, 3, 24);
    ctx.fillRect(rx + 12, ry - 14, 3, 24);
    // Gas pump
    ctx.fillStyle = '#ff9f43';
    ctx.fillRect(rx - 2, ry - 4, 8, 14);
    ctx.fillStyle = '#fff';
    ctx.fillRect(rx, ry - 2, 4, 4);
    drawPixelTag(ctx, rx + 3, ry - 23, label, '#ff9f43', '#ffe5a3');
    return;
  }

  if (subType === 'abandoned_town') {
    // Distinct Pixel Town Houses Silhouette
    ctx.fillStyle = '#141722';
    ctx.fillRect(rx - 16, ry - 16, 16, 26);
    ctx.fillRect(rx + 2, ry - 22, 18, 32);
    ctx.fillStyle = '#6c757d';
    ctx.fillRect(rx - 15, ry - 15, 14, 24);
    ctx.fillStyle = '#5c667a';
    ctx.fillRect(rx + 3, ry - 21, 16, 30);
    // Lit & broken windows
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(rx - 12, ry - 11, 4, 4);
    ctx.fillRect(rx + 6, ry - 16, 4, 4);
    ctx.fillRect(rx + 12, ry - 10, 4, 4);
    drawPixelTag(ctx, rx + 2, ry - 25, label, '#4de6b8', '#c8ffec');
    return;
  }

  if (subType === 'sos_hero_rescue') {
    // SOS Flare Tower + Waving Survivor
    ctx.fillStyle = '#252833';
    ctx.fillRect(rx + 4, ry - 18, 4, 28);
    ctx.fillStyle = '#f1c29b';
    ctx.fillRect(rx - 5, ry - 6, 5, 5);
    ctx.fillStyle = '#3da8e8';
    ctx.fillRect(rx - 5, ry - 1, 5, 10);
    if (blink) {
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(rx + 2, ry - 24, 8, 6);
    }
    drawPixelTag(ctx, rx + 4, ry - 27, label, '#ff4757', '#ffb3ba');
    return;
  }

  // Generic Landmark (Trader Bus / Military Convoy / Vault / Ambush)
  const isDanger = subType === 'highway_ambush';
  const accent = isDanger ? '#ff6b6b' : '#4de6b8';
  ctx.fillStyle = '#121520';
  ctx.fillRect(rx - 10, ry - 12, 26, 22);
  ctx.fillStyle = isDanger ? '#6b2737' : '#264653';
  ctx.fillRect(rx - 9, ry - 11, 24, 20);
  ctx.fillStyle = accent;
  ctx.fillRect(rx - 9, ry - 11, 24, 4);
  if (blink) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(rx + 1, ry - 17, 4, 4);
  }
  drawPixelTag(ctx, rx + 3, ry - 20, label, accent, '#ffffff');
}

export function drawMiniMapLandmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  miniMapId: string,
  tick: number,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const def = MINI_MAPS[miniMapId];
  const color = def?.badgeColor ?? '#4de6b8';
  const label = def?.mapLabel ?? 'MAP NHỎ';
  const pulse = Math.floor(tick / 10) % 2 === 0;

  // Distinct pixel dungeon / building gate silhouette
  ctx.fillStyle = '#0e1018';
  ctx.fillRect(rx - 18, ry - 24, 38, 34);
  ctx.fillStyle =
    def?.kind === 'horror'
      ? '#2d1c3b'
      : def?.kind === 'combat'
        ? '#3b181f'
        : def?.kind === 'puzzle'
          ? '#1a2d42'
          : '#233b36';
  ctx.fillRect(rx - 17, ry - 23, 36, 32);

  // Archway / Door
  ctx.fillStyle = '#090a0f';
  ctx.fillRect(rx - 6, ry - 8, 14, 17);
  ctx.fillStyle = color;
  ctx.fillRect(rx - 17, ry - 23, 36, 4);

  if (pulse) {
    ctx.fillStyle = color;
    ctx.fillRect(rx - 14, ry - 15, 4, 4);
    ctx.fillRect(rx + 12, ry - 15, 4, 4);
  }

  drawPixelTag(ctx, rx + 1, ry - 27, label, color, '#ffffff');
}

export function drawFuelWreck(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const pulse = Math.floor(tick / 14) % 2 === 0;

  // Abandoned rusted car on roadside shoulder with yellow fuel icon highlight
  ctx.fillStyle = pulse ? 'rgba(232, 197, 71, 0.22)' : 'rgba(232, 197, 71, 0.1)';
  ctx.fillRect(rx - 17, ry - 12, 34, 18);

  ctx.fillStyle = '#14141a';
  ctx.fillRect(rx - 15, ry - 8, 30, 12);
  ctx.fillStyle = '#5c4b42';
  ctx.fillRect(rx - 14, ry - 7, 28, 10);
  ctx.fillStyle = '#786257';
  ctx.fillRect(rx - 8, ry - 13, 14, 6);
  ctx.fillStyle = '#252833';
  ctx.fillRect(rx - 6, ry - 12, 10, 4);
  // Bright red/yellow fuel cap pixel
  ctx.fillStyle = '#e8c547';
  ctx.fillRect(rx - 12, ry - 5, 4, 4);
  ctx.fillStyle = '#111';
  ctx.fillRect(rx - 10, ry + 1, 5, 4);
  ctx.fillRect(rx + 5, ry + 1, 5, 4);

  drawPixelTag(ctx, rx, ry - 16, '⛽ HÚT XĂNG', '#e8c547', '#fff3b0');
}

export function drawPowerStation(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tick: number,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const pulse = Math.floor(tick / 10) % 2 === 0;

  ctx.fillStyle = pulse ? 'rgba(77, 230, 184, 0.25)' : 'rgba(77, 230, 184, 0.1)';
  ctx.fillRect(rx - 10, ry - 20, 22, 28);

  // Charging pillar
  ctx.fillStyle = '#0d141c';
  ctx.fillRect(rx - 7, ry - 18, 16, 24);
  ctx.fillStyle = '#1f4759';
  ctx.fillRect(rx - 6, ry - 17, 14, 22);
  ctx.fillStyle = '#4de6b8';
  ctx.fillRect(rx - 3, ry - 14, 8, 6);
  ctx.fillStyle = pulse ? '#fff59d' : '#7ef7d4';
  ctx.fillRect(rx - 1, ry - 6, 4, 8);

  drawPixelTag(ctx, rx + 1, ry - 21, '⚡ TRẠM SẠC', '#4de6b8', '#c8ffec');
}

export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: ObstacleType,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);

  if (type === 'pothole') {
    ctx.fillStyle = '#0c0d12';
    ctx.fillRect(rx - 12, ry - 3, 24, 9);
    ctx.fillStyle = '#252833';
    ctx.fillRect(rx - 9, ry - 1, 18, 5);
    drawPixelTag(ctx, rx, ry - 6, 'HỐ SỤT', '#f2c166', '#ffe5a3');
    return;
  }

  if (type === 'barricade') {
    ctx.fillStyle = '#14141a';
    ctx.fillRect(rx - 11, ry - 11, 22, 15);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(rx - 10, ry - 10, 20, 5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(rx - 8, ry - 10, 4, 5);
    ctx.fillRect(rx + 2, ry - 10, 4, 5);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(rx - 9, ry - 5, 3, 8);
    ctx.fillRect(rx + 6, ry - 5, 3, 8);
    drawPixelTag(ctx, rx, ry - 14, 'RÀO CHẮN', '#f59e0b', '#fef08a');
    return;
  }

  // Wrecked rusty car
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(rx - 15, ry + 3, 30, 4);
  ctx.fillStyle = '#14141a';
  ctx.fillRect(rx - 15, ry - 9, 30, 13);
  ctx.fillStyle = '#6e453b';
  ctx.fillRect(rx - 14, ry - 8, 28, 11);
  ctx.fillStyle = '#8a5a4e';
  ctx.fillRect(rx - 8, ry - 14, 15, 6);
  ctx.fillStyle = '#242936';
  ctx.fillRect(rx - 6, ry - 13, 11, 4);
  ctx.fillStyle = '#111';
  ctx.fillRect(rx - 10, ry + 1, 5, 4);
  ctx.fillRect(rx + 5, ry + 1, 5, 4);
  drawPixelTag(ctx, rx, ry - 17, 'XÁC XE', '#fb923c', '#fed7aa');
}

export function drawMonster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: MonsterType,
  hp: number,
  maxHp: number,
  tick: number,
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const bob = Math.floor(tick / 7) % 2;

  if (type === 'boss_war_tank') {
    // Huge Armored Raider War Tank Boss with rolling treads & twin cannon
    const tread = Math.floor(tick / 5) % 2;
    ctx.fillStyle = 'rgba(255, 159, 67, 0.24)';
    ctx.fillRect(rx - 24, ry - 22, 48, 30);
    ctx.fillStyle = '#0e1018';
    ctx.fillRect(rx - 21, ry - 15, 42, 22);
    ctx.fillStyle = '#5c4b3a';
    ctx.fillRect(rx - 20, ry - 14, 40, 14);
    // Turret & twin barrel pointing left toward player
    ctx.fillStyle = '#806950';
    ctx.fillRect(rx - 10, ry - 22, 22, 10);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(rx - 26, ry - 20, 17, 3);
    ctx.fillRect(rx - 24, ry - 16, 15, 2);
    // Rolling tank treads
    ctx.fillStyle = '#1f232e';
    ctx.fillRect(rx - 20, ry, 40, 7);
    ctx.fillStyle = '#9aa8bd';
    for (let tx = rx - 18 + tread * 2; tx < rx + 18; tx += 6) {
      ctx.fillRect(tx, ry + 2, 3, 3);
    }
    drawPixelTag(ctx, rx, ry - 26, '☠ BOSS XE TĂNG', '#ff9f43', '#ffe5a3');
    return;
  }

  if (type === 'boss_acid_spider') {
    // Giant 8-legged Acid Spider Boss with animated crawling legs
    const legShift = Math.floor(tick / 6) % 2;
    ctx.fillStyle = 'rgba(163, 255, 77, 0.22)';
    ctx.fillRect(rx - 24, ry - 24, 48, 32);
    // Animated spider legs
    ctx.fillStyle = '#253b22';
    for (let i = 0; i < 4; i++) {
      const lx = rx - 16 + i * 10;
      const lift = (i + legShift) % 2 === 0 ? 0 : -3;
      ctx.fillRect(lx, ry - 4 + lift, 3, 12);
    }
    // Glowing green abdomen + head
    ctx.fillStyle = '#0d140c';
    ctx.fillRect(rx - 15, ry - 21 + bob, 32, 19);
    ctx.fillStyle = '#4e9c2c';
    ctx.fillRect(rx - 4, ry - 20 + bob, 20, 16);
    ctx.fillStyle = '#a3ff4d';
    ctx.fillRect(rx, ry - 17 + bob, 12, 8);
    ctx.fillStyle = '#2e5924';
    ctx.fillRect(rx - 14, ry - 15 + bob, 12, 11);
    // Multiple glowing eyes
    ctx.fillStyle = '#ffeb3b';
    ctx.fillRect(rx - 13, ry - 12 + bob, 2, 2);
    ctx.fillRect(rx - 10, ry - 13 + bob, 2, 2);
    ctx.fillRect(rx - 7, ry - 12 + bob, 2, 2);
    drawPixelTag(ctx, rx, ry - 25, '☠ BOSS NHỆN AXIT', '#a3ff4d', '#e8ffcc');
    return;
  }

  if (type === 'boss_frost_titan') {
    // Towering Frost / Nuclear Titan Boss with icy halo
    ctx.fillStyle = 'rgba(112, 214, 255, 0.25)';
    ctx.fillRect(rx - 20, ry - 32, 40, 42);
    ctx.fillStyle = '#0c1824';
    ctx.fillRect(rx - 16, ry - 29 + bob, 32, 36);
    ctx.fillStyle = '#2c6e91';
    ctx.fillRect(rx - 15, ry - 27 + bob, 30, 31);
    ctx.fillStyle = '#70d6ff';
    ctx.fillRect(rx - 12, ry - 25 + bob, 24, 10);
    // Glowing chest core & eyes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rx - 8, ry - 21 + bob, 4, 3);
    ctx.fillRect(rx + 2, ry - 21 + bob, 4, 3);
    ctx.fillStyle = '#4de6b8';
    ctx.fillRect(rx - 4, ry - 12 + bob, 8, 8);
    // Ice crystal shoulder spikes
    ctx.fillStyle = '#d4f4ff';
    ctx.fillRect(rx - 18, ry - 24 + bob, 4, 8);
    ctx.fillRect(rx + 14, ry - 24 + bob, 4, 8);
    drawPixelTag(ctx, rx, ry - 33, '☠ BOSS TITAN BĂNG', '#70d6ff', '#ffffff');
    return;
  }

  if (type === 'boss_juggernaut') {
    // Huge 34x36 pixel Tollbooth Boss with crimson aura
    ctx.fillStyle = 'rgba(255, 50, 70, 0.25)';
    ctx.fillRect(rx - 20, ry - 30, 40, 40);
    ctx.fillStyle = '#12080c';
    ctx.fillRect(rx - 16, ry - 27 + bob, 32, 34);
    ctx.fillStyle = '#801e33';
    ctx.fillRect(rx - 15, ry - 25 + bob, 30, 30);
    ctx.fillStyle = '#b32d48';
    ctx.fillRect(rx - 13, ry - 23 + bob, 26, 11);
    // Glowing boss eyes & horns
    ctx.fillStyle = '#ffeb3b';
    ctx.fillRect(rx - 9, ry - 19 + bob, 4, 3);
    ctx.fillRect(rx - 2, ry - 19 + bob, 4, 3);
    ctx.fillStyle = '#eceff1';
    ctx.fillRect(rx - 18, ry - 18 + bob, 4, 7);
    ctx.fillRect(rx + 14, ry - 18 + bob, 4, 7);
    ctx.fillStyle = '#3d111b';
    ctx.fillRect(rx - 11, ry + 2, 7, 7);
    ctx.fillRect(rx + 4, ry + 2, 7, 7);
    drawPixelTag(ctx, rx, ry - 31, '☠ BOSS KHỔNG LỒ', '#ff4757', '#ffeb3b');
    return;
  }

  const palette: Record<'walker' | 'runner' | 'spitter' | 'raider', { skin: string; shirt: string; eye: string; tag: string }> = {
    walker: { skin: '#74c655', shirt: '#4a5168', eye: '#ff2e4c', tag: 'ZOMBIE' },
    runner: { skin: '#99e265', shirt: '#a83232', eye: '#ffe066', tag: 'QUÁI NHANH' },
    spitter: { skin: '#b5ff4d', shirt: '#2b6e35', eye: '#ffffff', tag: 'PHUN AXIT' },
    raider: { skin: '#e0a97d', shirt: '#2b2d38', eye: '#ff9f43', tag: 'KẺ CƯỚP' },
  };
  const c = palette[type];

  // Menacing red danger shadow under every monster
  ctx.fillStyle = 'rgba(255, 50, 70, 0.35)';
  ctx.fillRect(rx - 9, ry + 2, 18, 4);

  // Larger unmistakable pixel monster body (14x18) with red outline
  ctx.fillStyle = '#ff3b5c';
  ctx.fillRect(rx - 7, ry - 16 + bob, 14, 19);
  ctx.fillStyle = '#111218';
  ctx.fillRect(rx - 6, ry - 15 + bob, 12, 17);
  ctx.fillStyle = c.skin;
  ctx.fillRect(rx - 5, ry - 14 + bob, 10, 7);
  ctx.fillStyle = c.eye;
  ctx.fillRect(rx - 4, ry - 12 + bob, 3, 2);
  ctx.fillStyle = c.shirt;
  ctx.fillRect(rx - 5, ry - 7 + bob, 10, 7);
  ctx.fillStyle = '#20242e';
  ctx.fillRect(rx - 5, ry, 4, 4 - bob);
  ctx.fillRect(rx + 1, ry, 4, 3 + bob);

  // Always-visible red HP bar + Monster Tag above every monster
  const pct = Math.max(0, hp / Math.max(1, maxHp));
  ctx.fillStyle = '#000';
  ctx.fillRect(rx - 9, ry - 21, 18, 4);
  ctx.fillStyle = '#ff4757';
  ctx.fillRect(rx - 8, ry - 20, Math.round(16 * pct), 2);
  drawPixelTag(ctx, rx, ry - 23, c.tag, '#ff4757', '#ffb3ba');
}
