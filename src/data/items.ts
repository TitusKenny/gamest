import type { ItemCategory } from '../sim/types';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  stackLimit: number;
  spriteId: string;
  description: string;
  effects?: {
    hp?: number;
    hunger?: number;
    thirst?: number;
    warmth?: number;
    fuel?: number;
    energy?: number;
    durability?: number;
  };
}

export const ITEMS: Record<string, ItemDef> = {
  water_bottle: {
    id: 'water_bottle',
    name: 'Nước Lọc',
    category: 'water',
    stackLimit: 99,
    spriteId: 'item_water',
    description: 'Hồi +35 Khát cho cả tổ đội.',
    effects: { thirst: 35 },
  },
  canned_food: {
    id: 'canned_food',
    name: 'Đồ Hộp',
    category: 'food',
    stackLimit: 99,
    spriteId: 'item_food',
    description: 'Hồi +32 Đói cho cả tổ đội.',
    effects: { hunger: 32 },
  },
  hot_ration: {
    id: 'hot_ration',
    name: 'Khẩu Phần Nóng',
    category: 'food',
    stackLimit: 99,
    spriteId: 'item_ration',
    description: 'Hồi +50 Đói, +20 Khát và +25 Thân nhiệt.',
    effects: { hunger: 50, thirst: 20, warmth: 25 },
  },
  medkit: {
    id: 'medkit',
    name: 'Túi Y Tế',
    category: 'medical',
    stackLimit: 99,
    spriteId: 'item_medkit',
    description: 'Hồi +45 Máu cho thành viên bị thương nặng nhất (hoặc cả đội).',
    effects: { hp: 45 },
  },
  fuel_can: {
    id: 'fuel_can',
    name: 'Can Xăng',
    category: 'fuel',
    stackLimit: 99,
    spriteId: 'item_fuel',
    description: 'Nạp +35 Xăng cho phương tiện.',
    effects: { fuel: 35 },
  },
  battery_pack: {
    id: 'battery_pack',
    name: 'Pin Năng Lượng',
    category: 'energy',
    stackLimit: 99,
    spriteId: 'item_battery',
    description: 'Nạp +35 Năng lượng (nuôi Đèn, Tháp pháo & Khiên thiên tai).',
    effects: { energy: 35 },
  },
  energy_core: {
    id: 'energy_core',
    name: 'Lõi Năng Lượng Cao Cấp',
    category: 'energy',
    stackLimit: 99,
    spriteId: 'item_core',
    description: 'Nạp +80 Năng lượng hoặc dùng độ xe/tiến hóa khung gầm.',
    effects: { energy: 80 },
  },
  repair_kit: {
    id: 'repair_kit',
    name: 'Bộ Sửa Xe',
    category: 'repair',
    stackLimit: 99,
    spriteId: 'item_repair',
    description: 'Sửa +45 Độ bền phương tiện.',
    effects: { durability: 45 },
  },
  wood_plank: {
    id: 'wood_plank',
    name: 'Gỗ Phế Liệu',
    category: 'material',
    stackLimit: 99,
    spriteId: 'item_wood',
    description: 'Nguyên liệu cơ bản để chế tạo và gia cố cabin.',
  },
  scrap_metal: {
    id: 'scrap_metal',
    name: 'Sắt Phế Liệu',
    category: 'material',
    stackLimit: 99,
    spriteId: 'item_scrap',
    description: 'Nguyên liệu chính để độ linh kiện và giáp xe.',
  },
  electronics: {
    id: 'electronics',
    name: 'Linh Kiện Điện Tử',
    category: 'material',
    stackLimit: 99,
    spriteId: 'item_chip',
    description: 'Dùng chế tạo tháp pháo, tấm pin mặt trời và radar.',
  },
  alloy_plate: {
    id: 'alloy_plate',
    name: 'Tấm Hợp Kim',
    category: 'material',
    stackLimit: 99,
    spriteId: 'item_alloy',
    description: 'Vật liệu cao cấp để nâng linh kiện bậc cao & tiến hóa xe lớn.',
  },
  monster_core: {
    id: 'monster_core',
    name: 'Tinh Hạch Quái Vật',
    category: 'monster_core',
    stackLimit: 99,
    spriteId: 'item_mcore',
    description: 'Rơi từ quái vật và Boss. Dùng chế Lõi năng lượng & tiến hóa xe.',
  },
  energy_crystal: {
    id: 'energy_crystal',
    name: 'Tinh Thể Năng Lượng',
    category: 'monster_core',
    stackLimit: 99,
    spriteId: 'item_crystal',
    description: 'Rơi khi hạ Zombie/Quái vật & hoàn thành Đổ Bộ Zombie. Cho Anh Hùng hấp thụ trong Tổ Đội [H] để tăng vĩnh viễn +4 Công & +16 HP!',
  },
  chassis_blueprint: {
    id: 'chassis_blueprint',
    name: 'Bản Thiết Kế Khung Gầm',
    category: 'blueprint',
    stackLimit: 99,
    spriteId: 'item_blueprint',
    description: 'Bản vẽ quý hiếm rơi từ Boss Trạm thu phí & Rương Vàng để tiến hóa xe.',
  },
};

export const ITEM_LIST = Object.values(ITEMS);
