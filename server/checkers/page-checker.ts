import { JSDOM } from "jsdom";
import { Issue, CheckConfig } from "../../shared/check-types";

/**
 * 頁面檢查模組 - 包含 Canonical、內容和 SEO 檢查
 */
export class PageChecker {
  private config: CheckConfig;

  constructor(config: CheckConfig) {
    this.config = config;
  }

  /**
   * 檢查頁面
   */
  async check(url: string, html: string): Promise<{
    canonicalIssues: Issue[];
    contentIssues: Issue[];
    seoIssues: Issue[];
    pageTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
  }> {
    const dom = new JSDOM(html);
    const document = dom.window.document;

    const canonicalIssues = this.checkCanonical(document, url);
    const contentIssues = this.checkContent(document);
    const seoIssues = this.checkSeo(document);

    // 提取元數據
    const pageTitle = document.querySelector("title")?.textContent || undefined;
    const metaDescription = document.querySelector('meta[name="description"]')?.getAttribute("content") || undefined;
    const canonicalUrl = document.querySelector('link[rel="canonical"]')?.getAttribute("href") || undefined;

    return {
      canonicalIssues,
      contentIssues,
      seoIssues,
      pageTitle,
      metaDescription,
      canonicalUrl,
    };
  }

  /**
   * 檢查 Canonical 標籤
   */
  private checkCanonical(document: Document, pageUrl: string): Issue[] {
    const issues: Issue[] = [];
    const canonicalTags = document.querySelectorAll('link[rel="canonical"]');

    // 檢查是否缺少 Canonical
    if (canonicalTags.length === 0) {
      issues.push({
        type: "MISSING_CANONICAL",
        category: "canonical",
        message: "Page is missing canonical tag",
      });
      return issues;
    }

    // 檢查是否有多個 Canonical
    if (canonicalTags.length > 1) {
      issues.push({
        type: "MULTIPLE_CANONICAL",
        category: "canonical",
        message: `Page has ${canonicalTags.length} canonical tags`,
      });
    }

    const canonicalUrl = canonicalTags[0].getAttribute("href");
    if (!canonicalUrl) {
      return issues;
    }

    // 檢查是否為絕對路徑
    if (!canonicalUrl.startsWith("http://") && !canonicalUrl.startsWith("https://")) {
      issues.push({
        type: "CANONICAL_NOT_ABSOLUTE",
        category: "canonical",
        message: "Canonical URL is not absolute",
      });
    }

    // 檢查是否使用 HTTPS
    if (canonicalUrl.startsWith("http://")) {
      issues.push({
        type: "CANONICAL_NOT_HTTPS",
        category: "canonical",
        message: "Canonical URL uses HTTP instead of HTTPS",
      });
    }

    // 檢查網域是否符合預期
    if (this.config.expectedCanonicalDomain) {
      try {
        const canonicalUrlObj = new URL(canonicalUrl, pageUrl);
        if (canonicalUrlObj.hostname !== this.config.expectedCanonicalDomain) {
          issues.push({
            type: "CANONICAL_DIFFERENT_DOMAIN",
            category: "canonical",
            message: `Canonical domain ${canonicalUrlObj.hostname} does not match expected ${this.config.expectedCanonicalDomain}`,
          });
        }
      } catch {
        // 忽略無效的 URL
      }
    }

    return issues;
  }

  /**
   * 檢查頁面內容
   */
  private checkContent(document: Document): Issue[] {
    const issues: Issue[] = [];
    const selectors = this.config.contentSelectors;

    if (!selectors) {
      return issues;
    }

    // 檢查商品標題
    if (selectors.productTitle) {
      const titleElement = document.querySelector(selectors.productTitle);
      if (!titleElement || !titleElement.textContent?.trim()) {
        issues.push({
          type: "EMPTY_PRODUCT_TITLE",
          category: "content",
          message: `Product title not found (selector: ${selectors.productTitle})`,
        });
      }
    }

    // 檢查價格
    if (selectors.price) {
      const priceElement = document.querySelector(selectors.price);
      if (!priceElement || !priceElement.textContent?.trim()) {
        issues.push({
          type: "EMPTY_PRICE",
          category: "content",
          message: `Price not found (selector: ${selectors.price})`,
        });
      }
    }

    // 檢查商品圖片
    if (selectors.productImage) {
      const imageElement = document.querySelector(selectors.productImage);
      if (!imageElement) {
        issues.push({
          type: "EMPTY_PRODUCT_IMAGE",
          category: "content",
          message: `Product image not found (selector: ${selectors.productImage})`,
        });
      }
    }

    // 檢查分類頁商品項目
    if (selectors.categoryItems) {
      const itemElements = document.querySelectorAll(selectors.categoryItems);
      if (itemElements.length === 0) {
        issues.push({
          type: "CATEGORY_EMPTY",
          category: "content",
          message: `No category items found (selector: ${selectors.categoryItems})`,
        });
      }
    }

    // 檢查麵包屑
    if (selectors.breadcrumb) {
      const breadcrumbElement = document.querySelector(selectors.breadcrumb);
      if (!breadcrumbElement) {
        issues.push({
          type: "EMPTY_BREADCRUMB",
          category: "content",
          message: `Breadcrumb not found (selector: ${selectors.breadcrumb})`,
        });
      }
    }

    return issues;
  }

  /**
   * 檢查 SEO 元素
   */
  private checkSeo(document: Document): Issue[] {
    const issues: Issue[] = [];

    // 檢查 Title
    const title = document.querySelector("title")?.textContent?.trim();
    if (!title) {
      issues.push({
        type: "MISSING_TITLE",
        category: "seo",
        message: "Page is missing title tag",
      });
    } else {
      if (title.length < 30) {
        issues.push({
          type: "TITLE_TOO_SHORT",
          category: "seo",
          message: `Title is too short (${title.length} characters, recommended 30-60)`,
        });
      } else if (title.length > 60) {
        issues.push({
          type: "TITLE_TOO_LONG",
          category: "seo",
          message: `Title is too long (${title.length} characters, recommended 30-60)`,
        });
      }
    }

    // 檢查 Meta Description
    const metaDesc = document.querySelector('meta[name="description"]')?.getAttribute("content")?.trim();
    if (!metaDesc) {
      issues.push({
        type: "MISSING_META_DESCRIPTION",
        category: "seo",
        message: "Page is missing meta description",
      });
    } else {
      if (metaDesc.length < 120) {
        issues.push({
          type: "META_DESCRIPTION_TOO_SHORT",
          category: "seo",
          message: `Meta description is too short (${metaDesc.length} characters, recommended 120-160)`,
        });
      } else if (metaDesc.length > 160) {
        issues.push({
          type: "META_DESCRIPTION_TOO_LONG",
          category: "seo",
          message: `Meta description is too long (${metaDesc.length} characters, recommended 120-160)`,
        });
      }
    }

    // 檢查 H1
    const h1Elements = document.querySelectorAll("h1");
    if (h1Elements.length === 0) {
      issues.push({
        type: "MISSING_H1",
        category: "seo",
        message: "Page is missing H1 tag",
      });
    } else if (h1Elements.length > 1) {
      issues.push({
        type: "MULTIPLE_H1",
        category: "seo",
        message: `Page has ${h1Elements.length} H1 tags (recommended: 1)`,
      });
    }

    // 檢查 Open Graph Title
    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute("content");
    if (!ogTitle) {
      issues.push({
        type: "MISSING_OG_TITLE",
        category: "seo",
        message: "Page is missing Open Graph title",
      });
    }

    // 檢查結構化資料
    const structuredDataScripts = document.querySelectorAll('script[type="application/ld+json"]');
    if (structuredDataScripts.length === 0) {
      issues.push({
        type: "MISSING_STRUCTURED_DATA",
        category: "seo",
        message: "Page is missing structured data (JSON-LD)",
      });
    } else {
      // 驗證 JSON-LD 格式
      for (const script of Array.from(structuredDataScripts)) {
        try {
          const jsonData = JSON.parse(script.textContent || "");
          if (!jsonData["@context"]) {
            issues.push({
              type: "SCHEMA_MISSING_CONTEXT",
              category: "seo",
              message: "Structured data is missing @context",
            });
          }
          if (!jsonData["@type"]) {
            issues.push({
              type: "SCHEMA_MISSING_TYPE",
              category: "seo",
              message: "Structured data is missing @type",
            });
          }
        } catch {
          issues.push({
            type: "SCHEMA_INVALID_JSON",
            category: "seo",
            message: "Structured data contains invalid JSON",
          });
        }
      }
    }

    // 檢查 hreflang
    const hreflangLinks = document.querySelectorAll('link[rel="alternate"][hreflang]');
    if (hreflangLinks.length > 0) {
      const hreflangValues = new Set<string>();
      let hasXDefault = false;

      for (const link of Array.from(hreflangLinks)) {
        const hreflang = link.getAttribute("hreflang");
        if (!hreflang) continue;

        if (hreflang === "x-default") {
          hasXDefault = true;
        }

        // 檢查重複
        if (hreflangValues.has(hreflang)) {
          issues.push({
            type: "DUPLICATE_HREFLANG",
            category: "seo",
            message: `Duplicate hreflang value: ${hreflang}`,
          });
        }
        hreflangValues.add(hreflang);

        // 驗證格式 (簡單檢查)
        if (hreflang !== "x-default" && !/^[a-z]{2}(-[A-Z]{2})?$/.test(hreflang)) {
          issues.push({
            type: "INVALID_HREFLANG",
            category: "seo",
            message: `Invalid hreflang format: ${hreflang}`,
          });
        }
      }

      if (!hasXDefault) {
        issues.push({
          type: "MISSING_X_DEFAULT",
          category: "seo",
          message: "hreflang tags present but missing x-default",
        });
      }
    }

    return issues;
  }
}
