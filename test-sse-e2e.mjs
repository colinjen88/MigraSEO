import { EventSource } from 'eventsource';

/**
 * SSE 端到端測試 - 測試真實的檢測流程
 */

async function testSSEE2E() {
  console.log('========================================');
  console.log('SSE 端到端測試 - 真實檢測流程');
  console.log('========================================\n');

  try {
    // 步驟 1: 啟動檢測任務
    console.log('步驟 1: 啟動檢測任務');
    
    const response = await fetch('http://localhost:3000/api/trpc/check.runSync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        json: {
          taskName: 'SSE E2E 測試',
          oldSiteUrl: 'https://example.com',
          newSiteUrl: 'https://new-example.com',
          sourceConfig: {
            type: 'list',
            list: ['https://example.com', 'https://example.com/about'],
          },
          enableRedirectCheck: true,
          enableCanonicalCheck: true,
          enableSeoCheck: true,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API 調用失敗: ${response.status} - ${error}`);
    }

    const result = await response.json();
    const taskId = result.result.data.json.taskId;
    console.log(`✅ 檢測任務已啟動, ID: ${taskId}\n`);

    // 步驟 2: 建立 SSE 連接監聽進度
    console.log('步驟 2: 建立 SSE 連接監聽進度');
    const eventSource = new EventSource(`http://localhost:3000/api/check/stream/${taskId}`);
    
    let receivedEvents = [];
    let connectionEstablished = false;
    let checkComplete = false;

    eventSource.onopen = () => {
      console.log('✅ SSE 連接已建立\n');
      connectionEstablished = true;
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        receivedEvents.push(data);
        
        if (data.type === 'connected') {
          console.log(`✅ 收到連接確認事件`);
        } else if (data.type === 'progress') {
          console.log(`✅ 收到進度事件: ${data.data.completedUrls}/${data.data.totalUrls} - ${data.data.currentUrl || ''}`);
        } else if (data.type === 'complete') {
          console.log(`✅ 收到完成事件: 通過 ${data.data.passedUrls}, 失敗 ${data.data.failedUrls}`);
          checkComplete = true;
        } else if (data.type === 'error') {
          console.log(`❌ 收到錯誤事件: ${data.data.error}`);
          checkComplete = true;
        }
      } catch (error) {
        console.error('❌ 解析事件失敗:', error);
      }
    };

    eventSource.onerror = (error) => {
      console.log('ℹ️  SSE 連接關閉');
      eventSource.close();
    };

    // 等待檢測完成 (最多 60 秒)
    console.log('\n步驟 3: 等待檢測完成...');
    for (let i = 0; i < 60; i++) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      if (checkComplete) {
        break;
      }
    }

    eventSource.close();

    if (!checkComplete) {
      throw new Error('檢測超時 (60 秒)');
    }

    // 步驟 4: 驗證收到的事件
    console.log('\n步驟 4: 驗證收到的事件');
    console.log(`  總共收到 ${receivedEvents.length} 個事件`);
    
    const connectedEvents = receivedEvents.filter(e => e.type === 'connected');
    const progressEvents = receivedEvents.filter(e => e.type === 'progress');
    const completeEvents = receivedEvents.filter(e => e.type === 'complete');
    const errorEvents = receivedEvents.filter(e => e.type === 'error');
    
    console.log(`  - 連接確認事件: ${connectedEvents.length}`);
    console.log(`  - 進度事件: ${progressEvents.length}`);
    console.log(`  - 完成事件: ${completeEvents.length}`);
    console.log(`  - 錯誤事件: ${errorEvents.length}`);

    if (connectedEvents.length >= 1 && progressEvents.length >= 1 && completeEvents.length >= 1) {
      console.log('\n========================================');
      console.log('🎉 SSE 端到端測試完全成功!');
      console.log('========================================');
      console.log(`\n任務 ID: ${taskId}`);
      console.log('您可以在前端查看這個任務的詳情');
    } else {
      throw new Error(`未收到預期的事件數量 (連接: ${connectedEvents.length}, 進度: ${progressEvents.length}, 完成: ${completeEvents.length})`);
    }

  } catch (error) {
    console.error('\n❌ SSE 端到端測試失敗:', error);
    process.exit(1);
  }
}

testSSEE2E();
