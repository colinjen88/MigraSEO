import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { CheckCoordinator } from "./checkers/check-coordinator";
import { ReportGenerator } from "./reports/report-generator";
import { createCheckTask, updateCheckTask, getCheckTask, getUserCheckTasks, createCheckResult, createIssueStat, getCheckResults } from "./db";
import { SourceConfig, CheckConfig, CheckReport } from "../shared/check-types";
import { sendProgressEvent, closeSSEConnection } from "./sse-handler";

// Zod schemas for validation
const sourceConfigSchema = z.object({
  type: z.enum(["sitemap", "file", "list", "crawl"]),
  sitemap: z.string().optional(),
  file: z.string().optional(),
  list: z.array(z.string()).optional(),
  crawl: z.object({
    startUrl: z.string(),
    maxPages: z.number().optional(),
  }).optional(),
});

const checkConfigSchema = z.object({
  robotsTxtUrl: z.string().optional(),
  maxRedirects: z.number().optional(),
  expectedDomain: z.string().optional(),
  expectedCanonicalDomain: z.string().optional(),
  contentSelectors: z.object({
    productTitle: z.string().optional(),
    price: z.string().optional(),
    productImage: z.string().optional(),
    categoryItems: z.string().optional(),
    breadcrumb: z.string().optional(),
  }).optional(),
  timeout: z.number().optional(),
  userAgent: z.string().optional(),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // 檢測任務路由
  check: router({
    // 同步檢測端點
    runSync: protectedProcedure
      .input(z.object({
        taskName: z.string(),
        oldSiteUrl: z.string(),
        newSiteUrl: z.string(),
        sourceConfig: sourceConfigSchema.optional(),
        checkConfig: checkConfigSchema.optional(),
        enableRobotsCheck: z.boolean().optional(),
        enableRedirectCheck: z.boolean().optional(),
        enableCanonicalCheck: z.boolean().optional(),
        enableContentCheck: z.boolean().optional(),
        enableSeoCheck: z.boolean().optional(),
        usePuppeteer: z.boolean().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // 創建任務記錄
        const sourceConfig = input.sourceConfig || {
          type: "crawl" as const,
          crawl: {
            startUrl: input.oldSiteUrl,
            maxPages: 5000,
          },
        };
        
        const taskId = await createCheckTask({
          userId: ctx.user.id,
          taskName: input.taskName,
          oldSiteUrl: input.oldSiteUrl,
          newSiteUrl: input.newSiteUrl,
          status: "running",
          sourceType: sourceConfig.type,
          sourceConfig: sourceConfig as any,
          enableRobotsCheck: input.enableRobotsCheck ?? false,
          enableRedirectCheck: input.enableRedirectCheck ?? true,
          enableCanonicalCheck: input.enableCanonicalCheck ?? true,
          enableContentCheck: input.enableContentCheck ?? false,
          enableSeoCheck: input.enableSeoCheck ?? true,
          checkConfig: input.checkConfig as any,
          startedAt: new Date(),
        });

        try {
          // 執行檢測並追蹤進度
          const coordinator = new CheckCoordinator(
            sourceConfig as SourceConfig,
            (input.checkConfig as CheckConfig) || {},
            {
              robots: input.enableRobotsCheck,
              redirect: input.enableRedirectCheck,
              canonical: input.enableCanonicalCheck,
              content: input.enableContentCheck,
              seo: input.enableSeoCheck,
            },
            input.usePuppeteer ?? false
          );

          // 追蹤進度並更新資料庫
          let totalUrls = 0;
          let completedUrls = 0;
          let passedUrls = 0;
          let failedUrls = 0;

          const report = await coordinator.run((event) => {
            // 處理進度事件
            if (event.type === "start") {
              totalUrls = event.data?.totalUrls || 0;
              console.log(`[檢測開始] 總 URL 數: ${totalUrls}`);
              // 發送 SSE 進度事件
              sendProgressEvent(taskId, {
                type: 'progress',
                data: {
                  taskId,
                  totalUrls,
                  completedUrls: 0,
                  passedUrls: 0,
                  failedUrls: 0,
                },
              });
            } else if (event.type === "item_done") {
              completedUrls = event.data?.completed || 0;
              if (event.data?.passed) {
                passedUrls++;
              } else {
                failedUrls++;
              }
              console.log(`[進度更新] ${completedUrls}/${totalUrls} - ${event.data?.url}`);
              // 發送 SSE 進度事件
              sendProgressEvent(taskId, {
                type: 'progress',
                data: {
                  taskId,
                  totalUrls,
                  completedUrls,
                  passedUrls,
                  failedUrls,
                  currentUrl: event.data?.url,
                },
              });
            } else if (event.type === "summary") {
              console.log(`[檢測完成] 摘要:`, event.data);
            }
          });

          // 更新任務狀態
          await updateCheckTask(taskId, {
            status: "completed",
            totalUrls: report.summary.totalUrls,
            completedUrls: report.summary.completedUrls,
            passedUrls: report.summary.passedUrls,
            failedUrls: report.summary.failedUrls,
            totalIssues: report.summary.totalIssues,
            completedAt: new Date(),
          });

          // 保存結果到資料庫
          for (const result of report.results) {
            await createCheckResult({
              taskId,
              url: result.url,
              finalUrl: result.finalUrl || result.url,
              status: "completed",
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

          // 統計問題頻率
          const issueStatsMap = new Map<string, { category: string; type: string; count: number; urls: string[] }>();
          for (const result of report.results) {
            for (const issue of result.issues) {
              const key = `${issue.category}:${issue.type}`;
              const stat = issueStatsMap.get(key) || { category: issue.category, type: issue.type, count: 0, urls: [] };
              stat.count++;
              if (stat.urls.length < 3) stat.urls.push(result.url);
              issueStatsMap.set(key, stat);
            }
          }

          for (const stat of Array.from(issueStatsMap.values())) {
            await createIssueStat({
              taskId,
              issueCategory: stat.category,
              issueType: stat.type,
              count: stat.count,
              exampleUrls: stat.urls as any,
            });
          }

          // 發送完成事件並關閉 SSE 連接
          sendProgressEvent(taskId, {
            type: 'complete',
            data: {
              taskId,
              totalUrls: report.summary.totalUrls,
              completedUrls: report.summary.completedUrls,
              passedUrls: report.summary.passedUrls,
              failedUrls: report.summary.failedUrls,
            },
          });
          closeSSEConnection(taskId);

          return {
            taskId,
            results: report.results,
            summary: report.summary,
          };
        } catch (error) {
          console.error("[檢測失敗]", error);
          
          // 發送錯誤事件並關閉 SSE 連接
          sendProgressEvent(taskId, {
            type: 'error',
            data: {
              taskId,
              error: error instanceof Error ? error.message : '未知錯誤',
            },
          });
          closeSSEConnection(taskId);
          
          await updateCheckTask(taskId, {
            status: "failed",
            completedAt: new Date(),
          });
          throw error;
        }
      }),

    // 獲取任務詳情
    getTask: protectedProcedure
      .input(z.object({ taskId: z.number() }))
      .query(async ({ ctx, input }) => {
        const task = await getCheckTask(input.taskId);
        
        if (!task || task.userId !== ctx.user.id) {
          throw new Error("Task not found or access denied");
        }

        const results = await getCheckResults(input.taskId);

        return {
          task,
          results,
        };
      }),

    // 獲取使用者的所有任務
    listTasks: protectedProcedure.query(async ({ ctx }) => {
      return getUserCheckTasks(ctx.user.id);
    }),

    // 批量標記結果
    markResults: protectedProcedure
      .input(z.object({
        resultIds: z.array(z.number()),
        markStatus: z.enum(["fixed", "ignored"]).nullable(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { updateCheckResultMarkStatus } = await import("./db");
        await updateCheckResultMarkStatus(
          input.resultIds,
          input.markStatus,
          ctx.user.id
        );
        return { success: true };
      }),

    // 生成報告
    generateReport: protectedProcedure
      .input(z.object({
        taskId: z.number(),
        format: z.enum(["json", "csv", "excel"]),
      }))
      .mutation(async ({ ctx, input }) => {
        const task = await getCheckTask(input.taskId);
        
        if (!task || task.userId !== ctx.user.id) {
          throw new Error("Task not found or access denied");
        }

        const results = await getCheckResults(input.taskId);

        const report: CheckReport = {
          results: results as any,
          summary: {
            totalUrls: results.length,
            completedUrls: results.length,
            passedUrls: results.filter((r: any) => r.passed).length,
            failedUrls: results.filter((r: any) => !r.passed).length,
            totalIssues: results.reduce((sum: number, r: any) => sum + ((r.redirectIssues?.length || 0) + (r.canonicalIssues?.length || 0) + (r.contentIssues?.length || 0) + (r.seoIssues?.length || 0)), 0),
            issuesByCategory: {
              redirect: results.reduce((sum: number, r: any) => sum + (r.redirectIssues?.length || 0), 0),
              canonical: results.reduce((sum: number, r: any) => sum + (r.canonicalIssues?.length || 0), 0),
              content: results.reduce((sum: number, r: any) => sum + (r.contentIssues?.length || 0), 0),
              seo: results.reduce((sum: number, r: any) => sum + (r.seoIssues?.length || 0), 0),
            },
          },
        };

        let reportData: string;
        let mimeType: string;

        switch (input.format) {
          case "json":
            reportData = ReportGenerator.generateJson(report);
            mimeType = "application/json";
            break;
          case "csv":
            reportData = ReportGenerator.generateCsv(report);
            mimeType = "text/csv";
            break;
          case "excel":
            const excelBuffer = await ReportGenerator.generateExcel(report);
            reportData = excelBuffer.toString('base64');
            mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            break;
          default:
            throw new Error("Invalid format");
        }

        return {
          format: input.format,
          data: reportData,
          mimeType,
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
