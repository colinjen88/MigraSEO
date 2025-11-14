import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_TITLE, getLoginUrl } from "@/const";
import { Link } from "wouter";
import { CheckCircle2, AlertTriangle, BarChart3, FileText, ArrowRight, Shield, Zap, Globe } from "lucide-react";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">載入中...</p>
        </div>
      </div>
    );
  }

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
            {isAuthenticated ? (
              <>
                <Link href="/tasks">
                  <Button variant="ghost">我的任務</Button>
                </Link>
                <span className="text-sm text-muted-foreground">{user?.name}</span>
              </>
            ) : (
              <a href={getLoginUrl()}>
                <Button>登入</Button>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-5xl font-bold mb-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            網站遷移自動化檢測工具
          </h2>
          <p className="text-xl text-muted-foreground mb-8">
            系統性地檢測網站遷移後的技術性 SEO、內容和重定向問題,將數天的手動檢查工作縮短至數分鐘,確保遷移的平順與成功。
          </p>
          {isAuthenticated ? (
            <Link href="/new-check">
              <Button size="lg" className="text-lg px-8">
                開始新檢測 <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          ) : (
            <a href={getLoginUrl()}>
              <Button size="lg" className="text-lg px-8">
                立即開始 <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </a>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-16">
        <h3 className="text-3xl font-bold text-center mb-12">核心功能</h3>
        <div className="grid md:grid-cols-3 gap-8">
          <Card>
            <CardHeader>
              <Zap className="h-10 w-10 text-yellow-500 mb-2" />
              <CardTitle>效率提升</CardTitle>
              <CardDescription>將數天甚至數週的手動檢查工作縮短至數小時或數分鐘</CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <Shield className="h-10 w-10 text-green-500 mb-2" />
              <CardTitle>風險降低</CardTitle>
              <CardDescription>及早發現並修復可能導致流量損失的關鍵問題</CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CheckCircle2 className="h-10 w-10 text-blue-500 mb-2" />
              <CardTitle>品質保證</CardTitle>
              <CardDescription>提供標準化、可重複的品質驗證關卡</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* Check Modules */}
      <section className="container mx-auto px-4 py-16 bg-white/50 rounded-lg">
        <h3 className="text-3xl font-bold text-center mb-12">檢測模組</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">重定向鏈檢查</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                驗證舊 URL 是否正確地重定向到新 URL,檢測 301/302 使用、重定向鏈長度等問題
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Canonical 標籤檢查</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                驗證頁面的 rel="canonical" 標籤是否設定正確,確保搜尋引擎索引正確的頁面
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">SEO 元素檢查</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                檢查標題、描述、H1、結構化資料、hreflang 等 SEO 元素是否符合最佳實踐
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">內容完整性檢查</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                透過啟發式規則檢測頁面內容是否完整,避免空白頁面或載入不完整的問題
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">robots.txt 規則檢查</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                解析 robots.txt 檔案,判斷 URL 是否被封鎖,避免檢測被禁止的頁面
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">多種報告格式</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                支援 JSON、CSV、Excel 等多種報告格式,包含詳細結果、摘要和問題統計
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-2xl mx-auto">
          <h3 className="text-3xl font-bold mb-6">準備好開始了嗎?</h3>
          <p className="text-lg text-muted-foreground mb-8">
            立即使用我們的工具,確保您的網站遷移順利進行,避免 SEO 排名下降和流量損失。
          </p>
          {isAuthenticated ? (
            <Link href="/new-check">
              <Button size="lg" className="text-lg px-8">
                開始新檢測 <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          ) : (
            <a href={getLoginUrl()}>
              <Button size="lg" className="text-lg px-8">
                立即開始 <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </a>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-white/80 backdrop-blur-sm py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© 2025 {APP_TITLE}. 專為網站遷移品質保證而設計。</p>
        </div>
      </footer>
    </div>
  );
}
