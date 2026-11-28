export interface StorySlide {
  chapter: string;
  title: string;
  icon: string;
  accentColor: string;
  paragraphs: string[];
  highlightTip: string;
}

export const INTRO_STORY_SLIDES: StorySlide[] = [
  {
    chapter: 'CHƯƠNG I · 00:00 NGÀY ĐẦU TIÊN',
    title: 'ĐẠI DỊCH CHUYỂN CAO TỐC',
    icon: '🌩',
    accentColor: '#ff6b6b',
    paragraphs: [
      'Năm 2039, bầu trời toàn cầu xé toạc bởi một vết nứt không gian mang tên "Màn Sương Dị Biến". Chỉ trong một đêm, toàn bộ nhân loại bị cuốn vào Con Đường Cao Tốc Vô Tận.',
      'Thành phố đổ nát, mạng lưới điện sụp đổ. Ngoài kia là bầy Zombie biến dị, những kẻ cướp xa lộ hung hãn và các con Boss khổng lồ án ngữ ở từng trạm thu phí.',
    ],
    highlightTip: '⚠ Thế giới cũ đã kết thúc. Luật chơi duy nhất bây giờ là chạy về phía trước để sống sót.',
  },
  {
    chapter: 'CHƯƠNG II · CHIẾC Ô TÔ CŨ KỸ',
    title: 'HỆ THỐNG TIẾN HÓA PHƯƠNG TIỆN',
    icon: '🚗',
    accentColor: '#ffd166',
    paragraphs: [
      'Khi tỉnh dậy trên làn đường nứt nẻ, tài sản duy nhất của bạn là một chiếc Ô Tô Con cũ kỹ, bình xăng vơi dần và một bảng điều khiển phát sáng kỳ lạ: Hệ Thống Tiến Hóa Khung Gầm 6 Cấp.',
      'Thu thập phế liệu, độ từng linh kiện (Động cơ, Tháp pháo, Giáp gai, Pin mặt trời...) rồi Tiến Hóa Khung Gầm từ Ô Tô Cũ lên Bán Tải, Xe Tải, Xe Bus, Chiến Xa và cuối cùng là Pháo Đài Di Động Tận Thế.',
    ],
    highlightTip: '🔧 Mở Xưởng Độ Xe [U] để nâng linh kiện & tiến hóa xe mở thêm ghế chiêu mộ Anh Hùng.',
  },
  {
    chapter: 'CHƯƠNG III · QUY LUẬT SINH TỒN',
    title: 'SIÊU THIÊN TAI & BẢN ĐỒ TRUYỀN THUYẾT',
    icon: '🗺',
    accentColor: '#4de6b8',
    paragraphs: [
      'Mỗi 1.5 km là một Ngã Rẽ định mệnh (Dễ · Vừa · Khó). Tuyến đường càng hiểm trở, cơ hội mở ra các Bản Đồ Lớn (mỗi 3 km) phẩm chất Sử Thi, Huyền Thoại hay Truyền Thuyết càng cao.',
      'Nhưng hãy đặc biệt cẩn trọng với 4 Siêu Thiên Tai: Cực Hàn, Cực Nhiệt, Mưa Axit và Huyết Nguyệt. Khi Siêu Thiên Tai ập đến, tuyệt đối KHÔNG THỂ rời xe lục soát — hãy bật Khiên Năng Lượng [K] và cầm cự chờ trời quang!',
    ],
    highlightTip: '🔒 Trong Siêu Thiên Tai: giữ kín cửa xe, bật Khiên [K] và Máy Phát [G] khi cần sạc pin.',
  },
  {
    chapter: 'CHƯƠNG IV · XUẤT PHÁT',
    title: 'ĐỘI TRƯỞNG MINH LÊN ĐƯỜNG',
    icon: '🔥',
    accentColor: '#ffae2b',
    paragraphs: [
      'Đội trưởng Minh siết chặt vô lăng, tiếng động cơ gầm nhẹ vang lên giữa màn sương sớm. Tín hiệu SOS từ những người sống sót khác đang chập chờn phía chân trời.',
      'Hãy quản lý từng giọt xăng, từng viên pin, chiêu mộ đồng đội tinh nhuệ và viết nên huyền thoại sinh tồn của riêng bạn trên Con Đường Cao Tốc Vô Tận!',
    ],
    highlightTip: '🚀 Mẹo: Xe tự động chạy khi còn xăng · [W/S] né vật cản · [1–8] dùng kỹ năng tổ đội.',
  },
];
