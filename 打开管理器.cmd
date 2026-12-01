@echo off
cd /d "%~dp0"
if not exist "site\.git" (
  git clone "https://github.com/buehringnealeyso460-wq/ai-visual-gallery.git" site
  if errorlevel 1 (
    echo GitHub connection failed. Please check the network and retry.
    pause
    exit /b 1
  )
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -STA -File "%~dp0管理器.ps1"
if errorlevel 1 pause
