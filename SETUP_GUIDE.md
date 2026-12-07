# HƯỚNG DẪN TRIỂN KHAI & CẤU HÌNH HỆ THỐNG SEHC FESTIVAL 2026
> **Hệ thống:** Quản lý Bán Phiếu & Lượt Ném Vòng Nhận Quà — SEHC Festival 2026  
> **Dành cho:** Dân Vibe-Coding, Ban Tổ Chức (BTC) & Quản Trị Viên

---

## 🎯 1. TỔNG QUAN HỆ THỐNG & KIẾN TRÚC MẠNG

Dự án được thiết kế chuyên biệt để hoạt động mượt mà trong môi trường mạng nội bộ công ty (Samsung / SEHC):
- **Vượt rào tường lửa:** Mạng nội bộ chặn trực tiếp `*.supabase.co`. Vì vậy, giao diện Frontend (`index.html`, `admin.html`) gọi tương đối tới Vercel Serverless API (`/api/...`), sau đó Vercel API (chạy trên Cloud ngoài mạng nội bộ) kết nối an toàn với Supabase.
- **Frontend Single File:** 
  - `index.html`: Dành cho PIC trực tại khu vực game (Mặc định Mobile-first, nút bấm to, tra cứu nhanh, kiểm tra và trừ lượt ném).
  - `admin.html`: Dành cho Ban Tổ Chức (Hỗ trợ chuyển đổi Mobile / Desktop, 4 Tab chức năng: Bán phiếu + QR, Báo doanh thu gian hàng, Thống kê realtime + Bảng xếp hạng, Lịch sử giao dịch).
- **Tài nguyên đi kèm:**
  - `bank-qr.png`: Ảnh QR chuyển khoản ngân hàng.
  - `employees.json`: 4.884 nhân viên đã được trích xuất từ `employee-list.md` để tra cứu cực nhanh (< 1ms).

---

## 🚀 2. BƯỚC 1: CẤU HÌNH SUPABASE DATABASE (1 PHÚT)

1. Truy cập [https://supabase.com](https://supabase.com) và đăng nhập (hoặc tạo tài khoản miễn phí).
2. Bấm **New Project** -> Đặt tên (VD: `sehc-festival-2026`), nhập mật khẩu Database -> Chọn vùng gần nhất (Singapore) -> Bấm **Create new project**.
3. Sau khi project khởi tạo xong, nhìn vào thanh menu bên trái, chọn biểu tượng **SQL Editor**.
4. Mở file `supabase/schema.sql` trong thư mục dự án, copy toàn bộ nội dung và dán vào SQL Editor.
5. Bấm nút **Run** (hoặc nhấn `Ctrl + Enter`).
   - Hệ thống sẽ tự động tạo các bảng: `app_configs`, `booths`, `transactions`, `game_plays`, `booth_revenues`.
   - Seed sẵn danh mục **7 gian hàng Festival** chuẩn.
   - Seed sẵn các mã PIN bảo mật:
     - `admin_pin`: `134679` (PIN đăng nhập Admin và xóa giao dịch vé).
     - `booth_pin`: `trang@2026` (PIN xác nhận sửa/xóa doanh thu gian hàng).
   - Tạo các Views thống kê: `view_employee_plays`, `view_booth_ranking`.
6. Lấy API Keys kết nối:
   - Vào **Project Settings** (biểu tượng bánh răng ⚙️ góc dưới bên trái) -> Chọn mục **API**.
   - Copy 2 thông tin:
     - **Project URL** (VD: `https://xyzcompany.supabase.co`)
     - **Project API Keys** -> Tìm dòng **service_role (secret)** và copy (Khóa này dùng cho backend Vercel).

---

## ⚡ 3. BƯỚC 2: DEPLOY LÊN GITHUB & VERCEL (2 PHÚT)

### Cách 1: Đẩy mã nguồn lên GitHub
Mở terminal trong thư mục `E:\0 AI projects\promote-code-generate` và chạy:
```bash
git init
git add .
git commit -m "SEHC Festival 2026 - Webapp Nem Vong"
git branch -M main
git remote add origin https://github.com/<tai-khoan-cua-ban>/sehc-festival-2026.git
git push -u origin main
```

### Cách 2: Deploy lên Vercel
1. Truy cập [https://vercel.com](https://vercel.com) và đăng nhập bằng tài khoản GitHub.
2. Bấm nút **Add New...** -> Chọn **Project**.
3. Chọn Repository `sehc-festival-2026` vừa push lên.
4. Tại phần **Environment Variables**, thêm 2 biến môi trường đã lấy ở Bước 1:
   - Key: `SUPABASE_URL` | Value: `https://xyzcompany.supabase.co`
   - Key: `SUPABASE_SERVICE_ROLE_KEY` | Value: `<khoa-service-role-secret-cua-ban>`
5. Bấm **Deploy**.
6. Sau khoảng 30 giây, Vercel sẽ cấp cho bạn một domain trực tiếp (VD: `https://sehc-festival-2026.vercel.app`).

---

## 📱 4. BƯỚC 3: HƯỚNG DẪN SỬ DỤNG & VẬN HÀNH

### 4.1. Dành cho PIC trực tại Gian Game Ném Vòng
- **Đường dẫn:** `https://your-domain.vercel.app/` hoặc `https://your-domain.vercel.app/index.html`
- **Giao diện:** Thiết kế chuẩn Mobile, thao tác 1 chạm trên điện thoại của PIC:
  1. Nhập mã GenID (hoặc gõ đủ 8 số máy tự kiểm tra).
  2. Màn hình hiện Tên, Phòng ban, Tổng lượt được tặng, Số lượt đã ném, và **LƯỢT CÒN LẠI**.
  3. Bấm nút **"XÁC NHẬN SỬ DỤNG 1 LƯỢT NÉM"** -> Hiện popup xác nhận -> Bấm đồng ý -> Hệ thống trừ 1 lượt.
  4. Nếu số lượt = 0: Hệ thống khóa nút và hiện cảnh báo màu vàng: **"Nhân viên đã hết lượt ném vòng!"**
  5. Bấm "Tra cứu người tiếp theo" để chuyển sang khách kế tiếp.

### 4.2. Dành cho Quản Trị Viên (Ban Tổ Chức)
- **Đường dẫn:** `https://your-domain.vercel.app/admin.html`
- **Lần đầu truy cập:** Chọn giao diện **Mobile** (nếu cầm điện thoại) hoặc **Desktop** (nếu ngồi máy tính). Có thể bấm nút chuyển đổi ở góc trên bất cứ lúc nào.
- **Đăng nhập:** Nhập mã PIN **`134679`**.

#### Tab 1: Bán Phiếu
- Nhập GenID -> Bấm **Tìm** (hoặc gõ đủ 8 số): Tự động hiển thị Tên và Đơn vị.
- Nhập số lượng vé mệnh giá: 10.000đ, 20.000đ, 50.000đ (hoặc bấm nút nạp nhanh +100k, +200k, +300k, +500k).
- Tự động tính tổng tiền.
- **Quy đổi lượt ném:** Cứ mỗi **300.000đ** tiền mua phiếu = **1 lượt ném vòng**.
- Nút **Presale** (Mặc định ON):
  - Bật ON: Có quy đổi tặng lượt ném vòng.
  - Tắt OFF: Không tặng lượt (0 lượt).
- **Phương thức thanh toán:**
  - Chọn **Tiền mặt**: Thu tiền mặt.
  - Chọn **Chuyển khoản**: Màn hình tự động hiển thị mã QR Ngân hàng (`bank-qr.png`) cho khách quét.
- Bấm **"Xác Nhận Bán Phiếu"** -> Hiện bảng tổng hợp -> Bấm lưu -> Dữ liệu cập nhật ngay lập tức.

#### Tab 2: Nhập Doanh Thu Gian Hàng
- Bấm nút **"+ Add Doanh Thu Gian Hàng"** -> Mở hộp thoại:
  - Chọn 1 trong 7 gian hàng:
    1. Quality Management G — *CS Home*
    2. VD Facility G — *Happy Beginning*
    3. DA S/W R&D G — *Mlem Station*
    4. V/C Quality Assurance G — *Chua lè chua lét*
    5. REF & W/M Quality Assurance G — *Tiệm trà và ăn vặt Tỷ phú*
    6. REF Production G — *Hoàng tử tóc vàng*
    7. Living Production G — *Công chúa tóc mây*
  - Nhập số lượng vé 10k, 20k, 50k thu hồi -> Hệ thống tự tính tổng doanh thu.
  - Nhập Tên người báo cáo doanh thu -> Bấm **Lưu**.
- Danh sách lịch sử hiển thị rõ từng báo cáo.
- Nút **Sửa / Xóa**: Yêu cầu nhập mã PIN xác nhận: **`trang@2026`**.

#### Tab 3: Thống Kê (Dashboard Realtime)
- Hiển thị tự động:
  - **Tổng tiền bán phiếu** & Phân bổ theo Tiền mặt / Chuyển khoản.
  - **Tổng số lượt ném đã tặng** & Tổng số lượt đã chơi thực tế.
  - **Tổng doanh thu 7 gian hàng**.
  - **Tổng tiền quyên góp từ thiện (20%)** = `20% x Tổng doanh thu gian hàng`.
  - **Bảng Xếp Hạng 7 Gian Hàng:** Xếp hạng 1 đến 7 (🥇 Vàng, 🥈 Bạc, 🥉 Đồng) kèm thanh tiến độ trực quan.
  - **Leaderboard Top Nhân Viên:** Xếp hạng các nhân viên mua nhiều vé nhất và số lượt ném tương ứng.

#### Tab 4: Lịch Sử Bán Phiếu
- Xem toàn bộ giao dịch bán vé theo thời gian thực.
- Có ô tìm kiếm nhanh theo GenID hoặc Tên nhân viên.
- Nút **Xóa** giao dịch: Yêu cầu nhập mã PIN Admin: **`134679`**.

---

## 🛠️ 5. CHẠY THỬ OFFLINE / TEST CỤC BỘ TRÊN MÁY (LOCAL DEV)

Nếu bạn muốn chạy thử ngay trên máy tính mà chưa cần kết nối Supabase:
1. Mở terminal tại thư mục `E:\0 AI projects\promote-code-generate`.
2. Chạy lệnh:
   ```bash
   npx vercel dev
   ```
3. Mở trình duyệt:
   - Giao diện PIC: [http://localhost:3000](http://localhost:3000)
   - Giao diện Admin: [http://localhost:3000/admin.html](http://localhost:3000/admin.html)
4. Hệ thống đã được tích hợp sẵn chế độ Local Fallback: Bạn có thể nhập thử GenID (VD: `08013794`, `15026649`, `96040823`), bán vé, ném vòng, xem báo cáo mượt mà ngay trên máy!

---

## 🔒 6. BẢNG TỔNG HỢP MÃ PIN BẢO MẬT

| Mục đích | Mã PIN | Nơi cấu hình |
|---|---|---|
| Đăng nhập Quản trị Admin | **`134679`** | Supabase table `app_configs` (key: `admin_pin`) |
| Xóa giao dịch bán phiếu | **`134679`** | Supabase table `app_configs` (key: `admin_pin`) |
| Sửa / Xóa báo cáo doanh thu gian hàng | **`trang@2026`** | Supabase table `app_configs` (key: `booth_pin`) |

---
*Chúc Ban Tổ Chức SEHC Festival 2026 vận hành thành công tốt đẹp!*
