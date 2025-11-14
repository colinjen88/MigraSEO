# SEO 全站遷移檢查專案重構工作排程

## 目標
- 專案聚焦於「全站掃描舊站，確保所有網頁 SEO 分數正確轉移到新站」
- 徹底移除所有與登入、帳號、Manus、OAuth、user/session 無關的功能與程式碼
- 前後端僅保留 SEO 檢查、任務建立、結果查詢等核心功能

---

## 階段任務

### 1. 徹底移除 Manus/OAuth 相關依賴與程式碼
- [ ] 刪除 .env、package.json、程式碼、型別、UI 中所有 Manus/OAuth 相關內容
- [ ] 移除 server context、sdk、user/session 驗證
- [ ] 移除前端登入、帳號顯示、ManusDialog 等元件

### 2. 重構前端 UI，聚焦 SEO 檢查
- [ ] 刪除首頁、Header、任務頁面等所有與登入、帳號相關的 UI
- [ ] 調整首頁與操作流程，僅保留 SEO 檢查、任務建立、結果查詢

### 3. 重構後端 context 與 API
- [ ] context 不再注入 user，API 完全公開
- [ ] routers、trpc、db 只處理 SEO 檢查任務

### 4. 優化 SEO 檢查流程與 UI 體驗
- [ ] 確保首頁、任務建立、結果查詢等流程聚焦於 SEO 檢查
- [ ] UI/UX 只顯示 SEO 檢查相關資訊

### 5. 文件與進度追蹤
- [ ] 持續更新本文件，記錄每階段完成情況

---

> 本文件由 GitHub Copilot 自動產生與維護，確保專案重構聚焦 SEO 全站遷移檢查。
