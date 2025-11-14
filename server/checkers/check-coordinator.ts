import { CheckConfig, SourceConfig, CheckReport, UrlCheckResult, CheckSummary } from "../../shared/check-types";
import { fetchUrls } from "./url-source";
import { RobotsGuard } from "./robots-guard";
import { RedirectChecker } from "./redirect-checker";
import { PageChecker } from "./page-checker";
import { renderPageWithPuppeteer } from "../browser-pool";
/**
 * 檢測協調器 - 協調所有檢測模組並追蹤進度
 */
export class CheckCoordinator {
  private sourceConfig: SourceConfig;
  private checkConfig: CheckConfig;
  private enabledChecks: {
    robots: boolean;
    redirect: boolean;
    canonical: boolean;
    content: boolean;
    seo: boolean;
  };
  private usePuppeteer: boolean;

  constructor(
    sourceConfig: SourceConfig,
    checkConfig: CheckConfig,
    enabledChecks: {
      robots?: boolean;
      redirect?: boolean;
      canonical?: boolean;
      content?: boolean;
      seo?: boolean;
    },
    usePuppeteer: boolean = false
  ) {
    this.sourceConfig = sourceConfig;
    this.checkConfig = checkConfig;
    this.enabledChecks = {
      robots: enabledChecks.robots ?? false,
      redirect: enabledChecks.redirect ?? true,
      canonical: enabledChecks.canonical ?? true,
      content: enabledChecks.content ?? false,
      seo: enabledChecks.seo ?? true,
    };
    this.usePuppeteer = usePuppeteer;
  }

  /**
   * 執行完整檢測流程
   */
  async run(
    onProgress?: (event: {
      type: "start" | "crawl_progress" | "item_done" | "summary";
      data?: any;
    }) => void
  ): Promise<CheckReport> {

    // 1. 獲取 URL 清單
    const urls = await fetchUrls(this.sourceConfig, (discovered) => {
      if (onProgress) {
        console.log(`[CheckCoordinator] Crawl progress: ${discovered}`);
        onProgress({
          type: "crawl_progress",
          data: { discovered },
        });
      }
    });

    console.log(`[CheckCoordinator] Start, totalUrls: ${urls.length}`);
    if (onProgress) {
      onProgress({
        type: "start",
        data: { totalUrls: urls.length },
      });
    }

    if (urls.length === 0) {
      console.warn('[CheckCoordinator] No URLs found, aborting.');
      if (onProgress) {
        onProgress({
          type: "error",
          data: { error: "未找到任何可檢查的頁面，請確認網址正確且可存取。" },
        });
      }
      return { results: [], summary: { total: 0, passed: 0, failed: 0, issues: 0 } };
    }

    // 2. 初始化 robots.txt 檢查器
    let robotsGuard: RobotsGuard | null = null;
    if (this.enabledChecks.robots && this.checkConfig.robotsTxtUrl) {
      robotsGuard = new RobotsGuard(this.checkConfig.robotsTxtUrl);
      await robotsGuard.initialize(this.checkConfig.robotsTxtUrl);
    }

    // 3. 初始化檢查器
    const redirectChecker = new RedirectChecker(this.checkConfig);
    const pageChecker = new PageChecker(this.checkConfig);

    // 4. 檢測每個 URL
    const results: UrlCheckResult[] = [];
    let completedCount = 0;

    for (const url of urls) {
      const result = await this.checkUrl(url, robotsGuard, redirectChecker, pageChecker);
      results.push(result);
      completedCount++;

      if (onProgress) {
        onProgress({
          type: "item_done",
          data: {
            url,
            passed: result.passed,
            completed: completedCount,
            total: urls.length,
          },
        });
      }
    }

    // 5. 生成摘要
    const summary = this.generateSummary(results);

    if (onProgress) {
      onProgress({
        type: "summary",
        data: summary,
      });
    }

    return {
      results,
      summary,
    };
  }

  /**
   * 檢測單個 URL
   */
  private async checkUrl(
    url: string,
    robotsGuard: RobotsGuard | null,
    redirectChecker: RedirectChecker,
    pageChecker: PageChecker
  ): Promise<UrlCheckResult> {
    const result: UrlCheckResult = {
      url,
      passed: true,
      robotsBlocked: false,
      issues: [],
    };

    try {
      // 檢查 robots.txt
      if (robotsGuard && robotsGuard.isBlocked(url)) {
        result.robotsBlocked = true;
        return result; // 被封鎖的 URL 不進行後續檢查
      }

      // 檢查重定向
      if (this.enabledChecks.redirect) {
        const redirectResult = await redirectChecker.check(url);
        result.finalUrl = redirectResult.finalUrl;
        result.statusCode = redirectResult.statusCode;
        result.redirectChain = redirectResult.redirectChain;
        result.issues.push(...redirectResult.issues);
      }

      // 獲取最終頁面的 HTML
      const finalUrl = result.finalUrl || url;
      let html: string | null = null;

      if (this.enabledChecks.canonical || this.enabledChecks.content || this.enabledChecks.seo) {
        try {
          if (this.usePuppeteer) {
            // 使用 Puppeteer 渲染頁面 (JS 渲染)
            const puppeteerResult = await renderPageWithPuppeteer(finalUrl, {
              waitTime: 2000, // 等待 2 秒讓 JS 執行
            });
            html = puppeteerResult.html;
            // 更新狀態碼 (如果 redirect checker 沒有設定)
            if (!result.statusCode) {
              result.statusCode = puppeteerResult.statusCode;
            }
          } else {
            // 使用傳統 fetch (靜態 HTML)
            const response = await fetch(finalUrl, {
              headers: {
                "User-Agent": this.checkConfig.userAgent || "Mozilla/5.0 (compatible; SiteMigrationChecker/1.0)",
              },
              signal: AbortSignal.timeout(this.checkConfig.timeout || 30000),
            });

            if (response.ok && response.headers.get("content-type")?.includes("text/html")) {
              html = await response.text();
            }
          }
        } catch (error) {
          console.error(`[CheckCoordinator] Error fetching ${finalUrl}:`, error);
          // 忽略頁面載入錯誤,繼續處理其他檢查
        }
      }

      // 檢查頁面內容、Canonical 和 SEO
      if (html) {
        const pageResult = await pageChecker.check(finalUrl, html);

        if (this.enabledChecks.canonical) {
          result.issues.push(...pageResult.canonicalIssues);
        }

        if (this.enabledChecks.content) {
          result.issues.push(...pageResult.contentIssues);
        }

        if (this.enabledChecks.seo) {
          result.issues.push(...pageResult.seoIssues);
        }

        result.pageTitle = pageResult.pageTitle;
        result.metaDescription = pageResult.metaDescription;
        result.canonicalUrl = pageResult.canonicalUrl;
      }

      // 判斷是否通過
      result.passed = result.issues.length === 0;
    } catch (error) {
      result.passed = false;
      result.error = error instanceof Error ? error.message : String(error);
    }

    return result;
  }

  /**
   * 生成檢測摘要
   */
  private generateSummary(results: UrlCheckResult[]): CheckSummary {
    const summary: CheckSummary = {
      totalUrls: results.length,
      completedUrls: results.length,
      passedUrls: 0,
      failedUrls: 0,
      totalIssues: 0,
      issuesByCategory: {
        redirect: 0,
        canonical: 0,
        content: 0,
        seo: 0,
      },
    };

    for (const result of results) {
      if (result.passed) {
        summary.passedUrls++;
      } else {
        summary.failedUrls++;
      }

      summary.totalIssues += result.issues.length;

      for (const issue of result.issues) {
        summary.issuesByCategory[issue.category]++;
      }
    }

    return summary;
  }
}
