// URL 來源類型
export type SourceType = "sitemap" | "file" | "list" | "crawl";

// URL 來源配置
export interface SourceConfig {
  type: SourceType;
  sitemap?: string; // sitemap.xml URL
  file?: string; // 檔案路徑或內容
  list?: string[]; // URL 列表
  crawl?: {
    startUrl: string;
    maxPages?: number; // 預設 5000
  };
}

// 檢測配置
export interface CheckConfig {
  // robots.txt 配置
  robotsTxtUrl?: string;
  
  // 重定向檢查配置
  maxRedirects?: number; // 預設 5
  expectedDomain?: string;
  
  // Canonical 檢查配置
  expectedCanonicalDomain?: string;
  
  // 內容檢查配置 (CSS 選擇器)
  contentSelectors?: {
    productTitle?: string;
    price?: string;
    productImage?: string;
    categoryItems?: string;
    breadcrumb?: string;
  };
  
  // 通用配置
  timeout?: number; // 請求超時 (毫秒), 預設 30000
  userAgent?: string;
}

// 重定向問題類型
export type RedirectIssueType =
  | "NO_REDIRECT_200"
  | "OLD_URL_404"
  | "USE_302_REDIRECT"
  | "CHAIN_TOO_LONG"
  | "REDIRECT_TO_HOMEPAGE"
  | "UNEXPECTED_FINAL_URL"
  | "UNEXPECTED_STATUS";

// Canonical 問題類型
export type CanonicalIssueType =
  | "MISSING_CANONICAL"
  | "MULTIPLE_CANONICAL"
  | "CANONICAL_NOT_ABSOLUTE"
  | "CANONICAL_NOT_HTTPS"
  | "CANONICAL_DIFFERENT_DOMAIN";

// 內容問題類型
export type ContentIssueType =
  | "EMPTY_PRODUCT_TITLE"
  | "EMPTY_PRICE"
  | "EMPTY_PRODUCT_IMAGE"
  | "CATEGORY_EMPTY"
  | "EMPTY_BREADCRUMB";

// SEO 問題類型
export type SeoIssueType =
  | "MISSING_TITLE"
  | "TITLE_TOO_SHORT"
  | "TITLE_TOO_LONG"
  | "MISSING_META_DESCRIPTION"
  | "META_DESCRIPTION_TOO_SHORT"
  | "META_DESCRIPTION_TOO_LONG"
  | "MISSING_H1"
  | "MULTIPLE_H1"
  | "MISSING_OG_TITLE"
  | "MISSING_STRUCTURED_DATA"
  | "SCHEMA_INVALID_JSON"
  | "SCHEMA_MISSING_CONTEXT"
  | "SCHEMA_MISSING_TYPE"
  | "MISSING_HREFLANG"
  | "MISSING_X_DEFAULT"
  | "DUPLICATE_HREFLANG"
  | "INVALID_HREFLANG";

// 問題定義
export interface Issue {
  type: RedirectIssueType | CanonicalIssueType | ContentIssueType | SeoIssueType;
  category: "redirect" | "canonical" | "content" | "seo";
  message: string;
  details?: any;
}

// 重定向鏈項目
export interface RedirectChainItem {
  url: string;
  statusCode: number;
}

// URL 檢測結果
export interface UrlCheckResult {
  url: string;
  finalUrl?: string;
  statusCode?: number;
  redirectChain?: RedirectChainItem[];
  
  passed: boolean;
  robotsBlocked: boolean;
  
  issues: Issue[];
  
  // 頁面元數據
  pageTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  
  error?: string;
}

// 檢測摘要
export interface CheckSummary {
  totalUrls: number;
  completedUrls: number;
  passedUrls: number;
  failedUrls: number;
  totalIssues: number;
  issuesByCategory: {
    redirect: number;
    canonical: number;
    content: number;
    seo: number;
  };
}

// 完整檢測結果
export interface CheckReport {
  taskId?: number;
  results: UrlCheckResult[];
  summary: CheckSummary;
}

// SSE 事件類型
export type SseEventType = "START" | "ITEM_DONE" | "CRAWL_PROGRESS" | "SUMMARY" | "RESULT" | "HEARTBEAT" | "ERROR";

export interface SseEvent {
  type: SseEventType;
  data?: any;
}

// 報告格式
export type ReportFormat = "json" | "csv" | "excel";
