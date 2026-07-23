# 🎮 Shadow Survivors

> **Vampire Survivors-style web game** — Survive the Endless Night!

🎮 **[Chơi ngay](https://YOUR_USERNAME.github.io/shadow-survivors/)** ← *(thay YOUR_USERNAME sau khi deploy)*

---

## 🕹️ Gameplay

- **Di chuyển**: WASD hoặc Phím mũi tên
- **Tấn công**: Tự động — không cần nhấn nút tấn công
- **Bản đồ rộng lớn**: Kích thước 6000x6000px cho tự do di chuyển
- **Viên Kinh Nghiệm (XP Gems)**:
  - 💎 **Viên xanh nhỏ** (phổ biến) & 🟧 **Viên đỏ/vàng lớn** (nhiều XP hơn)
  - Nằm **đứng yên** trên bản đồ, player đi lại gần sẽ tự động hút vào
- **🎁 Rương Kho Báu (Treasure Chest)**:
  - Rớt ngẫu nhiên từ quái thường (~3.5%) & **chắc chắn 100%** từ Boss
  - Nhặt rương mở giao diện chọn 1 trong 3 nâng cấp ngay lập tức!
- **Boss**: Xuất hiện mỗi 5 phút, mạnh dần theo thời gian
- **Chiến thắng**: Sống sót đủ 20 phút!
- **Tạm dừng**: Nhấn `P` hoặc `Esc`

---

## 🗡️ Vũ khí

| Icon | Tên | Mô tả |
|------|-----|-------|
| 🔮 | Magic Orb | Bắn đạn phép vào kẻ thù gần nhất |
| ⚡ | Thunder Strike | Sét đánh AoE |
| 🌀 | Shadow Whip | Quét vùng rộng xung quanh |
| 💎 | Crystal Shard | Bắn 4 mảnh 4 hướng |
| 🌑 | Void Nova | Nổ năng lượng quanh người chơi |

---

## 🏠 Host trên GitHub Pages

### Bước 1 — Tạo repo trên GitHub

1. Đăng nhập [github.com](https://github.com)
2. Nhấn nút **New repository** (góc trên phải)
3. Đặt tên: `shadow-survivors`
4. Để **Public**
5. **KHÔNG** check "Add README"
6. Nhấn **Create repository**

### Bước 2 — Upload code từ máy tính

**Cách A: Dùng Git (recommended):**

```bash
# Mở terminal trong thư mục shadow-survivors
cd "d:\Hình\shadow-survivors"

git init
git add .
git commit -m "🎮 Initial release: Shadow Survivors"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/shadow-survivors.git
git push -u origin main
```

**Cách B: Upload thủ công (dễ nhất):**
1. Trên trang repo vừa tạo, nhấn **"uploading an existing file"**
2. Kéo thả toàn bộ thư mục `shadow-survivors` vào
3. Nhấn **Commit changes**

### Bước 3 — Bật GitHub Pages

1. Vào **Settings** của repo
2. Kéo xuống phần **Pages** (menu bên trái)
3. **Source** → chọn `Deploy from a branch`
4. **Branch** → chọn `main` → folder `/` (root)
5. Nhấn **Save**

### Bước 4 — Chơi thôi! 🎉

Sau 1-2 phút, game sẽ live tại:
```
https://YOUR_USERNAME.github.io/shadow-survivors/
```

> 💡 **Tip**: Sau khi bật GitHub Pages, nhấn vào link Actions để xem trạng thái deploy.

---

## 📁 Cấu trúc Files

```
shadow-survivors/
├── index.html          ← Cấu trúc HTML, tất cả màn hình
├── style.css           ← Giao diện dark fantasy
├── js/
│   ├── main.js         ← Entry point, event listeners
│   ├── game.js         ← Engine chính (game loop, camera)
│   ├── entities.js     ← Player, Enemy, Projectile, XP Gem...
│   ├── weapons.js      ← Logic tất cả vũ khí
│   ├── upgrades.js     ← Hệ thống nâng cấp
│   ├── ui.js           ← HUD, màn hình, cards
│   ├── config.js       ← Constants, định nghĩa enemy/weapon
│   └── utils.js        ← Math helpers
└── README.md           ← Hướng dẫn này
```

---

## 🔮 Roadmap (tính năng sắp tới)

- [ ] Thêm nhân vật mới (mỗi nhân vật 1 passive riêng)
- [ ] Hệ thống thành tích (Achievements)
- [ ] Âm nhạc nền + sound effects
- [ ] Bản đồ nhỏ (mini-map)
- [ ] Leaderboard điểm số

---

Made with ❤️ using vanilla HTML/CSS/JavaScript — no framework, no build step needed!
