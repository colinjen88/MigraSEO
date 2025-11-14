import puppeteer, { Browser, Page } from "puppeteer";

/**
 * Browser 池管理器
 * 復用 Browser 實例以提高性能,避免每次請求都啟動新瀏覽器
 */
class BrowserPool {
  private browser: Browser | null = null;
  private initPromise: Promise<Browser> | null = null;
  private pageCount = 0;
  private readonly maxPages = 10; // 最大並發頁面數

  /**
   * 獲取或創建 Browser 實例
   */
  async getBrowser(): Promise<Browser> {
    if (this.browser && this.browser.connected) {
      return this.browser;
    }

    // 如果正在初始化,等待初始化完成
    if (this.initPromise) {
      return this.initPromise;
    }

    // 開始初始化
    this.initPromise = this.initBrowser();
    this.browser = await this.initPromise;
    this.initPromise = null;

    return this.browser;
  }

  /**
   * 初始化 Browser
   */
  private async initBrowser(): Promise<Browser> {
    console.log("[BrowserPool] Launching browser...");
    
    const browser = await puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-accelerated-2d-canvas",
        "--no-first-run",
        "--no-zygote",
        "--disable-gpu",
      ],
    });

    // 監聽 Browser 斷開事件
    browser.on("disconnected", () => {
      console.log("[BrowserPool] Browser disconnected");
      this.browser = null;
      this.pageCount = 0;
    });

    console.log("[BrowserPool] Browser launched successfully");
    return browser;
  }

  /**
   * 創建新頁面
   */
  async newPage(): Promise<Page> {
    // 檢查是否超過最大並發數
    if (this.pageCount >= this.maxPages) {
      throw new Error(`Maximum concurrent pages (${this.maxPages}) reached`);
    }

    const browser = await this.getBrowser();
    const page = await browser.newPage();
    this.pageCount++;

    // 監聽頁面關閉事件
    page.on("close", () => {
      this.pageCount--;
    });

    // 設置默認超時
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(30000);

    // 攔截不必要的資源以提高性能
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      const resourceType = request.resourceType();
      // 阻止圖片、字體、媒體等非必要資源
      if (["image", "font", "media", "stylesheet"].includes(resourceType)) {
        request.abort();
      } else {
        request.continue();
      }
    });

    return page;
  }

  /**
   * 關閉 Browser
   */
  async close(): Promise<void> {
    if (this.browser) {
      console.log("[BrowserPool] Closing browser...");
      await this.browser.close();
      this.browser = null;
      this.pageCount = 0;
    }
  }

  /**
   * 獲取當前狀態
   */
  getStatus() {
    return {
      connected: this.browser?.connected || false,
      pageCount: this.pageCount,
      maxPages: this.maxPages,
    };
  }
}

// 導出單例
export const browserPool = new BrowserPool();

/**
 * 使用 Puppeteer 渲染頁面並獲取 HTML
 */
export async function renderPageWithPuppeteer(
  url: string,
  options: {
    waitForSelector?: string;
    waitTime?: number;
    screenshot?: boolean;
  } = {}
): Promise<{
  html: string;
  finalUrl: string;
  statusCode: number;
  screenshot?: Buffer;
}> {
  const page = await browserPool.newPage();

  try {
    // 導航到頁面
    const response = await page.goto(url, {
      waitUntil: "networkidle2",
      timeout: 30000,
    });

    // 等待特定元素(如果指定)
    if (options.waitForSelector) {
      await page.waitForSelector(options.waitForSelector, { timeout: 10000 }).catch(() => {
        console.warn(`[Puppeteer] Selector "${options.waitForSelector}" not found`);
      });
    }

    // 額外等待時間(如果指定)
    if (options.waitTime) {
      await new Promise(resolve => setTimeout(resolve, options.waitTime));
    }

    // 獲取渲染後的 HTML
    const html = await page.content();
    const finalUrl = page.url();
    const statusCode = response?.status() || 200;

    // 截圖(如果需要)
    let screenshot: Buffer | undefined;
    if (options.screenshot) {
      screenshot = Buffer.from(await page.screenshot({ fullPage: false }));
    }

    return {
      html,
      finalUrl,
      statusCode,
      screenshot,
    };
  } finally {
    // 確保頁面被關閉
    await page.close().catch((err) => {
      console.error("[Puppeteer] Error closing page:", err);
    });
  }
}

/**
 * 清理資源(在應用關閉時調用)
 */
export async function closeBrowserPool(): Promise<void> {
  await browserPool.close();
}
