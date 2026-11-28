import type { ChestTier, ItemStack, MiniMapKind, MiniMapRarity, ZoneDifficultyTier } from '../sim/types';

export interface MiniMapRarityDef {
  id: MiniMapRarity;
  label: string;
  color: string;
  gridCols: number;
  gridRows: number;
  rooms: number;
  timeLimitSec: number;
  difficultyMultiplier: number;
  rewardMultiplier: number;
  ambushBonus: number;
  gearChestTier: ChestTier;
  gearRolls: number;
  bonusBlueprintQty: number;
}

export const MINI_MAP_RARITIES: Record<MiniMapRarity, MiniMapRarityDef> = {
  common: {
    id: 'common',
    label: 'Thường',
    color: '#b8c4d9',
    gridCols: 6,
    gridRows: 4,
    rooms: 4,
    timeLimitSec: 85,
    difficultyMultiplier: 1.0,
    rewardMultiplier: 1.4,
    ambushBonus: 0,
    gearChestTier: 'wood',
    gearRolls: 1,
    bonusBlueprintQty: 0,
  },
  rare: {
    id: 'rare',
    label: 'Hiếm',
    color: '#3da8e8',
    gridCols: 6,
    gridRows: 5,
    rooms: 5,
    timeLimitSec: 100,
    difficultyMultiplier: 1.3,
    rewardMultiplier: 2.0,
    ambushBonus: 0.05,
    gearChestTier: 'iron',
    gearRolls: 1,
    bonusBlueprintQty: 0,
  },
  super_rare: {
    id: 'super_rare',
    label: 'Siêu Hiếm',
    color: '#2ee6a6',
    gridCols: 7,
    gridRows: 5,
    rooms: 6,
    timeLimitSec: 115,
    difficultyMultiplier: 1.65,
    rewardMultiplier: 2.8,
    ambushBonus: 0.1,
    gearChestTier: 'iron',
    gearRolls: 1,
    bonusBlueprintQty: 1,
  },
  epic: {
    id: 'epic',
    label: 'Sử Thi',
    color: '#b565f2',
    gridCols: 7,
    gridRows: 5,
    rooms: 7,
    timeLimitSec: 130,
    difficultyMultiplier: 2.1,
    rewardMultiplier: 3.8,
    ambushBonus: 0.15,
    gearChestTier: 'silver',
    gearRolls: 1,
    bonusBlueprintQty: 1,
  },
  legendary: {
    id: 'legendary',
    label: 'Huyền Thoại',
    color: '#ffae2b',
    gridCols: 8,
    gridRows: 5,
    rooms: 8,
    timeLimitSec: 150,
    difficultyMultiplier: 2.7,
    rewardMultiplier: 5.2,
    ambushBonus: 0.2,
    gearChestTier: 'gold',
    gearRolls: 1,
    bonusBlueprintQty: 2,
  },
  mythic: {
    id: 'mythic',
    label: 'Truyền Thuyết',
    color: '#ff3b6b',
    gridCols: 8,
    gridRows: 6,
    rooms: 10,
    timeLimitSec: 180,
    difficultyMultiplier: 3.5,
    rewardMultiplier: 7.5,
    ambushBonus: 0.25,
    gearChestTier: 'gold',
    gearRolls: 2,
    bonusBlueprintQty: 3,
  },
};

export const MINI_MAP_RARITY_ORDER: MiniMapRarity[] = [
  'common',
  'rare',
  'super_rare',
  'epic',
  'legendary',
  'mythic',
];

export function getMiniMapRarityWeights(
  tier: ZoneDifficultyTier | null,
  baseDifficulty: number,
): Record<MiniMapRarity, number> {
  // Base strictly decreasing probabilities (Truyền Thuyết = 0.5% base); harder routes boost high-tier odds
  const diffShift = Math.min(8, baseDifficulty * 1.0);
  if (tier === 'hard') {
    return {
      common: Math.max(14, 24 - diffShift * 0.5),
      rare: 26,
      super_rare: 21,
      epic: 16 + diffShift * 0.2,
      legendary: 9.5 + diffShift * 0.12,
      mythic: 3.5 + diffShift * 0.06,
    };
  }
  if (tier === 'medium') {
    return {
      common: Math.max(28, 40 - diffShift * 0.5),
      rare: 28,
      super_rare: 16.5 + diffShift * 0.15,
      epic: 9.5 + diffShift * 0.15,
      legendary: 4.5 + diffShift * 0.1,
      mythic: 1.5 + diffShift * 0.04,
    };
  }
  // Default highway or Easy route: Thường 56%, Hiếm 24%, Siêu Hiếm 11.5%, Sử Thi 5.5%, Huyền Thoại 2.5%, Truyền Thuyết 0.5%
  return {
    common: Math.max(44, 56 - diffShift * 0.6),
    rare: 24,
    super_rare: 11.5 + diffShift * 0.2,
    epic: 5.5 + diffShift * 0.15,
    legendary: 2.5 + diffShift * 0.08,
    mythic: 0.5 + diffShift * 0.03,
  };
}

export interface MiniMapOptionDef {
  id: string;
  label: string;
  energyCost?: number;
  isPuzzleCorrect?: boolean;
  combatMinPower?: number;
  ambushChance?: number; // 0..1 chance a monster ambushes while looting
  successText: string;
  failText?: string;
  failHpDamage?: number;
  stageBonusItems?: ItemStack[];
}

export interface MiniMapStageDef {
  title: string;
  prompt: string;
  options: MiniMapOptionDef[];
}

export interface MiniMapDef {
  id: string;
  kind: MiniMapKind;
  mapLabel: string;
  badgeColor: string;
  title: string;
  summary: string;
  timeLimitSec: number;
  roomsToSpawn: number;
  roomsRequired: number;
  rewardPreview: string;
  rewardItems: ItemStack[];
  rewardGearChestTier: ChestTier;
  rewardXp: number;
  stages: MiniMapStageDef[]; // Pool of varied stages; randomly sampled per visit!
}

export const MINI_MAPS: Record<string, MiniMapDef> = {
  combat_tunnel: {
    id: 'combat_tunnel',
    kind: 'combat',
    mapLabel: '⚔ HANG QUÁI',
    badgeColor: '#ff4757',
    title: 'Đường Hầm Quái Vật (Map Đánh Quái)',
    summary: 'Di chuyển qua các khu vực trong đường hầm, tiêu diệt ổ quái trước khi hết giờ để mở kho chiến lợi phẩm!',
    timeLimitSec: 70,
    roomsToSpawn: 4,
    roomsRequired: 4,
    rewardPreview: '⚔ Trang bị Hiếm/Sử Thi · 3x Tinh Hạch · 3x Hợp Kim · +120 XP',
    rewardItems: [
      { itemId: 'monster_core', quantity: 3 },
      { itemId: 'alloy_plate', quantity: 3 },
      { itemId: 'fuel_can', quantity: 1 },
    ],
    rewardGearChestTier: 'silver',
    rewardXp: 120,
    stages: [
      {
        title: 'Cửa Hầm Zombie',
        prompt: 'Một đàn Zombie lao ra từ cửa hầm tối om!',
        options: [
          { id: 'c1_assault', label: '⚔ Xung phong xả đạn (Công ≥ 18)', combatMinPower: 18, successText: 'Hỏa lực tổ đội quét sạch bầy Zombie!', failText: 'Hỏa lực hơi yếu, bị cào -12 HP nhưng vẫn dọn xong.', failHpDamage: 12, stageBonusItems: [{ itemId: 'scrap_metal', quantity: 3 }] },
          { id: 'c1_energy', label: '⚡ Bắn đạn Năng Lượng (-10⚡, không mất máu)', energyCost: 10, successText: 'Loạt đạn năng lượng thổi bay toàn bộ cửa hầm!', stageBonusItems: [{ itemId: 'monster_core', quantity: 1 }] },
          { id: 'c1_bait', label: '🥫 Ném phế liệu đánh lạc hướng (30% bị phát hiện)', ambushChance: 0.3, successText: 'Lừa thành công, lách qua và nhặt được 1 Can Xăng!', failText: 'Chúng phát hiện ra và lao tới (-14 HP)!', failHpDamage: 14, stageBonusItems: [{ itemId: 'fuel_can', quantity: 1 }] },
        ],
      },
      {
        title: 'Ổ Quái Phun Axit',
        prompt: 'Hai con Quái Phun Axit đang phục kích trên xác xe tải!',
        options: [
          { id: 'c2_flank', label: '🎯 Đánh tạt sườn (Công ≥ 26)', combatMinPower: 26, successText: 'Hạ gục gọn hai con Quái Phun Axit!', failText: 'Dính tia axit (-16 HP) trước khi hạ được chúng.', failHpDamage: 16, stageBonusItems: [{ itemId: 'electronics', quantity: 2 }] },
          { id: 'c2_shield', label: '🛡 Bật Khiên Năng Lượng áp sát (-12⚡)', energyCost: 12, successText: 'Khiên chắn toàn bộ axit, tổ đội kết liễu gọn!', stageBonusItems: [{ itemId: 'monster_core', quantity: 1 }] },
          { id: 'c2_smoke', label: '💨 Lùi lại bắn tỉa từ xa (25% bị phản công)', ambushChance: 0.25, successText: 'Bắn hạ từ xa an toàn, thu thêm Linh Kiện!', failText: 'Một tia axit bắn trúng đội (-14 HP)!', failHpDamage: 14, stageBonusItems: [{ itemId: 'electronics', quantity: 1 }] },
        ],
      },
      {
        title: 'Trạm Gác Kẻ Cướp',
        prompt: 'Nhóm kẻ cướp vũ trang đang chia nhau thùng đạn và xăng!',
        options: [
          { id: 'c3_raid', label: '⚔ Đột kích trực diện (Công ≥ 30)', combatMinPower: 30, successText: 'Đánh tan nhóm cướp, thu được 2 Can Xăng & Hợp Kim!', failText: 'Đấu súng ác liệt (-18 HP) nhưng đã chiếm được kho.', failHpDamage: 18, stageBonusItems: [{ itemId: 'fuel_can', quantity: 2 }, { itemId: 'alloy_plate', quantity: 1 }] },
          { id: 'c3_flash', label: '⚡ Bắn lóa đèn cực sáng (-10⚡)', energyCost: 10, successText: 'Kẻ cướp mù tạm thời, bạn gom gọn 2 Can Xăng!', stageBonusItems: [{ itemId: 'fuel_can', quantity: 2 }] },
          { id: 'c3_steal', label: '🤫 Lén cuỗm đồ phía sau (35% bị lộ)', ambushChance: 0.35, successText: 'Cuỗm trót lọt 2 Pin Năng Lượng!', failText: 'Bị phát hiện bắn đuổi (-16 HP)!', failHpDamage: 16, stageBonusItems: [{ itemId: 'battery_pack', quantity: 2 }] },
        ],
      },
      {
        title: 'Thủ Lĩnh Đường Hầm',
        prompt: 'Con Quái Khổng Lồ canh giữ kho báu gầm lên lao tới!',
        options: [
          { id: 'c4_allout', label: '💥 Dồn toàn bộ hỏa lực (Công ≥ 36)', combatMinPower: 36, successText: 'Thủ Lĩnh đổ gục! Nhận thêm 2 Tinh Hạch!', failText: 'Trận chiến khốc liệt (-20 HP), cuối cùng Thủ Lĩnh đã gục!', failHpDamage: 20, stageBonusItems: [{ itemId: 'monster_core', quantity: 2 }] },
          { id: 'c4_overcharge', label: '⚡ Quá tải Lõi Năng Lượng bắn chí mạng (-16⚡)', energyCost: 16, successText: 'Một phát bắn quá tải xuyên thủng giáp Thủ Lĩnh!', stageBonusItems: [{ itemId: 'monster_core', quantity: 2 }] },
          { id: 'c4_kite', label: '🏃 Vừa lùi vừa rỉa máu (30% bị đập trúng)', ambushChance: 0.3, successText: 'Kéo giãn đội hình hạ gục Thủ Lĩnh an toàn!', failText: 'Bị quét trúng một đòn nặng (-22 HP)!', failHpDamage: 22, stageBonusItems: [{ itemId: 'alloy_plate', quantity: 2 }] },
        ],
      },
      {
        title: 'Kho Đạn Ngầm Bị Quái Bao Vây',
        prompt: 'Quái Tốc Độ đang lảng vảng quanh thùng tiếp tế quân sự.',
        options: [
          { id: 'c5_clear', label: '⚔ Dọn sạch bầy quái (Công ≥ 24)', combatMinPower: 24, successText: 'Quét sạch và mở thùng tiếp tế lấy Hợp Kim & Pin!', failText: 'Bị cào rách áo (-15 HP) nhưng vẫn lấy được thùng đồ.', failHpDamage: 15, stageBonusItems: [{ itemId: 'alloy_plate', quantity: 2 }, { itemId: 'battery_pack', quantity: 1 }] },
          { id: 'c5_zap', label: '⚡ Phóng xung điện diện rộng (-12⚡)', energyCost: 12, successText: 'Xung điện hạ gục ngay cả đàn quái tốc độ!', stageBonusItems: [{ itemId: 'electronics', quantity: 3 }] },
        ],
      },
    ],
  },

  horror_hospital: {
    id: 'horror_hospital',
    kind: 'horror',
    mapLabel: '👻 BỆNH VIỆN MA',
    badgeColor: '#b565f2',
    title: 'Bệnh Viện Tận Thế Bỏ Hoang (Map Kinh Dị)',
    summary: 'Di chuyển qua các phòng bệnh viện chìm trong sương đỏ trước khi hết giờ. Chọn sai sẽ bị thực thể kinh dị tấn công!',
    timeLimitSec: 70,
    roomsToSpawn: 4,
    roomsRequired: 4,
    rewardPreview: '⚔ Trang bị Sử Thi · 2x Túi Y Tế · 2x Lõi Năng Lượng · +110 XP',
    rewardItems: [
      { itemId: 'medkit', quantity: 2 },
      { itemId: 'energy_core', quantity: 2 },
      { itemId: 'hot_ration', quantity: 2 },
    ],
    rewardGearChestTier: 'silver',
    rewardXp: 110,
    stages: [
      {
        title: 'Hành Lang Tắt Đèn',
        prompt: 'Đèn huỳnh quang nhấp nháy. Một bóng người đứng quay lưng giữa hành lang, khẽ rung vai...',
        options: [
          { id: 'h1_quiet', label: '🤫 Tắt đèn, nín thở lách sát tường đi qua', isPuzzleCorrect: true, successText: 'Cái bóng không phát hiện ra bạn! Nhặt được 2 Nước Lọc.', stageBonusItems: [{ itemId: 'water_bottle', quantity: 2 }] },
          { id: 'h1_shout', label: '🔦 Chiếu thẳng đèn gọi to kiểm tra', isPuzzleCorrect: false, successText: '', failText: 'Nó quay phắt lại với tiếng hét chói tai! Cả đội tháo chạy (-16 HP).', failHpDamage: 16 },
          { id: 'h1_flash', label: '⚡ Bắn pháo sáng đẩy lùi (-8⚡)', energyCost: 8, isPuzzleCorrect: true, successText: 'Ánh sáng làm cái bóng tan biến, để lại 1 Pin Năng Lượng!', stageBonusItems: [{ itemId: 'battery_pack', quantity: 1 }] },
        ],
      },
      {
        title: 'Phòng Cấp Cứu Tiếng Gõ Cửa',
        prompt: 'Có tiếng gõ "cốc... cốc..." đều đặn bên trong phòng mổ dán giấy cảnh báo ĐỎ.',
        options: [
          { id: 'h2_ignore', label: '🚪 Bỏ qua phòng mổ, mở tủ thuốc ngoài sảnh', isPuzzleCorrect: true, successText: 'Thu được 1 Túi Y Tế an toàn mà không đánh thức thứ bên trong!', stageBonusItems: [{ itemId: 'medkit', quantity: 1 }] },
          { id: 'h2_open', label: '🔓 Mở cửa phòng mổ xem có người sống không', isPuzzleCorrect: false, successText: '', failText: 'Cái bẫy xác sống ập ra từ bóng tối (-18 HP)!', failHpDamage: 18 },
          { id: 'h2_barricade', label: '🪵 Chặn chốt cửa rồi lục quầy lễ tân', isPuzzleCorrect: true, successText: 'An toàn tuyệt đối! Tìm thấy Đồ Hộp & Linh Kiện.', stageBonusItems: [{ itemId: 'canned_food', quantity: 2 }, { itemId: 'electronics', quantity: 1 }] },
        ],
      },
      {
        title: 'Nhà Xác Lạnh Buốt',
        prompt: 'Một ngăn kéo nhà xác tự từ từ trượt ra, bên trong có hộp kim loại phát sáng xanh...',
        options: [
          { id: 'h3_grab_fast', label: '🏃 Giật nhanh hộp rồi đóng sập ngăn kéo (35% bị tóm)', ambushChance: 0.35, successText: 'Giật được 1 Lõi Năng Lượng trước khi cánh tay lạnh ngắt vươn ra!', failText: 'Cánh tay thối rữa cào trúng đội (-18 HP) nhưng vẫn lấy được Lõi!', failHpDamage: 18, stageBonusItems: [{ itemId: 'energy_core', quantity: 1 }] },
          { id: 'h3_torch', label: '⚡ Rọi đèn tia cực tím khử trùng (-8⚡)', energyCost: 8, isPuzzleCorrect: true, successText: 'Xua tan sương đen và lấy gọn 1 Lõi Năng Lượng!', stageBonusItems: [{ itemId: 'energy_core', quantity: 1 }] },
          { id: 'h3_skip', label: '🚶 Quá rợn, rút khỏi nhà xác ngay', isPuzzleCorrect: true, successText: 'Rút lui an toàn không mất giọt máu nào.' },
        ],
      },
      {
        title: 'Thang Máy Đẫm Máu',
        prompt: 'Cửa thang máy tự mở dù bệnh viện đã mất điện. Bên trong vang lên tiếng radio rè rè...',
        options: [
          { id: 'h4_stairs', label: '🪜 Đi cầu thang bộ thoát hiểm thay vì vào thang máy', isPuzzleCorrect: true, successText: 'Lựa chọn sáng suốt! Nhặt được 2 Pin Năng Lượng ở chiếu nghỉ.', stageBonusItems: [{ itemId: 'battery_pack', quantity: 2 }] },
          { id: 'h4_enter', label: '🛗 Bước vào thang máy lấy chiếc radio', isPuzzleCorrect: false, successText: '', failText: 'Cửa thang máy sập lại và quái trên trần rơi xuống (-20 HP)!', failHpDamage: 20 },
          { id: 'h4_hook', label: '🔧 Dùng móc sắt kéo chiếc radio từ ngoài vào', isPuzzleCorrect: true, successText: 'Kéo được radio ra ngoài và tháo lấy 3 Linh Kiện Điện Tử!', stageBonusItems: [{ itemId: 'electronics', quantity: 3 }] },
        ],
      },
      {
        title: 'Phòng Bảo Vệ Camera',
        prompt: 'Màn hình camera hiện 4 bóng đen đang tiến lại gần vị trí của bạn!',
        options: [
          { id: 'h5_lock', label: '⚡ Kích hoạt cửa từ khóa hành lang (-6⚡)', energyCost: 6, isPuzzleCorrect: true, successText: 'Nhốt chặt bầy quái phía sau, thu thêm 1 Bộ Sửa Xe & 2 Nước!', stageBonusItems: [{ itemId: 'repair_kit', quantity: 1 }, { itemId: 'water_bottle', quantity: 2 }] },
          { id: 'h5_vent', label: '🕳 Chui qua ống thông gió sang phòng kế', isPuzzleCorrect: true, successText: 'Thoát khỏi vòng vây an toàn!', stageBonusItems: [{ itemId: 'canned_food', quantity: 1 }] },
          { id: 'h5_fight', label: '⚔ Đứng lại chặn cửa đối đầu (Công ≥ 28)', combatMinPower: 28, successText: 'Bắn gục toàn bộ lũ quái và thu 2 Tinh Hạch!', failText: 'Bị vây ép mất 18 HP trước khi thoát ra!', failHpDamage: 18, stageBonusItems: [{ itemId: 'monster_core', quantity: 2 }] },
        ],
      },
    ],
  },

  puzzle_bunker: {
    id: 'puzzle_bunker',
    kind: 'puzzle',
    mapLabel: '🧩 HẦM GIẢI ĐỐ',
    badgeColor: '#3da8e8',
    title: 'Hầm Trú Ẩn Hạt Nhân Số 7 (Map Giải Đố)',
    summary: 'Di chuyển trong hầm quân sự giải các khóa mật mã logic trước khi hệ thống tự khóa. Trả lời đúng nhận thưởng khủng!',
    timeLimitSec: 75,
    roomsToSpawn: 4,
    roomsRequired: 4,
    rewardPreview: '📜 1x Bản Thiết Kế · ⚔ Trang bị Sử Thi/Huyền Thoại · 2x Lõi Năng Lượng',
    rewardItems: [
      { itemId: 'chassis_blueprint', quantity: 1 },
      { itemId: 'energy_core', quantity: 2 },
      { itemId: 'electronics', quantity: 4 },
    ],
    rewardGearChestTier: 'gold',
    rewardXp: 130,
    stages: [
      {
        title: 'Khóa Mật Mã Dãy Số',
        prompt: 'Màn hình cửa hầm hiện dãy mã: [ 2 — 4 — 8 — 16 — ? ]. Chọn số tiếp theo:',
        options: [
          { id: 'p1_24', label: '🔢 24', isPuzzleCorrect: false, successText: '', failText: 'Sai mật mã! Bẫy điện giật (-10 HP).', failHpDamage: 10 },
          { id: 'p1_32', label: '🔢 32', isPuzzleCorrect: true, successText: 'CHÍNH XÁC! Mở khóa thành công (+2 Linh Kiện)!', stageBonusItems: [{ itemId: 'electronics', quantity: 2 }] },
          { id: 'p1_20', label: '🔢 20', isPuzzleCorrect: false, successText: '', failText: 'Sai mật mã! Bẫy điện giật (-10 HP).', failHpDamage: 10 },
          { id: 'p1_64', label: '🔢 64', isPuzzleCorrect: false, successText: '', failText: 'Sai mật mã! Bẫy điện giật (-10 HP).', failHpDamage: 10 },
        ],
      },
      {
        title: 'Khóa Fibonacci Quân Sự',
        prompt: 'Nhập số tiếp theo trong mã bảo mật: [ 1 — 1 — 2 — 3 — 5 — 8 — ? ]',
        options: [
          { id: 'p2_11', label: '🔢 11', isPuzzleCorrect: false, successText: '', failText: 'Sai mã! Tia điện phóng ra (-10 HP).', failHpDamage: 10 },
          { id: 'p2_13', label: '🔢 13', isPuzzleCorrect: true, successText: 'CHÍNH XÁC! Ngăn phụ mở ra (+1 Pin Năng Lượng)!', stageBonusItems: [{ itemId: 'battery_pack', quantity: 1 }] },
          { id: 'p2_15', label: '🔢 15', isPuzzleCorrect: false, successText: '', failText: 'Sai mã! Tia điện phóng ra (-10 HP).', failHpDamage: 10 },
        ],
      },
      {
        title: 'Cân Bằng Năng Lượng Cực Hàn',
        prompt: 'Bảng điều khiển hỏi: "Trong Cực Hàn (-60°C), tài nguyên nào nuôi Hệ Thống Sưởi trên xe?"',
        options: [
          { id: 'p3_energy', label: '⚡ Năng Lượng (Pin / Pin Mặt Trời)', isPuzzleCorrect: true, successText: 'CHÍNH XÁC! Tặng thêm 1 Pin Năng Lượng!', stageBonusItems: [{ itemId: 'battery_pack', quantity: 1 }] },
          { id: 'p3_wood', label: '🪵 Gỗ Phế Liệu thô', isPuzzleCorrect: false, successText: '', failText: 'Mạch chập nhẹ (-10 HP)!', failHpDamage: 10 },
          { id: 'p3_scrap', label: '🔩 Sắt Phế Liệu', isPuzzleCorrect: false, successText: '', failText: 'Mạch chập nhẹ (-10 HP)!', failHpDamage: 10 },
        ],
      },
      {
        title: 'Câu Đố Khung Gầm Tối Thượng',
        prompt: 'Két trung tâm hỏi: "Cấp xe tối thượng 8 ghế có tháp pháo đôi trong GameST là gì?"',
        options: [
          { id: 'p4_bus', label: '🚌 Xe Bus Sinh Tồn', isPuzzleCorrect: false, successText: '', failText: 'Chưa đúng (đó là Cấp 4), bẫy phòng vệ kích hoạt (-10 HP)!', failHpDamage: 10 },
          { id: 'p4_fortress', label: '🏰 Pháo Đài Di Động Tận Thế', isPuzzleCorrect: true, successText: 'XUẤT SẮC! Nhận thêm 2 Tấm Hợp Kim!', stageBonusItems: [{ itemId: 'alloy_plate', quantity: 2 }] },
          { id: 'p4_pickup', label: '🛻 Xe Bán Tải Độ', isPuzzleCorrect: false, successText: '', failText: 'Chưa đúng, bẫy phòng vệ kích hoạt (-10 HP)!', failHpDamage: 10 },
        ],
      },
      {
        title: 'Mật Mã Thời Gian',
        prompt: 'Một đội sinh tồn đi với vận tốc 20 m/s. Sau 15 giây họ đi được bao nhiêu mét?',
        options: [
          { id: 'p5_200', label: '📏 200 m', isPuzzleCorrect: false, successText: '', failText: 'Tính nhầm rồi! Chuông báo động giật điện (-10 HP).', failHpDamage: 10 },
          { id: 'p5_300', label: '📏 300 m', isPuzzleCorrect: true, successText: 'CHÍNH XÁC! Tủ kỹ thuật nhả ra 2 Can Xăng!', stageBonusItems: [{ itemId: 'fuel_can', quantity: 2 }] },
          { id: 'p5_450', label: '📏 450 m', isPuzzleCorrect: false, successText: '', failText: 'Tính nhầm rồi! Chuông báo động giật điện (-10 HP).', failHpDamage: 10 },
        ],
      },
      {
        title: 'Khóa Hệ Sinh Tồn',
        prompt: 'Trong 5 vai trò Anh hùng, ai giúp TỰ ĐỘNG SỬA XE theo thời gian và giảm giá độ xe?',
        options: [
          { id: 'p6_scout', label: '🔭 Trinh Sát', isPuzzleCorrect: false, successText: '', failText: 'Sai vai trò! Bẫy điện (-10 HP).', failHpDamage: 10 },
          { id: 'p6_mech', label: '🔧 Thợ Cơ Khí', isPuzzleCorrect: true, successText: 'CHÍNH XÁC! Mở khóa tủ đồ nghề (+1 Bộ Sửa Xe)!', stageBonusItems: [{ itemId: 'repair_kit', quantity: 1 }] },
          { id: 'p6_marks', label: '🎯 Xạ Thủ', isPuzzleCorrect: false, successText: '', failText: 'Sai vai trò! Bẫy điện (-10 HP).', failHpDamage: 10 },
        ],
      },
      {
        title: 'Mật Mã Nhị Phân',
        prompt: 'Giải mã số nhị phân quân sự sau sang số thập phân: [ 1010 ]',
        options: [
          { id: 'p7_8', label: '🔢 8', isPuzzleCorrect: false, successText: '', failText: 'Sai mã nhị phân (-10 HP)!', failHpDamage: 10 },
          { id: 'p7_10', label: '🔢 10', isPuzzleCorrect: true, successText: 'CHUẨN XÁC! Mở ngăn bí mật nhận 1 Lõi Năng Lượng!', stageBonusItems: [{ itemId: 'energy_core', quantity: 1 }] },
          { id: 'p7_12', label: '🔢 12', isPuzzleCorrect: false, successText: '', failText: 'Sai mã nhị phân (-10 HP)!', failHpDamage: 10 },
        ],
      },
      {
        title: 'Giải Mã Cấp Độ Hạt Nhân',
        prompt: 'Thiên tai nào làm KHÁT NƯỚC tăng gấp 3 lần trên cao tốc?',
        options: [
          { id: 'p8_heat', label: '☀ Cực Nhiệt Thiêu Đốt (+65°C)', isPuzzleCorrect: true, successText: 'CHÍNH XÁC! Tủ dự phòng mở ra 3 chai Nước Lọc!', stageBonusItems: [{ itemId: 'water_bottle', quantity: 3 }] },
          { id: 'p8_cold', label: '❄ Cực Hàn Băng Giá (-60°C)', isPuzzleCorrect: false, successText: '', failText: 'Sai rồi! Bẫy khí lạnh (-10 HP).', failHpDamage: 10 },
          { id: 'p8_acid', label: '☣ Bão Mưa Axit', isPuzzleCorrect: false, successText: '', failText: 'Sai rồi! Bẫy khí lạnh (-10 HP).', failHpDamage: 10 },
        ],
      },
    ],
  },

  scavenge_village: {
    id: 'scavenge_village',
    kind: 'scavenge',
    mapLabel: '🏡 LÀNG MẠC',
    badgeColor: '#5cd67d',
    title: 'Làng Mạc Ven Cao Tốc Bỏ Hoang (Map Lục Soát)',
    summary: 'Di chuyển qua từng khu nhà trong làng để lục vật tư (Nước, Đồ ăn, Xăng) trước khi hết giờ. Cẩn thận quái phục kích gây tử vong!',
    timeLimitSec: 70,
    roomsToSpawn: 4,
    roomsRequired: 4,
    rewardPreview: '⛽ 3x Can Xăng · 💧 4x Nước · 🍖 3x Đồ Hộp · ⚔ Trang bị Nhân Vật',
    rewardItems: [
      { itemId: 'fuel_can', quantity: 3 },
      { itemId: 'water_bottle', quantity: 4 },
      { itemId: 'canned_food', quantity: 3 },
    ],
    rewardGearChestTier: 'iron',
    rewardXp: 95,
    stages: [
      {
        title: 'Giếng Nước & Nhà Dân',
        prompt: 'Giếng lọc nước làng còn hoạt động, bên cạnh là căn nhà khóa cửa tối om.',
        options: [
          { id: 'v1_well', label: '💧 Lấy nước sạch ở giếng (15% gặp quái)', ambushChance: 0.15, successText: 'Hứng đầy 3 chai Nước Lọc sạch sẽ!', failText: 'Zombie từ bụi rậm cắn bất ngờ (-16 HP) nhưng vẫn lấy được nước!', failHpDamage: 16, stageBonusItems: [{ itemId: 'water_bottle', quantity: 3 }] },
          { id: 'v1_house', label: '🚪 Phá cửa lục nhà dân (45% gặp quái!)', ambushChance: 0.45, successText: 'Nhà trống! Vớ được 2 Khẩu Phần Nóng & 2 Pin!', failText: 'Bầy Zombie trong phòng khách lao ra vồ (-24 HP)!', failHpDamage: 24, stageBonusItems: [{ itemId: 'hot_ration', quantity: 2 }, { itemId: 'battery_pack', quantity: 2 }] },
          { id: 'v1_flare', label: '⚡ Soi đèn quét trước (-6⚡, an toàn)', energyCost: 6, successText: 'Phát hiện sớm & thu gọn 2 Nước + 2 Đồ Hộp!', stageBonusItems: [{ itemId: 'water_bottle', quantity: 2 }, { itemId: 'canned_food', quantity: 2 }] },
        ],
      },
      {
        title: 'Ga-ra & Xác Xe Tải Làng',
        prompt: 'Hai chiếc xe tải bỏ hoang trong sân làng vẫn còn mùi xăng nồng.',
        options: [
          { id: 'v2_siphon', label: '⛽ Hút xăng từ xác xe tải (30% gặp quái)', ambushChance: 0.3, successText: 'Hút đầy 2 Can Xăng & 4 Sắt Phế Liệu!', failText: 'Quái dưới gầm xe chộp chân (-20 HP) nhưng vẫn giật được xăng!', failHpDamage: 20, stageBonusItems: [{ itemId: 'fuel_can', quantity: 2 }, { itemId: 'scrap_metal', quantity: 4 }] },
          { id: 'v2_flare', label: '⚡ Bắn pháo sáng dọn trước (-8⚡, an toàn 100%)', energyCost: 8, successText: 'Thu gọn 2 Can Xăng & 1 Bộ Sửa Xe an toàn!', stageBonusItems: [{ itemId: 'fuel_can', quantity: 2 }, { itemId: 'repair_kit', quantity: 1 }] },
          { id: 'v2_parts', label: '🔧 Tháo linh kiện bảng mạch (20% gặp quái)', ambushChance: 0.2, successText: 'Tháo được 3 Linh Kiện & 1 Pin!', failText: 'Bị quái đánh lén (-15 HP)!', failHpDamage: 15, stageBonusItems: [{ itemId: 'electronics', quantity: 3 }, { itemId: 'battery_pack', quantity: 1 }] },
        ],
      },
      {
        title: 'Kho Lương Thực Đình Làng',
        prompt: 'Kho lương thực chất đầy bao đồ hộp, có tiếng cào cửa bên trong.',
        options: [
          { id: 'v3_raid', label: '⚔ Xông vào vét sạch kho (40% gặp quái)', ambushChance: 0.4, successText: 'Vét sạch kho lương thực làng không hề hấn gì!', failText: 'Giao tranh ác liệt với quái giữ kho (-26 HP)!', failHpDamage: 26, stageBonusItems: [{ itemId: 'canned_food', quantity: 3 }, { itemId: 'medkit', quantity: 1 }] },
          { id: 'v3_careful', label: '🤫 Nhặt nhanh đồ bên ngoài (An toàn)', successText: 'Nhặt an toàn 2 Đồ Hộp & 1 Nước!', stageBonusItems: [{ itemId: 'canned_food', quantity: 2 }, { itemId: 'water_bottle', quantity: 1 }] },
        ],
      },
      {
        title: 'Hiệu Thuốc Cũ Cuối Làng',
        prompt: 'Tủ kính hiệu thuốc vỡ nát, bên trong còn lác đác túi sơ cứu.',
        options: [
          { id: 'v4_meds', label: '💊 Lục sâu kho thuốc (35% gặp quái)', ambushChance: 0.35, successText: 'Tìm thấy 2 Túi Y Tế & 2 Nước Lọc!', failText: 'Quái y tá lao ra cào (-20 HP) nhưng vẫn lấy được thuốc!', failHpDamage: 20, stageBonusItems: [{ itemId: 'medkit', quantity: 2 }, { itemId: 'water_bottle', quantity: 2 }] },
          { id: 'v4_quick', label: '🏃 Vơ nhanh quầy ngoài (10% gặp quái)', ambushChance: 0.1, successText: 'Lấy nhanh được 1 Túi Y Tế!', failText: 'Bị cào nhẹ (-12 HP)!', failHpDamage: 12, stageBonusItems: [{ itemId: 'medkit', quantity: 1 }] },
        ],
      },
      {
        title: 'Trạm Biến Áp Làng',
        prompt: 'Tủ ắc quy dự phòng của trạm biến áp làng vẫn còn tích điện!',
        options: [
          { id: 'v5_power', label: '⚡ Tháo lấy 2 Pin Năng Lượng & Linh Kiện (25% rủi ro)', ambushChance: 0.25, successText: 'Thu được 2 Pin Năng Lượng & 2 Linh Kiện!', failText: 'Dính tia lửa điện & quái tập kích (-16 HP)!', failHpDamage: 16, stageBonusItems: [{ itemId: 'battery_pack', quantity: 2 }, { itemId: 'electronics', quantity: 2 }] },
          { id: 'v5_scrap', label: '🔩 Cắt dây đồng & sắt vụn an toàn', successText: 'Thu được 4 Sắt Phế Liệu an toàn!', stageBonusItems: [{ itemId: 'scrap_metal', quantity: 4 }] },
        ],
      },
    ],
  },

  scavenge_town: {
    id: 'scavenge_town',
    kind: 'scavenge',
    mapLabel: '🏚 KHU PHỐ HOANG',
    badgeColor: '#4de6b8',
    title: 'Khu Phố Thương Mại Bỏ Hoang (Map Lục Soát)',
    summary: 'Di chuyển trên bản đồ phố hoang lục soát Siêu Thị, Tiệm Vũ Khí và Trạm Xăng Ngầm trước khi hết thời gian!',
    timeLimitSec: 70,
    roomsToSpawn: 4,
    roomsRequired: 4,
    rewardPreview: '⚔ Trang bị Nhân Vật · 3x Can Xăng · 3x Đồ Hộp · 3x Nước · 6x Sắt',
    rewardItems: [
      { itemId: 'fuel_can', quantity: 3 },
      { itemId: 'canned_food', quantity: 3 },
      { itemId: 'water_bottle', quantity: 3 },
      { itemId: 'scrap_metal', quantity: 6 },
    ],
    rewardGearChestTier: 'iron',
    rewardXp: 95,
    stages: [
      {
        title: 'Siêu Thị Ngã Tư',
        prompt: 'Các kệ hàng còn nhiều hộp đồ ăn, nước đóng chai và quầy pin.',
        options: [
          { id: 's1_all', label: '🛒 Gom sạch đồ ăn & nước (25% gặp quái)', ambushChance: 0.25, successText: 'Thu được Khẩu Phần Nóng & 2 Nước Lọc!', failText: 'Gặp quái trong kho lạnh (-16 HP) nhưng vẫn mang đồ ra!', failHpDamage: 16, stageBonusItems: [{ itemId: 'hot_ration', quantity: 1 }, { itemId: 'water_bottle', quantity: 2 }] },
          { id: 's1_fast', label: '⚡ Nhặt nhanh Pin & Linh kiện quầy thu ngân', successText: 'Thu gọn Pin Năng Lượng & Linh Kiện an toàn!', stageBonusItems: [{ itemId: 'battery_pack', quantity: 1 }, { itemId: 'electronics', quantity: 2 }] },
        ],
      },
      {
        title: 'Cửa Hàng Bảo Hộ & Cơ Khí',
        prompt: 'Phía sau quầy có tủ sắt đựng giáp và dụng cụ sửa chữa.',
        options: [
          { id: 's2_pry', label: '🔧 Cạy tủ sắt lấy Bộ Sửa Xe & Hợp Kim (30% gặp quái)', ambushChance: 0.3, successText: 'Mở tủ thành công! Thu Bộ Sửa Xe & 2 Tấm Hợp Kim.', failText: 'Tiếng cạy tủ thu hút quái (-18 HP)!', failHpDamage: 18, stageBonusItems: [{ itemId: 'repair_kit', quantity: 1 }, { itemId: 'alloy_plate', quantity: 2 }] },
          { id: 's2_safe', label: '🪵 Gom gỗ & sắt phế liệu bên ngoài (An toàn)', successText: 'Gom được 4 Sắt & 3 Gỗ an toàn!', stageBonusItems: [{ itemId: 'scrap_metal', quantity: 4 }, { itemId: 'wood_plank', quantity: 3 }] },
        ],
      },
      {
        title: 'Trạm Xăng Ngầm Cuối Phố',
        prompt: 'Bồn xăng ngầm vẫn còn áp suất, chỉ cần bơm đầy can là rút lui!',
        options: [
          { id: 's3_pump', label: '⛽ Bơm đầy 2 Can Xăng (25% gặp quái)', ambushChance: 0.25, successText: 'Bơm đầy 2 Can Xăng sạch sẽ!', failText: 'Quái lao ra khi đang bơm (-18 HP) nhưng vẫn giật được xăng!', failHpDamage: 18, stageBonusItems: [{ itemId: 'fuel_can', quantity: 2 }] },
          { id: 's3_guard', label: '⚡ Bật đèn chiếu bảo vệ lúc bơm (-6⚡, an toàn)', energyCost: 6, successText: 'Bơm an toàn 2 Can Xăng không mất máu!', stageBonusItems: [{ itemId: 'fuel_can', quantity: 2 }] },
        ],
      },
      {
        title: 'Bãi Đỗ Xe Ngầm',
        prompt: 'Hàng chục xe hơi phủ bụi trong hầm tối, nhiều bình xăng vẫn còn đầy.',
        options: [
          { id: 's4_siphon', label: '⛽ Hút xăng & tháo ắc quy (35% gặp quái)', ambushChance: 0.35, successText: 'Thu được 2 Can Xăng & 2 Pin Năng Lượng!', failText: 'Quái trong hầm tối phục kích (-20 HP)!', failHpDamage: 20, stageBonusItems: [{ itemId: 'fuel_can', quantity: 2 }, { itemId: 'battery_pack', quantity: 2 }] },
          { id: 's4_edge', label: '🔦 Chỉ lục xe ngay lối vào (An toàn)', successText: 'Thu được 1 Can Xăng & 2 Sắt an toàn!', stageBonusItems: [{ itemId: 'fuel_can', quantity: 1 }, { itemId: 'scrap_metal', quantity: 2 }] },
        ],
      },
    ],
  },
};

export const MINI_MAP_IDS = Object.keys(MINI_MAPS);
