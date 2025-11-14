# 網站遷移自動化檢測工具 - 專案交接文件

## 📋 專案概述

**專案名稱**: 網站遷移自動化檢測工具 (Site Migration Checker)  
**專案路徑**: `/home/ubuntu/site-migration-checker`  
**當前版本**: `cde6716a`  
**開發服務器**: https://3000-i28b4wlwfayf7ueuv4scc-4720d0c4.manus-asia.computer  
**資料庫**: MySQL/TiDB (已配置環境變數 `DATABASE_URL`)

### 專案目標

系統性地檢測網站遷移後的技術性 SEO、內容和重定向問題,將數千個手動檢查工作縮短至數分鐘,確保遷移後的平穩與成功。

### 核心功能

1. **自動爬取舊網站** - 從起始 URL 自動發現所有頁面
2. **重定向檢查** - 驗證舊網址是否正確重定向到新網址
3. **SEO 檢查** - 檢測 title、meta description、canonical、hreflang 等
4. **內容完整性檢查** - 識別空商品頁、空列表頁
5. **異常頁面檢測** - 識別 404、500 等錯誤頁面
6. **批量標記與追蹤** - 支援標記問題為「已修復」或「已忽略」
7. **多格式報告導出** - 支援 JSON、CSV、Excel 格式

---

## 🏗️ 技術架構

### 技術棧

**前端**:
- React 19 + TypeScript
- Tailwind CSS 4
- tRPC 11 (端到端類型安全)
- Wouter (路由)
- Shadcn/ui (UI 組件)
- Lucide React (圖標)

**後端**:
- Node.js + Express 4
- tRPC 11 (API 層)
- Drizzle ORM (資料庫)
- Puppeteer (JavaScript 渲染支援)
- Axios (HTTP 請求)
- Cheerio (HTML 解析)

**資料庫**:
- MySQL/TiDB
- 主要表: `check_tasks`, `check_results`, `issue_stats`

### 專案結構

```
site-migration-checker/
├── client/                    # 前端代碼
│   ├── src/
│   │   ├── pages/            # 頁面組件
│   │   │   ├── Home.tsx      # 首頁
│   │   │   ├── NewCheck.tsx  # 新檢測頁面
│   │   │   ├── Tasks.tsx     # 任務列表
│   │   │   └── TaskDetail.tsx # 任務詳情
│   │   ├── components/       # 共用組件
│   │   ├── lib/trpc.ts       # tRPC 客戶端
│   │   └── index.css         # 全局樣式
│   └── public/               # 靜態資源
├── server/                    # 後端代碼
│   ├── routers.ts            # tRPC 路由定義
│   ├── db.ts                 # 資料庫操作
│   ├── checkers/             # 檢測模組
│   │   ├── check-coordinator.ts  # 檢測協調器
│   │   ├── url-source.ts         # URL 來源管理
│   │   ├── robots-guard.ts       # robots.txt 檢查
│   │   ├── redirect-checker.ts   # 重定向檢查
│   │   └── page-checker.ts       # 頁面檢查
│   ├── reports/              # 報告生成
│   ├── browser-pool.ts       # Puppeteer 瀏覽器池
│   ├── sse-handler.ts        # SSE 進度推送
│   └── _core/                # 核心框架代碼
├── drizzle/                   # 資料庫 schema
│   └── schema.ts
├── shared/                    # 前後端共用類型
│   └── check-types.ts
└── todo.md                    # 任務清單
```

---

## 📊 當前工作進度

### ✅ 已完成功能 (95%)

#### 核心檢測引擎
- ✅ URL 來源管理 (Sitemap, File, List, Crawl)
- ✅ Robots.txt 規則檢查
- ✅ 重定向鏈檢查 (支援多級重定向)
- ✅ Canonical 標籤檢查
- ✅ 頁面內容啟發式檢查 (空商品頁、空列表頁)
- ✅ SEO 基礎與進階檢查 (title, meta, hreflang)
- ✅ Puppeteer JavaScript 渲染支援

#### API 服務
- ✅ tRPC API 完整實作
- ✅ 同步檢測端點 (`check.runSync`)
- ✅ SSE 即時進度推送 (已移除,改用直接跳轉)
- ✅ 報告生成系統 (JSON, CSV, Excel)
- ✅ 批量標記 API (`check.markResults`)

#### 前端介面
- ✅ 首頁與導航
- ✅ 新檢測頁面 (雙網址輸入)
- ✅ 任務列表頁面
- ✅ 任務詳情頁面 (表格、篩選、標記)
- ✅ 錯誤類型篩選 (異常頁面、空商品頁、空列表頁、SEO 問題)
- ✅ 標記狀態篩選 (全部、未標記、已修復、已忽略)
- ✅ 批量標記功能 (多選、批量操作)
- ✅ 報告導出功能 (CSV, JSON, Excel)
- ✅ 結果詳細資訊面板

#### 測試
- ✅ 後端模組測試 (16/16 通過)
- ✅ 端到端測試 (7/7 通過)
- ✅ 完整檢測流程驗證

### 🚧 進行中功能 (5%)

#### 前端 UI 優化
- ⏳ 批量標記功能的前端 UI 完善
  - 已實作: 多選框、批量操作按鈕、標記狀態篩選
  - 待優化: 樂觀更新、錯誤處理、加載狀態

### 📝 待開發功能

根據 `todo.md` 和用戶反饋,以下功能尚未實作:

1. **任務列表自動刷新** (優先級: 高)
   - 實作輪詢機制,每 5 秒自動更新正在運行的任務狀態
   - 避免用戶手動刷新頁面

2. **並發檢測優化** (優先級: 高)
   - 當前為串行檢測,大批量 URL 耗時長
   - 建議實作 Promise.all 並發檢測 (5-10 個並發)

3. **錯誤重試機制** (優先級: 中)
   - 網絡請求失敗時自動重試 (最多 3 次)
   - 顯示詳細錯誤原因和修復建議

4. **檢測歷史對比** (優先級: 中)
   - 支援選擇同一網站的兩次檢測結果進行對比
   - 視覺化顯示問題改善趨勢

5. **標記備註功能** (優先級: 低)
   - 允許用戶在標記時添加備註說明
   - 記錄修復方法或忽略原因

---

## 🔧 技術細節

### 資料庫 Schema

#### `check_tasks` 表
```sql
CREATE TABLE check_tasks (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT NOT NULL,
  taskName VARCHAR(255) NOT NULL,
  oldSiteUrl TEXT NOT NULL,
  newSiteUrl TEXT NOT NULL,
  status ENUM('pending', 'running', 'completed', 'failed') DEFAULT 'pending',
  sourceType ENUM('sitemap', 'file', 'list', 'crawl') NOT NULL,
  sourceConfig JSON,
  enableRobotsCheck BOOLEAN DEFAULT FALSE,
  enableRedirectCheck BOOLEAN DEFAULT TRUE,
  enableCanonicalCheck BOOLEAN DEFAULT TRUE,
  enableContentCheck BOOLEAN DEFAULT FALSE,
  enableSeoCheck BOOLEAN DEFAULT TRUE,
  checkConfig JSON,
  totalUrls INT DEFAULT 0,
  completedUrls INT DEFAULT 0,
  passedUrls INT DEFAULT 0,
  failedUrls INT DEFAULT 0,
  totalIssues INT DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  startedAt TIMESTAMP,
  completedAt TIMESTAMP
);
```

#### `check_results` 表
```sql
CREATE TABLE check_results (
  id INT PRIMARY KEY AUTO_INCREMENT,
  taskId INT NOT NULL,
  url TEXT NOT NULL,
  finalUrl TEXT,
  status ENUM('pending', 'running', 'completed', 'failed') DEFAULT 'pending',
  passed BOOLEAN DEFAULT FALSE,
  statusCode INT,
  redirectChain JSON,
  robotsBlocked BOOLEAN DEFAULT FALSE,
  redirectIssues JSON,
  canonicalIssues JSON,
  contentIssues JSON,
  seoIssues JSON,
  pageTitle TEXT,
  metaDescription TEXT,
  canonicalUrl TEXT,
  errorMessage TEXT,
  markStatus ENUM('fixed', 'ignored') DEFAULT NULL,
  markedAt TIMESTAMP,
  markedBy INT,
  completedAt TIMESTAMP,
  FOREIGN KEY (taskId) REFERENCES check_tasks(id)
);
```

### 核心檢測流程

```typescript
// 檢測協調器流程 (server/checkers/check-coordinator.ts)
async run(onProgress?: ProgressCallback): Promise<CheckReport> {
  // 1. 獲取 URL 清單 (爬蟲或其他來源)
  const urls = await fetchUrls(this.sourceConfig, onProgress);
  
  // 2. 初始化檢查器
  const robotsGuard = new RobotsGuard(robotsTxtUrl);
  const redirectChecker = new RedirectChecker(config);
  const pageChecker = new PageChecker(config);
  
  // 3. 逐個檢測 URL (當前為串行)
  for (const url of urls) {
    const result = await this.checkUrl(url, robotsGuard, redirectChecker, pageChecker);
    results.push(result);
    onProgress?.({ type: 'item_done', data: { url, completed, total } });
  }
  
  // 4. 生成摘要
  return { results, summary: this.generateSummary(results) };
}
```

### tRPC API 設計

```typescript
// server/routers.ts
export const appRouter = router({
  check: router({
    // 同步檢測 (當前使用)
    runSync: protectedProcedure
      .input(z.object({ taskName, oldSiteUrl, newSiteUrl, ... }))
      .mutation(async ({ ctx, input }) => {
        const taskId = await createCheckTask(input);
        const report = await coordinator.run((event) => {
          sendProgressEvent(taskId, event); // SSE 推送
        });
        await updateCheckTask(taskId, { status: 'completed', ... });
        return { taskId, results: report.results };
      }),
    
    // 獲取任務列表
    getUserTasks: protectedProcedure.query(({ ctx }) => {
      return getUserCheckTasks(ctx.user.id);
    }),
    
    // 獲取任務詳情
    getTask: protectedProcedure
      .input(z.object({ taskId: z.number() }))
      .query(({ input }) => {
        return getCheckTask(input.taskId);
      }),
    
    // 批量標記結果
    markResults: protectedProcedure
      .input(z.object({ resultIds: z.array(z.number()), markStatus: z.enum(['fixed', 'ignored']) }))
      .mutation(async ({ ctx, input }) => {
        for (const id of input.resultIds) {
          await updateCheckResultMarkStatus(id, input.markStatus, ctx.user.id);
        }
        return { success: true };
      }),
  }),
});
```

### 前端狀態管理

```typescript
// client/src/pages/TaskDetail.tsx - 篩選邏輯
const filterResults = (results: CheckResult[]) => {
  return results.filter(result => {
    // 錯誤類型篩選
    if (selectedErrorType !== 'all') {
      const hasError = result[`${selectedErrorType}Issues`]?.length > 0;
      if (!hasError) return false;
    }
    
    // 標記狀態篩選
    if (selectedMarkStatus === 'unmarked' && result.markStatus) return false;
    if (selectedMarkStatus === 'fixed' && result.markStatus !== 'fixed') return false;
    if (selectedMarkStatus === 'ignored' && result.markStatus !== 'ignored') return false;
    
    return true;
  });
};
```

---

## 🐛 已知問題與解決方案

### 1. 檢測卡在「檢測進行中」(已修復 ✅)

**問題描述**: 用戶點擊「開始檢測」後,頁面一直顯示「檢測進行中...」,無法跳轉到結果頁面。

**根本原因**: SSE (Server-Sent Events) 連接不穩定,前端等待 `complete` 事件但未收到。

**解決方案** (已實作):
- 移除 SSE 實時進度推送
- 檢測啟動後延遲 2 秒直接跳轉到結果頁面
- 後端檢測流程正常運行並保存結果
- 用戶在結果頁面可以看到完整數據

**代碼位置**: `client/src/pages/NewCheck.tsx` (第 45-59 行)

```typescript
const runCheckMutation = trpc.check.runSync.useMutation({
  onSuccess: (data) => {
    toast.success("檢測已啟動,正在處理中...");
    setTimeout(() => {
      setLocation(`/tasks/${data.taskId}`);
    }, 2000);
  },
});
```

### 2. 大批量 URL 檢測耗時長 (待優化 ⚠️)

**問題描述**: 當前為串行檢測,檢測 1000 個 URL 需要較長時間。

**建議解決方案**:
1. 實作並發檢測 (Promise.all)
2. 控制並發數量 (建議 5-10 個)
3. 添加進度條顯示已完成百分比

**參考代碼**:
```typescript
// server/checkers/check-coordinator.ts
const CONCURRENCY = 5;
for (let i = 0; i < urls.length; i += CONCURRENCY) {
  const batch = urls.slice(i, i + CONCURRENCY);
  const batchResults = await Promise.all(
    batch.map(url => this.checkUrl(url, robotsGuard, redirectChecker, pageChecker))
  );
  results.push(...batchResults);
}
```

### 3. Puppeteer 記憶體佔用高 (已優化 ✅)

**問題描述**: 每次檢測都啟動新的瀏覽器實例,記憶體佔用高。

**解決方案** (已實作):
- 實作 Browser 池管理器 (`server/browser-pool.ts`)
- 復用瀏覽器實例
- 控制並發數量

---

## 📅 工作排程建議

### 第一週: 性能優化 (優先級: 高)

**目標**: 提升檢測速度,改善用戶體驗

1. **Day 1-2: 實作並發檢測**
   - 修改 `check-coordinator.ts` 支援並發
   - 添加並發數量配置選項
   - 測試驗證正確性

2. **Day 3-4: 實作任務列表自動刷新**
   - 在 `Tasks.tsx` 添加輪詢邏輯
   - 每 5 秒更新正在運行的任務狀態
   - 優化 UI 避免閃爍

3. **Day 5: 測試與優化**
   - 端到端測試
   - 性能測試 (測試 100, 500, 1000 個 URL)
   - 修復發現的問題

### 第二週: 功能增強 (優先級: 中)

**目標**: 增強錯誤處理和用戶體驗

1. **Day 1-2: 實作錯誤重試機制**
   - 在 `redirect-checker.ts` 和 `page-checker.ts` 添加重試邏輯
   - 記錄重試次數和失敗原因
   - 在前端顯示詳細錯誤信息

2. **Day 3-4: 優化批量標記 UI**
   - 實作樂觀更新 (Optimistic Update)
   - 改善加載狀態顯示
   - 添加錯誤處理和回滾邏輯

3. **Day 5: 測試與文檔**
   - 完整功能測試
   - 更新用戶文檔
   - 準備發布

### 第三週: 進階功能 (優先級: 低)

**目標**: 實作進階分析功能

1. **Day 1-3: 實作檢測歷史對比**
   - 設計對比 UI
   - 實作後端對比邏輯
   - 生成趨勢圖表

2. **Day 4-5: 實作標記備註功能**
   - 資料庫添加 `markNote` 欄位
   - 前端添加備註輸入框
   - 在詳情面板顯示備註

---

## 🔑 關鍵決策記錄

### 1. 為何移除 SSE 實時進度推送?

**決策**: 移除 SSE,改用直接跳轉到結果頁面

**原因**:
- SSE 連接在某些網絡環境下不穩定
- 用戶反饋檢測卡住,影響核心功能使用
- MVP 精神: 優先保證核心功能可用

**影響**:
- ✅ 檢測功能立即可用
- ✅ 代碼更簡單,維護成本低
- ❌ 無法實時看到進度 (可用輪詢替代)

### 2. 為何選擇 tRPC 而非 REST API?

**決策**: 使用 tRPC 作為 API 層

**原因**:
- 端到端類型安全,減少錯誤
- 自動生成客戶端,無需手動維護 API 文檔
- 與 TypeScript 生態整合良好

**影響**:
- ✅ 開發效率高,類型錯誤在編譯時發現
- ✅ 重構安全,修改後端自動更新前端
- ❌ 學習曲線略高 (但文檔完善)

### 3. 為何使用 Puppeteer 而非簡單的 HTTP 請求?

**決策**: 支援 Puppeteer JavaScript 渲染 (可選)

**原因**:
- 現代網站大量使用 JavaScript 動態渲染
- 簡單的 HTTP 請求無法獲取完整內容
- SEO 檢查需要渲染後的 DOM

**影響**:
- ✅ 支援現代 SPA 網站
- ✅ 檢測結果更準確
- ❌ 記憶體佔用高,速度較慢 (已優化)

---

## 🚀 部署與環境

### 開發環境

```bash
# 啟動開發服務器
cd /home/ubuntu/site-migration-checker
pnpm dev

# 開發服務器地址
https://3000-i28b4wlwfayf7ueuv4scc-4720d0c4.manus-asia.computer
```

### 環境變數

已自動注入,無需手動配置:

```env
DATABASE_URL=mysql://...
JWT_SECRET=...
OAUTH_SERVER_URL=...
VITE_APP_ID=...
VITE_APP_TITLE=網站遷移自動化檢測工具
# ... 其他系統環境變數
```

### 資料庫管理

```bash
# 推送 schema 變更
pnpm db:push

# 查看資料庫內容 (使用 Management UI)
# 點擊右側面板 -> Database
```

### 檢查點管理

```bash
# 當前版本
cde6716a - 修復檢測卡住問題 (最新)
27533e1d - 添加標記狀態篩選功能
69f1b916 - 初始檢查點

# 回滾到特定版本 (如需要)
# 使用 webdev_rollback_checkpoint 工具
```

---

## 📚 重要文件索引

### 核心代碼文件

| 文件路徑 | 說明 | 關鍵功能 |
|---------|------|---------|
| `server/routers.ts` | tRPC API 路由定義 | 所有 API 端點 |
| `server/db.ts` | 資料庫操作函數 | CRUD 操作 |
| `server/checkers/check-coordinator.ts` | 檢測協調器 | 檢測流程控制 |
| `server/checkers/url-source.ts` | URL 來源管理 | 爬蟲邏輯 |
| `server/checkers/redirect-checker.ts` | 重定向檢查 | 重定向鏈驗證 |
| `server/checkers/page-checker.ts` | 頁面檢查 | SEO、內容檢查 |
| `server/browser-pool.ts` | Puppeteer 池 | 瀏覽器管理 |
| `client/src/pages/NewCheck.tsx` | 新檢測頁面 | 檢測表單 |
| `client/src/pages/TaskDetail.tsx` | 任務詳情頁面 | 結果展示、篩選、標記 |
| `drizzle/schema.ts` | 資料庫 Schema | 表結構定義 |

### 文檔文件

| 文件路徑 | 說明 |
|---------|------|
| `todo.md` | 任務清單 (最新進度) |
| `HANDOVER.md` | 本交接文檔 |
| `TEST_REPORT.md` | 測試報告 |
| `TESTING_CHECKLIST.md` | 測試檢查清單 |
| `README.md` | 專案說明 (模板自帶) |

### 測試文件

| 文件路徑 | 說明 |
|---------|------|
| `comprehensive-test.mjs` | 後端模組測試 |
| `e2e-test.mjs` | 端到端測試 |

---

## 🔍 常見問題 FAQ

### Q1: 如何添加新的檢測規則?

**A**: 在 `server/checkers/page-checker.ts` 中添加新的檢查邏輯:

```typescript
// 1. 在 PageChecker 類中添加新方法
private checkNewRule(html: string, url: string): Issue[] {
  const issues: Issue[] = [];
  // 檢查邏輯
  if (/* 條件 */) {
    issues.push({
      category: 'seo',
      type: 'new_rule_violation',
      severity: 'error',
      message: '錯誤描述',
      recommendation: '修復建議',
    });
  }
  return issues;
}

// 2. 在 check() 方法中調用
async check(url: string, html: string): Promise<CheckResult> {
  // ...
  if (this.enabledChecks.seo) {
    result.issues.push(...this.checkNewRule(html, url));
  }
  // ...
}
```

### Q2: 如何修改篩選邏輯?

**A**: 在 `client/src/pages/TaskDetail.tsx` 中修改 `filterResults` 函數:

```typescript
const filterResults = (results: CheckResult[]) => {
  return results.filter(result => {
    // 添加新的篩選條件
    if (newFilterCondition) {
      // 篩選邏輯
    }
    return true;
  });
};
```

### Q3: 如何調整並發數量?

**A**: 在 `server/checkers/check-coordinator.ts` 中添加配置:

```typescript
const CONCURRENCY = 5; // 調整此值

// 在 run() 方法中實作並發邏輯
for (let i = 0; i < urls.length; i += CONCURRENCY) {
  const batch = urls.slice(i, i + CONCURRENCY);
  const batchResults = await Promise.all(/* ... */);
}
```

### Q4: 如何查看檢測日誌?

**A**: 
1. 後端日誌: 在開發服務器終端查看
2. 前端日誌: 打開瀏覽器開發者工具 (F12) -> Console
3. 資料庫記錄: Management UI -> Database -> check_tasks / check_results

### Q5: 如何處理記憶體不足問題?

**A**: 
1. 減少並發數量
2. 調整 Puppeteer 池大小 (`server/browser-pool.ts`)
3. 分批處理大量 URL
4. 關閉不必要的檢測模組

---

## 📞 聯絡資訊與資源

### 專案資源

- **開發服務器**: https://3000-i28b4wlwfayf7ueuv4scc-4720d0c4.manus-asia.computer
- **資料庫**: 通過 Management UI 訪問
- **代碼倉庫**: `/home/ubuntu/site-migration-checker`

### 技術文檔

- **tRPC 文檔**: https://trpc.io/docs
- **Drizzle ORM**: https://orm.drizzle.team/docs
- **Puppeteer**: https://pptr.dev/
- **Shadcn/ui**: https://ui.shadcn.com/

### 關鍵決策者

- **專案擁有者**: wang Foo (User ID: 根據 `OWNER_NAME` 環境變數)
- **當前開發者**: AI Agent (Manus)

---

## ✅ 交接檢查清單

### 環境準備
- [ ] 確認開發服務器正常運行
- [ ] 確認資料庫連接正常
- [ ] 確認所有環境變數已配置
- [ ] 確認依賴套件已安裝 (`pnpm install`)

### 代碼理解
- [ ] 閱讀本交接文檔
- [ ] 閱讀 `todo.md` 了解任務進度
- [ ] 閱讀 `TEST_REPORT.md` 了解測試情況
- [ ] 瀏覽核心代碼文件 (見「重要文件索引」)

### 功能測試
- [ ] 測試創建新檢測任務
- [ ] 測試檢測流程是否正常完成
- [ ] 測試結果頁面篩選功能
- [ ] 測試批量標記功能
- [ ] 測試報告導出功能

### 開發準備
- [ ] 設置開發環境 (IDE, 插件等)
- [ ] 運行測試腳本驗證環境
- [ ] 創建測試檢測任務熟悉流程
- [ ] 閱讀待開發功能列表

---

## 🎯 下一步行動建議

### 立即行動 (本週)
1. ✅ 運行一次完整的檢測流程,熟悉系統
2. ✅ 閱讀核心代碼文件,理解架構
3. ✅ 開始實作並發檢測優化

### 短期目標 (2週內)
1. 完成性能優化 (並發檢測、任務列表刷新)
2. 完成錯誤處理增強
3. 完成批量標記 UI 優化

### 長期目標 (1個月內)
1. 實作檢測歷史對比功能
2. 實作標記備註功能
3. 準備生產環境部署

---

## 📝 更新日誌

| 日期 | 版本 | 更新內容 | 負責人 |
|------|------|---------|--------|
| 2025-11-13 | cde6716a | 修復檢測卡住問題,移除 SSE | AI Agent |
| 2025-11-13 | 27533e1d | 添加標記狀態篩選功能 | AI Agent |
| 2025-11-13 | 69f1b916 | 初始專案建立 | AI Agent |

---

**文檔版本**: 1.0  
**最後更新**: 2025-11-13  
**更新者**: AI Agent (Manus)

---

## 🙏 結語

感謝您接手這個專案!這個工具的核心功能已經完整實作並通過測試,當前最重要的是性能優化和用戶體驗改善。

如果在開發過程中遇到任何問題,請參考:
1. 本交接文檔的「常見問題 FAQ」
2. `todo.md` 中的詳細任務描述
3. 核心代碼文件中的註釋
4. 技術文檔連結

祝開發順利! 🚀
