@echo off
chcp 65001 >nul
echo ================================================
echo   CET-6 词汇学习系统 - 安装版打包工具
echo ================================================
echo.

cd /d "%~dp0"

echo [1/2] 安装依赖...
call npm install
if %errorlevel% neq 0 (
    echo [错误] 依赖安装失败
    pause
    exit /b 1
)

echo.
echo [2/2] 正在打包为安装程序...
call npx electron-builder --win
if %errorlevel% neq 0 (
    echo [错误] 打包失败
    pause
    exit /b 1
)

echo.
echo 打包完成！安装程序位于 electron\dist\
pause