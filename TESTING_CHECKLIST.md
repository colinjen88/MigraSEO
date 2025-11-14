# 網站遷移檢測工具 - 全面檢查清單

## 檢查日期
2025-11-13

## 檢查目標
確保所有功能真正可用,不只是表面的 UI

---

## 第一階段:後端模組檢查

### 1.1 URL 來源管理 (url-source.ts)
- [ ] fetchUrls 函數是否完整實作
- [ ] crawlWebsite 函數是否能真正爬取網站
- [ ] parseSitemap 函數是否能解析 sitemap
- [ ] parseUrlList 函數是否能解析 URL 列表
- [ ] 錯誤處理是否完善

### 1.2 Robots.txt 檢查 (robots-guard.ts)
- [ ] RobotsGuard 類是否完整實作
- [ ] isBlocked 方法是否能正確判斷
- [ ] robots.txt 解析是否正確

### 1.3 重定向檢查 (redirect-checker.ts)
- [ ] RedirectChecker 類是否完整實作
- [ ] check 方法是否能追蹤重定向鏈
- [ ] 是否能檢測 301/302/307/308
- [ ] 是否能檢測重定向循環
- [ ] 是否能檢測過長的重定向鏈

### 1.4 頁面檢查 (page-checker.ts)
- [ ] PageChecker 類是否完整實作
- [ ] checkCanonical 是否能檢測 Canonical 問題
- [ ] checkContent 是否能檢測空商品頁/空列表頁
- [ ] checkSeo 是否能檢測 SEO 問題
- [ ] JSDOM 是否正確使用

### 1.5 檢測協調器 (check-coordinator.ts)
- [ ] CheckCoordinator 類是否完整實作
- [ ] run 方法是否能執行完整流程
- [ ] checkUrl 方法是否能檢測單個 URL
- [ ] 進度回調是否正確觸發
- [ ] 錯誤處理是否完善

### 1.6 報告生成器 (report-generator.ts)
- [ ] generateJson 是否能生成 JSON 報告
- [ ] generateCsv 是否能生成 CSV 報告
- [ ] generateExcel 是否能生成 Excel 報告

---

## 第二階段:資料庫操作檢查

### 2.1 Schema 定義 (drizzle/schema.ts)
- [ ] checkTasks 表是否正確定義
- [ ] checkResults 表是否正確定義
- [ ] issueStats 表是否正確定義
- [ ] 關聯關係是否正確

### 2.2 資料庫查詢 (server/db.ts)
- [ ] createCheckTask 是否能創建任務
- [ ] updateCheckTask 是否能更新任務
- [ ] getCheckTask 是否能查詢任務
- [ ] getUserCheckTasks 是否能查詢用戶任務列表
- [ ] createCheckResult 是否能保存結果
- [ ] getCheckResults 是否能查詢結果
- [ ] createIssueStat 是否能保存統計
- [ ] getIssueStats 是否能查詢統計

---

## 第三階段:API 端點檢查

### 3.1 tRPC 路由器 (server/routers.ts)
- [ ] check.runSync 是否完整實作
- [ ] check.getTask 是否完整實作
- [ ] check.listTasks 是否完整實作
- [ ] check.getResults 是否完整實作
- [ ] check.generateReport 是否完整實作
- [ ] 輸入驗證是否正確
- [ ] 錯誤處理是否完善
- [ ] 認證保護是否正確

---

## 第四階段:前端功能檢查

### 4.1 新檢測頁面 (NewCheck.tsx)
- [ ] 表單是否能正確提交
- [ ] URL 驗證是否正確
- [ ] 檢測選項是否能正確傳遞
- [ ] 進度顯示是否正確更新
- [ ] 錯誤處理是否完善
- [ ] 完成後是否能跳轉到結果頁

### 4.2 任務列表頁面 (TaskList.tsx)
- [ ] 是否能正確顯示任務列表
- [ ] 是否能正確顯示任務狀態
- [ ] 點擊任務是否能跳轉到詳情頁

### 4.3 任務詳情頁面 (TaskDetail.tsx)
- [ ] 是否能正確顯示任務信息
- [ ] 是否能正確顯示檢測結果
- [ ] 篩選標籤是否正常工作
- [ ] 詳情展開是否正常工作
- [ ] 報告下載是否正常工作

---

## 第五階段:端到端測試

### 5.1 完整流程測試
- [ ] 用戶登入
- [ ] 創建新檢測任務
- [ ] 填寫表單並提交
- [ ] 後端執行檢測
- [ ] 結果保存到資料庫
- [ ] 跳轉到結果頁面
- [ ] 查看檢測結果
- [ ] 使用篩選功能
- [ ] 下載報告

### 5.2 邊界情況測試
- [ ] 無效的 URL
- [ ] 不存在的網站
- [ ] 超大網站(>5000頁)
- [ ] 網絡錯誤
- [ ] 超時情況

---

## 發現的問題記錄

### 問題 1:
- **描述**:
- **位置**:
- **嚴重程度**:
- **狀態**:

### 問題 2:
- **描述**:
- **位置**:
- **嚴重程度**:
- **狀態**:

---

## 測試結果總結

### 通過的測試:
- 

### 失敗的測試:
- 

### 待修復的問題:
- 

### 建議的改進:
- 
