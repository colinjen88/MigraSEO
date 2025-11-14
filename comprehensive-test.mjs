/**
 * 網站遷移檢測工具 - 全面系統檢查腳本
 * 這個腳本會逐一檢查每個模組的功能
 */

import { crawlWebsite, fetchUrls } from './server/checkers/url-source.ts';
import { RobotsGuard } from './server/checkers/robots-guard.ts';
import { RedirectChecker } from './server/checkers/redirect-checker.ts';
import { PageChecker } from './server/checkers/page-checker.ts';
import { CheckCoordinator } from './server/checkers/check-coordinator.ts';
import { ReportGenerator } from './server/reports/report-generator.ts';
import * as db from './server/db.ts';

console.log('========================================');
console.log('網站遷移檢測工具 - 全面系統檢查');
console.log('========================================\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const issues = [];

function logTest(name, passed, details = '') {
  totalTests++;
  if (passed) {
    passedTests++;
    console.log(`✅ ${name}`);
    if (details) console.log(`   ${details}`);
  } else {
    failedTests++;
    console.log(`❌ ${name}`);
    if (details) console.log(`   ${details}`);
    issues.push({ name, details });
  }
}

// ========================================
// 第一部分: URL 來源管理測試
// ========================================
console.log('\n【第一部分: URL 來源管理測試】\n');

// 測試 1.1: crawlWebsite 函數
try {
  console.log('測試 1.1: crawlWebsite 函數');
  const urls = await crawlWebsite('https://example.com', 3, (count) => {
    console.log(`  進度: 已發現 ${count} 個頁面`);
  });
  logTest(
    'crawlWebsite 能正確爬取網站',
    urls.length > 0,
    `發現 ${urls.length} 個頁面`
  );
} catch (error) {
  logTest('crawlWebsite 能正確爬取網站', false, error.message);
}

// 測試 1.2: fetchUrls 函數 - crawl 模式
try {
  console.log('\n測試 1.2: fetchUrls 函數 - crawl 模式');
  const urls = await fetchUrls({
    type: 'crawl',
    crawl: { startUrl: 'https://example.com', maxPages: 2 }
  }, (count) => {
    console.log(`  進度: 已發現 ${count} 個頁面`);
  });
  logTest(
    'fetchUrls (crawl 模式) 能正確工作',
    urls.length > 0,
    `發現 ${urls.length} 個頁面`
  );
} catch (error) {
  logTest('fetchUrls (crawl 模式) 能正確工作', false, error.message);
}

// 測試 1.3: fetchUrls 函數 - list 模式
try {
  console.log('\n測試 1.3: fetchUrls 函數 - list 模式');
  const urls = await fetchUrls({
    type: 'list',
    list: ['https://example.com', 'https://example.com/about']
  });
  logTest(
    'fetchUrls (list 模式) 能正確工作',
    urls.length === 2,
    `返回 ${urls.length} 個頁面`
  );
} catch (error) {
  logTest('fetchUrls (list 模式) 能正確工作', false, error.message);
}

// ========================================
// 第二部分: Robots.txt 檢查測試
// ========================================
console.log('\n【第二部分: Robots.txt 檢查測試】\n');

// 測試 2.1: RobotsGuard 初始化
try {
  console.log('測試 2.1: RobotsGuard 初始化');
  const guard = await RobotsGuard.create('https://example.com/robots.txt');
  logTest(
    'RobotsGuard 能正確初始化',
    guard !== null,
    'RobotsGuard 實例創建成功'
  );
  
  // 測試 2.2: isBlocked 方法
  if (guard) {
    const blocked = guard.isBlocked('https://example.com/admin');
    logTest(
      'RobotsGuard.isBlocked 方法能正確工作',
      typeof blocked === 'boolean',
      `isBlocked 返回: ${blocked}`
    );
  }
} catch (error) {
  logTest('RobotsGuard 能正確初始化', false, error.message);
}

// ========================================
// 第三部分: 重定向檢查測試
// ========================================
console.log('\n【第三部分: 重定向檢查測試】\n');

// 測試 3.1: RedirectChecker 基本功能
try {
  console.log('測試 3.1: RedirectChecker 基本功能');
  const checker = new RedirectChecker({});
  const result = await checker.check('https://example.com');
  
  logTest(
    'RedirectChecker 能正確檢查重定向',
    result.finalUrl && result.statusCode,
    `最終 URL: ${result.finalUrl}, 狀態碼: ${result.statusCode}`
  );
  
  logTest(
    'RedirectChecker 能返回重定向鏈',
    Array.isArray(result.redirectChain),
    `重定向鏈長度: ${result.redirectChain.length}`
  );
  
  logTest(
    'RedirectChecker 能檢測問題',
    Array.isArray(result.issues),
    `發現 ${result.issues.length} 個問題`
  );
} catch (error) {
  logTest('RedirectChecker 能正確檢查重定向', false, error.message);
}

// ========================================
// 第四部分: 頁面檢查測試
// ========================================
console.log('\n【第四部分: 頁面檢查測試】\n');

// 測試 4.1: PageChecker 基本功能
try {
  console.log('測試 4.1: PageChecker 基本功能');
  const checker = new PageChecker({});
  
  // 獲取一個真實的 HTML 頁面
  const response = await fetch('https://example.com');
  const html = await response.text();
  
  const result = await checker.check('https://example.com', html);
  
  logTest(
    'PageChecker 能正確檢查頁面',
    result.canonicalIssues && result.contentIssues && result.seoIssues,
    `Canonical 問題: ${result.canonicalIssues.length}, 內容問題: ${result.contentIssues.length}, SEO 問題: ${result.seoIssues.length}`
  );
  
  logTest(
    'PageChecker 能提取頁面元數據',
    result.pageTitle !== undefined,
    `頁面標題: ${result.pageTitle || '(無)'}`
  );
} catch (error) {
  logTest('PageChecker 能正確檢查頁面', false, error.message);
}

// ========================================
// 第五部分: 檢測協調器測試
// ========================================
console.log('\n【第五部分: 檢測協調器測試】\n');

// 測試 5.1: CheckCoordinator 完整流程
try {
  console.log('測試 5.1: CheckCoordinator 完整流程');
  const coordinator = new CheckCoordinator(
    {
      type: 'crawl',
      crawl: { startUrl: 'https://example.com', maxPages: 2 }
    },
    {},
    {
      robots: false,
      redirect: true,
      canonical: true,
      content: false,
      seo: true
    }
  );
  
  let progressEvents = 0;
  const report = await coordinator.run((event) => {
    progressEvents++;
    if (event.type === 'start') {
      console.log(`  [開始] 總 URL 數: ${event.data?.totalUrls}`);
    } else if (event.type === 'item_done') {
      console.log(`  [進度] ${event.data?.completed}/${event.data?.total}`);
    } else if (event.type === 'summary') {
      console.log(`  [完成] 總問題數: ${event.data?.totalIssues}`);
    }
  });
  
  logTest(
    'CheckCoordinator 能執行完整檢測流程',
    report.results.length > 0,
    `檢測了 ${report.results.length} 個 URL`
  );
  
  logTest(
    'CheckCoordinator 能觸發進度回調',
    progressEvents > 0,
    `觸發了 ${progressEvents} 次進度事件`
  );
  
  logTest(
    'CheckCoordinator 能生成摘要',
    report.summary.totalUrls > 0,
    `總 URL: ${report.summary.totalUrls}, 通過: ${report.summary.passedUrls}, 失敗: ${report.summary.failedUrls}`
  );
} catch (error) {
  logTest('CheckCoordinator 能執行完整檢測流程', false, error.message);
}

// ========================================
// 第六部分: 報告生成器測試
// ========================================
console.log('\n【第六部分: 報告生成器測試】\n');

// 測試 6.1: JSON 報告生成
try {
  console.log('測試 6.1: JSON 報告生成');
  const mockReport = {
    results: [
      {
        url: 'https://example.com',
        passed: false,
        issues: [{ type: 'TEST', category: 'seo', message: 'Test issue' }]
      }
    ],
    summary: {
      totalUrls: 1,
      completedUrls: 1,
      passedUrls: 0,
      failedUrls: 1,
      totalIssues: 1,
      issuesByCategory: { redirect: 0, canonical: 0, content: 0, seo: 1 }
    }
  };
  
  const json = ReportGenerator.generateJson(mockReport);
  const parsed = JSON.parse(json);
  
  logTest(
    'ReportGenerator 能生成 JSON 報告',
    parsed.results.length > 0,
    `JSON 長度: ${json.length} 字符`
  );
} catch (error) {
  logTest('ReportGenerator 能生成 JSON 報告', false, error.message);
}

// 測試 6.2: CSV 報告生成
try {
  console.log('\n測試 6.2: CSV 報告生成');
  const mockReport = {
    results: [
      {
        url: 'https://example.com',
        passed: false,
        issues: [{ type: 'TEST', category: 'seo', message: 'Test issue' }]
      }
    ],
    summary: {
      totalUrls: 1,
      completedUrls: 1,
      passedUrls: 0,
      failedUrls: 1,
      totalIssues: 1,
      issuesByCategory: { redirect: 0, canonical: 0, content: 0, seo: 1 }
    }
  };
  
  const csv = ReportGenerator.generateCsv(mockReport);
  
  logTest(
    'ReportGenerator 能生成 CSV 報告',
    csv.includes('URL') && csv.includes('https://example.com'),
    `CSV 長度: ${csv.length} 字符`
  );
} catch (error) {
  logTest('ReportGenerator 能生成 CSV 報告', false, error.message);
}

// ========================================
// 第七部分: 資料庫操作測試
// ========================================
console.log('\n【第七部分: 資料庫操作測試】\n');

// 測試 7.1: 資料庫連接
try {
  console.log('測試 7.1: 資料庫連接');
  const dbInstance = await db.getDb();
  logTest(
    '資料庫能正確連接',
    dbInstance !== null,
    '資料庫實例創建成功'
  );
} catch (error) {
  logTest('資料庫能正確連接', false, error.message);
}

// ========================================
// 測試結果總結
// ========================================
console.log('\n========================================');
console.log('測試結果總結');
console.log('========================================\n');

console.log(`總測試數: ${totalTests}`);
console.log(`✅ 通過: ${passedTests}`);
console.log(`❌ 失敗: ${failedTests}`);
console.log(`通過率: ${((passedTests / totalTests) * 100).toFixed(1)}%\n`);

if (issues.length > 0) {
  console.log('發現的問題:\n');
  issues.forEach((issue, i) => {
    console.log(`${i + 1}. ${issue.name}`);
    console.log(`   ${issue.details}\n`);
  });
} else {
  console.log('🎉 所有測試都通過了!\n');
}

console.log('========================================\n');
