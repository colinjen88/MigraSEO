import { useState, useEffect, useRef } from "react";
// 已移除 useAuth，SEO 檢查專案不再需要登入驗證。
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { APP_TITLE } from "@/const";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Loader2, Globe, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";
// import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function NewCheck() {
  const [, setLocation] = useLocation();

  const [taskName, setTaskName] = useState("");
  const [oldSiteUrl, setOldSiteUrl] = useState("");
  const [newSiteUrl, setNewSiteUrl] = useState("");
  const [maxPages, setMaxPages] = useState("5000");

  const [enableRobotsCheck, setEnableRobotsCheck] = useState(false);
  const [enableRedirectCheck, setEnableRedirectCheck] = useState(true);
  const [enableCanonicalCheck, setEnableCanonicalCheck] = useState(true);
  const [enableContentCheck, setEnableContentCheck] = useState(true);
  const [enableSeoCheck, setEnableSeoCheck] = useState(true);
  const [usePuppeteer, setUsePuppeteer] = useState(false);

  const [robotsTxtUrl, setRobotsTxtUrl] = useState("");

  // 進度狀態
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState({
    totalUrls: 0,
    completedUrls: 0,
    passedUrls: 0,
    failedUrls: 0,
    currentUrl: "",
  });
  const [taskId, setTaskId] = useState<number | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!taskName.trim() || !oldSiteUrl.trim() || !newSiteUrl.trim()) {
      toast.error("請填寫所有必填欄位");
      return;
    }

    setIsRunning(true);
    setProgress({
      totalUrls: 0,
      completedUrls: 0,
      passedUrls: 0,
      failedUrls: 0,
      currentUrl: "",
    });

    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskName: taskName.trim(),
          oldSiteUrl: oldSiteUrl.trim(),
          newSiteUrl: newSiteUrl.trim(),
          sourceConfig: {
            type: "crawl",
            crawl: {
              startUrl: oldSiteUrl.trim(),
              maxPages: parseInt(maxPages, 10) || 5000,
            },
          },
          checkConfig: robotsTxtUrl.trim()
            ? { robotsTxtUrl: robotsTxtUrl.trim() }
            : undefined,
          enableRobotsCheck,
          enableRedirectCheck,
          enableCanonicalCheck,
          enableContentCheck,
          enableSeoCheck,
          usePuppeteer,
        }),
      });

      if (!response.ok) throw new Error("建立任務失敗");

      const { taskId: createdTaskId } = await response.json();
      setTaskId(createdTaskId);

      // 建立 SSE 連接監聽進度
      const eventSource = new EventSource(`/api/check/stream/${createdTaskId}`);
      eventSourceRef.current = eventSource;

      eventSource.onmessage = (event) => {
        console.log('[SSE] onmessage', event.data);
        const data = JSON.parse(event.data);
        if (data.type === "progress") {
          setProgress(prev => ({
            ...prev,
            totalUrls: data.data.totalUrls || prev.totalUrls,
            completedUrls: data.data.completedUrls || prev.completedUrls,
            passedUrls: data.data.passedUrls || prev.passedUrls,
            failedUrls: data.data.failedUrls || prev.failedUrls,
            currentUrl: data.data.currentUrl || prev.currentUrl,
          }));
        } else if (data.type === "complete") {
          console.log('[SSE] complete received');
          eventSource.close();
          toast.success("檢測完成！");
          setTimeout(() => setLocation(`/tasks/${createdTaskId}`), 1000);
        } else if (data.type === "error") {
          console.log('[SSE] error received', data.data?.error);
          eventSource.close();
          toast.error(data.data.error || "檢測失敗");
          setIsRunning(false);
        }
      };

      eventSource.onerror = (err) => {
        console.error('[SSE] onerror', err);
        eventSource.close();
        toast.error("連接中斷");
        setIsRunning(false);
      };
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "未知錯誤");
      setIsRunning(false);
    }
  };

  // 已移除登入驗證，任務建立流程完全公開

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="border-b bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold text-primary hover:opacity-80 transition-opacity">
            <Globe className="h-6 w-6" />
            {APP_TITLE}
          </Link>
          <div className="flex items-center gap-4"></div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto py-8 px-4">
        <div className="mb-6">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" />
            返回首頁
          </Link>
        </div>

        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle className="text-2xl">創建新檢測任務</CardTitle>
            <CardDescription>
              輸入舊網站和新網站的 URL,系統將自動爬取並檢查遷移情況
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!isRunning ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* 基本資訊 */}
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="taskName">任務名稱 *</Label>
                    <Input
                      id="taskName"
                      value={taskName}
                      onChange={(e) => setTaskName(e.target.value)}
                      placeholder="例如: 主站遷移檢測"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="oldSiteUrl">舊網站 URL *</Label>
                      <Input
                        id="oldSiteUrl"
                        type="url"
                        value={oldSiteUrl}
                        onChange={(e) => setOldSiteUrl(e.target.value)}
                        placeholder="https://old-site.com"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="newSiteUrl">新網站 URL *</Label>
                      <Input
                        id="newSiteUrl"
                        type="url"
                        value={newSiteUrl}
                        onChange={(e) => setNewSiteUrl(e.target.value)}
                        placeholder="https://new-site.com"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="maxPages">最大爬取頁面數</Label>
                    <Input
                      id="maxPages"
                      type="number"
                      value={maxPages}
                      onChange={(e) => setMaxPages(e.target.value)}
                      placeholder="5000"
                      min="1"
                      max="10000"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      建議: 小型網站 100-500, 中型網站 500-2000, 大型網站 2000-5000
                    </p>
                  </div>
                </div>

                {/* 檢測模組 */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">檢測模組</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="enableRedirectCheck"
                        checked={enableRedirectCheck}
                        onCheckedChange={(checked) => setEnableRedirectCheck(checked as boolean)}
                      />
                      <Label htmlFor="enableRedirectCheck" className="font-normal cursor-pointer">
                        重定向檢查 (推薦)
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="enableCanonicalCheck"
                        checked={enableCanonicalCheck}
                        onCheckedChange={(checked) => setEnableCanonicalCheck(checked as boolean)}
                      />
                      <Label htmlFor="enableCanonicalCheck" className="font-normal cursor-pointer">
                        Canonical 標籤檢查 (推薦)
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="enableSeoCheck"
                        checked={enableSeoCheck}
                        onCheckedChange={(checked) => setEnableSeoCheck(checked as boolean)}
                      />
                      <Label htmlFor="enableSeoCheck" className="font-normal cursor-pointer">
                        SEO 元素檢查 (推薦)
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="enableContentCheck"
                        checked={enableContentCheck}
                        onCheckedChange={(checked) => setEnableContentCheck(checked as boolean)}
                      />
                      <Label htmlFor="enableContentCheck" className="font-normal cursor-pointer">
                        內容完整性檢查
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="enableRobotsCheck"
                        checked={enableRobotsCheck}
                        onCheckedChange={(checked) => setEnableRobotsCheck(checked as boolean)}
                      />
                      <Label htmlFor="enableRobotsCheck" className="font-normal cursor-pointer">
                        robots.txt 規則檢查
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="usePuppeteer"
                        checked={usePuppeteer}
                        onCheckedChange={(checked) => setUsePuppeteer(checked as boolean)}
                      />
                      <Label htmlFor="usePuppeteer" className="font-normal cursor-pointer">
                        使用 JavaScript 渲染 (現代網站)
                      </Label>
                    </div>
                  </div>
                  
                  {usePuppeteer && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                      <p className="text-sm text-blue-900 dark:text-blue-100">
                        <strong>已啟用 JavaScript 渲染:</strong> 系統將使用真實瀏覽器渲染頁面，支援 React、Vue 等單頁應用。檢測速度會較慢，但能正確檢測動態載入的內容和 SEO 元素。
                      </p>
                    </div>
                  )}

                  {enableRobotsCheck && (
                    <div>
                      <Label htmlFor="robotsTxtUrl">robots.txt URL (選填)</Label>
                      <Input
                        id="robotsTxtUrl"
                        type="url"
                        value={robotsTxtUrl}
                        onChange={(e) => setRobotsTxtUrl(e.target.value)}
                        placeholder="https://old-site.com/robots.txt"
                      />
                    </div>
                  )}
                </div>

                {/* 提交按鈕 */}
                <div className="flex justify-end gap-4">
                  <Button type="button" variant="outline" asChild>
                    <Link href="/">取消</Link>
                  </Button>
                  <Button type="submit" disabled={isRunning}>
                    {isRunning ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        正在啟動...
                      </>
                    ) : (
                      <>
                        開始檢測
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            ) : (
              // 進度顯示
              <div className="space-y-6">
                <div className="text-center">
                  <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">檢測進行中...</h3>
                  <p className="text-muted-foreground">
                    正在掃描網站並檢查遷移情況,請稍候
                  </p>
                </div>

                {/* 進度條 */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>進度</span>
                    <span className="font-medium">
                      {progress.completedUrls} / {progress.totalUrls || "?"} 頁面
                    </span>
                  </div>
                  <Progress
                    value={
                      progress.totalUrls > 0
                        ? (progress.completedUrls / progress.totalUrls) * 100
                        : 0
                    }
                    className="h-2"
                  />
                </div>

                {/* 統計資訊 */}
                <div className="grid grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                          {progress.passedUrls}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          通過
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                          {progress.failedUrls}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1">
                          <AlertCircle className="h-3 w-3" />
                          失敗
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-2xl font-bold">
                          {progress.completedUrls}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">已完成</div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* 當前 URL */}
                {progress.currentUrl && (
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="text-xs text-muted-foreground mb-1">當前掃描:</div>
                    <div className="text-sm font-mono truncate">{progress.currentUrl}</div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
