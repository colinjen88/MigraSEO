# 本地開發環境設置指南

## 📦 專案解壓與安裝

### 1. 解壓專案

```bash
# 解壓縮檔案
tar -xzf site-migration-checker.tar.gz
cd site-migration-checker
```

### 2. 安裝依賴

```bash
# 確保已安裝 Node.js 22+ 和 pnpm
node --version  # 應該是 v22.x.x
pnpm --version  # 應該是 9.x.x

# 如果沒有 pnpm,先安裝
npm install -g pnpm

# 安裝專案依賴
pnpm install
```

---

## 🗄️ 資料庫設置

### 選項 1: 使用本地 MySQL

```bash
# 1. 安裝 MySQL 8.0+
# macOS
brew install mysql
brew services start mysql

# Ubuntu/Debian
sudo apt-get install mysql-server
sudo systemctl start mysql

# 2. 創建資料庫
mysql -u root -p
CREATE DATABASE site_migration_checker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'checker'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON site_migration_checker.* TO 'checker'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# 3. 設置環境變數
cp .env.example .env
# 編輯 .env 文件,設置 DATABASE_URL
DATABASE_URL=mysql://checker:your_password@localhost:3306/site_migration_checker
```

### 選項 2: 使用 Docker MySQL

```bash
# 1. 啟動 MySQL 容器
docker run -d \
  --name mysql-checker \
  -e MYSQL_ROOT_PASSWORD=rootpass \
  -e MYSQL_DATABASE=site_migration_checker \
  -e MYSQL_USER=checker \
  -e MYSQL_PASSWORD=checkerpass \
  -p 3306:3306 \
  mysql:8.0

# 2. 設置環境變數
DATABASE_URL=mysql://checker:checkerpass@localhost:3306/site_migration_checker
```

### 3. 推送資料庫 Schema

```bash
# 推送 schema 到資料庫
pnpm db:push

# 驗證表已創建
mysql -u checker -p site_migration_checker -e "SHOW TABLES;"
```

---

## 🔑 環境變數設置

創建 `.env` 文件:

```bash
# 資料庫連接
DATABASE_URL=mysql://user:password@localhost:3306/site_migration_checker

# JWT 密鑰 (用於 session)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# OAuth 設置 (如果需要 Manus OAuth)
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im
VITE_APP_ID=your-app-id

# 應用設置
VITE_APP_TITLE=網站遷移自動化檢測工具
VITE_APP_LOGO=/logo.svg

# 擁有者資訊 (可選)
OWNER_OPEN_ID=your-open-id
OWNER_NAME=Your Name

# 內建 API (如果不使用 Manus,可以留空)
BUILT_IN_FORGE_API_URL=
BUILT_IN_FORGE_API_KEY=
VITE_FRONTEND_FORGE_API_KEY=
VITE_FRONTEND_FORGE_API_URL=
```

---

## 🚀 啟動開發服務器

```bash
# 啟動開發服務器
pnpm dev

# 服務器將在以下地址啟動:
# - 前端: http://localhost:3000
# - 後端 API: http://localhost:3000/api/trpc
```

---

## 🧪 運行測試

```bash
# 運行後端模組測試
node comprehensive-test.mjs

# 運行端到端測試
node e2e-test.mjs

# TypeScript 類型檢查
pnpm tsc
```

---

## 🐛 已知問題與解決方案

### 1. API 返回 HTML 錯誤

**錯誤信息**: `Unexpected token '<', "<html>..." is not valid JSON`

**可能原因**:
1. tRPC 路由配置錯誤
2. 中間件攔截了請求
3. 資料庫連接失敗導致服務器錯誤

**調試步驟**:
```bash
# 1. 檢查服務器日誌
# 查看終端輸出,尋找錯誤信息

# 2. 測試 tRPC 端點
curl http://localhost:3000/api/trpc/auth.me

# 3. 檢查資料庫連接
node -e "
import { drizzle } from 'drizzle-orm/mysql2';
const db = drizzle(process.env.DATABASE_URL);
console.log('Database connected');
"
```

**修復建議**:
- 檢查 `server/_core/index.ts` 中的路由順序
- 確保 tRPC 路由在其他路由之前註冊
- 檢查 `server/routers.ts` 中的 API 實作

### 2. Puppeteer 安裝失敗

**錯誤信息**: `Failed to download Chromium`

**解決方案**:
```bash
# 手動安裝 Chromium
npx puppeteer browsers install chrome

# 或者設置環境變數跳過下載
export PUPPETEER_SKIP_DOWNLOAD=true
pnpm install
```

### 3. 記憶體不足

**症狀**: 檢測大量 URL 時崩潰

**解決方案**:
```bash
# 增加 Node.js 記憶體限制
NODE_OPTIONS="--max-old-space-size=4096" pnpm dev

# 或在 package.json 中修改 scripts
"dev": "NODE_OPTIONS='--max-old-space-size=4096' tsx watch server/_core/index.ts"
```

---

## 📁 專案結構說明

```
site-migration-checker/
├── client/                 # 前端代碼
│   ├── src/
│   │   ├── pages/         # 頁面組件
│   │   ├── components/    # UI 組件
│   │   └── lib/trpc.ts    # tRPC 客戶端
│   └── public/            # 靜態資源
├── server/                 # 後端代碼
│   ├── routers.ts         # tRPC API 路由
│   ├── db.ts              # 資料庫操作
│   ├── checkers/          # 檢測模組
│   └── _core/             # 核心框架
├── drizzle/               # 資料庫 schema
│   └── schema.ts
├── shared/                # 前後端共用類型
├── HANDOVER.md            # 專案交接文檔
├── LOCAL_SETUP.md         # 本文檔
├── todo.md                # 任務清單
└── package.json           # 依賴配置
```

---

## 🔧 常用命令

```bash
# 開發
pnpm dev              # 啟動開發服務器
pnpm build            # 構建生產版本
pnpm start            # 啟動生產服務器

# 資料庫
pnpm db:push          # 推送 schema 變更
pnpm db:studio        # 打開 Drizzle Studio (可視化管理)

# 測試
pnpm tsc              # TypeScript 類型檢查
node comprehensive-test.mjs  # 後端測試
node e2e-test.mjs     # 端到端測試

# 代碼品質
pnpm lint             # ESLint 檢查
pnpm format           # Prettier 格式化
```

---

## 📚 重要文檔

- **HANDOVER.md** - 完整的專案交接文檔,包含技術細節和工作排程
- **todo.md** - 任務清單和進度追蹤
- **TEST_REPORT.md** - 測試報告
- **README.md** - 專案說明 (模板自帶)

---

## 🆘 獲取幫助

### 常見問題

1. **Q: 如何添加新的檢測規則?**
   - A: 編輯 `server/checkers/page-checker.ts`,添加新的檢查方法

2. **Q: 如何修改前端 UI?**
   - A: 編輯 `client/src/pages/` 下的對應頁面組件

3. **Q: 如何調整並發數量?**
   - A: 編輯 `server/checkers/check-coordinator.ts`,修改 `CONCURRENCY` 常數

### 技術文檔

- tRPC: https://trpc.io/docs
- Drizzle ORM: https://orm.drizzle.team/docs
- Puppeteer: https://pptr.dev/
- Shadcn/ui: https://ui.shadcn.com/

---

## ✅ 設置檢查清單

- [ ] 解壓專案文件
- [ ] 安裝 Node.js 22+ 和 pnpm
- [ ] 運行 `pnpm install`
- [ ] 設置資料庫 (MySQL/Docker)
- [ ] 創建並配置 `.env` 文件
- [ ] 運行 `pnpm db:push`
- [ ] 啟動開發服務器 `pnpm dev`
- [ ] 訪問 http://localhost:3000 驗證
- [ ] 運行測試腳本驗證功能
- [ ] 閱讀 HANDOVER.md 了解專案細節

---

## 🎯 下一步

1. ✅ 完成環境設置
2. ✅ 閱讀 HANDOVER.md
3. ✅ 運行測試驗證功能
4. 🔧 修復 API 錯誤 (如果存在)
5. 🚀 開始開發新功能

祝開發順利! 🚀
