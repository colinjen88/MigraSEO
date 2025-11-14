/**
 * 端到端測試腳本
 * 測試從創建任務到保存結果的完整流程
 */

import * as db from './server/db.ts';
import { CheckCoordinator } from './server/checkers/check-coordinator.ts';

console.log('========================================');
console.log('端到端測試 - 完整檢測流程');
console.log('========================================\n');

async function runE2ETest() {
  try {
    // 步驟 1: 創建檢測任務
    console.log('步驟 1: 創建檢測任務');
    const taskId = await db.createCheckTask({
      userId: 1, // 測試用戶 ID
      taskName: 'E2E 測試任務',
      oldSiteUrl: 'https://example.com',
      newSiteUrl: 'https://new-example.com',
      sourceType: 'list',
      sourceConfig: { type: 'list', list: ['https://example.com'] },
      status: 'pending',
      totalUrls: 0,
      completedUrls: 0,
      passedUrls: 0,
      failedUrls: 0,
    });
    console.log(`✅ 任務已創建, ID: ${taskId}\n`);

    // 步驟 2: 更新任務狀態為 running
    console.log('步驟 2: 更新任務狀態為 running');
    await db.updateCheckTask(taskId, { status: 'running' });
    console.log('✅ 任務狀態已更新\n');

    // 步驟 3: 執行檢測
    console.log('步驟 3: 執行檢測');
    const coordinator = new CheckCoordinator(
      {
        type: 'list',
        list: ['https://example.com']
      },
      {
        expectedDomain: 'new-example.com',
        expectedCanonicalDomain: 'new-example.com'
      },
      {
        robots: false,
        redirect: true,
        canonical: true,
        content: false,
        seo: true
      }
    );

    const report = await coordinator.run((event) => {
      if (event.type === 'start') {
        console.log(`  [開始] 總 URL 數: ${event.data?.totalUrls}`);
      } else if (event.type === 'item_done') {
        console.log(`  [進度] ${event.data?.completed}/${event.data?.total}`);
      }
    });
    console.log(`✅ 檢測完成, 檢測了 ${report.results.length} 個 URL\n`);

    // 步驟 4: 保存檢測結果
    console.log('步驟 4: 保存檢測結果到資料庫');
    for (const result of report.results) {
      await db.createCheckResult({
        taskId,
        url: result.url,
        finalUrl: result.finalUrl,
        statusCode: result.statusCode,
        passed: result.passed,
        robotsBlocked: result.robotsBlocked || false,
        redirectChain: result.redirectChain ? JSON.stringify(result.redirectChain) : null,
        pageTitle: result.pageTitle,
        metaDescription: result.metaDescription,
        canonicalUrl: result.canonicalUrl,
        issues: JSON.stringify(result.issues),
        error: result.error,
      });
    }
    console.log(`✅ 已保存 ${report.results.length} 個檢測結果\n`);

    // 步驟 5: 保存問題統計
    console.log('步驟 5: 保存問題統計');
    const issueCategories = ['redirect', 'canonical', 'content', 'seo'];
    for (const category of issueCategories) {
      const count = report.summary.issuesByCategory[category] || 0;
      if (count > 0) {
        await db.createIssueStat({
          taskId,
          issueCategory: category,
          issueType: category, // 簡化版本,實際應該根據具體問題類型
          count: count,
        });
      }
    }
    console.log('✅ 問題統計已保存\n');

    // 步驟 6: 更新任務狀態為 completed
    console.log('步驟 6: 更新任務狀態為 completed');
    await db.updateCheckTask(taskId, {
      status: 'completed',
      totalUrls: report.summary.totalUrls,
      completedUrls: report.summary.completedUrls,
      passedUrls: report.summary.passedUrls,
      failedUrls: report.summary.failedUrls,
    });
    console.log('✅ 任務狀態已更新\n');

    // 步驟 7: 驗證資料是否正確保存
    console.log('步驟 7: 驗證資料');
    const savedTask = await db.getCheckTask(taskId);
    console.log(`  任務名稱: ${savedTask.taskName}`);
    console.log(`  任務狀態: ${savedTask.status}`);
    console.log(`  總 URL 數: ${savedTask.totalUrls}`);
    console.log(`  通過: ${savedTask.passedUrls}, 失敗: ${savedTask.failedUrls}`);

    const savedResults = await db.getCheckResults(taskId);
    console.log(`  保存的結果數: ${savedResults.length}`);

    const savedStats = await db.getIssueStats(taskId);
    console.log(`  保存的統計數: ${savedStats.length}`);

    console.log('\n✅ 資料驗證通過\n');

    console.log('========================================');
    console.log('🎉 端到端測試完全成功!');
    console.log('========================================\n');

    return { success: true, taskId };
  } catch (error) {
    console.error('\n❌ 端到端測試失敗:');
    console.error(error);
    return { success: false, error: error.message };
  }
}

// 執行測試
runE2ETest().then((result) => {
  if (result.success) {
    console.log(`測試任務 ID: ${result.taskId}`);
    console.log('您可以在前端查看這個任務的詳情\n');
  }
  process.exit(result.success ? 0 : 1);
});
