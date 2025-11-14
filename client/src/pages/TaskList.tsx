import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { APP_TITLE, getLoginUrl } from "@/const";
import { Link } from "wouter";
import { Plus, Globe, CheckCircle2, XCircle, Clock, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";

export default function TaskList() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const { data: tasks, isLoading } = trpc.check.listTasks.useQuery(undefined, {
    enabled: isAuthenticated,
  });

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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-500"><CheckCircle2 className="h-3 w-3 mr-1" />已完成</Badge>;
      case "running":
        return <Badge className="bg-blue-500"><Loader2 className="h-3 w-3 mr-1 animate-spin" />執行中</Badge>;
      case "failed":
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />失敗</Badge>;
      default:
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />待處理</Badge>;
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
            <Link href="/">
              <Button variant="ghost">首頁</Button>
            </Link>
            <span className="text-sm text-muted-foreground">{user?.name}</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold">我的檢測任務</h2>
            <p className="text-muted-foreground mt-2">查看和管理您的所有檢測任務</p>
          </div>
          <Link href="/new-check">
            <Button size="lg">
              <Plus className="mr-2 h-5 w-5" />
              新增檢測
            </Button>
          </Link>
        </div>

        {!tasks || tasks.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground mb-4">尚無檢測任務</p>
              <Link href="/new-check">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  建立第一個檢測任務
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {tasks.map((task) => (
              <Link key={task.id} href={`/tasks/${task.id}`}>
                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <CardTitle className="text-xl">{task.taskName}</CardTitle>
                        <CardDescription className="mt-2">
                          建立時間: {new Date(task.createdAt).toLocaleString("zh-TW")}
                        </CardDescription>
                      </div>
                      {getStatusBadge(task.status)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">總 URL 數</p>
                        <p className="text-lg font-semibold">{task.totalUrls}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">已完成</p>
                        <p className="text-lg font-semibold">{task.completedUrls}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">通過</p>
                        <p className="text-lg font-semibold text-green-600">{task.passedUrls}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">失敗</p>
                        <p className="text-lg font-semibold text-red-600">{task.failedUrls}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
