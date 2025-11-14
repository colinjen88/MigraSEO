import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, json } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * 檢測任務表 - 記錄每次檢測任務的配置與狀態
 */
export const checkTasks = mysqlTable("check_tasks", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").default(0).notNull(),
  
  // 任務基本資訊
  taskName: varchar("taskName", { length: 255 }).notNull(),
  status: mysqlEnum("status", ["pending", "running", "completed", "failed"]).default("pending").notNull(),
  
  // 舊網址和新網址
  oldSiteUrl: text("oldSiteUrl").notNull(), // 舊網站根網址
  newSiteUrl: text("newSiteUrl").notNull(), // 新網站根網址
  
  // URL 來源配置(保留向下相容)
  sourceType: mysqlEnum("sourceType", ["sitemap", "file", "list", "crawl"]).notNull(),
  sourceConfig: json("sourceConfig").notNull(), // 存儲來源配置 (URL, 檔案路徑, 列表等)
  
  // 檢測模組配置
  enableRobotsCheck: boolean("enableRobotsCheck").default(false).notNull(),
  enableRedirectCheck: boolean("enableRedirectCheck").default(true).notNull(),
  enableCanonicalCheck: boolean("enableCanonicalCheck").default(true).notNull(),
  enableContentCheck: boolean("enableContentCheck").default(false).notNull(),
  enableSeoCheck: boolean("enableSeoCheck").default(true).notNull(),
  
  // 檢測配置參數
  checkConfig: json("checkConfig"), // 存儲詳細配置 (超時時間、最大重定向次數、CSS 選擇器等)
  
  // 統計資訊
  totalUrls: int("totalUrls").default(0).notNull(),
  completedUrls: int("completedUrls").default(0).notNull(),
  passedUrls: int("passedUrls").default(0).notNull(),
  failedUrls: int("failedUrls").default(0).notNull(),
  totalIssues: int("totalIssues").default(0).notNull(),
  
  // 時間戳記
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
});

export type CheckTask = typeof checkTasks.$inferSelect;
export type InsertCheckTask = typeof checkTasks.$inferInsert;

/**
 * 檢測結果表 - 記錄每個 URL 的詳細檢測結果
 */
export const checkResults = mysqlTable("check_results", {
  id: int("id").autoincrement().primaryKey(),
  taskId: int("taskId").notNull(),
  
  // URL 資訊
  url: text("url").notNull(),
  finalUrl: text("finalUrl"), // 最終重定向 URL
  
  // 檢測狀態
  status: mysqlEnum("status", ["pending", "completed", "error"]).default("pending").notNull(),
  passed: boolean("passed").default(true).notNull(),
  
  // HTTP 資訊
  statusCode: int("statusCode"),
  redirectChain: json("redirectChain"), // 重定向鏈 [{url, statusCode}]
  
  // 檢測結果詳情
  robotsBlocked: boolean("robotsBlocked").default(false).notNull(),
  redirectIssues: json("redirectIssues"), // 重定向問題列表
  canonicalIssues: json("canonicalIssues"), // Canonical 問題列表
  contentIssues: json("contentIssues"), // 內容問題列表
  seoIssues: json("seoIssues"), // SEO 問題列表
  
  // 頁面元數據
  pageTitle: text("pageTitle"),
  metaDescription: text("metaDescription"),
  canonicalUrl: text("canonicalUrl"),
  
  // 錯誤資訊
  errorMessage: text("errorMessage"),
  
  // 標記狀態 (用於修復追蹤)
  markStatus: mysqlEnum("markStatus", ["fixed", "ignored"]), // null = 未標記
  markedAt: timestamp("markedAt"),
  markedBy: int("markedBy"), // user ID
  
  // 時間戳記
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
});

export type CheckResult = typeof checkResults.$inferSelect;
export type InsertCheckResult = typeof checkResults.$inferInsert;

/**
 * 問題統計表 - 用於快速查詢問題頻率
 */
export const issueStats = mysqlTable("issue_stats", {
  id: int("id").autoincrement().primaryKey(),
  taskId: int("taskId").notNull(),
  
  // 問題分類
  issueCategory: varchar("issueCategory", { length: 50 }).notNull(), // redirect, canonical, content, seo
  issueType: varchar("issueType", { length: 100 }).notNull(), // 具體問題類型 (如 NO_REDIRECT_200)
  
  // 統計資訊
  count: int("count").default(1).notNull(),
  
  // 範例 URL (最多存 3 個)
  exampleUrls: json("exampleUrls"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type IssueStat = typeof issueStats.$inferSelect;
export type InsertIssueStat = typeof issueStats.$inferInsert;
