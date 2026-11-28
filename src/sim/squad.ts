import { EQUIP_SLOTS, GEAR_DEFS } from '../data/equipment';
import { HERO_TEMPLATES, RECRUITABLE_HERO_IDS } from '../data/heroes';
import { hasItems, removeItems } from './inventory';
import { nextRandom } from './prng';
import type {
  EquipSlot,
  GameState,
  HeroEffectiveStats,
  HeroEquipment,
  HeroMember,
  HeroPosition,
  HeroRole,
  SimEvent,
  SquadState,
} from './types';
import { getEffectiveVehicleStats } from './vehicleStats';

export const HERO_POSITION_LABELS: Record<HeroPosition, string> = {
  frontline: '🛡 Tiền Tuyến',
  backline: '🎯 Hậu Tuyến',
  support: '🔧 Hỗ Trợ',
};

export function defaultPositionForRole(role: HeroRole): HeroPosition {
  if (role === 'vanguard') return 'frontline';
  if (role === 'marksman' || role === 'scout') return 'backline';
  return 'support';
}

export function createEmptyEquipment(): HeroEquipment {
  return { weapon: null, subWeapon: null, armor: null, pants: null, boots: null };
}

export function createHeroMember(templateId: string, instanceId: string, isLeader = false): HeroMember {
  const tpl = HERO_TEMPLATES[templateId] ?? HERO_TEMPLATES.leader_minh;
  return {
    id: instanceId,
    templateId: tpl.id,
    name: tpl.name,
    role: tpl.role,
    isLeader,
    level: 1,
    xp: 0,
    hp: tpl.baseMaxHp,
    maxHp: tpl.baseMaxHp,
    attack: tpl.baseAttack,
    fireCooldownSec: 0,
    skillCooldownSec: 0,
    position: defaultPositionForRole(tpl.role),
    crystalPower: 0,
    equipment: createEmptyEquipment(),
  };
}

export function getHeroEffectiveStats(hero: HeroMember): HeroEffectiveStats {
  let maxHp = hero.maxHp;
  let attack = hero.attack;
  let defense = 0;
  let fireRateBonus = 0;

  if (hero.equipment) {
    for (const slot of EQUIP_SLOTS) {
      const gear = hero.equipment[slot];
      if (!gear) continue;
      const def = GEAR_DEFS[gear.defId];
      if (!def) continue;
      if (def.bonuses.maxHp) maxHp += def.bonuses.maxHp;
      if (def.bonuses.attack) attack += def.bonuses.attack;
      if (def.bonuses.defense) defense += def.bonuses.defense;
      if (def.bonuses.fireRateBonus) fireRateBonus += def.bonuses.fireRateBonus;
    }
  }

  // Formation position bonuses
  const pos = hero.position ?? defaultPositionForRole(hero.role);
  if (pos === 'frontline') {
    maxHp = Math.round(maxHp * 1.15);
    defense += 5;
  } else if (pos === 'backline') {
    attack = Math.round(attack * 1.2);
    fireRateBonus += 0.1;
  } else if (pos === 'support') {
    maxHp = Math.round(maxHp * 1.08);
    defense += 3;
  }

  return { maxHp, attack, defense, fireRateBonus };
}

export function absorbEnergyCrystal(
  state: GameState,
  heroId: string,
): { ok: boolean; message: string } {
  const hero = state.squad.members.find((m) => m.id === heroId && m.hp > 0);
  if (!hero) return { ok: false, message: 'Không tìm thấy nhân vật đang sống.' };
  if (!hasItems(state, [{ itemId: 'energy_crystal', quantity: 1 }])) {
    return { ok: false, message: 'Cần ít nhất 1 Tinh Thể Năng Lượng (rơi từ Zombie/Quái vật).' };
  }
  removeItems(state, [{ itemId: 'energy_crystal', quantity: 1 }]);
  hero.crystalPower = (hero.crystalPower ?? 0) + 1;
  hero.attack += 4;
  hero.maxHp += 16;
  const eff = getHeroEffectiveStats(hero);
  hero.hp = Math.min(eff.maxHp, hero.hp + 18);
  return {
    ok: true,
    message: `💎 ${hero.name} hấp thụ Tinh Thể Năng Lượng (Cấp Tinh Thể #${hero.crystalPower}): +4 Công, +16 HP tối đa!`,
  };
}

export function setHeroPosition(
  state: GameState,
  heroId: string,
  position: HeroPosition,
): { ok: boolean; message: string } {
  const hero = state.squad.members.find((m) => m.id === heroId);
  if (!hero) return { ok: false, message: 'Không tìm thấy nhân vật.' };
  hero.position = position;
  const eff = getHeroEffectiveStats(hero);
  hero.hp = Math.min(eff.maxHp, hero.hp);
  return { ok: true, message: `${hero.name} đã chuyển sang vị trí ${HERO_POSITION_LABELS[position]}!` };
}

export function equipGear(
  state: GameState,
  heroId: string,
  gearUid: string,
): { ok: boolean; message: string } {
  const hero = state.squad.members.find((m) => m.id === heroId);
  if (!hero) return { ok: false, message: 'Không tìm thấy nhân vật.' };
  const bagIdx = state.gearBag.findIndex((g) => g.uid === gearUid);
  if (bagIdx === -1) return { ok: false, message: 'Không tìm thấy trang bị trong kho.' };

  const gear = state.gearBag[bagIdx];
  const def = GEAR_DEFS[gear.defId];
  if (!def) return { ok: false, message: 'Trang bị không hợp lệ.' };

  const prevStats = getHeroEffectiveStats(hero);
  const existing = hero.equipment[def.slot];
  state.gearBag.splice(bagIdx, 1);
  if (existing) {
    state.gearBag.push(existing);
  }
  hero.equipment[def.slot] = gear;
  const nextStats = getHeroEffectiveStats(hero);
  if (nextStats.maxHp > prevStats.maxHp) {
    hero.hp = Math.min(nextStats.maxHp, hero.hp + (nextStats.maxHp - prevStats.maxHp));
  } else {
    hero.hp = Math.min(nextStats.maxHp, hero.hp);
  }

  return { ok: true, message: `${hero.name} đã trang bị ${def.name}!` };
}

export function unequipGear(
  state: GameState,
  heroId: string,
  slot: EquipSlot,
): { ok: boolean; message: string } {
  const hero = state.squad.members.find((m) => m.id === heroId);
  if (!hero) return { ok: false, message: 'Không tìm thấy nhân vật.' };
  const current = hero.equipment[slot];
  if (!current) return { ok: false, message: 'Ô trang bị đang trống.' };

  hero.equipment[slot] = null;
  state.gearBag.push(current);
  const nextStats = getHeroEffectiveStats(hero);
  hero.hp = Math.min(nextStats.maxHp, hero.hp);

  const def = GEAR_DEFS[current.defId];
  return { ok: true, message: `Đã tháo ${def?.name ?? 'trang bị'} về Kho Trang Bị.` };
}

export function useHeroActiveSkill(
  state: GameState,
  heroId: string,
): { ok: boolean; message: string } {
  const hero = state.squad.members.find((m) => m.id === heroId && m.hp > 0);
  if (!hero) return { ok: false, message: 'Nhân vật không khả dụng.' };
  if (hero.skillCooldownSec > 0) {
    return { ok: false, message: `Kỹ năng đang hồi (${Math.ceil(hero.skillCooldownSec)}s).` };
  }

  const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
  hero.skillCooldownSec = 25;

  if (hero.role === 'mechanic') {
    state.vehicle.durability = Math.min(stats.maxDurability, state.vehicle.durability + 30);
    return { ok: true, message: `${hero.name} kích hoạt Sửa Chữa Khẩn: +30 Độ bền xe!` };
  }
  if (hero.role === 'medic_chef') {
    for (const m of state.squad.members) {
      if (m.hp > 0) {
        const ms = getHeroEffectiveStats(m);
        m.hp = Math.min(ms.maxHp, m.hp + 30);
      }
    }
    return { ok: true, message: `${hero.name} kích hoạt Cấp Cứu Toàn Đội: +30 HP cho cả đội!` };
  }
  if (hero.role === 'marksman') {
    const hs = getHeroEffectiveStats(hero);
    let hitCount = 0;
    for (const mon of state.monsters) {
      if (mon.hp > 0) {
        mon.hp = Math.max(0, mon.hp - hs.attack * 2);
        hitCount++;
      }
    }
    return {
      ok: true,
      message: `${hero.name} kích hoạt Mưa Đạn! Gây ${hs.attack * 2} sát thương lên ${hitCount} quái vật.`,
    };
  }
  if (hero.role === 'scout') {
    state.vehicle.energy = Math.min(stats.maxEnergy, state.vehicle.energy + 25);
    return { ok: true, message: `${hero.name} kích hoạt Sạc Khẩn Cấp: +25 Năng lượng!` };
  }
  if (hero.role === 'scientist') {
    const hs = getHeroEffectiveStats(hero);
    state.vehicle.energy = Math.min(stats.maxEnergy, state.vehicle.energy + 18);
    let hitCount = 0;
    for (const mon of state.monsters) {
      if (mon.hp > 0) {
        mon.hp = Math.max(0, mon.hp - Math.round(hs.attack * 1.8));
        hitCount++;
      }
    }
    for (const m of state.squad.members) {
      if (m.hp > 0) {
        const ms = getHeroEffectiveStats(m);
        m.hp = Math.min(ms.maxHp, m.hp + 15);
      }
    }
    return {
      ok: true,
      message: `${hero.name} kích hoạt Xung Tinh Thể! +18⚡, hồi +15 HP toàn đội & gây sát thương lên ${hitCount} quái.`,
    };
  }
  // Vanguard
  state.vehicle.durability = Math.min(stats.maxDurability, state.vehicle.durability + 18);
  const hs = getHeroEffectiveStats(hero);
  hero.hp = Math.min(hs.maxHp, hero.hp + 25);
  return { ok: true, message: `${hero.name} kích hoạt Hộ Giáp Chiến Binh: +25 HP & +18 Độ bền xe!` };
}

export function getSquadAutoRepairPerSec(squad: SquadState): number {
  let total = 0;
  for (const m of squad.members) {
    if (m.hp <= 0) continue;
    const tpl = HERO_TEMPLATES[m.templateId];
    if (tpl?.passiveBonus.autoRepairPerSec) {
      total += tpl.passiveBonus.autoRepairPerSec * (1 + (m.level - 1) * 0.15);
    }
  }
  return total;
}

export function getSquadCraftDiscount(squad: SquadState): number {
  let discount = 0;
  for (const m of squad.members) {
    if (m.hp <= 0) continue;
    const tpl = HERO_TEMPLATES[m.templateId];
    if (tpl?.passiveBonus.craftDiscount) {
      discount += tpl.passiveBonus.craftDiscount;
    }
  }
  return Math.min(0.4, discount);
}

export function getSquadConsumableMultiplier(squad: SquadState): number {
  let bonus = 0;
  for (const m of squad.members) {
    if (m.hp <= 0) continue;
    const tpl = HERO_TEMPLATES[m.templateId];
    if (tpl?.passiveBonus.consumableBoost) {
      bonus += tpl.passiveBonus.consumableBoost;
    }
  }
  return 1 + Math.min(0.75, bonus);
}

export function getSquadHungerDecayFactor(squad: SquadState): number {
  const aliveCount = squad.members.filter((m) => m.hp > 0).length;
  let reduction = 0;
  for (const m of squad.members) {
    if (m.hp <= 0) continue;
    const tpl = HERO_TEMPLATES[m.templateId];
    if (tpl?.passiveBonus.hungerDecayReduction) {
      reduction += tpl.passiveBonus.hungerDecayReduction;
    }
  }
  const baseScale = 1 + Math.max(0, aliveCount - 1) * 0.22;
  return baseScale * Math.max(0.55, 1 - reduction);
}

export function getSquadFireRateMultiplier(squad: SquadState): number {
  let bonus = 0;
  for (const m of squad.members) {
    if (m.hp <= 0) continue;
    const tpl = HERO_TEMPLATES[m.templateId];
    if (tpl?.passiveBonus.fireRateBonus) {
      bonus += tpl.passiveBonus.fireRateBonus;
    }
  }
  return 1 + Math.min(0.8, bonus);
}

export function pickRecruitableHeroId(state: GameState): string {
  const owned = new Set(state.squad.members.map((m) => m.templateId));
  const candidates = RECRUITABLE_HERO_IDS.filter((id) => !owned.has(id));
  const pool = candidates.length > 0 ? candidates : RECRUITABLE_HERO_IDS;
  const [nextRng, r] = nextRandom(state.rngState);
  state.rngState = nextRng;
  return pool[Math.floor(r * pool.length)];
}

export function recruitHero(
  state: GameState,
  heroTemplateId: string,
  events: SimEvent[],
  replaceMemberId?: string,
): { ok: boolean; message: string } {
  const tpl = HERO_TEMPLATES[heroTemplateId];
  if (!tpl) return { ok: false, message: 'Không tìm thấy anh hùng.' };

  const stats = getEffectiveVehicleStats(state.vehicle, state.squad);
  if (state.squad.members.length >= stats.seatCapacity) {
    if (!replaceMemberId) {
      return {
        ok: false,
        message: `Xe đã đầy ${stats.seatCapacity} ghế! Hãy nâng cấp khung gầm xe to hơn hoặc chọn thay thế thành viên.`,
      };
    }
    const idx = state.squad.members.findIndex((m) => m.id === replaceMemberId && !m.isLeader);
    if (idx === -1) {
      return { ok: false, message: 'Không thể thay thế Đội trưởng.' };
    }
    state.squad.members.splice(idx, 1);
  }

  const newMember = createHeroMember(tpl.id, `hero_${state.nextEntityId++}`, false);
  state.squad.members.push(newMember);
  events.push({ type: 'hero_recruited', heroName: newMember.name, role: newMember.role });
  return { ok: true, message: `${newMember.name} (${tpl.roleLabel}) đã gia nhập tổ đội!` };
}

export function dismissHero(state: GameState, memberId: string): { ok: boolean; message: string } {
  const idx = state.squad.members.findIndex((m) => m.id === memberId);
  if (idx === -1) return { ok: false, message: 'Không tìm thấy thành viên.' };
  if (state.squad.members[idx].isLeader) {
    return { ok: false, message: 'Không thể rời bỏ Đội trưởng.' };
  }
  const [removed] = state.squad.members.splice(idx, 1);
  return { ok: true, message: `${removed.name} đã rời khỏi tổ đội.` };
}

export function grantSquadXp(state: GameState, xpAmount: number, events: SimEvent[]): void {
  for (const m of state.squad.members) {
    if (m.hp <= 0 || m.level >= 10) continue;
    m.xp += xpAmount;
    let needed = m.level * 120 + (m.level - 1) * 40;
    while (m.xp >= needed && m.level < 10) {
      m.xp -= needed;
      m.level += 1;
      m.maxHp += 12;
      m.hp = Math.min(m.maxHp, m.hp + 15);
      m.attack += 3;
      events.push({ type: 'hero_leveled_up', heroName: m.name, newLevel: m.level });
      needed = m.level * 120 + (m.level - 1) * 40;
    }
  }
}
