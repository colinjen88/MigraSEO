@echo off
cd /d "%~dp0"
set NODE_ENV=production
set DATABASE_URL=mysql://checker:checkerpass@localhost:3306/site_migration_checker
echo Starting Site Migration Checker Server...
node dist/index.js
pause
