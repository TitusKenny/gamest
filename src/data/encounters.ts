import type { ItemStack } from '../sim/types';

export interface EncounterOutcomeDef {
  weight: number;
  logText: string;
  tone: 'info' | 'good' | 'warn' | 'danger';
  delta?: {
    hp?: number;
    hunger?: number;
    thirst?: number;
    fuel?: number;
    energy?: number;
    durability?: number;
  };
  grantItems?: ItemStack[];
  recruitOfferedHero?: boolean;
}

export interface EncounterChoiceDef {
  id: string;
  label: string;
  requiredItem?: ItemStack;
  outcomes: EncounterOutcomeDef[];
}

export interface EncounterDef {
  id: string;
  mapLabel: string;
  title: string;
  description: string;
  minDay: number;
  isHeroRescue?: boolean;
  choices: EncounterChoiceDef[];
}

export const ENCOUNTERS: Record<string, EncounterDef> = {
  sos_hero_rescue: {
    id: 'sos_hero_rescue',
    mapLabel: 'SOS ANH HÙNG',
    title: 'Tín Hiệu SOS — Anh Hùng Mắc Kẹt',
    description:
      'Một người sống sót có kỹ năng chiến đấu đang bị cô lập trên nóc xe hỏng ven cao tốc và vẫy pháo sáng cầu cứu!',
    minDay: 1,
    isHeroRescue: true,
    choices: [
      {
        id: 'recruit',
        label: 'Dừng xe giải cứu & Chiêu mộ vào tổ đội',
        outcomes: [
          {
            weight: 100,
            logText: 'Giải cứu thành công! Anh hùng mới đã gia nhập tổ đội của bạn.',
            tone: 'good',
            delta: { fuel: -4 },
            recruitOfferedHero: true,
          },
        ],
      },
      {
        id: 'give_supply',
        label: 'Ném tiếp tế và chạy tiếp (Nhận quà cảm ơn)',
        outcomes: [
          {
            weight: 100,
            logText: 'Họ ném lại một túi linh kiện cảm ơn rồi rút vào tòa nhà ven đường.',
            tone: 'info',
            grantItems: [
              { itemId: 'electronics', quantity: 2 },
              { itemId: 'battery_pack', quantity: 1 },
            ],
          },
        ],
      },
    ],
  },
  abandoned_gas_station: {
    id: 'abandoned_gas_station',
    mapLabel: 'CÂY XĂNG',
    title: 'Trạm Xăng Bỏ Hoang',
    description:
      'Một trạm xăng đổ nát bên lề cao tốc. Bồn chứa ngầm có thể vẫn còn nhiên liệu, nhưng bên trong tối om.',
    minDay: 1,
    choices: [
      {
        id: 'pump_fuel',
        label: 'Bơm xăng trực tiếp đầy bình + lấy can dự phòng (Rủi ro gặp quái)',
        outcomes: [
          {
            weight: 70,
            logText: 'Bơm thẳng +45 Xăng vào bình, thêm 2 Can Xăng & 2 Nước Lọc từ quầy trạm!',
            tone: 'good',
            delta: { fuel: 45 },
            grantItems: [
              { itemId: 'fuel_can', quantity: 2 },
              { itemId: 'water_bottle', quantity: 2 },
            ],
          },
          {
            weight: 30,
            logText: 'Bị Zombie phục kích lúc bơm xăng! Vẫn nạp được +25 Xăng & 1 Can Xăng nhưng đội bị thương.',
            tone: 'warn',
            delta: { hp: -14, fuel: 25 },
            grantItems: [{ itemId: 'fuel_can', quantity: 1 }],
          },
        ],
      },
      {
        id: 'skip',
        label: 'Quá nguy hiểm, chạy thẳng qua',
        outcomes: [
          {
            weight: 100,
            logText: 'Bạn giữ nguyên tốc độ vượt qua trạm xăng an toàn.',
            tone: 'info',
          },
        ],
      },
    ],
  },
  wandering_trader: {
    id: 'wandering_trader',
    mapLabel: 'THƯƠNG NHÂN',
    title: 'Thương Nhân Lưu Động Trên Cao Tốc',
    description:
      'Một chiếc xe buýt thương nhân nhấp nháy đèn xanh: "Có tinh hạch hay phế liệu không? Đổi vật tư xịn ngay!"',
    minDay: 1,
    choices: [
      {
        id: 'trade_scrap_for_fuel',
        label: 'Đổi 4 Sắt Phế Liệu -> 2 Can Xăng + 2 Pin',
        requiredItem: { itemId: 'scrap_metal', quantity: 4 },
        outcomes: [
          {
            weight: 100,
            logText: 'Giao dịch thành công! Kho xe đầy ắp xăng và pin năng lượng.',
            tone: 'good',
            grantItems: [
              { itemId: 'fuel_can', quantity: 2 },
              { itemId: 'battery_pack', quantity: 2 },
            ],
          },
        ],
      },
      {
        id: 'trade_core_for_blueprint',
        label: 'Đổi 3 Tinh Hạch -> 1 Bản Thiết Kế Khung Gầm',
        requiredItem: { itemId: 'monster_core', quantity: 3 },
        outcomes: [
          {
            weight: 100,
            logText: 'Thương nhân trao cho bạn 1 Bản Thiết Kế Khung Gầm quý hiếm!',
            tone: 'good',
            grantItems: [{ itemId: 'chassis_blueprint', quantity: 1 }],
          },
        ],
      },
      {
        id: 'leave',
        label: 'Chào tạm biệt và đi tiếp',
        outcomes: [
          {
            weight: 100,
            logText: 'Bạn vẫy tay chào đoàn thương nhân rồi tiếp tục hành trình.',
            tone: 'info',
          },
        ],
      },
    ],
  },
  military_convoy: {
    id: 'military_convoy',
    mapLabel: 'ĐOÀN QUÂN SỰ',
    title: 'Đoàn Xe Quân Sự Bỏ Lại',
    description:
      'Hai chiếc xe bọc thép quân đội bị lật chắn bên lề đường. Khả năng cao có Tấm Hợp Kim và Lõi Năng Lượng.',
    minDay: 2,
    choices: [
      {
        id: 'pry_open',
        label: 'Phá khóa khoang chở hàng (Tốn 10 Năng lượng)',
        outcomes: [
          {
            weight: 75,
            logText: 'Mở khoang thành công! Thu được Tấm Hợp Kim, Lõi Năng Lượng và Túi Y Tế.',
            tone: 'good',
            delta: { energy: -10 },
            grantItems: [
              { itemId: 'alloy_plate', quantity: 3 },
              { itemId: 'energy_core', quantity: 1 },
              { itemId: 'medkit', quantity: 1 },
            ],
          },
          {
            weight: 25,
            logText: 'Còi báo động kích hoạt! Thu được 2 Tấm Hợp Kim nhưng xe bị va quệt lúc rút lui.',
            tone: 'warn',
            delta: { energy: -10, durability: -15 },
            grantItems: [{ itemId: 'alloy_plate', quantity: 2 }],
          },
        ],
      },
      {
        id: 'scavenge_outside',
        label: 'Chỉ nhặt nhanh phế liệu bên ngoài',
        outcomes: [
          {
            weight: 100,
            logText: 'Nhặt nhanh được ít Sắt Phế Liệu và Đồ Hộp an toàn.',
            tone: 'info',
            grantItems: [
              { itemId: 'scrap_metal', quantity: 3 },
              { itemId: 'canned_food', quantity: 1 },
            ],
          },
        ],
      },
    ],
  },
  locked_vault: {
    id: 'locked_vault',
    mapLabel: 'KÉT QUÂN SỰ',
    title: 'Rương Két Sắt Khóa Điện Tử',
    description:
      'Một thùng tiếp tế quân sự rơi từ trên không còn nguyên niêm phong điện tử.',
    minDay: 1,
    choices: [
      {
        id: 'hack_vault',
        label: 'Dùng 1 Linh Kiện Điện Tử giải mã khóa',
        requiredItem: { itemId: 'electronics', quantity: 1 },
        outcomes: [
          {
            weight: 100,
            logText: 'Giải mã thành công! Nhận khẩu phần nóng, Tấm Hợp Kim và Lõi Năng Lượng!',
            tone: 'good',
            grantItems: [
              { itemId: 'hot_ration', quantity: 2 },
              { itemId: 'alloy_plate', quantity: 2 },
              { itemId: 'energy_core', quantity: 1 },
            ],
          },
        ],
      },
      {
        id: 'force_open',
        label: 'Cạy thô bằng xà beng (Tốn Đói/Khát)',
        outcomes: [
          {
            weight: 60,
            logText: 'Cạy được nắp két! Thu được 2 Can Xăng và 2 Nước Lọc.',
            tone: 'good',
            delta: { hunger: -8, thirst: -10 },
            grantItems: [
              { itemId: 'fuel_can', quantity: 2 },
              { itemId: 'water_bottle', quantity: 2 },
            ],
          },
          {
            weight: 40,
            logText: 'Khóa phát nổ nhẹ làm xước xe, chỉ vớt được 2 Sắt Phế Liệu.',
            tone: 'danger',
            delta: { durability: -12, hunger: -6 },
            grantItems: [{ itemId: 'scrap_metal', quantity: 2 }],
          },
        ],
      },
    ],
  },
  highway_ambush: {
    id: 'highway_ambush',
    mapLabel: 'TRẠM CƯỚP',
    title: 'Rào Chắn Phục Kích Trên Cao Tốc',
    description:
      'Một nhóm kẻ cướp tận thế dựng rào chắn gỗ giữa đường đòi nộp đồ ăn nếu muốn đi qua.',
    minDay: 1,
    choices: [
      {
        id: 'ram_through',
        label: 'Nhấn ga tông thẳng xuyên rào chắn!',
        outcomes: [
          {
            weight: 70,
            logText: 'Húc tan rào chắn! Kẻ cướp bỏ chạy tán loạn, rơi lại 1 Can Xăng và 3 Sắt Phế Liệu.',
            tone: 'good',
            delta: { durability: -10, fuel: -6 },
            grantItems: [
              { itemId: 'fuel_can', quantity: 1 },
              { itemId: 'scrap_metal', quantity: 3 },
            ],
          },
          {
            weight: 30,
            logText: 'Vượt qua được nhưng rào gai cào mạnh vào gầm xe.',
            tone: 'warn',
            delta: { durability: -22, fuel: -8 },
          },
        ],
      },
      {
        id: 'pay_toll',
        label: 'Ném 1 Đồ Hộp để đi qua êm thấm',
        requiredItem: { itemId: 'canned_food', quantity: 1 },
        outcomes: [
          {
            weight: 100,
            logText: 'Chúng mở rào cho xe bạn lăn bánh qua an toàn.',
            tone: 'info',
          },
        ],
      },
    ],
  },
  abandoned_town: {
    id: 'abandoned_town',
    mapLabel: 'THỊ TRẤN',
    title: 'Thị Trấn Bỏ Hoang Ven Cao Tốc (Map Nhỏ)',
    description:
      'Một thị trấn nhỏ hoang tàn có siêu thị, hiệu thuốc và xưởng cơ khí. Bạn có muốn dừng xe vào lục soát không?',
    minDay: 1,
    choices: [
      {
        id: 'loot_supermarket',
        label: 'Vào Siêu Thị tìm Đồ ăn & Nước uống',
        outcomes: [
          {
            weight: 75,
            logText: 'Lục soát siêu thị thành công! Thu được Đồ Hộp, Nước Lọc và Pin Năng Lượng.',
            tone: 'good',
            delta: { fuel: -4 },
            grantItems: [
              { itemId: 'canned_food', quantity: 2 },
              { itemId: 'water_bottle', quantity: 2 },
              { itemId: 'battery_pack', quantity: 1 },
            ],
          },
          {
            weight: 25,
            logText: 'Gặp nhóm Zombie trong siêu thị! Chạy thoát mang theo 2 Đồ Hộp nhưng xây xát nhẹ.',
            tone: 'warn',
            delta: { hp: -10, fuel: -4 },
            grantItems: [{ itemId: 'canned_food', quantity: 2 }],
          },
        ],
      },
      {
        id: 'loot_garage',
        label: 'Vào Xưởng Cơ Khí tìm Phế liệu & Linh kiện',
        outcomes: [
          {
            weight: 80,
            logText: 'Vớ bở tại xưởng cơ khí! Thu được Sắt Phế Liệu, Linh Kiện và Bộ Sửa Xe.',
            tone: 'good',
            delta: { fuel: -4 },
            grantItems: [
              { itemId: 'scrap_metal', quantity: 5 },
              { itemId: 'electronics', quantity: 2 },
              { itemId: 'repair_kit', quantity: 1 },
            ],
          },
          {
            weight: 20,
            logText: 'Xưởng bị sập một góc, chỉ vớt được 3 Sắt Phế Liệu.',
            tone: 'warn',
            delta: { durability: -8 },
            grantItems: [{ itemId: 'scrap_metal', quantity: 3 }],
          },
        ],
      },
      {
        id: 'skip_town',
        label: 'Bỏ qua thị trấn, đi tiếp trên cao tốc',
        outcomes: [
          {
            weight: 100,
            logText: 'Bạn lái xe lướt qua thị trấn bỏ hoang an toàn.',
            tone: 'info',
          },
        ],
      },
    ],
  },
  rest_stop_camp: {
    id: 'rest_stop_camp',
    mapLabel: '🏕 TRẠM NGHỈ',
    title: 'Trạm Nghỉ & Tiếp Tế Cao Tốc',
    description:
      'Một trạm dừng chân còn bếp dã chiến, bồn xăng và tủ sạc dự phòng. Chọn trạng thái bạn muốn bổ sung ngay cho xe & tổ đội:',
    minDay: 1,
    choices: [
      {
        id: 'refill_food_water',
        label: '🍖💧 Nghỉ ăn uống & sưởi ấm (+45 Đói, +45 Khát, +40 Thân nhiệt, +20 HP)',
        outcomes: [
          {
            weight: 100,
            logText: 'Cả đội ăn uống no nê, uống nước sạch và sưởi ấm đầy đủ!',
            tone: 'good',
            delta: { hunger: 45, thirst: 45, hp: 20 },
          },
        ],
      },
      {
        id: 'refill_fuel_repair',
        label: '⛽🔧 Bơm đầy Xăng & Kiểm tra xe (+45 Xăng, +25 Độ bền)',
        outcomes: [
          {
            weight: 100,
            logText: 'Nạp thẳng +45 Xăng vào bình và siết lại khung xe (+25 Độ bền)!',
            tone: 'good',
            delta: { fuel: 45, durability: 25 },
          },
        ],
      },
      {
        id: 'refill_energy',
        label: '⚡ Sạc đầy Ắc quy & Nhặt vật liệu (+50 Năng lượng, +3 Sắt)',
        outcomes: [
          {
            weight: 100,
            logText: 'Sạc nhanh +50 Năng lượng vào hệ thống điện và gom thêm 3 Sắt Phế Liệu!',
            tone: 'good',
            delta: { energy: 50 },
            grantItems: [{ itemId: 'scrap_metal', quantity: 3 }],
          },
        ],
      },
    ],
  },
};

export const ENCOUNTER_IDS = Object.keys(ENCOUNTERS);
