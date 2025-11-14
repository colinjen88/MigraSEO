import { CheckReport, ReportFormat } from "../../shared/check-types";
import ExcelJS from "exceljs";

/**
 * 報告生成器 - 將檢測結果轉換為不同格式
 */
export class ReportGenerator {
  /**
   * 生成 JSON 報告
   */
  static generateJson(report: CheckReport): string {
    return JSON.stringify(report, null, 2);
  }

  /**
   * 生成 CSV 報告
   */
  static generateCsv(report: CheckReport): string {
    const lines: string[] = [];

    // CSV 標題
    lines.push(
      [
        "URL",
        "Passed",
        "Status Code",
        "Final URL",
        "Robots Blocked",
        "Redirect Issues",
        "Canonical Issues",
        "Content Issues",
        "SEO Issues",
        "Total Issues",
        "Error",
      ].join(",")
    );

    // CSV 資料
    for (const result of report.results) {
      const issuesByCategory = {
        redirect: 0,
        canonical: 0,
        content: 0,
        seo: 0,
      };

      for (const issue of result.issues) {
        issuesByCategory[issue.category]++;
      }

      lines.push(
        [
          `"${result.url}"`,
          result.passed ? "Yes" : "No",
          result.statusCode || "",
          result.finalUrl ? `"${result.finalUrl}"` : "",
          result.robotsBlocked ? "Yes" : "No",
          issuesByCategory.redirect,
          issuesByCategory.canonical,
          issuesByCategory.content,
          issuesByCategory.seo,
          result.issues.length,
          result.error ? `"${result.error}"` : "",
        ].join(",")
      );
    }

    return lines.join("\n");
  }

  /**
   * 生成 Excel 報告
   */
  static async generateExcel(report: CheckReport): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();

    // 工作表 1: Results (詳細結果)
    const resultsSheet = workbook.addWorksheet("Results");
    resultsSheet.columns = [
      { header: "URL", key: "url", width: 50 },
      { header: "Passed", key: "passed", width: 10 },
      { header: "Status Code", key: "statusCode", width: 12 },
      { header: "Final URL", key: "finalUrl", width: 50 },
      { header: "Robots Blocked", key: "robotsBlocked", width: 15 },
      { header: "Issues", key: "issues", width: 80 },
      { header: "Error", key: "error", width: 50 },
    ];

    for (const result of report.results) {
      resultsSheet.addRow({
        url: result.url,
        passed: result.passed ? "Yes" : "No",
        statusCode: result.statusCode || "",
        finalUrl: result.finalUrl || "",
        robotsBlocked: result.robotsBlocked ? "Yes" : "No",
        issues: result.issues.map((i) => `[${i.category}] ${i.type}: ${i.message}`).join("\n"),
        error: result.error || "",
      });
    }

    // 工作表 2: Summary (摘要)
    const summarySheet = workbook.addWorksheet("Summary");
    summarySheet.columns = [
      { header: "Metric", key: "metric", width: 30 },
      { header: "Value", key: "value", width: 20 },
    ];

    summarySheet.addRows([
      { metric: "Total URLs", value: report.summary.totalUrls },
      { metric: "Completed URLs", value: report.summary.completedUrls },
      { metric: "Passed URLs", value: report.summary.passedUrls },
      { metric: "Failed URLs", value: report.summary.failedUrls },
      { metric: "Total Issues", value: report.summary.totalIssues },
      { metric: "", value: "" },
      { metric: "Redirect Issues", value: report.summary.issuesByCategory.redirect },
      { metric: "Canonical Issues", value: report.summary.issuesByCategory.canonical },
      { metric: "Content Issues", value: report.summary.issuesByCategory.content },
      { metric: "SEO Issues", value: report.summary.issuesByCategory.seo },
    ]);

    // 工作表 3: Issues (問題頻率)
    const issuesSheet = workbook.addWorksheet("Issues");
    issuesSheet.columns = [
      { header: "Category", key: "category", width: 15 },
      { header: "Issue Type", key: "issueType", width: 30 },
      { header: "Count", key: "count", width: 10 },
      { header: "Example URLs", key: "exampleUrls", width: 80 },
    ];

    // 統計問題頻率
    const issueStats = new Map<string, { category: string; type: string; count: number; urls: string[] }>();

    for (const result of report.results) {
      for (const issue of result.issues) {
        const key = `${issue.category}:${issue.type}`;
        const stat = issueStats.get(key) || {
          category: issue.category,
          type: issue.type,
          count: 0,
          urls: [],
        };

        stat.count++;
        if (stat.urls.length < 3) {
          stat.urls.push(result.url);
        }

        issueStats.set(key, stat);
      }
    }

    // 按頻率排序
    const sortedIssues = Array.from(issueStats.values()).sort((a, b) => b.count - a.count);

    for (const issue of sortedIssues) {
      issuesSheet.addRow({
        category: issue.category,
        issueType: issue.type,
        count: issue.count,
        exampleUrls: issue.urls.join("\n"),
      });
    }

    // 生成 Buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  /**
   * 根據格式生成報告
   */
  static async generate(report: CheckReport, format: ReportFormat): Promise<string | Buffer> {
    switch (format) {
      case "json":
        return this.generateJson(report);
      case "csv":
        return this.generateCsv(report);
      case "excel":
        return await this.generateExcel(report);
      default:
        throw new Error(`Unsupported report format: ${format}`);
    }
  }
}
