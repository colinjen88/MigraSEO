import { Request, Response } from 'express';

/**
 * SSE 進度推送處理器
 * 用於向前端實時推送檢測進度
 */

export interface ProgressEvent {
  type: 'progress' | 'complete' | 'error';
  data: {
    taskId: number;
    totalUrls?: number;
    completedUrls?: number;
    passedUrls?: number;
    failedUrls?: number;
    currentUrl?: string;
    error?: string;
  };
}

// 存儲活躍的 SSE 連接
const activeConnections = new Map<number, Response>();

/**
 * 建立 SSE 連接
 */
export function setupSSEConnection(req: Request, res: Response, taskId: number) {
  // 設置 SSE 響應頭
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // 禁用 nginx 緩衝

  // 發送初始連接確認
  res.write(`data: ${JSON.stringify({ type: 'connected', taskId })}\n\n`);

  // 存儲連接
  activeConnections.set(taskId, res);

  // 處理客戶端斷開連接
  req.on('close', () => {
    activeConnections.delete(taskId);
  });

  // 保持連接活躍 (每 30 秒發送心跳)
  const heartbeat = setInterval(() => {
    if (activeConnections.has(taskId)) {
      res.write(': heartbeat\n\n');
    } else {
      clearInterval(heartbeat);
    }
  }, 30000);
}

/**
 * 發送進度事件
 */
export function sendProgressEvent(taskId: number, event: ProgressEvent) {
  const connection = activeConnections.get(taskId);
  if (connection) {
    try {
      console.log(`[SSE] sendProgressEvent: taskId=${taskId}, type=${event.type}`);
      connection.write(`data: ${JSON.stringify(event)}\n\n`);
    } catch (error) {
      console.error(`[SSE] Failed to send event to task ${taskId}:`, error);
      activeConnections.delete(taskId);
    }
  } else {
    console.warn(`[SSE] No active connection for taskId=${taskId}, event type=${event.type}`);
  }
}

/**
 * 關閉 SSE 連接
 */
export function closeSSEConnection(taskId: number) {
  const connection = activeConnections.get(taskId);
  if (connection) {
    try {
      console.log(`[SSE] closeSSEConnection: taskId=${taskId}`);
      connection.end();
    } catch (error) {
      console.error(`[SSE] Failed to close connection for task ${taskId}:`, error);
    }
    activeConnections.delete(taskId);
  } else {
    console.warn(`[SSE] No active connection to close for taskId=${taskId}`);
  }
}

/**
 * 獲取活躍連接數
 */
export function getActiveConnectionCount(): number {
  return activeConnections.size;
}
