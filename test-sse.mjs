import { EventSource } from 'eventsource';
import * as db from './server/db.ts';

/**
 * SSE 即時進度推送測試腳本
 */

async function testSSE() {
  console.log('========================================');
  console.log('SSE 即時進度推送測試');
  console.log('========================================\n');

  try {
    // 步驟 1: 創建測試任務
    console.log('步驟 1: 創建測試任務');
    const taskId = await db.createCheckTask({
      userId: 1,
      taskName: 'SSE 測試任務',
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

    // 步驟 2: 建立 SSE 連接
    console.log('步驟 2: 建立 SSE 連接');
    const eventSource = new EventSource(`http://localhost:3000/api/check/stream/${taskId}`);
    
    let receivedEvents = [];
    let connectionEstablished = false;

    eventSource.onopen = () => {
      console.log('✅ SSE 連接已建立\n');
      connectionEstablished = true;
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        receivedEvents.push(data);
        
        if (data.type === 'connected') {
          console.log(`✅ 收到連接確認事件, 任務 ID: ${data.taskId}`);
        } else if (data.type === 'progress') {
          console.log(`✅ 收到進度事件: ${data.data.completedUrls}/${data.data.totalUrls}`);
        } else if (data.type === 'complete') {
          console.log(`✅ 收到完成事件`);
        } else if (data.type === 'error') {
          console.log(`❌ 收到錯誤事件: ${data.data.error}`);
        }
      } catch (error) {
        console.error('❌ 解析事件失敗:', error);
      }
    };

    eventSource.onerror = (error) => {
      console.error('❌ SSE 連接錯誤:', error.message || error);
      eventSource.close();
    };

    // 等待連接建立
    await new Promise(resolve => setTimeout(resolve, 2000));

    if (!connectionEstablished) {
      throw new Error('SSE 連接未建立');
    }

    // 步驟 3: 模擬檢測流程 (發送進度事件)
    console.log('\n步驟 3: 模擬檢測流程');
    
    // 導入 SSE handler
    const { sendProgressEvent, closeSSEConnection } = await import('./server/sse-handler.ts');
    
    // 發送開始事件
    sendProgressEvent(taskId, {
      type: 'progress',
      data: {
        taskId,
        totalUrls: 5,
        completedUrls: 0,
        passedUrls: 0,
        failedUrls: 0,
      },
    });
    await new Promise(resolve => setTimeout(resolve, 500));

    // 發送進度事件
    for (let i = 1; i <= 5; i++) {
      sendProgressEvent(taskId, {
        type: 'progress',
        data: {
          taskId,
          totalUrls: 5,
          completedUrls: i,
          passedUrls: i - 1,
          failedUrls: 1,
          currentUrl: `https://example.com/page-${i}`,
        },
      });
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // 發送完成事件
    sendProgressEvent(taskId, {
      type: 'complete',
      data: {
        taskId,
        totalUrls: 5,
        completedUrls: 5,
        passedUrls: 4,
        failedUrls: 1,
      },
    });
    await new Promise(resolve => setTimeout(resolve, 500));

    // 關閉連接
    closeSSEConnection(taskId);
    eventSource.close();

    console.log('\n步驟 4: 驗證收到的事件');
    console.log(`  總共收到 ${receivedEvents.length} 個事件`);
    
    const connectedEvents = receivedEvents.filter(e => e.type === 'connected');
    const progressEvents = receivedEvents.filter(e => e.type === 'progress');
    const completeEvents = receivedEvents.filter(e => e.type === 'complete');
    
    console.log(`  - 連接確認事件: ${connectedEvents.length}`);
    console.log(`  - 進度事件: ${progressEvents.length}`);
    console.log(`  - 完成事件: ${completeEvents.length}`);

    if (connectedEvents.length >= 1 && progressEvents.length >= 5 && completeEvents.length >= 1) {
      console.log('\n========================================');
      console.log('🎉 SSE 測試完全成功!');
      console.log('========================================');
    } else {
      throw new Error('未收到預期的事件數量');
    }

  } catch (error) {
    console.error('\n❌ SSE 測試失敗:', error);
    process.exit(1);
  }
}

testSSE();
