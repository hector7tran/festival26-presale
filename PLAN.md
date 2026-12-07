# PLAN.md — Hệ thống quản lý lượt tham gia game Ném vòng nhận quà — SEHC Festival 2026

## 1. Phạm vi và quy tắc nghiệp vụ

Hệ thống gồm hai trang giao diện HTML đơn tệp (Single File Component - HTML/CSS/JS nội tuyến), các Vercel Serverless Functions làm proxy API an toàn (vượt rào chặn domain Supabase từ mạng nội bộ công ty), cơ sở dữ liệu Supabase, công cụ nạp danh sách nhân viên từ `employee-list.md`, và tệp hướng dẫn `SETUP_GUIDE.md` dành cho vibe-coding.

- Trang PIC: `index.html` (Mặc định Mobile-first tối ưu cho điện thoại của PIC trực tại gian game).
- Trang Admin: `admin.html` (Có màn hình chọn tối ưu Mobile hoặc Desktop, có thể chuyển đổi linh hoạt).

### Bảng tóm tắt quy tắc nghiệp vụ:
| Nghiệp vụ | Quy tắc triển khai |
| --- | --- |
| Bán phiếu | Nhập số lượng vé mệnh giá: 10.000đ, 20.000đ, 50.000đ. Tự động tính tổng tiền = `(qty10k * 10000) + (qty20k * 20000) + (qty50k * 50000)`. |
| Thanh toán | Phương thức: Tiền mặt (`cash`) hoặc Chuyển khoản (`transfer`). Khi chọn Chuyển khoản, hiển thị modal/khung QR ngân hàng (`bank-qr.png`). |
| Tặng lượt ném | Tỷ lệ: Mỗi 300.000đ mua phiếu = 1 lượt ném vòng (`Math.floor(totalVnd / 300000)`). Nút `presale` (Mặc định On): Nếu On -> tặng lượt; Nếu Off -> 0 lượt. |
| Tiêu thụ lượt | `Lượt còn lại = Tổng lượt được tặng (từ các giao dịch bán phiếu) - Tổng lượt đã ném`. PIC tra cứu theo GenID, bấm xác nhận dùng lượt -> trừ 1 lượt. Khi lượt còn lại = 0 -> hiện cảnh báo hết lượt. |
| Doanh thu gian hàng | Dropdown cố định 7 gian hàng. Nhập số vé thu hồi (10k, 20k, 50k), tự tính tổng doanh thu. Nhập tên người báo cáo. Có lịch sử báo cáo. Sửa/Xóa yêu cầu PIN: `trang@2026`. |
| Thống kê (Realtime) | - Tổng tiền bán phiếu & phân bổ theo Tiền mặt / Chuyển khoản.<br>- Leaderboard nhân viên mua nhiều phiếu nhất & lượt ném tương ứng.<br>- Tổng số lượt ném đã tặng.<br>- Doanh thu 7 gian hàng & Bảng xếp hạng Ranking (1 -> 7).<br>- Tiền quyên góp từ thiện = 20% x Tổng doanh thu gian hàng. |
| Lịch sử giao dịch | Lịch sử mua phiếu chi tiết. Sửa/Xóa giao dịch yêu cầu PIN Admin: `134679`. |

---

## 2. Kiến trúc hệ thống & Luồng dữ liệu (Data Flow)

```
[ Trình duyệt PIC (index.html) ]       [ Trình duyệt Admin (admin.html) ]
           │                                          │
           ▼                                          ▼
   (HTTPS - Relative Calls: /api/game, /api/sales, /api/dashboard,...)
           │                                          │
           └──────────────────┬───────────────────────┘
                              ▼
                 [ Vercel Serverless API ]
             (Chạy trên Cloud ngoài mạng nội bộ)
                              │
                    (Supabase Service Key)
                              ▼
                   [ Supabase Database ]
         (PostgreSQL: transactions, revenues,...)
```

### Ưu điểm kiến trúc:
1. **Vượt rào tường lửa công ty:** Mạng nội bộ Samsung/SEHC thường chặn kết nối trực tiếp đến `*.supabase.co`. Bằng cách đặt Vercel Functions làm API proxy ở giữa, Client chỉ giao tiếp với domain Vercel (`https://your-app.vercel.app/api/...`), giải quyết triệt để vấn đề mạng.
2. **Bảo mật tuyệt đối:** API Keys nhạy cảm của Supabase (`SUPABASE_SERVICE_ROLE_KEY`) và mã PIN bí mật được lưu trữ trong Environment Variables của Vercel, không bao giờ lộ ra mã nguồn frontend.
3. **Single File Webapp:** `index.html` và `admin.html` là các file độc lập, đầy đủ HTML, CSS (Tailwind CSS CDN + custom design), JavaScript thuần (Vanilla JS), sẵn sàng kéo thả upload lên GitHub / Vercel.

---

## 3. Cấu trúc thư mục dự án

```text
E:\0 AI projects\promote-code-generate\
├── index.html                  # Giao diện PIC check-in tại game (Default Mobile)
├── admin.html                  # Giao diện Admin quản trị (Mobile/Desktop view)
├── bank-qr.png                 # Ảnh QR chuyển khoản ngân hàng
├── employee-list.md            # Danh sách gốc 4886 nhân viên
├── employees.json              # Dữ liệu nhân viên đã parse gọn gàng để lookup siêu tốc
├── vercel.json                 # Cấu hình routes và serverless functions trên Vercel
├── package.json                # Khai báo dependency (@supabase/supabase-js)
├── api/                        # Vercel Serverless API endpoints
│   ├── auth.js                 # Kiểm tra mã PIN đăng nhập & PIN thao tác
│   ├── employees.js            # Tra cứu nhân viên theo GenID
│   ├── sales.js                # CRUD giao dịch bán phiếu
│   ├── booth-revenues.js       # CRUD doanh thu 7 gian hàng
│   ├── game-plays.js           # Kiểm tra số dư lượt ném & xác nhận sử dụng lượt
│   └── dashboard.js            # Tổng hợp thống kê realtime, ranking, quyên góp
├── supabase/
│   └── schema.sql              # Toàn bộ script SQL tạo bảng, index, views cho Supabase
├── scripts/
│   └── parse-employees.mjs     # Script phân tích employee-list.md ra employees.json
├── SETUP_GUIDE.md              # Hướng dẫn chi tiết triển khai Supabase & Vercel
└── PLAN.md                     # Tài liệu kiến trúc này
```

---

## 4. Thiết kế Database Schema Supabase (PostgreSQL)

### 4.1. Bảng `employees` (Danh mục nhân viên)
- `gen_id` (TEXT, PRIMARY KEY): Mã nhân viên (giữ nguyên số 0 ở đầu).
- `full_name` (TEXT, NOT NULL): Họ và tên nhân viên.
- `department` (TEXT, NOT NULL): Phòng ban / Nhóm.
- `division` (TEXT): Bộ phận / Khối.

### 4.2. Bảng `booths` (Danh mục 7 gian hàng)
- `id` (INT, PRIMARY KEY): 1 đến 7.
- `group_name` (TEXT, NOT NULL): Tên phòng ban.
- `booth_name` (TEXT, NOT NULL): Tên gian hàng.

### 4.3. Bảng `transactions` (Giao dịch bán phiếu)
- `id` (UUID, PRIMARY KEY, DEFAULT gen_random_uuid())
- `gen_id` (TEXT, NOT NULL, REFERENCES employees(gen_id))
- `employee_name` (TEXT, NOT NULL)
- `department` (TEXT, NOT NULL)
- `qty_10k` (INT, DEFAULT 0)
- `qty_20k` (INT, DEFAULT 0)
- `qty_50k` (INT, DEFAULT 0)
- `total_vnd` (BIGINT, NOT NULL)
- `granted_plays` (INT, NOT NULL) -- Math.floor(total_vnd / 300000) nếu presale = true, ngược lại 0
- `payment_method` (TEXT, NOT NULL) -- 'cash' hoặc 'transfer'
- `presale` (BOOLEAN, DEFAULT true)
- `created_at` (TIMESTAMPTZ, DEFAULT NOW())
- `updated_at` (TIMESTAMPTZ, DEFAULT NOW())
- `is_deleted` (BOOLEAN, DEFAULT false)

### 4.4. Bảng `game_plays` (Lượt ném vòng thực tế)
- `id` (UUID, PRIMARY KEY, DEFAULT gen_random_uuid())
- `gen_id` (TEXT, NOT NULL, REFERENCES employees(gen_id))
- `used_plays` (INT, DEFAULT 1)
- `played_at` (TIMESTAMPTZ, DEFAULT NOW())
- `note` (TEXT)

### 4.5. Bảng `booth_revenues` (Doanh thu gian hàng)
- `id` (UUID, PRIMARY KEY, DEFAULT gen_random_uuid())
- `booth_id` (INT, NOT NULL, REFERENCES booths(id))
- `booth_name` (TEXT, NOT NULL)
- `department` (TEXT, NOT NULL)
- `qty_10k` (INT, DEFAULT 0)
- `qty_20k` (INT, DEFAULT 0)
- `qty_50k` (INT, DEFAULT 0)
- `total_vnd` (BIGINT, NOT NULL)
- `reporter_name` (TEXT, NOT NULL)
- `created_at` (TIMESTAMPTZ, DEFAULT NOW())
- `updated_at` (TIMESTAMPTZ, DEFAULT NOW())
- `is_deleted` (BOOLEAN, DEFAULT false)

### 4.6. Bảng `app_configs` (Bảo mật mã PIN)
- `key` (TEXT, PRIMARY KEY): `admin_pin`, `booth_pin`
- `value` (TEXT, NOT NULL): Giá trị PIN (`134679`, `trang@2026`)

---

## 5. Danh mục 7 gian hàng chuẩn

1. **Gian 1**: Quality Management G — *CS Home*
2. **Gian 2**: VD Facility G — *Happy Beginning*
3. **Gian 3**: DA S/W R&D G — *Mlem Station*
4. **Gian 4**: V/C Quality Assurance G — *Chua lè chua lét*
5. **Gian 5**: REF & W/M Quality Assurance G — *Tiệm trà và ăn vặt Tỷ phú*
6. **Gian 6**: REF Production G — *Hoàng tử tóc vàng*
7. **Gian 7**: Living Production G — *Công chúa tóc mây*

---

## 6. Kế hoạch triển khai cho Gemini CLI
- [x] **Bước 1**: Khảo sát & Codex lập Kế hoạch Kiến trúc (`PLAN.md`).
- [ ] **Bước 2**: Viết script xử lý `employee-list.md` -> tạo `employees.json` (nhanh, nhẹ, sẵn sàng query offline & import Supabase).
- [ ] **Bước 3**: Viết `supabase/schema.sql` (toàn bộ SQL DDL, seed data, view tính lượt còn lại).
- [ ] **Bước 4**: Xây dựng backend serverless Vercel API trong `api/` (`auth.js`, `employees.js`, `sales.js`, `booth-revenues.js`, `game-plays.js`, `dashboard.js`) và `package.json`, `vercel.json`.
- [ ] **Bước 5**: Viết giao diện PIC Game `index.html` (Mobile UI mượt mà, tra cứu genID tức thì, nút ném vòng to rõ, popup xác nhận, alert khi hết lượt).
- [ ] **Bước 6**: Viết giao diện Admin `admin.html` (Màn hình chọn Desktop/Mobile, PIN auth, 4 Tabs: Bán Phiếu + QR, Báo doanh thu gian hàng, Thống kê realtime + Top Ranking, Lịch sử giao dịch).
- [ ] **Bước 7**: Viết `SETUP_GUIDE.md` chi tiết từ A-Z cho dân vibe-coding.