@echo off
chcp 65001 >nul
rem EduPath: запуск в режиме разработки на Windows
cd /d "%~dp0"
if not exist node_modules (
  echo Установка зависимостей...
  call npm install || exit /b 1
)
if not exist .env if exist .env.example copy .env.example .env >nul
echo Откройте http://localhost:3000
call npm run dev
