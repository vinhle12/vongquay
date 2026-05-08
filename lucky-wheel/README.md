# 🎡 Lucky Wheel - Vòng Quay May Mắn

Vòng quay may mắn với React + Node.js + MongoDB, có panel admin ẩn để kiểm soát kết quả.

## 📁 Cấu trúc dự án

```
lucky-wheel/
├── backend/          # Node.js + Express + MongoDB
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── server.js
│   └── package.json
└── frontend/         # React
    ├── public/
    ├── src/
    │   ├── components/
    │   ├── utils/
    │   ├── App.jsx
    │   └── App.css
    └── package.json
```

## 🚀 Cài đặt & Chạy

### Yêu cầu
- Node.js >= 16
- MongoDB (local hoặc MongoDB Atlas)

---

### 1. Clone & cài backend

```bash
cd backend
cp .env.example .env
# Sửa file .env: điền MONGODB_URI và ADMIN_SECRET
npm install
npm run dev       # hoặc npm start
```

### 2. Cài & chạy frontend

```bash
cd frontend
cp .env.example .env
# Sửa file .env: điền REACT_APP_ADMIN_SECRET (giống ADMIN_SECRET bên backend)
npm install
npm start
```

### 3. Mở trình duyệt

```
http://localhost:3000
```

---

## ⚙️ Cấu hình .env

### backend/.env
```
MONGODB_URI=mongodb://localhost:27017/lucky-wheel
PORT=5000
FRONTEND_URL=http://localhost:3000
ADMIN_SECRET=my-super-secret-123
```

### frontend/.env
```
REACT_APP_API_URL=http://localhost:5000
REACT_APP_ADMIN_SECRET=my-super-secret-123
```

> ⚠️ **QUAN TRỌNG**: `ADMIN_SECRET` phải giống nhau ở cả 2 file.

---

## 🎮 Hướng dẫn sử dụng

### Người dùng thông thường
- Nhấn nút **QUAY NGAY** hoặc nút center để quay
- Xem kết quả và lịch sử trúng
- Xuất danh sách trúng ra CSV

### Admin (bí mật 🤫)
Để mở panel admin:
- **Click 5 lần vào góc dưới bên phải** màn hình

Trong panel admin có thể:

| Tính năng | Mô tả |
|-----------|-------|
| **Thêm/xóa/sửa ô** | Tên, màu sắc, weight xác suất |
| **Chế độ Tự nhiên** | Quay ngẫu nhiên theo weight |
| **Chế độ Thứ tự cố định** | Nhập danh sách A,B,C → sẽ trúng đúng thứ tự đó |
| **Chế độ Ép kết quả** | Chọn ô cụ thể cho lần quay tiếp theo |
| **Giới hạn lượt quay** | Đặt tổng số lượt (0 = không giới hạn) |
| **Thời gian quay** | Điều chỉnh 1–15 giây |
| **Reset lịch sử** | Xóa toàn bộ lịch sử trúng |

### Chế độ Thứ tự cố định
Nhập tên hoặc số thứ tự (0-based), cách nhau bằng dấu phẩy:
```
An, Bình, Chi, Dũng
# hoặc dùng số thứ tự (0 = ô đầu tiên):
0, 2, 1, 3
```
→ Lần 1 trúng An, lần 2 trúng Bình, lần 3 trúng Chi, ...
→ Sau khi hết danh sách sẽ lặp lại từ đầu.

---

## 🛡️ Bảo mật

- Tất cả logic kiểm soát kết quả chạy **server-side** (trong file `backend/routes/admin.js`)
- Client chỉ nhận `targetIndex` sau khi server đã tính toán
- Weight xác suất **không bao giờ** được gửi về client
- Admin panel chỉ accessible khi biết `ADMIN_SECRET`
- Người xem bình thường chỉ thấy vòng quay quay bình thường

---

## 🎨 Tính năng

- ✅ Canvas SVG wheel với animation mượt
- ✅ Sound effects (Web Audio API - không cần file)
- ✅ Particle animation khi trúng thưởng
- ✅ Realtime sync qua Socket.IO
- ✅ Export danh sách trúng ra CSV
- ✅ Thêm/xóa/sắp xếp ô động
- ✅ Điều chỉnh màu sắc từng ô
- ✅ Giới hạn tổng lượt quay
- ✅ Responsive mobile
- ✅ Panel admin ẩn hoàn toàn
