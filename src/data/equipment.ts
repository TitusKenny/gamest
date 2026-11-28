import { nextRandom } from '../sim/prng';
import type { ChestTier, EquipSlot, GearRarity } from '../sim/types';

export interface GearDef {
  id: string;
  name: string;
  slot: EquipSlot;
  rarity: GearRarity;
  bonuses: {
    attack?: number;
    maxHp?: number;
    defense?: number;
    fireRateBonus?: number;
  };
}

export const EQUIP_SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Vũ Khí',
  subWeapon: 'Vũ Khí Phụ',
  armor: 'Áo Giáp',
  pants: 'Quần',
  boots: 'Giày',
};

export const EQUIP_SLOTS: EquipSlot[] = ['weapon', 'subWeapon', 'armor', 'pants', 'boots'];

export const GEAR_RARITY_COLORS: Record<GearRarity, string> = {
  common: '#9aa8bd',
  rare: '#3da8e8',
  epic: '#b565f2',
  legendary: '#ffae2b',
};

export const GEAR_DEFS: Record<string, GearDef> = {
  // Vũ khí chính
  wpn_rusty_pistol: { id: 'wpn_rusty_pistol', name: 'Súng Lục Rỉ Sét', slot: 'weapon', rarity: 'common', bonuses: { attack: 5 } },
  wpn_ak_wasteland: { id: 'wpn_ak_wasteland', name: 'Súng Trường AK', slot: 'weapon', rarity: 'rare', bonuses: { attack: 12, fireRateBonus: 0.08 } },
  wpn_rail_sniper: { id: 'wpn_rail_sniper', name: 'Súng Tỉa Điện Từ', slot: 'weapon', rarity: 'epic', bonuses: { attack: 22, fireRateBonus: 0.14 } },
  wpn_plasma_cannon: { id: 'wpn_plasma_cannon', name: 'Pháo Plasma Cầm Tay', slot: 'weapon', rarity: 'legendary', bonuses: { attack: 36, fireRateBonus: 0.2 } },

  // Vũ khí phụ
  sub_combat_knife: { id: 'sub_combat_knife', name: 'Dao Găm Sinh Tồn', slot: 'subWeapon', rarity: 'common', bonuses: { attack: 3, defense: 2 } },
  sub_revolver: { id: 'sub_revolver', name: 'Súng Ngắn Ổ Quay', slot: 'subWeapon', rarity: 'rare', bonuses: { attack: 7, fireRateBonus: 0.06 } },
  sub_taser: { id: 'sub_taser', name: 'Súng Điện Taser', slot: 'subWeapon', rarity: 'epic', bonuses: { attack: 13, fireRateBonus: 0.12 } },
  sub_energy_grenade: { id: 'sub_energy_grenade', name: 'Lựu Đạn Năng Lượng', slot: 'subWeapon', rarity: 'legendary', bonuses: { attack: 22, fireRateBonus: 0.15 } },

  // Áo giáp
  arm_leather: { id: 'arm_leather', name: 'Áo Khoác Da', slot: 'armor', rarity: 'common', bonuses: { maxHp: 18, defense: 3 } },
  arm_kevlar: { id: 'arm_kevlar', name: 'Giáp Chống Đạn', slot: 'armor', rarity: 'rare', bonuses: { maxHp: 38, defense: 7 } },
  arm_tactical: { id: 'arm_tactical', name: 'Giáp Đặc Nhiệm', slot: 'armor', rarity: 'epic', bonuses: { maxHp: 65, defense: 13 } },
  arm_nano: { id: 'arm_nano', name: 'Giáp Nano Tận Thế', slot: 'armor', rarity: 'legendary', bonuses: { maxHp: 110, defense: 22 } },

  // Quần
  pnt_cargo: { id: 'pnt_cargo', name: 'Quần Kaki Túi Hộp', slot: 'pants', rarity: 'common', bonuses: { maxHp: 12, defense: 2 } },
  pnt_steel_knee: { id: 'pnt_steel_knee', name: 'Quần Bọc Gối Thép', slot: 'pants', rarity: 'rare', bonuses: { maxHp: 26, defense: 5 } },
  pnt_alloy: { id: 'pnt_alloy', name: 'Quần Hợp Kim', slot: 'pants', rarity: 'epic', bonuses: { maxHp: 46, defense: 9 } },
  pnt_exo: { id: 'pnt_exo', name: 'Quần Khung Trợ Lực', slot: 'pants', rarity: 'legendary', bonuses: { maxHp: 75, defense: 15, attack: 6 } },

  // Giày
  bts_worn: { id: 'bts_worn', name: 'Giày Bốt Cũ', slot: 'boots', rarity: 'common', bonuses: { maxHp: 8, fireRateBonus: 0.04 } },
  bts_army: { id: 'bts_army', name: 'Giày Bốt Quân Đội', slot: 'boots', rarity: 'rare', bonuses: { maxHp: 18, defense: 3, fireRateBonus: 0.08 } },
  bts_air: { id: 'bts_air', name: 'Giày Chiến Thuật', slot: 'boots', rarity: 'epic', bonuses: { maxHp: 30, defense: 6, fireRateBonus: 0.14 } },
  bts_jet: { id: 'bts_jet', name: 'Giày Phản Lực Mini', slot: 'boots', rarity: 'legendary', bonuses: { maxHp: 50, defense: 10, fireRateBonus: 0.22 } },
};

const GEAR_BY_RARITY: Record<GearRarity, GearDef[]> = {
  common: Object.values(GEAR_DEFS).filter((g) => g.rarity === 'common'),
  rare: Object.values(GEAR_DEFS).filter((g) => g.rarity === 'rare'),
  epic: Object.values(GEAR_DEFS).filter((g) => g.rarity === 'epic'),
  legendary: Object.values(GEAR_DEFS).filter((g) => g.rarity === 'legendary'),
};

export function rollGearForChest(
  rngState: number,
  tier: ChestTier,
): [number, GearDef | null] {
  const dropChance: Record<ChestTier, number> = {
    wood: 0.06,
    iron: 0.14,
    silver: 0.28,
    gold: 0.55,
  };
  const [r1, roll] = nextRandom(rngState);
  if (roll > dropChance[tier]) return [r1, null];

  const [r2, rRarity] = nextRandom(r1);
  let rarity: GearRarity = 'common';
  if (tier === 'gold') {
    rarity = rRarity < 0.3 ? 'legendary' : rRarity < 0.85 ? 'epic' : 'rare';
  } else if (tier === 'silver') {
    rarity = rRarity < 0.08 ? 'legendary' : rRarity < 0.48 ? 'epic' : 'rare';
  } else if (tier === 'iron') {
    rarity = rRarity < 0.12 ? 'epic' : rRarity < 0.6 ? 'rare' : 'common';
  } else {
    rarity = rRarity < 0.15 ? 'rare' : 'common';
  }

  const pool = GEAR_BY_RARITY[rarity];
  const [r3, rPick] = nextRandom(r2);
  return [r3, pool[Math.floor(rPick * pool.length)]];
}
