/**
 * 核心功能測試腳本
 * 測試爬蟲、檢測邏輯、資料庫操作等核心功能
 */

import { crawlWebsite } from './server/checkers/url-source.ts';
import { CheckCoordinator } from './server/checkers/check-coordinator.ts';
import { RedirectChecker } from './server/checkers/redirect-checker.ts';
import { PageChecker } from './server/checkers/page-checker.ts';

console.log('=== 網站遷移檢測工具 - 核心功能測試 ===\n');

// 測試 1: 爬蟲功能
console.log('測試 1: 爬蟲功能');
console.log('目標: 爬取 https://example.com 的前 5 個頁面');
try {
  const urls = await crawlWebsite('https://example.com', 5, (discovered) => {
    console.log(`  已發現 ${discovered} 個頁面`);
  });
  console.log(`✅ 爬蟲成功! 發現 ${urls.length} 個頁面`);
  console.log('  頁面列表:');
  urls.forEach((url, i) => console.log(`    ${i + 1}. ${url}`));
} catch (error) {
  console.log(`❌ 爬蟲失敗: ${error.message}`);
}

console.log('\n測試 2: 重定向檢查');
console.log('目標: 檢查 https://example.com 的重定向鏈');
try {
  const checker = new RedirectChecker({});
  const result = await checker.check('https://example.com');
  console.log(`✅ 重定向檢查完成`);
  console.log(`  最終 URL: ${result.finalUrl}`);
  console.log(`  HTTP 狀態碼: ${result.statusCode}`);
  console.log(`  重定向鏈長度: ${result.redirectChain.length}`);
  console.log(`  發現的問題: ${result.issues.length}`);
  if (result.issues.length > 0) {
    result.issues.forEach((issue, i) => {
      console.log(`    ${i + 1}. [${issue.type}] ${issue.message}`);
    });
  }
} catch (error) {
  console.log(`❌ 重定向檢查失敗: ${error.message}`);
}

console.log('\n測試 3: 完整檢測流程 (小規模)');
console.log('目標: 執行完整的檢測流程');
try {
  const coordinator = new CheckCoordinator(
    {
      type: 'crawl',
      crawl: {
        startUrl: 'https://example.com',
        maxPages: 2,
      },
    },
    {},
    {
      robots: false,
      redirect: true,
      canonical: true,
      content: false,
      seo: true,
    }
  );

  let progressUpdates = 0;
  const report = await coordinator.run((event) => {
    progressUpdates++;
    if (event.type === 'start') {
      console.log(`  [開始] 總 URL 數: ${event.data?.totalUrls}`);
    } else if (event.type === 'item_done') {
      console.log(`  [進度] ${event.data?.completed}/${event.data?.total} - ${event.data?.url}`);
    } else if (event.type === 'summary') {
      console.log(`  [完成] 摘要:`, event.data);
    }
  });

  console.log(`✅ 檢測完成!`);
  console.log(`  進度回調次數: ${progressUpdates}`);
  console.log(`  檢測結果數: ${report.results.length}`);
  console.log(`  通過: ${report.summary.passedUrls}, 失敗: ${report.summary.failedUrls}`);
  console.log(`  總問題數: ${report.summary.totalIssues}`);
  
  if (report.results.length > 0) {
    console.log('  第一個結果:');
    const first = report.results[0];
    console.log(`    URL: ${first.url}`);
    console.log(`    通過: ${first.passed}`);
    console.log(`    問題數: ${first.issues.length}`);
  }
} catch (error) {
  console.log(`❌ 檢測流程失敗: ${error.message}`);
  console.log(error.stack);
}

console.log('\n=== 測試完成 ===');
