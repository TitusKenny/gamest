import { rollGearForChest } from '../data/equipment';
import { drawHeroFullBody } from '../render/heroSprites';
import { addItem } from './inventory';
import { defaultPositionForRole, getHeroEffectiveStats, grantSquadXp } from './squad';
import type { ChestTier, GameState, HeroPosition, SimEvent } from './types';

export interface BattleStageDef {
  id: string;
  name: string;
  difficulty: 1 | 2 | 3;
  enemyCount: number;
  enemyHp: number;
  enemyDamage: number;
  bossHp: number;
  crystalReward: number;
  xpReward: number;
  alloyReward: number;
  gearTier: ChestTier;
  bgTop: string;
  bgGround: string;
}

export const BATTLE_STAGES: BattleStageDef[] = [
  {
    id: 'stage_parking',
    name: 'Cấp 1: Bãi Xe Zombie Đổ Nát',
    difficulty: 1,
    enemyCount: 7,
    enemyHp: 55,
    enemyDamage: 10,
    bossHp: 170,
    crystalReward: 2,
    xpReward: 95,
    alloyReward: 3,
    gearTier: 'iron',
    bgTop: '#162033',
    bgGround: '#272d3d',
  },
  {
    id: 'stage_toll',
    name: 'Cấp 2: Trạm Thu Phí Bị Chiếm Đóng',
    difficulty: 2,
    enemyCount: 10,
    enemyHp: 95,
    enemyDamage: 16,
    bossHp: 310,
    crystalReward: 4,
    xpReward: 165,
    alloyReward: 6,
    gearTier: 'silver',
    bgTop: '#261728',
    bgGround: '#322633',
  },
  {
    id: 'stage_reactor',
    name: 'Cấp 3: Tổ Quái Lò Phản Ứng',
    difficulty: 3,
    enemyCount: 13,
    enemyHp: 145,
    enemyDamage: 24,
    bossHp: 520,
    crystalReward: 7,
    xpReward: 260,
    alloyReward: 10,
    gearTier: 'gold',
    bgTop: '#2b1215',
    bgGround: '#382225',
  },
];

interface ArenaHeroUnit {
  heroId: string;
  templateId: string;
  name: string;
  role: string;
  position: HeroPosition;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  fireRate: number;
  cooldownSec: number;
  skillCooldownSec: number;
  recoilTimer: number;
  weaponRarity?: 'common' | 'rare' | 'epic' | 'legendary';
}

interface ArenaEnemyUnit {
  id: number;
  name: string;
  isBoss: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  attackCooldownSec: number;
  hitFlash: number;
  color: string;
}

interface ArenaProjectile {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  damage: number;
  color: string;
  targetEnemyId: number;
  ttl: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  ttl: number;
}

export interface BattleArenaState {
  stage: BattleStageDef;
  running: boolean;
  finished: boolean;
  victory: boolean;
  timeSec: number;
  spawnedCount: number;
  killedCount: number;
  totalEnemies: number;
  nextSpawnSec: number;
  nextId: number;
  heroes: ArenaHeroUnit[];
  enemies: ArenaEnemyUnit[];
  projectiles: ArenaProjectile[];
  floaters: FloatingText[];
  rewardSummary: string[];
}

export function createBattleArena(state: GameState, stageId: string): BattleArenaState {
  const stage = BATTLE_STAGES.find((s) => s.id === stageId) ?? BATTLE_STAGES[0];
  const alive = state.squad.members.filter((m) => m.hp > 0);

  const byPos: Record<HeroPosition, typeof alive> = {
    support: [],
    backline: [],
    frontline: [],
  };
  for (const m of alive) {
    const pos = m.position ?? defaultPositionForRole(m.role);
    byPos[pos].push(m);
  }

  const posX: Record<HeroPosition, number> = {
    support: 46,
    backline: 104,
    frontline: 162,
  };

  const heroes: ArenaHeroUnit[] = [];
  for (const pos of ['support', 'backline', 'frontline'] as const) {
    const list = byPos[pos];
    list.forEach((m, idx) => {
      const eff = getHeroEffectiveStats(m);
      const spacing = Math.min(36, 110 / Math.max(1, list.length));
      const startY = 98 - ((list.length - 1) * spacing) / 2;
      heroes.push({
        heroId: m.id,
        templateId: m.templateId,
        name: m.name.split(' ')[0],
        role: m.role,
        position: pos,
        x: posX[pos],
        y: Math.round(startY + idx * spacing),
        hp: Math.min(eff.maxHp, m.hp),
        maxHp: eff.maxHp,
        attack: eff.attack,
        defense: eff.defense,
        fireRate: 1 + eff.fireRateBonus,
        cooldownSec: 0.25 + idx * 0.12,
        skillCooldownSec: Math.min(10, m.skillCooldownSec),
        recoilTimer: 0,
      });
    });
  }

  return {
    stage,
    running: true,
    finished: false,
    victory: false,
    timeSec: 0,
    spawnedCount: 0,
    killedCount: 0,
    totalEnemies: stage.enemyCount + 1, // regular enemies + 1 stage boss
    nextSpawnSec: 0.3,
    nextId: 1,
    heroes,
    enemies: [],
    projectiles: [],
    floaters: [],
    rewardSummary: [],
  };
}

export function triggerArenaHeroSkill(arena: BattleArenaState, heroId: string): boolean {
  if (!arena.running || arena.finished) return false;
  const h = arena.heroes.find((u) => u.heroId === heroId && u.hp > 0);
  if (!h || h.skillCooldownSec > 0) return false;

  h.skillCooldownSec = 10;
  h.recoilTimer = 0.28;

  if (h.role === 'medic_chef' || h.role === 'mechanic') {
    for (const ally of arena.heroes) {
      if (ally.hp > 0) {
        const heal = Math.round(ally.maxHp * 0.28);
        ally.hp = Math.min(ally.maxHp, ally.hp + heal);
        arena.floaters.push({ x: ally.x, y: ally.y - 18, text: `+${heal} HP`, color: '#7ae59b', ttl: 1.0 });
      }
    }
  } else if (h.role === 'scientist') {
    for (const ally of arena.heroes) {
      if (ally.hp > 0) {
        ally.hp = Math.min(ally.maxHp, ally.hp + 20);
      }
    }
    for (const e of arena.enemies) {
      if (e.hp > 0) {
        const dmg = Math.round(h.attack * 2.2);
        e.hp -= dmg;
        e.hitFlash = 0.2;
        arena.floaters.push({ x: e.x, y: e.y - 18, text: `-${dmg}⚡`, color: '#4de6b8', ttl: 0.9 });
      }
    }
  } else {
    // Marksman / Vanguard / Scout AoE burst
    const dmg = Math.round(h.attack * 2.5);
    for (const e of arena.enemies) {
      if (e.hp > 0) {
        e.hp -= dmg;
        e.hitFlash = 0.2;
        arena.floaters.push({ x: e.x, y: e.y - 18, text: `-${dmg}💥`, color: '#ffd166', ttl: 0.9 });
      }
    }
  }
  return true;
}

export function stepBattleArena(
  arena: BattleArenaState,
  state: GameState,
  dtSec: number,
  events: SimEvent[],
): void {
  if (!arena.running || arena.finished) return;
  const dt = Math.min(0.08, Math.max(0, dtSec));
  arena.timeSec += dt;

  // 1. Spawn incoming zombies + final stage boss
  arena.nextSpawnSec -= dt;
  if (arena.nextSpawnSec <= 0 && arena.spawnedCount < arena.totalEnemies) {
    const isBoss = arena.spawnedCount === arena.totalEnemies - 1;
    const scale = 1 + (state.clock.day - 1) * 0.14;
    const laneY = 58 + ((arena.spawnedCount * 37) % 88);
    arena.enemies.push({
      id: arena.nextId++,
      name: isBoss ? 'BOSS BÃI CHIẾN' : arena.spawnedCount % 3 === 0 ? 'Zombie Tốc Độ' : 'Zombie Xa Lộ',
      isBoss,
      x: 446,
      y: isBoss ? 98 : laneY,
      hp: Math.round((isBoss ? arena.stage.bossHp : arena.stage.enemyHp) * scale),
      maxHp: Math.round((isBoss ? arena.stage.bossHp : arena.stage.enemyHp) * scale),
      damage: Math.round((isBoss ? arena.stage.enemyDamage * 1.7 : arena.stage.enemyDamage) * scale),
      speed: isBoss ? 22 : arena.spawnedCount % 3 === 0 ? 44 : 30,
      attackCooldownSec: 0.5,
      hitFlash: 0,
      color: isBoss ? '#ff4757' : arena.spawnedCount % 3 === 0 ? '#a3ff4d' : '#6ea86e',
    });
    arena.spawnedCount += 1;
    arena.nextSpawnSec = isBoss ? 99 : Math.max(0.75, 1.45 - arena.stage.difficulty * 0.15);
  }

  // 2. Heroes auto-attack & support passive heal
  const aliveEnemies = arena.enemies.filter((e) => e.hp > 0);
  for (const h of arena.heroes) {
    if (h.hp <= 0) continue;
    if (h.recoilTimer > 0) h.recoilTimer = Math.max(0, h.recoilTimer - dt);
    if (h.skillCooldownSec > 0) h.skillCooldownSec = Math.max(0, h.skillCooldownSec - dt);

    // Support position slowly regenerates wounded allies
    if (h.position === 'support' && Math.floor((arena.timeSec - dt) * 0.5) !== Math.floor(arena.timeSec * 0.5)) {
      const wounded = arena.heroes.filter((a) => a.hp > 0 && a.hp < a.maxHp).sort((a, b) => a.hp - b.hp)[0];
      if (wounded) {
        const heal = 8;
        wounded.hp = Math.min(wounded.maxHp, wounded.hp + heal);
        arena.floaters.push({ x: wounded.x, y: wounded.y - 16, text: `+${heal}`, color: '#7ae59b', ttl: 0.8 });
      }
    }

    h.cooldownSec -= dt * h.fireRate;
    if (h.cooldownSec <= 0 && aliveEnemies.length > 0) {
      const target = [...aliveEnemies].sort((a, b) => a.x - b.x)[0];
      h.cooldownSec = h.position === 'backline' ? 0.62 : 0.82;
      h.recoilTimer = 0.14;
      const dx = target.x - h.x;
      const dy = target.y - h.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const speed = 290;
      arena.projectiles.push({
        x: h.x + 12,
        y: h.y - 4,
        tx: target.x,
        ty: target.y,
        vx: (dx / dist) * speed,
        vy: (dy / dist) * speed,
        damage: h.attack,
        color: h.position === 'backline' ? '#7ae59b' : h.position === 'support' ? '#4de6b8' : '#ffd166',
        targetEnemyId: target.id,
        ttl: 1.6,
      });
    }
  }

  // 3. Advance projectiles
  const nextProj: ArenaProjectile[] = [];
  for (const p of arena.projectiles) {
    p.ttl -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.ttl <= 0) continue;
    const hitEnemy = arena.enemies.find((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < (e.isBoss ? 18 : 13));
    if (hitEnemy) {
      hitEnemy.hp -= p.damage;
      hitEnemy.hitFlash = 0.14;
      arena.floaters.push({ x: hitEnemy.x, y: hitEnemy.y - 14, text: `-${p.damage}`, color: '#ffe5a3', ttl: 0.65 });
      continue;
    }
    nextProj.push(p);
  }
  arena.projectiles = nextProj;

  // 4. Advance enemies & melee attacks (prioritize Frontline -> Backline -> Support!)
  const aliveHeroes = arena.heroes.filter((h) => h.hp > 0);
  const pickTargetHero = (): ArenaHeroUnit | null => {
    const front = aliveHeroes.filter((h) => h.position === 'frontline');
    if (front.length > 0) return front[0];
    const back = aliveHeroes.filter((h) => h.position === 'backline');
    if (back.length > 0) return back[0];
    return aliveHeroes[0] ?? null;
  };

  for (const e of arena.enemies) {
    if (e.hp <= 0) continue;
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    const target = pickTargetHero();
    if (!target) break;

    const dx = target.x + 18 - e.x;
    const dy = target.y - e.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 16) {
      e.x += (dx / dist) * e.speed * dt;
      e.y += (dy / dist) * e.speed * dt;
    } else {
      e.attackCooldownSec -= dt;
      if (e.attackCooldownSec <= 0) {
        e.attackCooldownSec = 1.05;
        const dmg = Math.max(3, Math.round(e.damage - target.defense * 0.45));
        target.hp = Math.max(0, target.hp - dmg);
        arena.floaters.push({ x: target.x, y: target.y - 16, text: `-${dmg}`, color: '#ff6b6b', ttl: 0.75 });
      }
    }
  }

  // Count kills & remove dead enemies
  const beforeLen = arena.enemies.length;
  arena.enemies = arena.enemies.filter((e) => e.hp > 0);
  const justKilled = beforeLen - arena.enemies.length;
  if (justKilled > 0) {
    arena.killedCount += justKilled;
    state.stats.monstersKilled += justKilled;
  }

  // Update floating text
  arena.floaters = arena.floaters
    .map((f) => ({ ...f, y: f.y - 18 * dt, ttl: f.ttl - dt }))
    .filter((f) => f.ttl > 0);

  // Sync hero HP back to squad
  for (const h of arena.heroes) {
    const m = state.squad.members.find((s) => s.id === h.heroId);
    if (m) m.hp = Math.max(1, Math.round(h.hp)); // Keep at 1 HP on retreat/defeat so battle map doesn't insta-wipe save unless desired
  }

  // 5. Check Victory / Defeat
  if (arena.killedCount >= arena.totalEnemies && arena.enemies.length === 0) {
    arena.finished = true;
    arena.victory = true;
    arena.running = false;

    addItem(state, 'energy_crystal', arena.stage.crystalReward);
    addItem(state, 'alloy_plate', arena.stage.alloyReward);
    addItem(state, 'scrap_metal', arena.stage.alloyReward * 2);
    arena.rewardSummary.push(
      `+${arena.stage.crystalReward}x 💎 Tinh Thể Năng Lượng`,
      `+${arena.stage.alloyReward}x Tấm Hợp Kim`,
      `+${arena.stage.alloyReward * 2}x Sắt Phế Liệu`,
      `+${arena.stage.xpReward} XP`,
    );
    const [nextRng, gearDef] = rollGearForChest(state.rngState, arena.stage.gearTier);
    state.rngState = nextRng;
    if (gearDef) {
      state.gearBag.push({ uid: `gear_${state.nextEntityId++}`, defId: gearDef.id });
      arena.rewardSummary.push(`⚔ ${gearDef.name}`);
    }
    grantSquadXp(state, arena.stage.xpReward, events);
    events.push({ type: 'chest_opened', tier: arena.stage.gearTier, items: [{ itemId: 'energy_crystal', quantity: arena.stage.crystalReward }] });
  } else if (arena.heroes.every((h) => h.hp <= 0)) {
    arena.finished = true;
    arena.victory = false;
    arena.running = false;
  }
}

export function renderBattleArena(ctx: CanvasRenderingContext2D, arena: BattleArenaState): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.imageSmoothingEnabled = false;

  // Sky & battlefield ground
  ctx.fillStyle = arena.stage.bgTop;
  ctx.fillRect(0, 0, w, 46);
  ctx.fillStyle = arena.stage.bgGround;
  ctx.fillRect(0, 46, w, h - 46);

  // Formation zone guides (Hỗ Trợ | Hậu Tuyến | Tiền Tuyến)
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.setLineDash([4, 4]);
  for (const x of [76, 134, 192]) {
    ctx.beginPath();
    ctx.moveTo(x, 46);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.font = 'bold 9px monospace';
  ctx.fillStyle = 'rgba(122,229,155,0.65)';
  ctx.fillText('HỖ TRỢ', 26, 58);
  ctx.fillStyle = 'rgba(77,230,184,0.65)';
  ctx.fillText('HẬU TUYẾN', 82, 58);
  ctx.fillStyle = 'rgba(255,209,102,0.7)';
  ctx.fillText('TIỀN TUYẾN', 138, 58);

  // Draw heroes with full-body animated 16-bit pixel sprite, stance, and firing recoil
  const animTick = Math.floor(arena.timeSec * 36);
  for (const u of arena.heroes) {
    if (u.hp <= 0) continue;
    const isFiring = u.recoilTimer > 0;
    const rx = u.x - (isFiring ? 2 : 0);
    drawHeroFullBody(ctx, Math.round(rx - 14), Math.round(u.y - 26), u.templateId, animTick, isFiring, u.weaponRarity);

    // Hero HP bar
    const hpPct = Math.max(0, u.hp / Math.max(1, u.maxHp));
    ctx.fillStyle = '#111';
    ctx.fillRect(Math.round(u.x - 12), Math.round(u.y - 31), 24, 4);
    ctx.fillStyle = hpPct > 0.4 ? '#5cd67d' : '#ff4757';
    ctx.fillRect(Math.round(u.x - 12), Math.round(u.y - 31), Math.round(24 * hpPct), 4);
  }

  // Draw enemies
  for (const e of arena.enemies) {
    const size = e.isBoss ? 24 : 14;
    const walkBob = Math.sin(arena.timeSec * 9 + e.id) * 1.5;
    const ex = Math.round(e.x - size / 2);
    const ey = Math.round(e.y - size + walkBob);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(ex + 2, Math.round(e.y - 2), size - 4, 4);

    // Pixel zombie/boss body
    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
    ctx.fillRect(ex, ey, size, size);
    ctx.fillStyle = '#1a1a24';
    ctx.fillRect(ex + 2, ey + 4, 3, 3);
    ctx.fillStyle = '#ff3b5c';
    ctx.fillRect(ex + 2, ey + 5, 2, 2);

    // Enemy HP bar
    const hpPct = Math.max(0, e.hp / Math.max(1, e.maxHp));
    const bw = e.isBoss ? 34 : 18;
    ctx.fillStyle = '#111';
    ctx.fillRect(Math.round(e.x - bw / 2), ey - 6, bw, 4);
    ctx.fillStyle = e.isBoss ? '#ffae2b' : '#ff4757';
    ctx.fillRect(Math.round(e.x - bw / 2), ey - 6, Math.round(bw * hpPct), 4);
  }

  // Draw projectiles
  for (const p of arena.projectiles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x - 3), Math.round(p.y - 1), 7, 3);
  }

  // Draw floating damage/heal numbers
  ctx.font = 'bold 10px monospace';
  for (const f of arena.floaters) {
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, Math.round(f.x - 8), Math.round(f.y));
  }

  // Top progress banner inside canvas
  ctx.fillStyle = 'rgba(10,12,18,0.75)';
  ctx.fillRect(0, 0, w, 18);
  ctx.fillStyle = '#ffe5a3';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(`⚔ ${arena.stage.name}`, 8, 12);
  ctx.fillStyle = '#7ae59b';
  ctx.fillText(`Đã hạ: ${arena.killedCount}/${arena.totalEnemies}`, w - 108, 12);
}
