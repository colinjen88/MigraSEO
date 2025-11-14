#!/usr/bin/env pwsh
# 網站遷移檢測工具啟動腳本

Write-Host "正在啟動網站遷移檢測工具..." -ForegroundColor Green

# 檢查 Docker MySQL 容器
Write-Host "檢查 MySQL 容器..." -ForegroundColor Cyan
$mysqlContainer = docker ps --filter "name=mysql-checker" --format "{{.Names}}"
if (-not $mysqlContainer) {
    Write-Host "錯誤: MySQL 容器未運行，請先啟動 Docker 容器" -ForegroundColor Red
    exit 1
}
Write-Host "✓ MySQL 容器運行中" -ForegroundColor Green

# 檢查資料庫連接
Write-Host "測試資料庫連接..." -ForegroundColor Cyan
$dbTest = docker exec mysql-checker mysql -uchecker -pcheckerpass site_migration_checker -e "SELECT 1;" 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "錯誤: 無法連接資料庫" -ForegroundColor Red
    exit 1
}
Write-Host "✓ 資料庫連接正常" -ForegroundColor Green

# 檢查 dist 目錄
if (-not (Test-Path "dist/index.js")) {
    Write-Host "dist/index.js 不存在，正在建置..." -ForegroundColor Yellow
    pnpm build
    if ($LASTEXITCODE -ne 0) {
        Write-Host "錯誤: 建置失敗" -ForegroundColor Red
        exit 1
    }
}
Write-Host "✓ 專案已建置" -ForegroundColor Green

# 設置環境變數
$env:NODE_ENV = "production"

# 啟動伺服器
Write-Host "`n正在啟動伺服器..." -ForegroundColor Green
Write-Host "按 Ctrl+C 停止伺服器`n" -ForegroundColor Yellow

node dist/index.js
