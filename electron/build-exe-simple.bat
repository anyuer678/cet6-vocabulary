@echo off
chcp 65001 >nul
echo ================================================
echo   CET-6 词汇学习系统 - 简易打包工具
echo ================================================
echo.

set "ELECTRON_CACHE=%LOCALAPPDATA%\electron\Cache"
set "ELECTRON_ZIP=electron-v33.2.1-win32-x64.zip"
set "DIST_DIR=dist"
set "APP_DIR=%DIST_DIR%\CET-6词汇学习"

echo [1/4] 清理旧的打包目录...
if exist "%APP_DIR%" rmdir /s /q "%APP_DIR%"
if exist "%DIST_DIR%" rmdir /s /q "%DIST_DIR%"
mkdir "%APP_DIR%"
echo 完成

echo.
echo [2/4] 解压 Electron...
powershell -Command "Expand-Archive -Path '%ELECTRON_CACHE%\%ELECTRON_ZIP%' -DestinationPath '%APP_DIR%' -Force"
echo 完成

echo.
echo [3/4] 复制应用文件...
copy "main.js" "%APP_DIR%" /y
copy "preload.js" "%APP_DIR%" /y
copy "..\index.html" "%APP_DIR%" /y
copy "..\manifest.json" "%APP_DIR%" /y
copy "..\sw.js" "%APP_DIR%" /y
echo 完成

echo.
echo [4/4] 创建快捷方式...
powershell -Command "$WshShell = New-Object -ComObject WScript.Shell; $shortcut = $WshShell.CreateShortcut('%APP_DIR%\CET-6词汇学习.lnk'); $shortcut.TargetPath = '%APP_DIR%\electron.exe'; $shortcut.WorkingDirectory = '%APP_DIR%'; $shortcut.Save()"
echo 完成

echo.
echo ================================================
echo   打包完成！
echo ================================================
echo.
echo 应用目录: %CD%\%APP_DIR%
echo 运行方式: 双击 %APP_DIR%\electron.exe 或 CET-6词汇学习.lnk
echo.
pause