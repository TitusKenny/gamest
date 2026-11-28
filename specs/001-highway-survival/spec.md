# Feature Specification: Highway Apocalypse Survival (Toàn Dân Sinh Tồn Trên Đường Cao Tốc)

**Feature Branch**: `001-highway-survival`

**Created**: 2026-11-28

**Status**: Updated Draft (v2 — Monsters, Hero Squad & 6-Tier Modular Vehicle Evolution)

**Input**: User description: "tôi tính tạo 1 game có thể xử lý như game pixel , hình ảnh như game pixel , game web , đây là game sinh tồn, như trong các phim sinh tồn trên youtube , sinh tồn tận thế, toàn dân sinh tồn trên đường cao tốc chẳng hạn." + bổ sung: "có thêm quái vật, nhân vật anh hùng, hợp tổ đội; nâng cấp xe nhiều cấp, nâng theo từng linh kiện trang bị gắn thêm vào rồi tiến cấp thành xe to hơn từ ô tô -> xe bus -> ... -> pháo đài di động."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Lái xe trên đường cao tốc vô tận, Né/Tông quái & Nhặt rương tiếp tế (Priority: P1)

Người chơi mở game trên trình duyệt web và bắt đầu cuộc hành trình sinh tồn trên con đường cao tốc tận thế vô tận theo đồ họa pixel-art sắc nét (`480x270`). Người chơi điều khiển phương tiện tiến về phía trước, chuyển làn né chướng ngại vật, quản lý các chỉ số sinh tồn cốt lõi (**Máu đội**, **Đói**, **Khát**, **Xăng**, **Năng lượng/Điện**, **Độ bền xe**), nhặt **Rương Tiếp Tế** (Gỗ, Sắt, Bạc, Vàng) ven đường để bổ sung liên tục vật tư (đồ ăn, nước, xăng, pin năng lượng, phế liệu, bản thiết kế), và cảnh giác với các **đợt quái vật tấn công định kỳ** (lâu lâu tập kích trên đường hoặc bám đuôi xe).

**Why this priority**: Đây là vòng lặp cốt lõi (Core Loop) kết hợp lái xe sinh tồn + chiến đấu nhẹ + nhặt rương. Hoàn thành P1 tạo ra ngay bản MVP chơi được trên trình duyệt.

**Independent Test**: Bắt đầu lượt chơi mới, lái xe đi 5 km, né/húc ít nhất 2 quái vật, mở 2 rương tiếp tế, sử dụng đồ ăn/nước/xăng trong túi đồ và xác nhận các chỉ số cập nhật chính xác; game kết thúc khi toàn đội mất hết máu.

**Acceptance Scenarios**:

1. **Given** người chơi ở màn hình chính, **When** nhấn "Bắt đầu sinh tồn", **Then** game khởi tạo Xe Cấp 1 (Ô tô con cũ) với 1 Nhân vật chính (Đội trưởng), đầy đủ chỉ số, đường cao tốc pixel-art chạy mượt ở 60 FPS và bắt đầu tính km + Ngày 1.
2. **Given** xe đang di chuyển trên cao tốc, **When** thời gian trôi qua, **Then** quãng đường tăng, Xăng giảm theo vận tốc, Đói và Khát của tổ đội giảm dần; khi Xăng về 0 xe tự dừng lại cho đến khi nạp thêm xăng.
3. **Given** một Rương Tiếp Tế xuất hiện ở lề đường, **When** người chơi giảm tốc/dừng gần rương và nhấn `E` (hoặc click nút tương tác), **Then** rương mở ra theo bảng loot của bậc rương, cộng vật phẩm vào kho xe và ghi nhật ký sinh tồn.
4. **Given** quái vật xuất hiện trên làn xe đang chạy, **When** xe tông trực tiếp vào quái, **Then** quái nhận sát thương dựa theo vận tốc và chỉ số Cản trước/Giáp; nếu quái chưa chết hoặc xe không có cản gai, xe bị trừ Độ bền (và có thể gây sát thương cho đội nếu xe thủng giáp).

---

### User Story 2 - Độ từng linh kiện mô-đun & Tiến hóa khung gầm 6 cấp tới Pháo Đài Di Động (Priority: P2)

Người chơi không chỉ nâng cấp xe theo kiểu bấm 1 nút lên cấp cố định, mà nâng cấp theo **2 trục kết hợp**:
1. **Nâng cấp từng linh kiện/trang bị gắn vào xe (Modular Parts)**: Động cơ, Bình xăng, Giáp & Cản gai trước, Tháp pháo nóc xe, Khoang chứa hàng, Đèn pha & Radar quét rương. Mỗi linh kiện có nhiều bậc nâng cấp và **hiển thị trực tiếp thành chi tiết pixel gắn lên thân xe** (thấy cản gai trước mũi, súng trên nóc, giáp thép bên hông).
2. **Tiến hóa khung gầm (6 Cấp Chassis Evolution)**: Khi đạt đủ điều kiện linh kiện + Bản thiết kế + vật liệu, người chơi tiến hóa thân xe lên kích thước và sức chứa lớn hơn:
   - **Cấp 1**: Ô tô con cũ kỹ (2 ghế, 3 slot linh kiện)
   - **Cấp 2**: Xe Bán tải độ (3 ghế, 4 slot linh kiện)
   - **Cấp 3**: Xe Tải bọc thép (4 ghế, 5 slot linh kiện)
   - **Cấp 4**: Xe Bus sinh tồn (6 ghế, 6 slot linh kiện)
   - **Cấp 5**: Đầu kéo Chiến Xa / Heavy War Rig (7 ghế, 6 slot linh kiện bậc cao)
   - **Cấp 6**: Pháo Đài Di Động Tận Thế (8 ghế, full linh kiện tối thượng + tháp pháo đôi)

**Why this priority**: Cảm giác độ từng món phụ tùng lên xe rồi tiến hóa từ chiếc ô tô rách nát thành Xe Bus rồi Pháo Đài Di Động là linh hồn của thể loại sinh tồn đường cao tốc.

**Independent Test**: Chế tạo và lắp 1 Cản gai trước + 1 Tháp pháo lên xe Cấp 1; xác nhận sprite pixel trên canvas hiển thị thêm cản gai và tháp pháo, tháp pháo tự bắn quái trong tầm; sau đó tiến hóa khung gầm từ Cấp 1 lên Cấp 2 (Bán tải) và xác nhận thân xe đổi sprite lớn hơn, tăng số ghế tổ đội và ô kho đồ.

**Acceptance Scenarios**:

1. **Given** người chơi có đủ nguyên liệu nâng cấp một linh kiện (ví dụ: Tháp pháo Bậc 1), **When** nhấn "Lắp / Nâng cấp linh kiện", **Then** nguyên liệu bị trừ, chỉ số tương ứng tăng lên và sprite linh kiện được vẽ gắn lên thân xe trên canvas.
2. **Given** xe đã gắn Tháp pháo và có quái vật lọt vào tầm bắn, **When** game đang chạy, **Then** tháp pháo tự động nhắm bắn đạn pixel theo tốc độ bắn, gây sát thương và tiêu diệt quái vật kèm hiệu ứng nổ pixel và rơi phế liệu/tinh hạch.
3. **Given** xe đạt đủ yêu cầu nâng cấp khung gầm (số bậc linh kiện tối thiểu + vật liệu + bản thiết kế), **When** nhấn "Tiến hóa khung gầm", **Then** xe chuyển sang cấp khung gầm tiếp theo (từ Cấp 1 → 2 → 3 → 4 → 5 → 6), giữ nguyên các linh kiện đã lắp, mở thêm slot ghế ngồi và đổi sang sprite khung gầm mới lớn hơn.

---

### User Story 3 - Chiêu mộ Anh hùng, Hợp Tổ Đội & Chiến đấu Boss Quái Vật (Priority: P2)

Trên đường cao tốc, người chơi có thể gặp và chiêu mộ các **Nhân vật Anh hùng (Heroes)** bị mắc kẹt (từ sự kiện giải cứu, trạm tiếp tế, hoặc tín hiệu SOS) để **hợp tổ đội** (số lượng thành viên tối đa phụ thuộc số ghế của cấp xe). Mỗi Anh hùng có **Vai trò (Class)**, chỉ số riêng (Máu, Tấn công, Cấp độ) và **Kỹ năng bị động/chủ động** hỗ trợ cả xe:
- **Xạ thủ (Marksman)**: Bắn hỗ trợ từ cửa sổ/nóc xe vào quái vật, tăng sát thương hỏa lực.
- **Thợ cơ khí (Mechanic)**: Tự động sửa nhẹ độ bền xe theo thời gian và giảm 15% vật liệu chế tạo/nâng cấp.
- **Bác sĩ / Đầu bếp (Medic / Chef)**: Tăng hiệu quả hồi máu/đói/khát từ vật phẩm và hồi máu chậm cho tổ đội khi dừng nghỉ.
- **Trinh sát (Scout)**: Tăng tầm phát hiện rương/quái từ xa và tăng tỉ lệ rơi vật phẩm bậc cao.
- **Chiến binh cận chiến (Vanguard)**: Tăng sát thương bảo vệ xe khi quái bám thân xe và tăng tỉ lệ thắng trong sự kiện khám phá nguy hiểm.

Định kỳ ở các cột mốc quan trọng (ví dụ mỗi 10 km hoặc Trạm thu phí), xuất hiện **Quái Vật Tinh Anh / Boss Chặn Đường** đòi hỏi hỏa lực của tổ đội và trang bị xe để tiêu diệt, rơi ra Bản thiết kế tiến hóa xe và Rương Vàng.

**Why this priority**: Tạo chiều sâu RPG/chiến thuật tổ đội đúng chất phim sinh tồn tận thế — nâng cấp xe lên Xe Bus / Pháo đài có ý nghĩa trực tiếp vì mở thêm ghế để chiêu mộ đội hình anh hùng mạnh hơn.

**Independent Test**: Kích hoạt sự kiện giải cứu Anh hùng khi xe còn ghế trống, chiêu mộ thành công 1 Xạ thủ và 1 Thợ cơ khí; xác nhận tổ đội hiển thị 3 thành viên trên HUD/bảng Tổ đội, Xạ thủ tự động bắn quái trên đường, Thợ cơ khí hồi dần độ bền xe, và tiêu diệt được 1 Boss Trạm thu phí để nhận Bản thiết kế.

**Acceptance Scenarios**:

1. **Given** xe còn ghế trống (`squad.length < vehicle.seatCapacity`) và gặp sự kiện giải cứu Anh hùng, **When** người chơi chọn "Chiêu mộ vào tổ đội", **Then** Anh hùng gia nhập tổ đội, kích hoạt ngay kỹ năng bị động và xuất hiện trong danh sách Tổ đội.
2. **Given** xe đã đầy ghế, **When** gặp Anh hùng mới, **Then** hệ thống cho phép chọn "Thay thế thành viên hiện tại" hoặc "Từ chối / Nhận quà cảm ơn" thay vì lỗi tràn giới hạn.
3. **Given** trong tổ đội có Xạ thủ và có quái vật xuất hiện trong tầm, **When** đang di chuyển hoặc dừng xe, **Then** Xạ thủ tự động bắn đạn pixel tấn công quái và nhận kinh nghiệm (XP) khi hạ quái để lên cấp.
4. **Given** tổ đội có nhiều thành viên, **When** thời gian trôi qua, **Then** lượng tiêu thụ Đói/Khát tăng tương ứng theo quy mô đội (có giảm trừ từ kỹ năng Đầu bếp/Tiện nghi Cabin), tạo bài toán cân bằng tài nguyên sinh tồn.
5. **Given** người chơi tiến tới mốc Boss Trạm thu phí, **When** Boss xuất hiện với thanh máu riêng, **Then** tổ đội và tháp pháo giao chiến với Boss; khi hạ gục Boss, rớt Bản thiết kế tiến hóa xe + Rương Vàng.

---

### User Story 4 - Chu kỳ Ngày–Đêm, Thiên tai siêu cực, Đợt quái tấn công & Lưu tự động (Priority: P3)

Hành trình diễn ra theo chu kỳ **Ngày → Hoàng hôn → Đêm** với bảng màu pixel và hiệu ứng đèn pha. Nhịp game giữ đúng chất sinh tồn đường cao tốc: phần lớn thời gian người chơi lái xe, quản lý tài nguyên (Xăng + **Năng lượng**) và nhặt rương bổ sung vật tư; **lâu lâu sẽ có đợt quái vật tấn công** (cảnh báo trước kèm còi báo động) và định kỳ vài ngày sẽ giáng xuống **Thiên tai siêu cực** (có đồng hồ đếm ngược cảnh báo trước để người chơi chuẩn bị vật tư & năng lượng):
- **Cực Hàn Băng Giá (-60°C)**: Thân nhiệt đội tụt cực nhanh, phải bật hệ thống sưởi tiêu thụ **Năng lượng** và nâng cấp Cabin giữ nhiệt.
- **Cực Nhiệt Thiêu Đốt (+65°C)**: Khát nước tăng gấp 3 lần và nguy cơ quá nhiệt động cơ, phải bật làm mát tiêu thụ **Năng lượng** + uống nước liên tục.
- **Bão Mưa Axit Cấp S**: Bào mòn Độ bền xe rất nhanh nếu không có Giáp/Cabin chống axit hoặc Khiên năng lượng.
- **Bão Cát Bóng Tối / Huyết Nguyệt Triều Cường**: Tầm nhìn giảm gần như bằng 0 (bắt buộc bật Đèn pha + Radar tốn **Năng lượng**) kèm đợt quái vật hung hãn tấn công dồn dập.

Toàn bộ tiến trình (tổ đội, linh kiện xe, năng lượng, cấp khung gầm, kho đồ, ngày/km) được tự động lưu trên trình duyệt (`localStorage`).

**Why this priority**: Hoàn thiện vòng lặp sinh tồn dài hơi nhiều ngày, giúp người chơi có thể chơi tiếp tiến trình tiến hóa lên Pháo Đài Di Động qua nhiều phiên trên trình duyệt.

**Independent Test**: Chơi qua 1 chu kỳ Ngày–Đêm + 1 Thiên tai, tải lại trang (`F5`) và chọn "Tiếp tục hành trình"; xác nhận toàn bộ trạng thái đội hình anh hùng, bậc từng linh kiện xe, cấp khung gầm, túi đồ và ngày/km được khôi phục nguyên vẹn.

**Acceptance Scenarios**:

1. **Given** thời gian chuyển sang Ban đêm, **When** bật đèn pha (`L`), **Then** vùng sáng pixel mở rộng giúp phát hiện quái/rương sớm hơn nhưng tiêu hao thêm xăng.
2. **Given** Thiên tai kích hoạt (ví dụ: Mưa axit), **When** xe chưa đủ cấp Giáp/Cabin chống ăn mòn, **Then** hiệu ứng mưa pixel xuất hiện và độ bền xe giảm dần theo thời gian.
3. **Given** người chơi đang trong lượt chơi hợp lệ, **When** tải lại trang (`F5`), **Then** chọn "Tiếp tục hành trình" khôi phục chính xác 100% trạng thái tổ đội, xe, linh kiện và kho đồ.

---

### Edge Cases

- **Hết xăng giữa đường khi có quái bám theo**: Xe dừng lại, tháp pháo và tổ đội anh hùng vẫn tiếp tục chiến đấu phòng thủ; người chơi có thể dùng can xăng trong kho hoặc chọn "Cử trinh sát/đội đi lục soát khẩn cấp" (tốn Đói/Khát và có rủi ro gặp quái) để tìm xăng.
- **Một thành viên trong tổ đội tử trận (`hp === 0`)**: Thành viên đó rời khỏi đội (mất buff của họ), nhưng lượt chơi **chỉ Game Over khi toàn bộ tổ đội (hoặc Đội trưởng chính) tử trận**.
- **Chuyển tab trình duyệt**: Giới hạn `dt <= 100ms` và tự động Pause khi rời tab quá 2 giây để tránh bị quái cắn chết oan.
- **Dữ liệu lưu hỏng / khác `saveVersion`**: Bắt lỗi an toàn, thông báo gọn và cho phép bắt đầu lượt mới không crash.
- **Thay đổi kích thước màn hình**: Giữ nguyên tỉ lệ 16:9 và độ sắc nét pixel (`image-rendering: pixelated`).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống PHẢI hiển thị toàn bộ thế giới game bằng đồ họa pixel-art sắc nét ở độ phân giải ảo `480x270` (16:9), phóng to nearest-neighbor (`imageSmoothingEnabled = false`, `image-rendering: pixelated`) và snap tọa độ vẽ về số nguyên.
- **FR-002**: Hệ thống PHẢI hỗ trợ điều khiển xe (`W/S` hoặc `Up/Down` chuyển làn, `A/D` hoặc `Left/Right` tăng/giảm tốc, `Space` phanh, `E` mở rương/tương tác, `I`/`C` mở Túi đồ & Chế tạo, `U` mở Xưởng Độ Xe, `H` mở Tổ Đội Anh Hùng, `L` bật/tắt đèn pha, `P`/`Esc` tạm dừng) kèm nút thao tác nhanh trên UI.
- **FR-003**: Hệ thống PHẢI mô phỏng liên tục các chỉ số sinh tồn (**Đói**, **Khát**, **Thân nhiệt**, **Máu từng thành viên tổ đội**, **Xăng**, **Năng lượng/Điện**, **Độ bền xe**) ở tần số cố định `60 Hz` tách biệt hoàn toàn khỏi lớp hiển thị. **Năng lượng** dùng để vận hành Đèn pha, Tháp pháo, Hệ thống sưởi/làm mát/khiên chống thiên tai; có thể sạc chậm ban ngày (qua tấm pin mặt trời/máy phát khi nâng cấp) và nạp nhanh từ Pin/Lõi năng lượng nhặt trong rương.
- **FR-004**: Hệ thống PHẢI sinh đường cao tốc vô tận bằng seeded PRNG, bao gồm chướng ngại vật, Rương Tiếp Tế 4 bậc (Gỗ, Sắt, Bạc, Vàng) làm nguồn bổ sung vật tư chính, điểm sự kiện SOS/Thương nhân, và **các đợt quái vật tấn công định kỳ** (Zombie thường, Zombie tốc độ, Quái phun axit, Kẻ cướp xa lộ, cùng **Boss Trạm thu phí** ở các mốc lớn) thay vì spam liên tục không ngừng nghỉ.
- **FR-005**: Hệ thống PHẢI hỗ trợ **Nâng cấp linh kiện xe mô-đun** gồm 6 nhóm linh kiện độc lập (`engine`, `fuelTank`, `armorBumper`, `roofTurret`, `cargoCabin`, `powerSolar` — tích hợp Lõi năng lượng/Pin mặt trời + Đèn pha/Radar), mỗi nhóm có nhiều bậc (Bậc 0 → 5) và cập nhật trực tiếp hình ảnh pixel lắp thêm trên thân xe.
- **FR-006**: Hệ thống PHẢI hỗ trợ **Tiến hóa khung gầm xe qua 6 cấp** (Cấp 1: Ô tô con cũ → Cấp 2: Bán tải độ → Cấp 3: Xe tải bọc thép → Cấp 4: Xe Bus sinh tồn → Cấp 5: Đầu kéo Chiến Xa → Cấp 6: Pháo Đài Di Động), mở rộng số ghế tổ đội (2 → 8), số ô kho đồ, độ bền tối đa, slot linh kiện và đổi sprite khung gầm tương ứng.
- **FR-007**: Hệ thống PHẢI hỗ trợ **Chiêu mộ Anh hùng & Hợp Tổ Đội** với tối thiểu 5 vai trò (Xạ thủ, Thợ cơ khí, Bác sĩ/Đầu bếp, Trinh sát, Chiến binh cận chiến); mỗi anh hùng có chỉ số, cấp độ (XP từ hạ quái), kỹ năng chủ động/bị động và tiêu thụ khẩu phần sinh tồn.
- **FR-008**: Hệ thống PHẢI có cơ chế **Chiến đấu trên đường cao tốc**: va chạm húc quái bằng cản trước, tháp pháo và xạ thủ tự động nhắm bắn đạn pixel vào quái trong tầm, hiển thị số sát thương/hiệu ứng nổ pixel và rơi chiến lợi phẩm (phế liệu, tinh hạch, bản thiết kế).
- **FR-009**: Hệ thống PHẢI hỗ trợ Túi đồ theo ô chứa và Chế tạo vật phẩm sinh tồn (đồ ăn, nước lọc, thuốc hồi máu, can xăng, bộ sửa xe, đạn/linh kiện).
- **FR-010**: Hệ thống PHẢI mô phỏng chu kỳ Ngày–Đêm trực quan, tối thiểu **4 loại Thiên tai siêu cực** có đếm ngược cảnh báo trước (Cực Hàn Băng Giá, Cực Nhiệt Thiêu Đốt, Bão Mưa Axit Cấp S, Bão Cát Bóng Tối / Huyết Nguyệt Triều Cường) và tối thiểu 6 loại Sự kiện lựa chọn ngẫu nhiên (bao gồm sự kiện SOS chiêu mộ anh hùng).
- **FR-011**: Hệ thống PHẢI tự động lưu tiến trình vào `localStorage` theo định dạng JSON có `saveVersion` và khôi phục trọn vẹn toàn bộ trạng thái (tổ đội, linh kiện, cấp khung gầm, kho đồ, ngày/km).
- **FR-012**: Hệ thống PHẢI phát âm thanh retro SFX cơ bản (tiếng súng tháp pháo, va chạm quái, mở rương, nâng cấp/tiến hóa xe, cảnh báo Boss/thiên tai) qua Web Audio API có nút tắt tiếng.

### Key Entities

- **SquadState & HeroMember (Tổ đội & Anh hùng)**: Danh sách thành viên (`id`, `name`, `role`, `level`, `xp`, `hp`, `maxHp`, `attack`, `fireCooldown`, `skillId`, `isLeader`), giới hạn bởi `vehicle.seatCapacity`, cùng chỉ số sinh tồn chung của đội (`hunger`, `thirst`, `warmth`).
- **VehicleState & ModularParts (Phương tiện & Linh kiện mô-đun)**: `chassisLevel` (`1..6`), vị trí/vận tốc/làn, `fuel`, `durability`, `headlightsOn`, và bảng bậc linh kiện `parts: { engine, fuelTank, armorBumper, roofTurret, cargoCabin, lightScanner }`.
- **MonsterEntity & Projectile (Quái vật & Đạn)**: `monsterType` (walker/runner/spitter/raider/boss), `hp`, `maxHp`, `speed`, `damage`, `lane`, `worldX`, `isBoss`, và đạn pixel bay từ tháp pháo/xạ thủ.
- **Inventory, ItemDef & CraftingRecipe**: Kho đồ giới hạn theo khung gầm + Cabin, vật phẩm tiêu hao/vật liệu/tinh hạch/bản thiết kế, công thức chế tạo.
- **HighwayChunk, SupplyChest & EncounterEvent**: Đoạn đường sinh theo seed, rương 4 bậc, sự kiện SOS chiêu mộ anh hùng và sự kiện lựa chọn.
- **WorldClock & WeatherState**: Ngày, pha ngày/đêm, thiên tai đang hoạt động.
- **SaveSnapshot**: Bản lưu JSON có `saveVersion` chứa toàn bộ trạng thái mô phỏng.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Người chơi mở web và vào lái xe sinh tồn trong dưới 3 giây, không cần đăng nhập.
- **SC-002**: Duy trì ổn định `60 FPS` khi đồng thời có đường cuộn, xe gắn nhiều linh kiện pixel, 10+ quái vật, đạn bắn từ tháp pháo/tổ đội và hiệu ứng mưa/bão cát.
- **SC-003**: Toàn bộ đồ họa pixel (`480x270`) sắc nét không mờ trên các màn hình `1280x720`, `1920x1080`, `2560x1440`.
- **SC-004**: 100% logic mô phỏng (nâng cấp linh kiện, tiến hóa khung gầm 1→6, chiến đấu quái/Boss, kỹ năng tổ đội anh hùng, lưu/tải JSON) chạy headless không cần trình duyệt và pass toàn bộ Vitest unit/integration tests.
- **SC-005**: Tải lại trang (`F5`) khôi phục chính xác 100% tổ đội anh hùng, bậc 6 nhóm linh kiện, cấp khung gầm, kho đồ và ngày/km.
- **SC-006**: Lắp linh kiện mới và tiến hóa khung gầm (từ Ô tô → Bán tải → Xe Tải → Xe Bus → Đầu kéo → Pháo Đài Di Động) thay đổi trực quan hình ảnh pixel của xe ngay lập tức mà không cần tải lại trang.

## Assumptions

- **Phạm vi v1**: Single-player offline-first chạy hoàn toàn trên trình duyệt; cơ chế "hợp tổ đội" trong v1 là chiêu mộ & điều phối đội hình Anh hùng NPC trên cùng chiến xa di động (nếu sau này mở rộng co-op online có thể nâng cấp ở feature tiếp theo).
- **Cơ chế chiến đấu**: Tập trung vào lái xe né/húc + **tháp pháo và xạ thủ tự động nhắm bắn (auto-fire)** để người chơi vẫn điều khiển mượt bằng 1 tay/bàn phím mà không bị rối tay khi vừa lái vừa bắn.
- **Đồ họa linh kiện mô-đun**: Sử dụng hệ thống **Layered Pixel Sprite Compositing** (vẽ lớp khung gầm Cấp 1..6 + vẽ chồng lớp pixel từng linh kiện gắn tại các anchor point chính xác theo pixel trên từng khung gầm) bằng Procedural Pixel Atlas (sẵn sàng thay bằng PNG/Aseprite sau này).
- **Ngôn ngữ mặc định**: Tiếng Việt có dấu rõ nét.
