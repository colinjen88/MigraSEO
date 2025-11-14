# 環境變數說明

本專案使用以下環境變數。在本地開發時,請創建 `.env` 文件並設置這些變數。

## 必需變數

### DATABASE_URL
- **說明**: MySQL 資料庫連接字串
- **格式**: `mysql://username:password@host:port/database`
- **範例**: `mysql://checker:password123@localhost:3306/site_migration_checker`
- **本地設置**:
  ```bash
  # 使用本地 MySQL
  DATABASE_URL=mysql://root:yourpassword@localhost:3306/site_migration_checker
  
  # 使用 Docker MySQL
  DATABASE_URL=mysql://checker:checkerpass@localhost:3306/site_migration_checker
  ```

### JWT_SECRET
- **說明**: 用於簽署 session cookie 的密鑰
- **格式**: 任意隨機字串 (建議 32+ 字元)
- **範例**: `your-super-secret-jwt-key-change-this`
- **本地設置**:
  ```bash
  # 生成隨機密鑰
  JWT_SECRET=$(openssl rand -base64 32)
  
  # 或手動設置
  JWT_SECRET=my-local-dev-secret-key-12345
  ```

## 應用設置

### VITE_APP_TITLE
- **說明**: 應用程式標題
- **預設值**: `網站遷移自動化檢測工具`
- **本地設置**: `VITE_APP_TITLE=網站遷移檢測工具`

### VITE_APP_LOGO
- **說明**: 應用程式 Logo 路徑
- **預設值**: `/logo.svg`
- **本地設置**: `VITE_APP_LOGO=/logo.svg`

## OAuth 設置 (可選)

如果不使用 Manus OAuth,可以跳過這些設置,或實作自己的認證系統。

### OAUTH_SERVER_URL
- **說明**: OAuth 服務器 URL
- **Manus 預設**: `https://api.manus.im`
- **本地設置**: 如果要自建 OAuth,設置為自己的服務器地址

### VITE_OAUTH_PORTAL_URL
- **說明**: OAuth 登入頁面 URL
- **Manus 預設**: `https://portal.manus.im`

### VITE_APP_ID
- **說明**: OAuth 應用程式 ID
- **獲取方式**: 在 Manus 平台註冊應用程式

## 擁有者資訊 (可選)

### OWNER_OPEN_ID
- **說明**: 專案擁有者的 OpenID
- **用途**: 自動設置為 admin 角色

### OWNER_NAME
- **說明**: 專案擁有者的名稱
- **用途**: 顯示用途

## Manus 內建 API (可選)

這些變數用於 Manus 平台的內建服務 (LLM, 存儲等)。如果在本地開發,可以留空或使用自己的服務。

### BUILT_IN_FORGE_API_URL
- **說明**: Manus 內建 API 端點
- **本地替代**: 可以留空,不影響核心檢測功能

### BUILT_IN_FORGE_API_KEY
- **說明**: Manus 內建 API 密鑰
- **本地替代**: 可以留空

### VITE_FRONTEND_FORGE_API_KEY
- **說明**: 前端使用的 API 密鑰
- **本地替代**: 可以留空

### VITE_FRONTEND_FORGE_API_URL
- **說明**: 前端使用的 API 端點
- **本地替代**: 可以留空

## Analytics (可選)

### VITE_ANALYTICS_ENDPOINT
- **說明**: 分析服務端點
- **本地設置**: 可以留空

### VITE_ANALYTICS_WEBSITE_ID
- **說明**: 網站分析 ID
- **本地設置**: 可以留空

---

## 本地開發最小配置

創建 `.env` 文件,只需設置以下必需變數:

```bash
# .env
DATABASE_URL=mysql://root:yourpassword@localhost:3306/site_migration_checker
JWT_SECRET=my-local-dev-secret-key-12345
VITE_APP_TITLE=網站遷移自動化檢測工具
VITE_APP_LOGO=/logo.svg

# 以下可選,留空不影響核心功能
OAUTH_SERVER_URL=
VITE_OAUTH_PORTAL_URL=
VITE_APP_ID=
OWNER_OPEN_ID=
OWNER_NAME=
BUILT_IN_FORGE_API_URL=
BUILT_IN_FORGE_API_KEY=
VITE_FRONTEND_FORGE_API_KEY=
VITE_FRONTEND_FORGE_API_URL=
VITE_ANALYTICS_ENDPOINT=
VITE_ANALYTICS_WEBSITE_ID=
```

---

## 驗證環境變數

```bash
# 檢查環境變數是否正確載入
node -e "console.log(process.env.DATABASE_URL)"

# 測試資料庫連接
node -e "
import { drizzle } from 'drizzle-orm/mysql2';
const db = drizzle(process.env.DATABASE_URL);
console.log('Database connected successfully');
"
```
