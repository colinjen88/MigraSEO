import { SourceConfig } from "../../shared/check-types";
import { parseStringPromise } from "xml2js";
import * as cheerio from "cheerio";

/**
 * URL 來源管理模組
 * 負責從不同來源獲取待檢測的 URL 清單
 */

/**
 * 從 Sitemap 解析 URL
 */
export async function fetchUrlsFromSitemap(sitemapUrl: string): Promise<string[]> {
  try {
    const response = await fetch(sitemapUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; SiteMigrationChecker/1.0)",
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch sitemap: ${response.status} ${response.statusText}`);
    }

    const xmlContent = await response.text();
    const parsed = await parseStringPromise(xmlContent);

    const urls: string[] = [];

    // 處理標準 sitemap
    if (parsed.urlset && parsed.urlset.url) {
      for (const urlEntry of parsed.urlset.url) {
        if (urlEntry.loc && urlEntry.loc[0]) {
          urls.push(urlEntry.loc[0]);
        }
      }
    }

    // 處理 sitemap index
    if (parsed.sitemapindex && parsed.sitemapindex.sitemap) {
      for (const sitemapEntry of parsed.sitemapindex.sitemap) {
        if (sitemapEntry.loc && sitemapEntry.loc[0]) {
          const childUrls = await fetchUrlsFromSitemap(sitemapEntry.loc[0]);
          urls.push(...childUrls);
        }
      }
    }

    return urls;
  } catch (error) {
    throw new Error(`Failed to parse sitemap: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * 從文字內容解析 URL (每行一個)
 */
export function parseUrlsFromText(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && line.startsWith("http"));
}

/**
 * 爬取網站獲取 URL
 */
export async function crawlWebsite(
  startUrl: string,
  maxPages: number = 5000,
  onProgress?: (discovered: number) => void
): Promise<string[]> {
  const visited = new Set<string>();
  const toVisit: string[] = [startUrl];
  const discovered: string[] = [];

  const baseUrl = new URL(startUrl);
  const baseDomain = baseUrl.hostname;

  while (toVisit.length > 0 && discovered.length < maxPages) {
    const currentUrl = toVisit.shift()!;

    if (visited.has(currentUrl)) {
      continue;
    }

    visited.add(currentUrl);
    discovered.push(currentUrl);

    if (onProgress) {
      onProgress(discovered.length);
    }

    try {
      const response = await fetch(currentUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; SiteMigrationChecker/1.0)",
        },
        redirect: "follow",
      });

      if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) {
        continue;
      }

      const html = await response.text();
      const $ = cheerio.load(html);

      // 提取所有連結
      $('a[href]').each((_: any, element: any) => {
        const href = $(element).attr("href");
        if (!href) return;

        try {
          const absoluteUrl = new URL(href, currentUrl).href;
          const linkUrl = new URL(absoluteUrl);

          // 只爬取同網域的連結
          if (linkUrl.hostname === baseDomain && !visited.has(absoluteUrl) && !toVisit.includes(absoluteUrl)) {
            toVisit.push(absoluteUrl);
          }
        } catch {
          // 忽略無效的 URL
        }
      });
    } catch (error) {
      // 忽略單個頁面的錯誤,繼續爬取
      console.warn(`Failed to crawl ${currentUrl}:`, error);
    }
  }

  return discovered;
}

/**
 * 根據配置獲取 URL 清單
 */
export async function fetchUrls(
  config: SourceConfig,
  onProgress?: (discovered: number) => void
): Promise<string[]> {
  switch (config.type) {
    case "sitemap":
      if (!config.sitemap) {
        throw new Error("Sitemap URL is required");
      }
      return fetchUrlsFromSitemap(config.sitemap);

    case "file":
      if (!config.file) {
        throw new Error("File content is required");
      }
      return parseUrlsFromText(config.file);

    case "list":
      if (!config.list || config.list.length === 0) {
        throw new Error("URL list is required");
      }
      return config.list;

    case "crawl":
      if (!config.crawl?.startUrl) {
        throw new Error("Start URL is required for crawling");
      }
      return crawlWebsite(config.crawl.startUrl, config.crawl.maxPages || 5000, onProgress);

    default:
      throw new Error(`Unknown source type: ${config.type}`);
  }
}
