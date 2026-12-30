# VAULT — Game & Novel Archive (Vercel + Firebase + Steam + RAWG)

Dự án web cá nhân lưu trữ danh sách **Game** (Steam, Nintendo Switch, Retro...) và **Novel**, có sẵn:
- **Thư viện** có lọc, tìm kiếm, **Spoiler Shield** làm mờ ghi chú spoiler.
- **Tier List kéo-thả** (S/A/B/C/D) và xuất ảnh **PNG**.
- **Đấu trường Elo 1v1** tự xếp hạng theo đúng gu cá nhân.
- **Quay chọn (Roulette)** giải quyết backlog.
- **Đồng bộ Steam tự động** qua `/api/steam` (lấy game, số giờ chơi, ảnh bìa dọc Steam CDN và tùy chọn `%` thành tựu cho top 15 game chơi nhiều nhất).
- **Tìm ảnh bìa game Nintendo/Switch** qua `/api/rawg` (RAWG API), cộng thêm tìm bìa **Novel/LN** qua AniList & Google Books.
- **Lưu trữ Firebase Firestore** (kèm tự động dự phòng `localStorage` khi chưa kết nối).

## Cấu trúc thư mục

```text
vault-vercel/
├── index.html       # Giao diện & logic chính (HTML + Tailwind CDN + JS)
├── api/
│   ├── steam.js     # Serverless Function đồng bộ Steam Web API
│   └── rawg.js      # Serverless Function tìm ảnh bìa Nintendo/Switch/PS qua RAWG
├── package.json     # Khai báo "type": "module" cho Vercel Functions
├── vercel.json      # Cấu hình URL sạch trên Vercel
├── .env.example     # Mẫu biến môi trường
└── .gitignore
```

## 1. Lấy API Keys cần thiết (đều miễn phí)

### A. Steam API Key & SteamID64
1. Truy cập `https://steamcommunity.com/dev/apikey`, đăng nhập Steam và tạo key (ô *Domain Name* điền tên domain Vercel của bạn hoặc `localhost`).
2. Tìm **SteamID64** (dãy 17 số bắt đầu bằng `7656...`) tại mục *Account Details* trên Steam hoặc qua trang `steamid.io`.
3. Quan trọng: Vào **Steam → Profile → Edit Profile → Privacy Settings → Game details** và chuyển sang **Public** (nếu để Private, API sẽ trả về danh sách rỗng).

### B. RAWG API Key (để tìm bìa game Nintendo / Switch / Retro)
1. Đăng ký tài khoản miễn phí tại `https://rawg.io/apidocs` và bấm **Get API Key**.
2. Gói miễn phí đủ thoải mái cho web cá nhân (chủ yếu gọi khi bạn thêm game Switch mới và bấm *Tìm ảnh*).
3. Khi chạy trên Vercel, API key được giữ kín ở server `/api/rawg.js`, không lộ trong `index.html`.

### C. Firebase Firestore
1. Vào `https://console.firebase.google.com/` → **Create project**.
2. Chọn **Build → Firestore Database → Create database**.
3. Vào **Project Settings → General → Your apps → Web (`</>`)** để lấy object `firebaseConfig`.
4. Dán JSON `firebaseConfig` vào tab **Thống kê & Firebase** ngay trên web (hoặc dán thẳng vào biến `DEFAULT_FIREBASE_CONFIG` trong `index.html` để mở máy nào cũng tự kết nối).

## 2. Deploy lên Vercel

1. Tạo 1 repository GitHub mới và upload toàn bộ thư mục này lên.
2. Vào `https://vercel.com` → **Add New Project** → Import repo vừa tạo.
3. Trước khi bấm Deploy (hoặc sau khi deploy vào **Settings → Environment Variables**), thêm 3 biến:
   - `STEAM_API_KEY` = key Steam của bạn
   - `STEAM_ID` = dãy 17 số SteamID64
   - `RAWG_API_KEY` = key RAWG của bạn
4. Bấm **Deploy** (hoặc **Redeploy** nếu thêm biến sau). Không cần điền Build Command hay Output Directory.

## 3. Lưu ý sử dụng

- Khi nhấn **Đồng bộ Steam** trong tab **Thống kê & Firebase**, web **chỉ cập nhật số giờ chơi, ảnh bìa và trạng thái 100% thành tựu** cho game đã có, hoặc tự thêm game mới từ Steam; mọi ghi chú, điểm số, Tier và Elo bạn đã chấm đều được giữ nguyên.
- Game **Nintendo Switch** không có API chính thức để kéo giờ chơi, nên khi bấm **+ Thêm mới**, chỉ cần gõ tên game (VD: `Zelda Breath of the Wild`, `Xenoblade Chronicles 3`) và bấm **Tìm ảnh** — web sẽ tự gọi `/api/rawg` để hiện ảnh bìa đẹp chọn 1 chạm.
- Bảo mật Firestore: Nếu bạn để link Vercel công khai cho bạn bè xem, hãy đổi Security Rules trên Firestore để chỉ cho `read: if true` và giới hạn quyền `write` theo tài khoản Google/Email của bạn (Firebase Authentication).
