import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { APP_TITLE, getLoginUrl } from "@/const";
import { Link, useParams } from "wouter";
import { ArrowLeft, Download, Globe, CheckCircle2, XCircle, AlertTriangle, Loader2, Package, List, AlertCircle, ChevronDown, ChevronUp, Copy, ExternalLink } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

type FilterType = "all" | "empty-product" | "empty-list" | "error" | "seo-issue";

// 修復建議映射表
const getFixSuggestions = (issue: any): string[] => {
  const suggestions: string[] = [];
  
  switch (issue.category) {
    case "redirect":
      if (issue.type === "missing-redirect") {
        suggestions.push("確保舊 URL 已設置 301 永久重定向到新 URL");
        suggestions.push("檢查 .htaccess 或伺服器配置中的重定向規則");
      } else if (issue.type === "chain-redirect") {
        suggestions.push("避免重定向鏈,應直接重定向到最終 URL");
        suggestions.push("使用 301 永久重定向而非 302 臨時重定向");
      } else if (issue.type === "redirect-mismatch") {
        suggestions.push("驗證重定向目標 URL 是否正確");
        suggestions.push("確保重定向到新網站的對應頁面,而非首頁");
      }
      break;
      
    case "canonical":
      if (issue.type === "missing-canonical") {
        suggestions.push("在頁面 <head> 中添加 rel=\"canonical\" 標籤");
        suggestions.push("Canonical URL 應指向新網站的對應頁面");
      } else if (issue.type === "incorrect-canonical") {
        suggestions.push("更新 Canonical URL 指向正確的新頁面");
        suggestions.push("避免 Canonical 指向舊網站 URL");
      } else if (issue.type === "self-referential-canonical") {
        suggestions.push("Canonical URL 應指向新網站,而非自己");
      }
      break;
      
    case "content":
      if (issue.type === "empty-product") {
        suggestions.push("確保商品頁面包含標題、價格、圖片等必要資訊");
        suggestions.push("檢查是否有內容載入失敗或 JavaScript 渲染問題");
        suggestions.push("驗證商品資料是否已成功遷移到新系統");
      } else if (issue.type === "empty-list") {
        suggestions.push("確保列表頁面顯示商品項目");
        suggestions.push("檢查分類頁面是否正確連接到商品");
        suggestions.push("驗證資料庫查詢和篩選邏輯是否正確");
      }
      break;
      
    case "seo":
      if (issue.type === "missing-title") {
        suggestions.push("為頁面添加有意義的 <title> 標籤 (50-60 字元)");
        suggestions.push("標題應包含主要關鍵字");
      } else if (issue.type === "missing-description") {
        suggestions.push("添加 meta description 標籤 (150-160 字元)");
        suggestions.push("描述應準確總結頁面內容");
      } else if (issue.type === "missing-h1") {
        suggestions.push("確保頁面有唯一的 H1 標籤");
        suggestions.push("H1 應與頁面主題相關");
      } else if (issue.type === "missing-hreflang") {
        suggestions.push("如果網站有多語言版本,添加 hreflang 標籤");
        suggestions.push("hreflang 應指向所有語言版本的對應頁面");
      }
      break;
  }
  
  return suggestions.length > 0 ? suggestions : ["請檢查頁面內容和配置是否正確"];
};

export default function TaskDetail() {
  const { id } = useParams();
  const taskId = parseInt(id || "0");
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [downloadFormat, setDownloadFormat] = useState<"json" | "csv" | "excel">("excel");
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [selectedResults, setSelectedResults] = useState<Set<number>>(new Set());
  const [markStatusFilter, setMarkStatusFilter] = useState<"all" | "unmarked" | "fixed" | "ignored">("all");

  const { data, isLoading } = trpc.check.getTask.useQuery(
    { taskId },
    { enabled: isAuthenticated && taskId > 0 }
  );

  // 篩選結果的函數
  const filterResults = (results: any[]) => {
    return results.filter((result) => {
      // 首先應用錯誤類型篩選
      let matchesErrorFilter = true;
      if (activeFilter !== "all") {
        if (activeFilter === "error") {
          matchesErrorFilter = result.statusCode && result.statusCode >= 400;
        } else if (activeFilter === "empty-product") {
          matchesErrorFilter = (result.contentIssues as any)?.some((issue: any) => issue.type === "empty-product");
        } else if (activeFilter === "empty-list") {
          matchesErrorFilter = (result.contentIssues as any)?.some((issue: any) => issue.type === "empty-list");
        } else if (activeFilter === "seo-issue") {
          matchesErrorFilter = (
            ((result.canonicalIssues as any)?.length || 0) > 0 ||
            ((result.seoIssues as any)?.length || 0) > 0
          );
        }
      }
      
      // 然後應用標記狀態篩選
      let matchesMarkFilter = true;
      if (markStatusFilter !== "all") {
        if (markStatusFilter === "unmarked") {
          matchesMarkFilter = !result.markStatus;
        } else if (markStatusFilter === "fixed") {
          matchesMarkFilter = result.markStatus === "fixed";
        } else if (markStatusFilter === "ignored") {
          matchesMarkFilter = result.markStatus === "ignored";
        }
      }
      
      // 兩個篩選條件都必須滿足
      return matchesErrorFilter && matchesMarkFilter;
    });
  };

  const getFilterStats = (results: any[]) => {
    const stats = {
      total: results.length,
      errorPages: results.filter((r) => r.statusCode && r.statusCode >= 400).length,
      emptyProducts: results.filter((r) => (r.contentIssues as any)?.some((i: any) => i.type === "empty-product")).length,
      emptyLists: results.filter((r) => (r.contentIssues as any)?.some((i: any) => i.type === "empty-list")).length,
      seoIssues: results.filter((r) => ((r.canonicalIssues as any)?.length || 0) > 0 || ((r.seoIssues as any)?.length || 0) > 0).length,
      unmarked: results.filter((r) => !r.markStatus).length,
      fixed: results.filter((r) => r.markStatus === "fixed").length,
      ignored: results.filter((r) => r.markStatus === "ignored").length,
    };
    return stats;
  };

  // 導出篩選結果為 CSV
  const handleExportCSV = () => {
    if (!data?.results) {
      toast.error("無法導出: 沒有結果數據");
      return;
    }

    const filtered = filterResults(data.results);
    if (filtered.length === 0) {
      toast.error("無法導出: 篩選後沒有結果");
      return;
    }

    // 生成 CSV 內容
    const headers = [
      "URL",
      "最終 URL",
      "HTTP 狀態碼",
      "異常頁面",
      "空商品頁",
      "空列表頁",
      "SEO 問題",
      "頁面標題",
      "Meta 描述",
      "Canonical URL",
      "重定向問題",
      "Canonical 問題",
      "內容問題",
      "SEO 問題詳情",
    ];

    const rows = filtered.map((result) => {
      const isError = result.statusCode && result.statusCode >= 400;
      const hasEmptyProduct = (result.contentIssues as any)?.some((i: any) => i.type === "empty-product");
      const hasEmptyList = (result.contentIssues as any)?.some((i: any) => i.type === "empty-list");
      const hasSeoIssue = ((result.canonicalIssues as any)?.length || 0) > 0 || ((result.seoIssues as any)?.length || 0) > 0;

      const redirectIssues = (result.redirectIssues as any)?.map((i: any) => `${i.type}: ${i.message}`).join("; ") || "無";
      const canonicalIssues = (result.canonicalIssues as any)?.map((i: any) => `${i.type}: ${i.message}`).join("; ") || "無";
      const contentIssues = (result.contentIssues as any)?.map((i: any) => `${i.type}: ${i.message}`).join("; ") || "無";
      const seoIssues = (result.seoIssues as any)?.map((i: any) => `${i.type}: ${i.message}`).join("; ") || "無";

      return [
        result.url,
        result.finalUrl || result.url,
        result.statusCode || "N/A",
        isError ? "是" : "否",
        hasEmptyProduct ? "是" : "否",
        hasEmptyList ? "是" : "否",
        hasSeoIssue ? "是" : "否",
        result.pageTitle || "",
        result.metaDescription || "",
        result.canonicalUrl || "",
        redirectIssues,
        canonicalIssues,
        contentIssues,
        seoIssues,
      ];
    });

    // 轉換為 CSV 格式 (處理特殊字元)
    const escapeCSV = (value: any): string => {
      const str = String(value || "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\n");

    // 添加 UTF-8 BOM 以便 Excel 正確顯示中文
    const bom = "\uFEFF";
    const blob = new Blob([bom + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    
    // 檔案名稱包含任務名稱和時間戳記
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const filterName = activeFilter === "all" ? "全部" : 
                       activeFilter === "error" ? "異常頁面" :
                       activeFilter === "empty-product" ? "空商品頁" :
                       activeFilter === "empty-list" ? "空列表頁" : "SEO問題";
    a.download = `${data.task.taskName}-${filterName}-${timestamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast.success(`已導出 ${filtered.length} 筆篩選結果`);
  };

  // 批量標記 mutation
  const markResultsMutation = trpc.check.markResults.useMutation({
    onSuccess: () => {
      toast.success("標記成功");
      setSelectedResults(new Set());
      // 重新獲取數據
      window.location.reload();
    },
    onError: (error) => {
      toast.error(`標記失敗: ${error.message}`);
    },
  });

  // 多選處理函數
  const handleSelectAll = (results: any[]) => {
    if (selectedResults.size === results.length) {
      setSelectedResults(new Set());
    } else {
      setSelectedResults(new Set(results.map(r => r.id)));
    }
  };

  const handleSelectResult = (resultId: number) => {
    const newSelected = new Set(selectedResults);
    if (newSelected.has(resultId)) {
      newSelected.delete(resultId);
    } else {
      newSelected.add(resultId);
    }
    setSelectedResults(newSelected);
  };

  // 批量標記函數
  const handleBatchMark = (markStatus: "fixed" | "ignored" | null) => {
    if (selectedResults.size === 0) {
      toast.error("請選擇至少一個結果");
      return;
    }

    markResultsMutation.mutate({
      resultIds: Array.from(selectedResults),
      markStatus,
    });
  };

  const generateReportMutation = trpc.check.generateReport.useMutation({
    onSuccess: (reportData) => {
      if (reportData.format === "excel") {
        const blob = new Blob([Uint8Array.from(atob(reportData.data), (c) => c.charCodeAt(0))], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `report-${taskId}.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([reportData.data], {
          type: reportData.format === "json" ? "application/json" : "text/csv",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `report-${taskId}.${reportData.format}`;
        a.click();
        URL.revokeObjectURL(url);
      }
      toast.success("報告已下載");
    },
    onError: (error) => {
      toast.error(`下載失敗: ${error.message}`);
    },
  });

  const handleDownload = (format: "json" | "csv" | "excel") => {
    generateReportMutation.mutate({ taskId, format });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("已複製到剪貼板");
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">載入中...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>需要登入</CardTitle>
            <CardDescription>請先登入以查看任務</CardDescription>
          </CardHeader>
          <CardContent>
            <a href={getLoginUrl()}>
              <Button className="w-full">登入</Button>
            </a>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data || !data.task) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>找不到任務</CardTitle>
            <CardDescription>該任務不存在或您沒有權限查看</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/tasks">
              <Button className="w-full">返回任務列表</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { task, results } = data;
  const stats = results ? getFilterStats(results) : { total: 0, errorPages: 0, emptyProducts: 0, emptyLists: 0, seoIssues: 0, unmarked: 0, fixed: 0, ignored: 0 };
  const filteredResults = results ? filterResults(results) : [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-500"><CheckCircle2 className="h-3 w-3 mr-1" />已完成</Badge>;
      case "running":
        return <Badge className="bg-blue-500"><Loader2 className="h-3 w-3 mr-1 animate-spin" />執行中</Badge>;
      case "failed":
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />失敗</Badge>;
      default:
        return <Badge variant="secondary">待處理</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Globe className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">{APP_TITLE}</h1>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/tasks">
              <Button variant="ghost">我的任務</Button>
            </Link>
            <span className="text-sm text-muted-foreground">{user?.name}</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-8">
        <Link href="/tasks">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" /> 返回任務列表
          </Button>
        </Link>

        {/* 任務資訊 */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <CardTitle className="text-2xl">{task.taskName}</CardTitle>
                <CardDescription className="mt-2 space-y-1">
                  <div>建立時間: {new Date(task.createdAt).toLocaleString("zh-TW")}</div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold">舊網站:</span>
                    <a href={task.oldSiteUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                      {task.oldSiteUrl}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-semibold">新網站:</span>
                    <a href={task.newSiteUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                      {task.newSiteUrl}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </CardDescription>
              </div>
              {getStatusBadge(task.status)}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
              <div>
                <p className="text-sm text-muted-foreground">總 URL 數</p>
                <p className="text-2xl font-bold">{task.totalUrls}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">已完成</p>
                <p className="text-2xl font-bold">{task.completedUrls}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">通過</p>
                <p className="text-2xl font-bold text-green-600">{task.passedUrls}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">失敗</p>
                <p className="text-2xl font-bold text-red-600">{task.failedUrls}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">總問題數</p>
                <p className="text-2xl font-bold text-orange-600">{task.totalIssues}</p>
              </div>
            </div>

            {task.status === "completed" && (
              <div className="flex gap-2">
                <Button onClick={() => handleDownload("excel")} disabled={generateReportMutation.isPending}>
                  <Download className="mr-2 h-4 w-4" />
                  下載 Excel 報告
                </Button>
                <Button variant="outline" onClick={() => handleDownload("csv")} disabled={generateReportMutation.isPending}>
                  <Download className="mr-2 h-4 w-4" />
                  下載 CSV
                </Button>
                <Button variant="outline" onClick={() => handleDownload("json")} disabled={generateReportMutation.isPending}>
                  <Download className="mr-2 h-4 w-4" />
                  下載 JSON
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 檢測結果 */}
        {results && results.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>檢測結果詳情</CardTitle>
              <CardDescription>按錯誤類型篩選結果,共 {filteredResults.length} / {results.length} 筆</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* 篩選標籤與導出按鈕 */}
              <div className="space-y-3">
                {/* 錯誤類型篩選 */}
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="text-sm font-semibold text-muted-foreground mr-2">錯誤類型:</span>
                  <Button
                    variant={activeFilter === "all" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setActiveFilter("all")}
                  >
                    全部 ({stats.total})
                  </Button>
                <Button
                  variant={activeFilter === "error" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setActiveFilter("error")}
                  className={activeFilter === "error" ? "bg-red-600 hover:bg-red-700" : ""}
                >
                  <AlertCircle className="h-4 w-4 mr-1" />
                  異常頁面 ({stats.errorPages})
                </Button>
                <Button
                  variant={activeFilter === "empty-product" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setActiveFilter("empty-product")}
                  className={activeFilter === "empty-product" ? "bg-yellow-600 hover:bg-yellow-700" : ""}
                >
                  <Package className="h-4 w-4 mr-1" />
                  空商品頁 ({stats.emptyProducts})
                </Button>
                <Button
                  variant={activeFilter === "empty-list" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setActiveFilter("empty-list")}
                  className={activeFilter === "empty-list" ? "bg-orange-600 hover:bg-orange-700" : ""}
                >
                  <List className="h-4 w-4 mr-1" />
                  空列表頁 ({stats.emptyLists})
                </Button>
                <Button
                  variant={activeFilter === "seo-issue" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setActiveFilter("seo-issue")}
                  className={activeFilter === "seo-issue" ? "bg-purple-600 hover:bg-purple-700" : ""}
                >
                  <AlertTriangle className="h-4 w-4 mr-1" />
                  SEO 問題 ({stats.seoIssues})
                </Button>
                </div>
                
                {/* 標記狀態篩選 */}
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="text-sm font-semibold text-muted-foreground mr-2">標記狀態:</span>
                  <Button
                    variant={markStatusFilter === "all" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setMarkStatusFilter("all")}
                  >
                    全部 ({stats.total})
                  </Button>
                  <Button
                    variant={markStatusFilter === "unmarked" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setMarkStatusFilter("unmarked")}
                    className={markStatusFilter === "unmarked" ? "bg-blue-600 hover:bg-blue-700" : ""}
                  >
                    未標記 ({stats.unmarked})
                  </Button>
                  <Button
                    variant={markStatusFilter === "fixed" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setMarkStatusFilter("fixed")}
                    className={markStatusFilter === "fixed" ? "bg-green-600 hover:bg-green-700" : ""}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    已修復 ({stats.fixed})
                  </Button>
                  <Button
                    variant={markStatusFilter === "ignored" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setMarkStatusFilter("ignored")}
                    className={markStatusFilter === "ignored" ? "bg-gray-600 hover:bg-gray-700" : ""}
                  >
                    <XCircle className="h-4 w-4 mr-1" />
                    已忽略 ({stats.ignored})
                  </Button>
                </div>
                
                {/* 批量操作與導出按鈕 */}
                <div className="flex flex-wrap gap-2 items-center justify-between">
                  {/* 批量操作按鈕 */}
                  {selectedResults.size > 0 && (
                    <>
                      <Badge variant="secondary" className="px-3 py-1">
                        已選擇 {selectedResults.size} 個
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleBatchMark("fixed")}
                        disabled={markResultsMutation.isPending}
                        className="bg-green-50 hover:bg-green-100 text-green-700"
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1" />
                        標記為已修復
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleBatchMark("ignored")}
                        disabled={markResultsMutation.isPending}
                        className="bg-gray-50 hover:bg-gray-100 text-gray-700"
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        標記為已忽略
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleBatchMark(null)}
                        disabled={markResultsMutation.isPending}
                      >
                        取消標記
                      </Button>
                    </>
                  )}
                  <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCSV}
                  className="ml-auto"
                >
                  <Download className="h-4 w-4 mr-1" />
                  導出篩選結果 CSV
                </Button>
                </div>
              </div>

              {/* 結果表格和詳情面板 */}
              <div className="space-y-2">
                {filteredResults.slice(0, 100).map((result, index) => {
                  const issueCount =
                    ((result.redirectIssues as any)?.length || 0) +
                    ((result.canonicalIssues as any)?.length || 0) +
                    ((result.contentIssues as any)?.length || 0) +
                    ((result.seoIssues as any)?.length || 0);

                  const errorTypes = [];
                  if (result.statusCode && result.statusCode >= 400) {
                    errorTypes.push(<Badge key="error" className="bg-red-500"><AlertCircle className="h-3 w-3 mr-1" />異常</Badge>);
                  }
                  if ((result.contentIssues as any)?.some((i: any) => i.type === "empty-product")) {
                    errorTypes.push(<Badge key="product" className="bg-yellow-500"><Package className="h-3 w-3 mr-1" />空商品</Badge>);
                  }
                  if ((result.contentIssues as any)?.some((i: any) => i.type === "empty-list")) {
                    errorTypes.push(<Badge key="list" className="bg-orange-500"><List className="h-3 w-3 mr-1" />空列表</Badge>);
                  }
                  if (((result.canonicalIssues as any)?.length || 0) > 0 || ((result.seoIssues as any)?.length || 0) > 0) {
                    errorTypes.push(<Badge key="seo" className="bg-purple-500"><AlertTriangle className="h-3 w-3 mr-1" />SEO</Badge>);
                  }

                  const isExpanded = expandedRow === index;

                  return (
                    <div key={index} className="border rounded-lg">
                      {/* 表格行 */}
                      <div
                        className="p-4 hover:bg-gray-50 flex items-center justify-between"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3">
                            {/* 多選框 */}
                            <input
                              type="checkbox"
                              checked={selectedResults.has(result.id)}
                              onChange={(e) => {
                                e.stopPropagation();
                                handleSelectResult(result.id);
                              }}
                              className="h-4 w-4 rounded border-gray-300 cursor-pointer"
                            />
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              className="p-0 h-auto"
                              onClick={() => setExpandedRow(isExpanded ? null : index)}
                            >
                              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </Button>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate" title={result.url}>
                                {result.url}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                {result.passed ? (
                                  <Badge className="bg-green-500">
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                    通過
                                  </Badge>
                                ) : (
                                  <Badge variant="destructive">
                                    <XCircle className="h-3 w-3 mr-1" />
                                    失敗
                                  </Badge>
                                )}
                                {result.statusCode && (
                                  <Badge variant="outline">{result.statusCode}</Badge>
                                )}
                                {errorTypes.length > 0 && errorTypes}
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="text-right ml-4">
                          {issueCount > 0 && (
                            <Badge variant="outline" className="text-orange-600">
                              {issueCount} 個問題
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* 展開的詳情面板 */}
                      {isExpanded && (
                        <div className="border-t bg-gray-50 p-4 space-y-4">
                          {/* 基本資訊 */}
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-sm font-semibold text-muted-foreground">最終 URL</p>
                              <div className="flex items-center gap-2 mt-1">
                                <p className="text-sm break-all">{result.finalUrl}</p>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="p-0 h-auto"
                                  onClick={() => copyToClipboard(result.finalUrl)}
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-muted-foreground">HTTP 狀態碼</p>
                              <p className="text-sm mt-1 font-mono">{result.statusCode || "N/A"}</p>
                            </div>
                          </div>

                          {/* SEO 信息 */}
                          <div className="space-y-2">
                            <p className="text-sm font-semibold">SEO 信息</p>
                            <div className="bg-white p-3 rounded border space-y-2">
                              <div>
                                <p className="text-xs text-muted-foreground">頁面標題</p>
                                <p className="text-sm">{result.pageTitle || "未設置"}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">Meta 描述</p>
                                <p className="text-sm">{result.metaDescription || "未設置"}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">Canonical URL</p>
                                <p className="text-sm break-all">{result.canonicalUrl || "未設置"}</p>
                              </div>
                            </div>
                          </div>

                          {/* 重定向鏈 */}
                          {result.redirectChain && result.redirectChain.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-sm font-semibold">重定向鏈</p>
                              <div className="bg-white p-3 rounded border space-y-1">
                                {result.redirectChain.map((url: string, i: number) => (
                                  <div key={i} className="text-xs">
                                    <span className="text-muted-foreground">{i + 1}.</span> {url}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 錯誤詳情 */}
                          {issueCount > 0 && (
                            <div className="space-y-3">
                              <p className="text-sm font-semibold">檢測到的問題</p>

                              {/* 重定向問題 */}
                              {(result.redirectIssues as any)?.length > 0 && (
                                <div className="bg-red-50 border border-red-200 rounded p-3 space-y-2">
                                  <p className="text-sm font-semibold text-red-800">重定向問題</p>
                                  {(result.redirectIssues as any).map((issue: any, i: number) => (
                                    <div key={i} className="text-sm space-y-1">
                                      <p className="font-medium">{issue.message}</p>
                                      <div className="space-y-1">
                                        {getFixSuggestions(issue).map((suggestion, j) => (
                                          <p key={j} className="text-xs text-red-700 ml-2">• {suggestion}</p>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Canonical 問題 */}
                              {(result.canonicalIssues as any)?.length > 0 && (
                                <div className="bg-purple-50 border border-purple-200 rounded p-3 space-y-2">
                                  <p className="text-sm font-semibold text-purple-800">Canonical 問題</p>
                                  {(result.canonicalIssues as any).map((issue: any, i: number) => (
                                    <div key={i} className="text-sm space-y-1">
                                      <p className="font-medium">{issue.message}</p>
                                      <div className="space-y-1">
                                        {getFixSuggestions(issue).map((suggestion, j) => (
                                          <p key={j} className="text-xs text-purple-700 ml-2">• {suggestion}</p>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* 內容問題 */}
                              {(result.contentIssues as any)?.length > 0 && (
                                <div className="bg-yellow-50 border border-yellow-200 rounded p-3 space-y-2">
                                  <p className="text-sm font-semibold text-yellow-800">內容問題</p>
                                  {(result.contentIssues as any).map((issue: any, i: number) => (
                                    <div key={i} className="text-sm space-y-1">
                                      <p className="font-medium">{issue.message}</p>
                                      <div className="space-y-1">
                                        {getFixSuggestions(issue).map((suggestion, j) => (
                                          <p key={j} className="text-xs text-yellow-700 ml-2">• {suggestion}</p>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* SEO 問題 */}
                              {(result.seoIssues as any)?.length > 0 && (
                                <div className="bg-orange-50 border border-orange-200 rounded p-3 space-y-2">
                                  <p className="text-sm font-semibold text-orange-800">SEO 問題</p>
                                  {(result.seoIssues as any).map((issue: any, i: number) => (
                                    <div key={i} className="text-sm space-y-1">
                                      <p className="font-medium">{issue.message}</p>
                                      <div className="space-y-1">
                                        {getFixSuggestions(issue).map((suggestion, j) => (
                                          <p key={j} className="text-xs text-orange-700 ml-2">• {suggestion}</p>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {/* 操作按鈕 */}
                          <div className="flex gap-2 pt-2">
                            <a href={result.url} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" variant="outline">
                                <ExternalLink className="h-3 w-3 mr-1" />
                                訪問舊頁面
                              </Button>
                            </a>
                            <a href={result.finalUrl} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" variant="outline">
                                <ExternalLink className="h-3 w-3 mr-1" />
                                訪問新頁面
                              </Button>
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {filteredResults.length > 100 && (
                <p className="text-sm text-muted-foreground mt-4 text-center">
                  僅顯示前 100 筆結果,共 {filteredResults.length} 筆。請下載完整報告查看所有結果。
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
