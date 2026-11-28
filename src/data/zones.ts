import type { ChestTier, ItemStack, ZoneDifficultyTier, ZoneId } from '../sim/types';

export interface ZoneDef {
  id: ZoneId;
  tier: ZoneDifficultyTier | null;
  name: string;
  shortName: string;
  description: string;
  difficultyDelta: number; // 0 | 1 | 2 | 3
  rewardMultiplier: number; // 1.0 | 1.25 | 1.6 | 2.2
  segmentLengthMeters: number;
  badgeColor: string;
  completionBonusItems: ItemStack[];
  completionGearTier?: ChestTier;
}

export const ZONE_DEFS: Record<ZoneId, ZoneDef> = {
  highway_default: {
    id: 'highway_default',
    tier: null,
    name: 'Cao Tốc Tận Thế (Mặc Định)',
    shortName: 'Cao Tốc',
    description: 'Tuyến đường cao tốc chính giữa hai ngã rẽ.',
    difficultyDelta: 0,
    rewardMultiplier: 1.0,
    segmentLengthMeters: 0,
    badgeColor: '#9aa8bd',
    completionBonusItems: [],
  },
  zone_easy_forest: {
    id: 'zone_easy_forest',
    tier: 'easy',
    name: 'Rừng Sương Mù Hoang Dã',
    shortName: 'Rừng Sương (Dễ +1)',
    description: 'Quái vật vừa phải, nhiều gỗ & đồ ăn. Tỉ lệ Map phẩm chất chuẩn (ưu tiên Thường/Hiếm).',
    difficultyDelta: 1,
    rewardMultiplier: 1.25,
    segmentLengthMeters: 1500,
    badgeColor: '#5cd67d',
    completionBonusItems: [
      { itemId: 'canned_food', quantity: 2 },
      { itemId: 'water_bottle', quantity: 2 },
      { itemId: 'scrap_metal', quantity: 6 },
    ],
  },
  zone_medium_desert: {
    id: 'zone_medium_desert',
    tier: 'medium',
    name: 'Sa Mạc Đỏ & Khu Công Nghiệp',
    shortName: 'Sa Mạc Đỏ (Vừa +2)',
    description: 'Quái mạnh hơn nhưng giàu Xăng, Pin, Hợp Kim. Tăng mạnh tỉ lệ Map Hiếm / Siêu Hiếm / Sử Thi!',
    difficultyDelta: 2,
    rewardMultiplier: 1.6,
    segmentLengthMeters: 1500,
    badgeColor: '#ffd166',
    completionBonusItems: [
      { itemId: 'fuel_can', quantity: 2 },
      { itemId: 'battery_pack', quantity: 2 },
      { itemId: 'alloy_plate', quantity: 5 },
    ],
    completionGearTier: 'iron',
  },
  zone_hard_inferno: {
    id: 'zone_hard_inferno',
    tier: 'hard',
    name: 'Vùng Hạt Nhân Bốc Cháy',
    shortName: 'Hạt Nhân (Khó +3)',
    description: 'Nguy hiểm cực độ! Quái cực mạnh, thưởng x2.2 & tăng vọt tỉ lệ Map Sử Thi / Huyền Thoại / Truyền Thuyết!',
    difficultyDelta: 3,
    rewardMultiplier: 2.2,
    segmentLengthMeters: 1500,
    badgeColor: '#ff4757',
    completionBonusItems: [
      { itemId: 'energy_core', quantity: 1 },
      { itemId: 'monster_core', quantity: 5 },
      { itemId: 'alloy_plate', quantity: 6 },
    ],
    completionGearTier: 'silver',
  },
};

export const ZONE_BY_TIER: Record<ZoneDifficultyTier, ZoneDef> = {
  easy: ZONE_DEFS.zone_easy_forest,
  medium: ZONE_DEFS.zone_medium_desert,
  hard: ZONE_DEFS.zone_hard_inferno,
};
