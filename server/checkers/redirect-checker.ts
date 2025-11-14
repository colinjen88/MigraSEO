import { Issue, RedirectChainItem, CheckConfig } from "../../shared/check-types";

/**
 * 重定向鏈檢查模組
 */
export class RedirectChecker {
  private config: CheckConfig;

  constructor(config: CheckConfig) {
    this.config = config;
  }

  /**
   * 檢查重定向鏈
   */
  async check(url: string): Promise<{
    finalUrl: string;
    statusCode: number;
    redirectChain: RedirectChainItem[];
    issues: Issue[];
  }> {
    const issues: Issue[] = [];
    const redirectChain: RedirectChainItem[] = [];
    const maxRedirects = this.config.maxRedirects || 5;

    let currentUrl = url;
    let finalStatusCode = 0;

    try {
      // 手動追蹤重定向鏈
      for (let i = 0; i <= maxRedirects; i++) {
        const response = await fetch(currentUrl, {
          redirect: "manual",
          headers: {
            "User-Agent": this.config.userAgent || "Mozilla/5.0 (compatible; SiteMigrationChecker/1.0)",
          },
          signal: AbortSignal.timeout(this.config.timeout || 30000),
        });

        finalStatusCode = response.status;
        redirectChain.push({
          url: currentUrl,
          statusCode: response.status,
        });

        // 檢查是否為重定向
        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get("location");
          if (!location) {
            issues.push({
              type: "UNEXPECTED_STATUS",
              category: "redirect",
              message: `Redirect status ${response.status} without Location header`,
            });
            break;
          }

          // 檢查是否使用 302 而非 301
          if (response.status === 302) {
            issues.push({
              type: "USE_302_REDIRECT",
              category: "redirect",
              message: "Using 302 (temporary) redirect instead of 301 (permanent)",
            });
          }

          // 解析下一個 URL
          currentUrl = new URL(location, currentUrl).href;
        } else {
          // 非重定向狀態,結束追蹤
          break;
        }

        // 檢查重定向鏈是否過長
        if (i === maxRedirects) {
          issues.push({
            type: "CHAIN_TOO_LONG",
            category: "redirect",
            message: `Redirect chain exceeds maximum length of ${maxRedirects}`,
          });
        }
      }

      const finalUrl = currentUrl;

      // 檢查原始 URL 是否有重定向
      if (redirectChain.length === 1) {
        if (finalStatusCode === 200) {
          issues.push({
            type: "NO_REDIRECT_200",
            category: "redirect",
            message: "Old URL returns 200 without redirect",
          });
        } else if (finalStatusCode === 404) {
          issues.push({
            type: "OLD_URL_404",
            category: "redirect",
            message: "Old URL returns 404 Not Found",
          });
        }
      }

      // 檢查是否重定向到首頁
      if (redirectChain.length > 1) {
        const finalUrlObj = new URL(finalUrl);
        if (finalUrlObj.pathname === "/" || finalUrlObj.pathname === "") {
          issues.push({
            type: "REDIRECT_TO_HOMEPAGE",
            category: "redirect",
            message: "Redirects to homepage instead of corresponding page",
          });
        }
      }

      // 檢查最終 URL 是否符合預期網域
      if (this.config.expectedDomain && redirectChain.length > 1) {
        const finalUrlObj = new URL(finalUrl);
        if (finalUrlObj.hostname !== this.config.expectedDomain) {
          issues.push({
            type: "UNEXPECTED_FINAL_URL",
            category: "redirect",
            message: `Final URL domain ${finalUrlObj.hostname} does not match expected ${this.config.expectedDomain}`,
          });
        }
      }

      return {
        finalUrl,
        statusCode: finalStatusCode,
        redirectChain,
        issues,
      };
    } catch (error) {
      throw new Error(`Failed to check redirects: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
