

import { Router } from "express";
import { systemRouter } from "./_core/systemRouter";
import { CheckCoordinator } from "./checkers/check-coordinator";
import * as db from "./db";
import { sendProgressEvent, closeSSEConnection } from "./sse-handler";

export const apiRouter = Router();
apiRouter.use("/system", systemRouter);

// 取得所有任務列表
apiRouter.get("/tasks", async (req, res) => {
  try {
    const tasks = await db.getUserCheckTasks(0); // userId = 0 for all tasks
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
  }
});

// 取得單一任務詳情
apiRouter.get("/tasks/:id", async (req, res) => {
  try {
    const taskId = parseInt(req.params.id, 10);
    if (isNaN(taskId)) {
      return res.status(400).json({ error: "Invalid task ID" });
    }
    const task = await db.getCheckTask(taskId);
    const results = await db.getCheckResults(taskId);
    res.json({ task, results });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
  }
});

// 建立檢測任務與執行檢查
apiRouter.post("/check", async (req, res) => {
  try {
    const {
      taskName,
      oldSiteUrl,
      newSiteUrl,
      sourceConfig,
      checkConfig,
      enableRobotsCheck,
      enableRedirectCheck,
      enableCanonicalCheck,
      enableContentCheck,
      enableSeoCheck,
      usePuppeteer,
    } = req.body;

    // 建立任務
    const taskId = await db.createCheckTask({
      userId: 0,
      taskName: taskName,
      oldSiteUrl,
      newSiteUrl,
      sourceType: sourceConfig.type,
      sourceConfig: sourceConfig as any,
      enableRobotsCheck: enableRobotsCheck || false,
      enableRedirectCheck: enableRedirectCheck !== false,
      enableCanonicalCheck: enableCanonicalCheck !== false,
      enableContentCheck: enableContentCheck || false,
      enableSeoCheck: enableSeoCheck !== false,
      checkConfig: checkConfig as any,
      status: "running",
      createdAt: new Date(),
      totalUrls: 0,
      completedUrls: 0,
      passedUrls: 0,
      failedUrls: 0,
      totalIssues: 0,
    });

    // 立即回傳 taskId
    res.json({ taskId });

    // 背景執行檢查協調器
    const coordinator = new CheckCoordinator(
      sourceConfig,
      checkConfig || {},
      {
        robots: enableRobotsCheck,
        redirect: enableRedirectCheck,
        canonical: enableCanonicalCheck,
        content: enableContentCheck,
        seo: enableSeoCheck,
      },
      usePuppeteer
    );

    // 執行檢查流程並推送進度（背景執行）
    coordinator.run(event => {
      if (event.type === "start") {
        sendProgressEvent(taskId, {
          type: "progress",
          data: {
            taskId,
            totalUrls: event.data.totalUrls,
            completedUrls: 0,
            passedUrls: 0,
            failedUrls: 0,
          },
        });
        db.updateCheckTask(taskId, { totalUrls: event.data.totalUrls });
      } else if (event.type === "item_done") {
        sendProgressEvent(taskId, {
          type: "progress",
          data: {
            taskId,
            completedUrls: event.data.completed,
            totalUrls: event.data.total,
            currentUrl: event.data.url,
          },
        });
        db.updateCheckTask(taskId, { completedUrls: event.data.completed });
      } else if (event.type === "summary") {
        sendProgressEvent(taskId, {
          type: "complete",
          data: {
            taskId,
            ...event.data,
          },
        });
        db.updateCheckTask(taskId, {
          status: "completed",
          completedAt: new Date(),
          ...event.data,
        });
        closeSSEConnection(taskId);
      }
    })
    .then(async report => {
      // 儲存檢查結果
      for (const result of report.results) {
        await db.createCheckResult({
          taskId,
          url: result.url,
          finalUrl: result.finalUrl || result.url,
          status: result.passed ? "completed" : "failed",
          passed: result.passed,
          statusCode: result.statusCode,
          redirectChain: result.redirectChain as any,
          robotsBlocked: result.robotsBlocked || false,
          redirectIssues: result.issues.filter(i => i.category === "redirect") as any,
          canonicalIssues: result.issues.filter(i => i.category === "canonical") as any,
          contentIssues: result.issues.filter(i => i.category === "content") as any,
          seoIssues: result.issues.filter(i => i.category === "seo") as any,
          pageTitle: result.pageTitle,
          metaDescription: result.metaDescription,
          canonicalUrl: result.canonicalUrl,
          errorMessage: result.error,
          completedAt: new Date(),
        });
      }
    })
    .catch(error => {
      console.error("[Check Error]", error);
      sendProgressEvent(taskId, {
        type: "error",
        data: {
          taskId,
          error: error instanceof Error ? error.message : String(error),
        },
      });
      closeSSEConnection(taskId);
      db.updateCheckTask(taskId, {
        status: "failed",
        completedAt: new Date(),
      });
    });
  } catch (error) {
    console.error("[API /check Error]", error);
    res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
  }
});
