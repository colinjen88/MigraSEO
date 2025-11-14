import { renderPageWithPuppeteer, browserPool, closeBrowserPool } from "./server/browser-pool.ts";

/**
 * 測試 Puppeteer 渲染功能
 */
async function testPuppeteer() {
  console.log("=== Puppeteer 功能測試 ===\n");

  try {
    // 測試 1: 渲染靜態頁面
    console.log("測試 1: 渲染靜態頁面 (example.com)");
    const result1 = await renderPageWithPuppeteer("https://example.com", {
      waitTime: 1000,
    });
    console.log(`✅ 成功渲染頁面`);
    console.log(`   - 最終 URL: ${result1.finalUrl}`);
    console.log(`   - 狀態碼: ${result1.statusCode}`);
    console.log(`   - HTML 長度: ${result1.html.length} 字元`);
    console.log(`   - 包含標題: ${result1.html.includes("<title>") ? "是" : "否"}\n`);

    // 測試 2: Browser 池狀態
    console.log("測試 2: Browser 池狀態");
    const status = browserPool.getStatus();
    console.log(`✅ Browser 池狀態:`);
    console.log(`   - 已連接: ${status.connected}`);
    console.log(`   - 當前頁面數: ${status.pageCount}`);
    console.log(`   - 最大頁面數: ${status.maxPages}\n`);

    // 測試 3: 並發請求
    console.log("測試 3: 並發請求 (3 個頁面)");
    const urls = [
      "https://example.com",
      "https://example.org",
      "https://example.net",
    ];
    
    const results = await Promise.all(
      urls.map(url => renderPageWithPuppeteer(url, { waitTime: 500 }))
    );
    
    console.log(`✅ 成功並發渲染 ${results.length} 個頁面`);
    results.forEach((result, index) => {
      console.log(`   - 頁面 ${index + 1}: ${result.finalUrl} (${result.statusCode})`);
    });
    console.log();

    // 測試 4: 檢查渲染後的 DOM
    console.log("測試 4: 檢查渲染後的 DOM 元素");
    const result4 = await renderPageWithPuppeteer("https://example.com");
    const hasTitle = result4.html.includes("<title>");
    const hasH1 = result4.html.includes("<h1>");
    const hasBody = result4.html.includes("<body>");
    
    console.log(`✅ DOM 元素檢查:`);
    console.log(`   - 包含 <title>: ${hasTitle ? "是" : "否"}`);
    console.log(`   - 包含 <h1>: ${hasH1 ? "是" : "否"}`);
    console.log(`   - 包含 <body>: ${hasBody ? "是" : "否"}\n`);

    console.log("=== 所有測試通過 ✅ ===\n");

  } catch (error) {
    console.error("❌ 測試失敗:", error);
    throw error;
  } finally {
    // 清理資源
    console.log("清理 Browser 池...");
    await closeBrowserPool();
    console.log("完成!");
  }
}

// 執行測試
testPuppeteer().catch((error) => {
  console.error("測試執行失敗:", error);
  process.exit(1);
});
