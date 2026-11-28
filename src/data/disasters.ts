import type { DisasterType } from '../sim/types';

export interface DisasterDef {
  type: DisasterType;
  name: string;
  warningText: string;
  durationSec: number;
  energyShieldDrainPerSec: number;
  warmthDrainPerSec: number;
  thirstMultiplier: number;
  durabilityDrainPerSec: number;
  visibilityPenalty: number; // 0..0.85
  extraMonsterWave: boolean;
}

export const DISASTERS: Record<Exclude<DisasterType, 'none'>, DisasterDef> = {
  extreme_blizzard: {
    type: 'extreme_blizzard',
    name: 'Cực Hàn Băng Giá (-60°C)',
    warningText: 'CẢNH BÁO SIÊU THIÊN TAI: Cực Hàn Băng Giá sắp ập tới! Chuẩn bị Năng lượng bật Sưởi!',
    durationSec: 40,
    energyShieldDrainPerSec: 1.5,
    warmthDrainPerSec: 4.2,
    thirstMultiplier: 1.0,
    durabilityDrainPerSec: 0.25,
    visibilityPenalty: 0.35,
    extraMonsterWave: false,
  },
  extreme_heatwave: {
    type: 'extreme_heatwave',
    name: 'Cực Nhiệt Thiêu Đốt (+65°C)',
    warningText: 'CẢNH BÁO SIÊU THIÊN TAI: Cực Nhiệt Thiêu Đốt! Chuẩn bị Nước và Năng lượng bật Làm Mát!',
    durationSec: 38,
    energyShieldDrainPerSec: 1.6,
    warmthDrainPerSec: 0,
    thirstMultiplier: 3.0,
    durabilityDrainPerSec: 0.4,
    visibilityPenalty: 0.15,
    extraMonsterWave: false,
  },
  extreme_acid_storm: {
    type: 'extreme_acid_storm',
    name: 'Bão Mưa Axit Cấp S',
    warningText: 'CẢNH BÁO SIÊU THIÊN TAI: Bão Mưa Axit Cấp S! Bật Khiên Năng Lượng hoặc dùng Bộ Sửa Xe!',
    durationSec: 36,
    energyShieldDrainPerSec: 1.8,
    warmthDrainPerSec: 0.8,
    thirstMultiplier: 1.1,
    durabilityDrainPerSec: 2.8,
    visibilityPenalty: 0.3,
    extraMonsterWave: false,
  },
  blackout_blood_moon: {
    type: 'blackout_blood_moon',
    name: 'Bão Cát Bóng Tối & Huyết Nguyệt',
    warningText: 'CẢNH BÁO SIÊU THIÊN TAI: Huyết Nguyệt Triều Cường! Bật Đèn Pha & chuẩn bị chiến đấu!',
    durationSec: 42,
    energyShieldDrainPerSec: 1.4,
    warmthDrainPerSec: 1.2,
    thirstMultiplier: 1.3,
    durabilityDrainPerSec: 0.5,
    visibilityPenalty: 0.78,
    extraMonsterWave: true,
  },
};

export const DISASTER_TYPES: Array<Exclude<DisasterType, 'none'>> = [
  'extreme_blizzard',
  'extreme_heatwave',
  'extreme_acid_storm',
  'blackout_blood_moon',
];
