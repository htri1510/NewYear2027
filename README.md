# New Year 2027 — Golden Particle Cinematic Experience

Website trình diễn nghệ thuật chúc mừng năm mới 2027 bằng hệ thống hạt ánh sáng 3D (WebGL + custom GLSL shaders), không phụ thuộc thư viện ngoài (zero-dependency), chạy mượt trên cả máy tính và điện thoại.

## Trải nghiệm gồm các giai đoạn

1. **Phong bao lì xì (`INTRO_ENVELOPE`)**: Phong bao đỏ sang trọng, họa tiết vàng, shimmer/sparkle, nút `MỞ LÌ XÌ`.
2. **Mở phong bao & bùng nổ hạt (`ENVELOPE_OPENING` → `PARTICLE_EXPLOSION`)**: Nắp lì xì mở 3D, ánh sáng vàng bùng ra, nền chuyển đen sâu.
3. **Cây Mai Vàng 3D (`MAI_TREE_FORMING` → `MAI_TREE_CAMERA_ORBIT`)**: Cây mai bonsai nghệ thuật 3 nhóm màu (nâu vàng thân/rễ/cành, xanh lá, hoa mai vàng 5 cánh + nhụy cam), camera xoay mượt 360°, pháo hoa phía sau nhiều tầng chiều sâu.
4. **HAPPY NEW YEAR**: Hạt tan rã và tái cấu trúc thành dòng chữ vàng kim có ánh sáng quét ngang.
5. **2027**: Chữ số 3D lớn rực rỡ với viền sáng hào quang và camera tiến nhẹ điện ảnh.
6. **4 Lời chúc năm mới tiếng Việt**:
   - `CHÚC MỸ PHÚC`
   - `NĂM MỚI VUI VẺ`
   - `AN KHANG THỊNH VƯỢNG`
   - `VẠN SỰ NHƯ Ý`
7. **Đại tiệc pháo hoa (`FIREWORKS_FINALE`)**: Nhiều loại pháo hoa (chrysanthemum, willow, ring, double-layer, peony), tăng dần cường độ và cao trào đồng loạt.
8. **Thông điệp cuối cùng (`MESSAGE_ENDING`)**: Hạt sáng rơi chậm bình yên cùng 3 đoạn thông điệp ấm áp fade-in lần lượt.
9. **Xem lại (`REPLAY`)**: Nút `XEM LẠI BAO LÌ XÌ` reset sạch timeline, particle, camera, pháo hoa không cần tải lại trang.

## Cách chạy website

Vì dự án sử dụng ES Modules (`<script type="module">`), hãy chạy bằng local server thay vì mở trực tiếp `file://`:

### Cách 1: Python (khuyên dùng)
```powershell
cd D:\CODE_C\NewYear2027
python -m http.server 8000
```
Sau đó mở trình duyệt truy cập: `http://localhost:8000`

### Cách 2: VS Code Live Server
Mở thư mục `D:\CODE_C\NewYear2027` bằng VS Code, nhấn chuột phải vào `index.html` → **Open with Live Server**.

## Cấu hình nhạc nền

- Thư mục chứa nhạc: `assets/audio/`
- Đường dẫn cấu hình sẵn trong code (`src/config.js`): `assets/audio/music.mp3`
- Chỉ cần chép file nhạc MP3 của bạn vào và đặt tên **`music.mp3`**.
- Định dạng trình duyệt hỗ trợ tốt nhất: `.mp3`
- Nhạc bắt đầu phát (có fade-in mượt) ngay khi nhấn **`MỞ LÌ XÌ`**, phát xuyên suốt các cảnh, không bị chồng tiếng khi xem lại.
- Nếu chưa có file nhạc, website vẫn chạy bình thường và chỉ hiện cảnh báo nhẹ trong Console.
