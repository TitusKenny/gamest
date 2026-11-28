import type { HeroRole } from '../sim/types';

export interface HeroVisualDef {
  skin: string;
  hair: string;
  outfit: string;
  accent: string;
  gear: 'visor' | 'goggles' | 'helmet' | 'bandana' | 'cap' | 'hood';
}

export interface HeroTemplateDef {
  id: string;
  name: string;
  role: HeroRole;
  roleLabel: string;
  spriteId: string;
  visual: HeroVisualDef;
  baseMaxHp: number;
  baseAttack: number;
  skillName: string;
  skillShort: string;
  skillDescription: string;
  passiveBonus: {
    autoRepairPerSec?: number;
    craftDiscount?: number;
    consumableBoost?: number;
    hungerDecayReduction?: number;
    rareLootBonus?: number;
    ramDefenseBonus?: number;
    fireRateBonus?: number;
  };
}

export const HERO_TEMPLATES: Record<string, HeroTemplateDef> = {
  leader_minh: {
    id: 'leader_minh',
    name: 'Minh (Đội Trưởng)',
    role: 'vanguard',
    roleLabel: 'Chiến Binh',
    spriteId: 'hero_vanguard',
    visual: { skin: '#f1c29b', hair: '#1f232e', outfit: '#3b5998', accent: '#e0b453', gear: 'bandana' },
    baseMaxHp: 125,
    baseAttack: 14,
    skillName: 'Ý Chí Sinh Tồn',
    skillShort: '🛡 -15% sát thương va chạm',
    skillDescription: 'Giảm 15% sát thương va chạm và tăng sức bền toàn đội.',
    passiveBonus: { ramDefenseBonus: 0.15 },
  },
  marksman_linh: {
    id: 'marksman_linh',
    name: 'Linh (Xạ Thủ)',
    role: 'marksman',
    roleLabel: 'Xạ Thủ',
    spriteId: 'hero_marksman',
    visual: { skin: '#f5cfa8', hair: '#5c2c2c', outfit: '#2f4f4f', accent: '#7ae59b', gear: 'visor' },
    baseMaxHp: 90,
    baseAttack: 21,
    skillName: 'Bắn Tỉa Xa Lộ',
    skillShort: '🎯 Bắn tỉa · +15% tốc bắn',
    skillDescription: 'Bắn hỗ trợ tốc độ cao từ xe vào quái vật & Boss.',
    passiveBonus: { fireRateBonus: 0.15 },
  },
  mechanic_tuan: {
    id: 'mechanic_tuan',
    name: 'Tuấn (Thợ Máy)',
    role: 'mechanic',
    roleLabel: 'Thợ Cơ Khí',
    spriteId: 'hero_mechanic',
    visual: { skin: '#e6b48a', hair: '#2b241d', outfit: '#8c5319', accent: '#ffd166', gear: 'goggles' },
    baseMaxHp: 105,
    baseAttack: 12,
    skillName: 'Bàn Tay Vàng',
    skillShort: '🔧 +0.6 bền/s · -15% giá độ',
    skillDescription: 'Tự sửa +0.6 Độ bền xe/giây và giảm 15% nguyên liệu chế tạo.',
    passiveBonus: { autoRepairPerSec: 0.6, craftDiscount: 0.15 },
  },
  medic_hoa: {
    id: 'medic_hoa',
    name: 'Hoa (Bác Sĩ)',
    role: 'medic_chef',
    roleLabel: 'Bác Sĩ / Bếp',
    spriteId: 'hero_medic',
    visual: { skin: '#f7d5b5', hair: '#231f20', outfit: '#d8e4f5', accent: '#e04f5f', gear: 'cap' },
    baseMaxHp: 95,
    baseAttack: 10,
    skillName: 'Khẩu Phần Dã Chiến',
    skillShort: '❤ +25% hồi · -15% đói',
    skillDescription: 'Tăng 25% hiệu quả đồ ăn/nước/thuốc và giảm 15% hao đói đội.',
    passiveBonus: { consumableBoost: 0.25, hungerDecayReduction: 0.15 },
  },
  scout_khanh: {
    id: 'scout_khanh',
    name: 'Khánh (Trinh Sát)',
    role: 'scout',
    roleLabel: 'Trinh Sát',
    spriteId: 'hero_scout',
    visual: { skin: '#e8bc96', hair: '#3d352e', outfit: '#465c3b', accent: '#4de6b8', gear: 'hood' },
    baseMaxHp: 95,
    baseAttack: 16,
    skillName: 'Mắt Diều Hâu',
    skillShort: '📦 +20% tỉ lệ rương hiếm',
    skillDescription: 'Tăng +20% tỉ lệ nhặt đồ hiếm và rương bậc cao.',
    passiveBonus: { rareLootBonus: 0.2 },
  },
  marksman_bao: {
    id: 'marksman_bao',
    name: 'Bảo (Đặc Nhiệm)',
    role: 'marksman',
    roleLabel: 'Xạ Thủ',
    spriteId: 'hero_marksman',
    visual: { skin: '#d9a47c', hair: '#1a1c24', outfit: '#2b303a', accent: '#ff9f43', gear: 'helmet' },
    baseMaxHp: 110,
    baseAttack: 25,
    skillName: 'Hỏa Lực Áp Chế',
    skillShort: '🎯 Công lớn · +20% tốc bắn',
    skillDescription: 'Bắn hỗ trợ sát thương cao vào quái và Boss Trạm thu phí.',
    passiveBonus: { fireRateBonus: 0.2 },
  },
  vanguard_hung: {
    id: 'vanguard_hung',
    name: 'Hùng (Thiết Giáp)',
    role: 'vanguard',
    roleLabel: 'Chiến Binh',
    spriteId: 'hero_vanguard',
    visual: { skin: '#cfa078', hair: '#1d1e24', outfit: '#4a4e5c', accent: '#ff4757', gear: 'helmet' },
    baseMaxHp: 150,
    baseAttack: 19,
    skillName: 'Lá Chắn Sắt',
    skillShort: '🛡 -20% sát thương va chạm',
    skillDescription: 'Giảm 20% sát thương va chạm và bảo vệ xe khi bị quái bám.',
    passiveBonus: { ramDefenseBonus: 0.2 },
  },
  mechanic_dat: {
    id: 'mechanic_dat',
    name: 'Đạt (Kỹ Sư Điện)',
    role: 'mechanic',
    roleLabel: 'Thợ Cơ Khí',
    spriteId: 'hero_mechanic',
    visual: { skin: '#ecc19c', hair: '#2e2b29', outfit: '#1e5078', accent: '#4de6b8', gear: 'goggles' },
    baseMaxHp: 100,
    baseAttack: 14,
    skillName: 'Mạch Năng Lượng',
    skillShort: '🔧 +0.8 bền/s · -12% giá độ',
    skillDescription: 'Bảo trì khung xe nhanh chóng và tối ưu linh kiện điện tử.',
    passiveBonus: { autoRepairPerSec: 0.8, craftDiscount: 0.12 },
  },
  medic_vy: {
    id: 'medic_vy',
    name: 'Vy (Đầu Bếp Xa Lộ)',
    role: 'medic_chef',
    roleLabel: 'Bác Sĩ / Bếp',
    spriteId: 'hero_medic',
    visual: { skin: '#f7d2b0', hair: '#7a3e2e', outfit: '#8f3d4c', accent: '#ffe066', gear: 'bandana' },
    baseMaxHp: 100,
    baseAttack: 11,
    skillName: 'Nồi Súp Tận Thế',
    skillShort: '🍖 +30% hồi · -20% đói',
    skillDescription: 'Chế biến khẩu phần cực tiết kiệm cho tổ đội đông người.',
    passiveBonus: { consumableBoost: 0.3, hungerDecayReduction: 0.2 },
  },
  scout_trang: {
    id: 'scout_trang',
    name: 'Trang (Thợ Săn Rương)',
    role: 'scout',
    roleLabel: 'Trinh Sát',
    spriteId: 'hero_scout',
    visual: { skin: '#f2c9a5', hair: '#2c2238', outfit: '#5a3d6e', accent: '#ffd166', gear: 'visor' },
    baseMaxHp: 95,
    baseAttack: 17,
    skillName: 'Đánh Hơi Kho Báu',
    skillShort: '📦 +25% rương hiếm · +10% bắn',
    skillDescription: 'Phát hiện rương Bạc/Vàng và hỗ trợ bắn tỉa chuẩn xác.',
    passiveBonus: { rareLootBonus: 0.25, fireRateBonus: 0.1 },
  },
  marksman_long: {
    id: 'marksman_long',
    name: 'Long (Pháo Thủ)',
    role: 'marksman',
    roleLabel: 'Xạ Thủ',
    spriteId: 'hero_marksman',
    visual: { skin: '#dfb189', hair: '#30241c', outfit: '#5c2c24', accent: '#ff6b6b', gear: 'bandana' },
    baseMaxHp: 115,
    baseAttack: 27,
    skillName: 'Mưa Đạn Tháp Pháo',
    skillShort: '💥 Công cực mạnh · +22% tốc bắn',
    skillDescription: 'Chuyên gia vận hành súng máy & pháo nặng hạ gục Boss.',
    passiveBonus: { fireRateBonus: 0.22 },
  },
  vanguard_nhi: {
    id: 'vanguard_nhi',
    name: 'Nhi (Nữ Kiếm Sĩ)',
    role: 'vanguard',
    roleLabel: 'Chiến Binh',
    spriteId: 'hero_vanguard',
    visual: { skin: '#f5d0b0', hair: '#1c2436', outfit: '#26384d', accent: '#4cc9f0', gear: 'hood' },
    baseMaxHp: 135,
    baseAttack: 22,
    skillName: 'Chém Xuyên Vây',
    skillShort: '⚔ Công cao · -18% sát thương',
    skillDescription: 'Đánh chặn quái áp sát cực nhanh và bảo vệ thân xe.',
    passiveBonus: { ramDefenseBonus: 0.18 },
  },
};

export const RECRUITABLE_HERO_IDS = Object.keys(HERO_TEMPLATES).filter((id) => id !== 'leader_minh');
