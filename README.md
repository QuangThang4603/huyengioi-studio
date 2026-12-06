# HUYỀN GIỚI (Huyền Giới Studio)

Nền tảng Fullstack sáng tác **Tiểu thuyết Huyền Huyễn** & **Truyện tranh Manhua / Webtoon** tích hợp **AI Sáng Tạo 2 Chiều**, lấy cảm hứng từ phong cách mực cổ - vàng đồng và kiểm soát tính nhất quán Lore của **Loreveil**.

## Tính năng cốt lõi

1. **Xưởng Ý Tưởng Huyền Huyễn 2 Chiều (`AI ↔ Người Làm`)**:
   - **Chiều 1 (Người làm đưa ý tưởng → AI trả về):** Nhập ý tưởng thô, nhân vật hoặc tình tiết → Server AI đối chiếu với Lorebook hiện có và trả về **Đề cương 4 hồi, Kiểm tra vi phạm Thiết Luật / Cảnh giới, Thẻ Lore trích xuất tự động, Bản thảo chương mẫu** và **4 khung Storyboard Manhua**.
   - **Chiều 2 (AI chủ động tung ý tưởng → Người làm chọn):** Gieo 3 hạt giống cơ duyên Huyền Huyễn độc bản (Bàn Tay Vàng + Cái giá nhân quả + Thang cảnh giới 5 bậc + Điểm nhấn vẽ Manhua). Bấm 1 nút khởi tạo ngay Thế Giới mới!
2. **Lorebook Vạn Giới & Thang Cảnh Giới Tu Luyện**:
   - Quản lý các bậc tu luyện (`Tụ Khí → Trúc Cơ → Kim Đan → Nguyên Anh → Hóa Thần...`), Nhân vật, Tông môn, Pháp bảo, Công pháp, Thiết luật thế giới.
   - **Spoiler-Safe Lore Wiki:** Tự động khóa các bí mật chưa tới chương độc giả đang đọc.
3. **Trình Viết Chương & Đồng Tác Giả Cổ Phong**:
   - Viết tiếp chương theo chỉ dẫn, quét lỗi mâu thuẫn vượt cấp cảnh giới hoặc phạm cấm chế tông môn, tự động gom thực thể mới vào **Lore Inbox**.
4. **Xưởng Phân Cảnh Truyện Tranh Manhua / Webtoon**:
   - Tự động chuyển thể chương chữ sang kịch bản khung tranh (`Wide`, `Close-up`, `Tall Webtoon`, `Splash`), góc máy, bóng thoại, từ tượng thanh thư pháp, minh họa Thủy Mặc Kim Sắc và AI Image Prompt.

## Cách chạy dự án (1 chạm)

### Cách 1: Bấm đúp chạy luôn (Khuyên dùng trên Windows)
Mở thư mục `D:\huyengioi-studio` và nhấp đúp vào file **`CHAY_NGAY.bat`**. Máy chủ sẽ tự chọn cổng trống (mặc định **4688**) và tự bật trình duyệt lên địa chỉ **http://localhost:4688**.

### Cách 2: Chạy bằng dòng lệnh
```powershell
cd D:\huyengioi-studio
npm.cmd install
npm.cmd run open
```

Mở trình duyệt tại: **http://localhost:4688**

- Có sẵn nút **Vào Xưởng Nhanh (Tài khoản Demo 1 chạm)** với thế giới mẫu *Thái Hư Kiếm Vực*, hoặc bạn có thể **Đăng ký tài khoản mới** (lưu trữ đầy đủ trong SQLite tại `data/huyengioi.sqlite`).
- Để kích hoạt **Gemini Live AI**, bấm nút **Cấu hình Gemini Key** trên thanh công cụ và dán `GEMINI_API_KEY` (lưu bảo mật phía Server), hoặc đặt biến môi trường `GEMINI_API_KEY=...` khi khởi chạy.
