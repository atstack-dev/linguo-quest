@echo off
chcp 65001 >nul
title LinguoQuest — Запуск для телефона
cd /d "%~dp0"

if not exist "node_modules" (
  echo Устанавливаю зависимости...
  call npm.cmd install
  if errorlevel 1 (
    echo Ошибка установки зависимостей.
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo Собираю приложение...
  call npm.cmd run build
  if errorlevel 1 (
    echo Ошибка сборки.
    pause
    exit /b 1
  )
)

node server.mjs
pause
